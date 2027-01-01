# Cómo se entrega el modelo de un arma

Para quien modele las armas en Blender. Hoy el juego usa siete formas **provisorias**, una por comportamiento: no son armas de 1806. Las de verdad las elige Facundo.

**Para sumar una** se guarda el `.glb` en `mundo/armas/` y se escribe su ruta en `modelo`, en el renglón del arma de [`mundo/armas/lista.js`](../mundo/armas/lista.js). Ahí mismo están los tiempos, el alcance, el daño y el lugar en la mano, con cada campo explicado arriba. Cuando el modelo es el definitivo, se saca `provisoria: true`.

## Medidas y ejes

| | En Blender | En el juego |
|---|---|---|
| **Hacia dónde apunta** | +Y | −Z |
| **Arriba** | +Z | +Y |
| **Derecha** (el lado de la llave) | +X | +X |
| **Origen (0, 0, 0)** | donde cierra la mano derecha | igual |
| **Escala** | metros reales, 1 = 1 m | igual |

Antes de exportar, aplicar la escala y la rotación de todo (Ctrl+A). Se exporta a glTF binario con "+Y arriba", que es lo que viene puesto, y **sin compresión** Draco ni Meshopt.

## Nodos con nombre

Pueden ser vacíos u objetos con malla. El nombre va en minúsculas, tal cual. **Si falta uno, esa pieza no se mueve y el resto anda igual.** Si el archivo no se puede bajar, el juego avisa en la consola y usa la forma simple.

| Nodo | Dónde va su origen | Para qué se usa |
|---|---|---|
| `boca` | centro de la boca del cañón | salen el fogonazo y el humo; ahí entran la pólvora, la bala y la baqueta |
| `llave` | el eje de la pieza que sostiene la piedra | cae al disparar: gira −0,95 rad sobre X (hacia adelante) |
| `rastrillo` | su bisagra | se abre con el golpe de la llave: −1,05 rad sobre X |
| `cazoleta` | centro de la cazoleta | la chispa y su humo; ahí se ceba |
| `gatillo` | su eje | se mueve apenas al disparar |
| `baqueta` | **la punta de atrás**, con la varilla hacia adelante | sale de su lugar, entra por la boca y vuelve |
| `punta` | punta de la hoja, o filo del arma arrojadiza | lo que se clava. También reemplaza a `boca` si no hay |
| `mano_d`, `mano_i` | donde cierra cada mano | **reservados:** el juego los lee, pero todavía no dibuja manos |

- **La postura del archivo** es el arma cargada y lista: la llave montada hacia atrás y el rastrillo cerrado.
- **Lo que se mueve va como hijo de su nodo,** o es el nodo mismo. El resto puede ir todo junto.
- Una hoja o un asta necesita solo `punta`. Una de fuego, todos menos `punta`.

## Materiales

- **Con textura de color:** se usan las del modelo (color, normal, rugosidad y metal), con la luz del juego.
- **Sin textura:** el material se reconoce por el nombre y se pone el del juego. Sirven `madera`, `hierro`, `bronce`, `cuero`, `tela` y `cabo`.
- Se ve de muy cerca: el guardamonte, la llave y la madera de la empuñadura piden más detalle que la culata, que casi no entra en cuadro. Nada de low poly.

## Comprobarlo

1. `npm run ver`, tocar "Tiro al blanco" y sacar el arma con la F.
2. Mirar quieto, disparando, y los cuatro pasos de la recarga. Si queda corrida, se corrige `mano` en `lista.js`, no el modelo.
3. `node pruebas/armas.mjs`.
