// La fisica de la ropa, en C con SIMD. Se arma con tela_armar.mjs, que deja tela_wasm.js. La receta y como se usa: tela_nucleo.js.
//
// Todo de a cuatro nudos. La red es una grilla, y los nudos van guardados fila por fila, con las x juntas, las y juntas y las z juntas:
// los cuatro hilos que bajan de cuatro nudos seguidos se leen y se escriben de una, sin ir a buscar cada punta. Ver tandas(), en tela_nucleo.js.
//
// La memoria es compartida. El hilo de fisica llama a paso() y el de dibujo a cuelga(), los dos sobre los mismos numeros: nada se copia ni viaja.
// Por eso aca no hay nada guardado en variables sueltas: cada uno trabaja sobre lo que le pasan.
#include <wasm_simd128.h>
#define SALE(nombre) __attribute__((export_name(#nombre)))
#define YA static inline __attribute__((always_inline))
typedef float F __attribute__((vector_size(16)));
typedef int I __attribute__((vector_size(16)));
YA F lee(const float *p) { return (F)wasm_v128_load(p); }
YA I leeI(const int *p) { return (I)wasm_v128_load(p); }
YA void pon(float *p, F v) { wasm_v128_store(p, (v128_t)v); }
YA F todos(float x) { return (F)wasm_f32x4_splat(x); }
YA F si(I m, F a, F b) { return (F)wasm_v128_bitselect((v128_t)a, (v128_t)b, (v128_t)m); } // en cada lugar, a donde m dice que si, y b donde no
YA F solo(I m, F a) { return (F)((I)a & m); }
YA F raiz(F a) { return (F)wasm_f32x4_sqrt((v128_t)a); }
YA F menor(F a, F b) { return (F)wasm_f32x4_pmin((v128_t)a, (v128_t)b); }
YA F mayor(F a, F b) { return (F)wasm_f32x4_pmax((v128_t)a, (v128_t)b); }
YA int alguno(I m) { return wasm_v128_any_true((v128_t)m); }
#define MEZCLA(a, b, i, j, k, l) __builtin_shufflevector(a, b, i, j, k, l)

#define BOLA .12f // el cuerpo, visto desde cada nudo, es una bola de este radio
#define RONDA 4   // cuantos calculos se guardan: los tres ultimos se pueden leer, y en el que sigue se puede estar escribiendo

// Los campos van en el mismo orden que en tela_nucleo.js
typedef struct { int tipo, n, a, b, clase; float corto; } Tanda; // n grupos de cuatro hilos. tipo: 0, cuatro seguidos; 1, de un nudo al de al lado; 2, salteando uno. Y 4 mas si ninguno esta cosido ni falta
typedef struct {
  int N, K, L, cerrada, huesos, cuantas; Tanda *tandas; float *largo, *tope; // al cuadrado, de a cuatro por grupo. tope 0: ese hilo no existe
  int *suelto, *ancla; float *cuerpo, *cuelga, *aire, *techo;                // suelto: -1, o 0 si esta cosido. aire: 0 si la prenda no se apoya en el cuerpo
  float *reposo, *mirada, *peso; int *hueso;
} Red;
typedef struct {
  Red *red; int id, capsulas, brazos, nueva; float cae, sopla, roce, apoyo, freno, margen, asienta, vientoX, vientoY, vientoZ, vuelve[8];
  float *huesos, *ahora, *antesCaps; int *cerca, *cuantos;     // las capsulas que la chocan, y las del calculo anterior. cerca: por capsula, los grupos de cuatro nudos que podria tocar
  float *p, *antes, *vel, *normal, *q0, *dq, *mira, *ve, *renglon; // q0: adonde los llevaban los huesos en el calculo anterior. dq: cuanto se corrio eso hasta este
  int *ronda; double *horas; float *datos;                     // los ultimos calculos: cuantos van, la hora de cada uno, y cuanto se aparta cada nudo
} Tela;
YA int lugares(const Red *R) { return (R->N + 11) & ~3; } // cuanto ocupa cada fila de numeros: sobra lugar para leer y escribir de a cuatro, o de a ocho, en la punta

// ---------- a donde llevarian los huesos a cada nudo, si la tela fuera piel ----------
// m: una matriz de 16 numeros por hueso, lo que se movio desde el reposo. En mira, si hace falta, para donde mira
YA void llevan(const Red *R, const float *m, float *q, float *mira) {
  const int N = R->N, S = lugares(R);
  for (int i = 0; i < N; i += 4) { F A[4], B[4];
    for (int j = 0; j < 4; j++) { const int n = i + j < N ? i + j : N - 1; const float *w = R->peso + n * 4, *r = R->reposo + n * 4; const int *h = R->hueso + n * 4; F a = todos(0), b = a, c = a, d = a;
      for (int k = 0; k < 4 && w[k] != 0; k++) { const float *M = m + h[k] * 16; const F u = todos(w[k]); a += u * lee(M); b += u * lee(M + 4); c += u * lee(M + 8); d += u * lee(M + 12); }
      A[j] = a * todos(r[0]) + b * todos(r[1]) + c * todos(r[2]) + d; if (mira) { const float *o = R->mirada + n * 4; B[j] = a * todos(o[0]) + b * todos(o[1]) + c * todos(o[2]); } }
    F a = MEZCLA(A[0], A[1], 0, 4, 1, 5), b = MEZCLA(A[2], A[3], 0, 4, 1, 5); pon(q + i, MEZCLA(a, b, 0, 1, 4, 5)); pon(q + S + i, MEZCLA(a, b, 2, 3, 6, 7)); pon(q + 2 * S + i, MEZCLA(MEZCLA(A[0], A[1], 2, 6, 3, 7), MEZCLA(A[2], A[3], 2, 6, 3, 7), 0, 1, 4, 5));
    if (!mira) continue; a = MEZCLA(B[0], B[1], 0, 4, 1, 5); b = MEZCLA(B[2], B[3], 0, 4, 1, 5); const F x = MEZCLA(a, b, 0, 1, 4, 5), y = MEZCLA(a, b, 2, 3, 6, 7), z = MEZCLA(MEZCLA(B[0], B[1], 2, 6, 3, 7), MEZCLA(B[2], B[3], 2, 6, 3, 7), 0, 1, 4, 5), g = 1 / (raiz(x * x + y * y + z * z) + 1e-9f);
    pon(mira + i, x * g); pon(mira + S + i, y * g); pon(mira + 2 * S + i, z * g); }
}
// ---------- para donde mira cada nudo ----------
// Y si se le da una tabla, lo que lee la placa: por nudo, el lugar, hacia donde mira y para donde da la vuelta (3 texeles). renglon: lugar para una fila con sus vecinos de las puntas
YA void normales(const Red *R, const float *ve, float *normal, float *tabla, float *renglon) {
  const int K = R->K, L = R->L, S = lugares(R), A = (K + 9) & ~3; const F uno = todos(1);
  for (int l = 0; l < L; l++) {
    for (int c = 0; c < 3; c++) { const float *v = ve + c * S + l * K; float *r = renglon + c * A; for (int k = 0; k < K; k += 4) pon(r + 1 + k, lee(v + k)); r[0] = v[R->cerrada ? K - 1 : 0]; r[K + 1] = v[R->cerrada ? 0 : K - 1]; }
    const int s = (l > 0 ? l - 1 : l) * K, b = (l + 1 < L ? l + 1 : l) * K; const float *vx = ve, *vy = ve + S, *vz = ve + 2 * S, *rx = renglon, *ry = renglon + A, *rz = renglon + 2 * A;
    for (int k = 0; k < K; k += 4) { // lo que se pasa del final de la fila lo pisa la que sigue
      const F ux = lee(rx + k + 2) - lee(rx + k), uy = lee(ry + k + 2) - lee(ry + k), uz = lee(rz + k + 2) - lee(rz + k), wx = lee(vx + b + k) - lee(vx + s + k), wy = lee(vy + b + k) - lee(vy + s + k), wz = lee(vz + b + k) - lee(vz + s + k);
      F nx = wy * uz - wz * uy, ny = wz * ux - wx * uz, nz = wx * uy - wy * ux; const F q = uno / (raiz(nx * nx + ny * ny + nz * nz) + 1e-12f); nx *= q; ny *= q; nz *= q; const int i = l * K + k;
      if (!tabla) { pon(normal + i, nx); pon(normal + S + i, ny); pon(normal + 2 * S + i, nz); continue; }
      const F g = uno / (raiz(ux * ux + uy * uy + uz * uz) + 1e-12f), D[3][3] = { { lee(rx + k + 1), lee(ry + k + 1), lee(rz + k + 1) }, { nx, ny, nz }, { ux * g, uy * g, uz * g } }; float *t = tabla + i * 12;
      for (int e = 0; e < 3; e++) { const F a = MEZCLA(D[e][0], D[e][1], 0, 4, 1, 5), c = MEZCLA(D[e][0], D[e][1], 2, 6, 3, 7), z = MEZCLA(D[e][2], uno, 0, 4, 1, 5), o = MEZCLA(D[e][2], uno, 2, 6, 3, 7); pon(t + e * 4, MEZCLA(a, z, 0, 1, 4, 5)); pon(t + 12 + e * 4, MEZCLA(a, z, 2, 3, 6, 7)); pon(t + 24 + e * 4, MEZCLA(c, o, 0, 1, 4, 5)); pon(t + 36 + e * 4, MEZCLA(c, o, 2, 3, 6, 7)); } } }
}

// ---------- los hilos ----------
// Sin raiz cuadrada: para un hilo que esta cerca de su largo, (d - meta) / 2d es casi (d2 - meta2) / 2(d2 + meta2). Es donde se va la mayor parte del tiempo
YA void tira(const Red *R, const Tanda *T, const float *largo, const float *tope, float vuelve, float *p, const int tipo, const int libres) {
  const int S = lugares(R), anda = tipo ? 8 : 4; float *X[3] = { p, p + S, p + 2 * S }; const F uno = todos(1), medio = todos(.5f), corto = todos(T->corto), floja = todos(vuelve); int a = T->a, b = T->b;
  for (int g = 0; g < T->n; g++, a += anda, b += anda, largo += 4, tope += 4) { F A[3], B[3];
    for (int c = 0; c < 3; c++) { const F u = lee(X[c] + a), v = lee(X[c] + (tipo ? a + 4 : b)); A[c] = tipo == 0 ? u : tipo == 1 ? MEZCLA(u, v, 0, 2, 4, 6) : MEZCLA(u, v, 0, 1, 4, 5); B[c] = tipo == 0 ? v : tipo == 1 ? MEZCLA(u, v, 1, 3, 5, 7) : MEZCLA(u, v, 2, 3, 6, 7); }
    const F dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], d2 = dx * dx + dy * dy + dz * dz, l2 = lee(largo), t2 = lee(tope), c2 = l2 * corto; const I pasa = d2 > t2, falta = d2 < c2;
    const F m2 = si(pasa, t2, si(falta, c2, l2)); F f = (d2 - m2) / (d2 + m2) * si(pasa | falta, uno, floja), fa, fb; // pasado de largo o muy corto se corrige entero; en el medio, apenas
    if (libres) fa = fb = f * medio; else { f = solo(t2 > 0, f); const F u = lee((float *)R->suelto + a), v = lee((float *)R->suelto + (tipo ? a + 4 : b)); // si una punta esta cosida, la otra se mueve todo
      const I la = (I)(tipo == 0 ? u : tipo == 1 ? MEZCLA(u, v, 0, 2, 4, 6) : MEZCLA(u, v, 0, 1, 4, 5)), lb = (I)(tipo == 0 ? v : tipo == 1 ? MEZCLA(u, v, 1, 3, 5, 7) : MEZCLA(u, v, 2, 3, 6, 7)); fa = solo(la, si(lb, f * medio, f)); fb = solo(lb, si(la, f * medio, f)); }
    A[0] += dx * fa; A[1] += dy * fa; A[2] += dz * fa; B[0] -= dx * fb; B[1] -= dy * fb; B[2] -= dz * fb;
    for (int c = 0; c < 3; c++) { pon(X[c] + a, tipo == 0 ? A[c] : tipo == 1 ? MEZCLA(A[c], B[c], 0, 4, 1, 5) : MEZCLA(A[c], B[c], 0, 1, 4, 5)); pon(X[c] + (tipo ? a + 4 : b), tipo == 0 ? B[c] : tipo == 1 ? MEZCLA(A[c], B[c], 2, 6, 3, 7) : MEZCLA(A[c], B[c], 2, 3, 6, 7)); } }
}
static void hilos(const Red *R, const float *vuelve, float *p) {
  const float *l = R->largo, *t = R->tope; for (const Tanda *T = R->tandas, *fin = T + R->cuantas; T < fin; T++) { const float v = vuelve[T->clase];
    switch (T->tipo) { case 0: tira(R, T, l, t, v, p, 0, 0); break; case 1: tira(R, T, l, t, v, p, 1, 0); break; case 2: tira(R, T, l, t, v, p, 2, 0); break; case 4: tira(R, T, l, t, v, p, 0, 1); break; case 5: tira(R, T, l, t, v, p, 1, 1); break; default: tira(R, T, l, t, v, p, 2, 1); }
    l += T->n * 4; t += T->n * 4; }
}

// ---------- un calculo de la tela: todos los pasitos ----------
// el roce: la tela acompaña en parte a lo que toca. d: desde lo que toca hasta el nudo. m: cuanto se movio eso en este pasito
#define ROZA(x, y, z, cuanto, mx, my, mz) { const F tx = x - lee(ox + i) - (mx), ty = y - lee(oy + i) - (my), tz = z - lee(oz + i) - (mz), u = (tx * dx + ty * dy + tz * dz) / (d2 + 1e-9f); x -= (tx - dx * u) * (cuanto); y -= (ty - dy * u) * (cuanto); z -= (tz - dz * u) * (cuanto); }
#define TRES(v, de) float *const v##x = (de), *const v##y = v##x + S, *const v##z = v##y + S

// Antes se dejan en la tela los huesos y las capsulas de este momento. h: segundos de cada pasito. Lo que sale es cuanto se aparto cada nudo de donde lo llevarian los huesos, y queda en la ronda con su hora
SALE(paso) void paso(Tela *T, int pasitos, float h, double hora) {
  const Red *R = T->red; const int N = R->N, S = lugares(R), apoyada = R->aire != 0; const F cero = todos(0), uno = todos(1);
  TRES(p, T->p); TRES(o, T->antes); TRES(v, T->vel); TRES(n, T->normal); TRES(q, T->q0); TRES(e, T->dq); TRES(m, T->mira); TRES(w, T->ve);
  const int cuenta = *T->ronda, nueva = T->nueva; float *ahora = T->ahora, *previas = T->antesCaps;
  llevan(R, T->huesos, T->dq, apoyada ? T->mira : 0);
  if (nueva) { T->nueva = 0; for (int i = 0; i < 3 * S; i += 4) { const F a = lee(T->dq + i); pon(T->p + i, a); pon(T->antes + i, a); pon(T->q0 + i, a); pon(T->vel + i, cero); } for (int i = 0; i < T->capsulas * 8; i++) previas[i] = ahora[i]; normales(R, T->p, T->normal, 0, T->renglon); }
  for (int i = 0; i < 3 * S; i += 4) pon(T->dq + i, lee(T->dq + i) - lee(T->q0 + i)); // de aca en mas, cuanto se corre en todo este calculo

  // que nudos estan cerca de cada capsula. Los demas no la van a tocar hasta el calculo que viene
  for (int c = 0; c < T->capsulas; c++) { const float *a = ahora + c * 8, *b = previas + c * 8; int *lista = T->cerca + c * (S / 4), k = 0; float corre = 0; for (int j = 0; j < 6; j += 3) { const float x = a[j] - b[j], y = a[j + 1] - b[j + 1], z = a[j + 2] - b[j + 2], d = __builtin_sqrtf(x * x + y * y + z * z); if (d > corre) corre = d; }
    const float ex = a[3] - a[0], ey = a[4] - a[1], ez = a[5] - a[2], q = 1 / (ex * ex + ey * ey + ez * ez + 1e-9f), r = (a[6] > a[7] ? a[6] : a[7]) + T->margen + .05f + corre;
    for (int i = 0; i < N; i += 4) { const F x = lee(px + i) - a[0], y = lee(py + i) - a[1], z = lee(pz + i) - a[2], s = mayor(cero, menor(uno, (x * ex + y * ey + z * ez) * q)), dx = x - ex * s, dy = y - ey * s, dz = z - ez * s; if (alguno((dx * dx + dy * dy + dz * dz < todos(r * r)) & leeI(R->suelto + i))) lista[k++] = i; } T->cuantos[c] = k; }

  const float soplo = T->sopla * h, cae = T->cae * h, freno = T->freno, porSegundo = 1 / h;
  for (int s = 1; s <= pasitos; s++) { const float a0 = (float)(s - 1) / pasitos, a = (float)s / pasitos, parte = 1.f / pasitos;
    // el viento, el peso y lo que tira cada nudo hacia su lugar. Los cosidos van con el cuerpo
    for (int i = 0; i < N; i += 4) { const I suelto = leeI(R->suelto + i); const F X = lee(px + i), Y = lee(py + i), Z = lee(pz + i), nx_ = lee(nx + i), ny_ = lee(ny + i), nz_ = lee(nz + i), lx = lee(qx + i) + lee(ex + i) * a, ly = lee(qy + i) + lee(ey + i) * a, lz = lee(qz + i) + lee(ez + i) * a, c = lee(R->cuerpo + i) * h; F vx_ = lee(vx + i), vy_ = lee(vy + i), vz_ = lee(vz + i);
      const F u = ((T->vientoX - vx_) * nx_ + (T->vientoY - vy_) * ny_ + (T->vientoZ - vz_) * nz_) * soplo; // el aire empuja de frente a la tela, no de canto
      vx_ = (vx_ + nx_ * u + (lx - X) * c) * freno; vy_ = (vy_ + ny_ * u + (ly - Y) * c - cae) * freno; vz_ = (vz_ + nz_ * u + (lz - Z) * c) * freno;
      pon(ox + i, si(suelto, X, lx)); pon(oy + i, si(suelto, Y, ly)); pon(oz + i, si(suelto, Z, lz)); pon(px + i, si(suelto, X + vx_ * h, lx)); pon(py + i, si(suelto, Y + vy_ * h, ly)); pon(pz + i, si(suelto, Z + vz_ * h, lz)); }

    hilos(R, T->vuelve, T->p);

    for (int i = 0; i < N; i += 4) { const I suelto = leeI(R->suelto + i); const int *A = R->ancla + i; F X = lee(px + i), Y = lee(py + i), Z = lee(pz + i);
      { // ningun nudo se aleja de su ancla mas que la tela que hay entre los dos: con esto no se estira aunque se den pocas vueltas
        const F ax = { px[A[0]], px[A[1]], px[A[2]], px[A[3]] }, ay = { py[A[0]], py[A[1]], py[A[2]], py[A[3]] }, az = { pz[A[0]], pz[A[1]], pz[A[2]], pz[A[3]] }, dx = X - ax, dy = Y - ay, dz = Z - az, d2 = dx * dx + dy * dy + dz * dz, t = lee(R->cuelga + i), f = t / (raiz(d2) + 1e-9f); const I lejos = (d2 > t * t) & suelto; X = si(lejos, ax + dx * f, X); Y = si(lejos, ay + dy * f, Y); Z = si(lejos, az + dz * f, Z); }
      if (apoyada) { // el cuerpo de abajo, sin preguntarle a la malla: cada nudo lleva su propia bola, apoyada donde termina el aire que tenia debajo en reposo
        const F Ex = lee(ex + i), Ey = lee(ey + i), Ez = lee(ez + i), mx_ = lee(mx + i), my_ = lee(my + i), mz_ = lee(mz + i), hx = X - lee(qx + i) - Ex * a, hy = Y - lee(qy + i) - Ey * a, hz = Z - lee(qz + i) - Ez * a, sube = hx * mx_ + hy * my_ + hz * mz_ - lee(R->techo + i), b = lee(R->aire + i) + BOLA, dx = hx + mx_ * b, dy = hy + my_ * b, dz = hz + mz_ * b, d2 = dx * dx + dy * dy + dz * dz;
        const I arriba = (sube > cero) & suelto, toca = (d2 < todos(BOLA * BOLA)) & suelto & ~arriba; X -= solo(arriba, mx_ * sube); Y -= solo(arriba, my_ * sube); Z -= solo(arriba, mz_ * sube);
        if (alguno(toca)) { const F f = BOLA / (raiz(d2) + 1e-9f) - 1; F x = X + dx * f, y = Y + dy * f, z = Z + dz * f; ROZA(x, y, z, T->apoyo, Ex * parte, Ey * parte, Ez * parte); X = si(toca, x, X); Y = si(toca, y, Y); Z = si(toca, z, Z); } }
      pon(px + i, X); pon(py + i, Y); pon(pz + i, Z); }

    for (int k = 0; k < T->capsulas; k++) { const int cuantos = T->cuantos[k], *lista = T->cerca + k * (S / 4); if (!cuantos) continue; float C[8], D[8]; for (int j = 0; j < 8; j++) { const float x = previas[k * 8 + j], d = ahora[k * 8 + j] - x; C[j] = x + d * a; D[j] = x + d * a0; }
      const float gx = C[3] - C[0], gy = C[4] - C[1], gz = C[5] - C[2], ra = C[6] + T->margen, dr = C[7] - C[6], q = 1 / (gx * gx + gy * gy + gz * gz + 1e-9f), ux = (C[0] - D[0] + C[3] - D[3]) * .5f, uy = (C[1] - D[1] + C[4] - D[4]) * .5f, uz = (C[2] - D[2] + C[5] - D[5]) * .5f;
      for (int j = 0; j < cuantos; j++) { const int i = lista[j]; const F X = lee(px + i), Y = lee(py + i), Z = lee(pz + i), rx = X - C[0], ry = Y - C[1], rz = Z - C[2], t = mayor(cero, menor(uno, (rx * gx + ry * gy + rz * gz) * q)), dx = rx - gx * t, dy = ry - gy * t, dz = rz - gz * t, d2 = dx * dx + dy * dy + dz * dz, r = ra + dr * t;
        const I toca = (d2 < r * r) & leeI(R->suelto + i); if (!alguno(toca)) continue; const F f = r / (raiz(d2) + 1e-9f) - 1; F x = X + dx * f, y = Y + dy * f, z = Z + dz * f; ROZA(x, y, z, T->roce, ux, uy, uz);
        // Un brazo que se hamaca puede alcanzar a la tela por el lado de adentro. El camino mas corto para salir seria hacia el torso, y ahi quedaria enganchada: se la saca para el lado que mira. Con las piernas no: una punta que cuelga suelta puede haber quedado mirando para cualquier lado
        if (apoyada && k < T->brazos) { F Mx = lee(mx + i), My = lee(my + i), Mz = lee(mz + i); const I adentro = toca & (dx * Mx + dy * My + dz * Mz < cero);
          if (alguno(adentro)) { const F g = (Mx * gx + My * gy + Mz * gz) * q; Mx -= gx * g; My -= gy * g; Mz -= gz * g; const F A = Mx * Mx + My * My + Mz * Mz + 1e-6f, B = dx * Mx + dy * My + dz * Mz, l = solo(adentro, menor(todos(.012f), (raiz(mayor(cero, B * B - A * (d2 - r * r))) - B) / A)); Mx *= l; My *= l; Mz *= l;
            x = si(adentro, X + Mx, x); y = si(adentro, Y + My, y); z = si(adentro, Z + Mz, z); pon(ox + i, lee(ox + i) + Mx); pon(oy + i, lee(oy + i) + My); pon(oz + i, lee(oz + i) + Mz); } } // antes tambien: se la corre de lugar, sin darle impulso
        pon(px + i, si(toca, x, X)); pon(py + i, si(toca, y, Y)); pon(pz + i, si(toca, z, Z)); } }

    for (int i = 0; i < N; i += 4) { const I suelto = leeI(R->suelto + i); F y = lee(py + i); y = si(suelto, mayor(y, todos(.012f)), y); pon(py + i, y); /* el piso */ const F x = (lee(px + i) - lee(ox + i)) * porSegundo, z = (lee(pz + i) - lee(oz + i)) * porSegundo; y = (y - lee(oy + i)) * porSegundo;
      const F k = solo(suelto, menor(uno, 7 / (raiz(x * x + y * y + z * z) + 1e-9f)) * si(x * lee(vx + i) + y * lee(vy + i) + z * lee(vz + i) < cero, todos(.3f), uno)); pon(vx + i, x * k); pon(vy + i, y * k); pon(vz + i, z * k); } // si de un pasito al otro dio la vuelta, no se hamaca: vibra entre dos cosas que la empujan
  }

  // Lo que se dibuja no es la cuenta cruda. Un nudo apoyado en una mano puede dudar entre dos lugares y temblar unos milimetros: lo chico entra de a poco, y de 3 cm para arriba pasa entero. Se mide contra el cuerpo, asi al caminar la tela no se atrasa
  const float *previo = T->datos + (cuenta + RONDA - 1) % RONDA * 3 * S; float *sale = T->datos + cuenta % RONDA * 3 * S;
  for (int i = 0; i < S; i += 4) { const F lx = lee(qx + i) + lee(ex + i), ly = lee(qy + i) + lee(ey + i), lz = lee(qz + i) + lee(ez + i); F cx = cero, cy = cero, cz = cero; if (!nueva) { cx = lee(previo + i); cy = lee(previo + S + i); cz = lee(previo + 2 * S + i); }
    const F dx = lee(px + i) - lx - cx, dy = lee(py + i) - ly - cy, dz = lee(pz + i) - lz - cz, k = menor(uno, mayor(todos(T->asienta), raiz(dx * dx + dy * dy + dz * dz) * (1 / .03f))); cx += dx * k; cy += dy * k; cz += dz * k;
    pon(sale + i, cx); pon(sale + S + i, cy); pon(sale + 2 * S + i, cz); pon(wx + i, lx + cx); pon(wy + i, ly + cy); pon(wz + i, lz + cz); pon(qx + i, lx); pon(qy + i, ly); pon(qz + i, lz); }
  for (int i = 0; i < T->capsulas * 8; i++) previas[i] = ahora[i]; normales(R, T->ve, T->normal, 0, T->renglon); T->horas[cuenta % RONDA] = hora; __atomic_store_n(T->ronda, cuenta + 1, __ATOMIC_SEQ_CST);
}

// ---------- lo que ve la placa ----------
// Adonde llevan los huesos a cada nudo en el momento que se dibuja, y encima lo que la fisica dice que se aparto a esa hora: la mezcla del calculo de antes y el de despues. Lo usa el hilo de dibujo.
// T: la tela, o nada para verla como la llevan los huesos. id: cual era; si ya no es esa, o todavia no se calculo nunca, devuelve 0
SALE(cuelga) int cuelga(const Red *R, const float *huesos, const Tela *T, int id, double hora, float *lugar, float *tabla, float *renglon) {
  const int S = lugares(R); const float *A = 0, *B = 0; float k = 0;
  if (T) { const int n = __atomic_load_n(T->ronda, __ATOMIC_SEQ_CST); if (T->id != id || !n) return 0; int a = n - 1; const int ultima = n - RONDA + 1 > 0 ? n - RONDA + 1 : 0; while (a > ultima && T->horas[a % RONDA] > hora) a--; const int b = a + 1 < n ? a + 1 : n - 1; const double ta = T->horas[a % RONDA], tb = T->horas[b % RONDA];
    if (tb > ta) { const double x = (hora - ta) / (tb - ta); k = x < 0 ? 0 : x > 1 ? 1 : x; } A = T->datos + a % RONDA * 3 * S; B = T->datos + b % RONDA * 3 * S; }
  llevan(R, huesos, lugar, 0); if (T) for (int i = 0; i < 3 * S; i += 4) { const F x = lee(A + i); pon(lugar + i, lee(lugar + i) + x + (lee(B + i) - x) * k); } normales(R, lugar, 0, tabla, renglon); return 1;
}
