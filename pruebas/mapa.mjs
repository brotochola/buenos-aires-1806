// Mapa a pantalla completa, destino y brujula: SALE=/tmp W=1440 H=810 node ve.mjs 8800 mapa.mjs
import assert from 'assert';
export default async ({ pg, dib, fis, foto, espera }) => {
  const S = process.env.SALE || '/tmp', yo = () => fis.evaluate(() => ({ x: self.__fisica.yo.x, z: self.__fisica.yo.z })), dest = () => pg.evaluate(() => __plaza.E.destino), abierto = () => pg.evaluate(() => document.getElementById('mapon').open);
  for (let i = 0; i < 60 && !(await dib.evaluate(() => self.__plaza?.gente())); i++) await espera(1000);
  await pg.evaluate(() => __plaza.mira([-22, 1.7, -60], Math.PI / 2, 0)); await espera(9000); console.log('mirando con yaw 90:', await pg.getAttribute('#brujula', 'aria-label')); await foto(S + '/juego.png');
  await pg.keyboard.press('m'); await pg.waitForFunction(() => document.getElementById('mp-espera').hidden, null, { timeout: 60000 }); await espera(2500); assert(await abierto()); await foto(S + '/mapa-cerca.png');
  const donde = id => pg.evaluate(id => { const r = document.getElementById('mp-capa').shadowRoot.getElementById(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id);
  await pg.mouse.click(...await donde('san-francisco')); let d = await dest(); console.log('San Francisco', d); assert(d.lugar === 'san-francisco' && Math.hypot(d.x + 262, d.z - 4) < 3); await espera(1000); await foto(S + '/mapa-marca.png');
  const a = await yo(); await pg.keyboard.press('w'); await espera(1500); const b = await yo(); assert(Math.hypot(a.x - b.x, a.z - b.z) < .01, 'con el mapa abierto no camina');
  await pg.mouse.move(700, 400); await pg.mouse.down(); await pg.mouse.move(500, 300, { steps: 6 }); await pg.mouse.up(); assert.deepEqual((await dest()).x, d.x, 'arrastrar no marca');
  await pg.mouse.wheel(0, -200); await espera(800); await foto(S + '/mapa-zoom.png');
  await pg.click('#mp-todo'); await espera(2500); await foto(S + '/mapa-todo.png'); await pg.mouse.click(...await donde('galvez')); console.log('fuera de alcance', await dest(), await pg.textContent('#mp-d')); await pg.mouse.click(...await donde('san-francisco'));
  await pg.evaluate(() => { const r = [...document.getElementById('mp-capa').shadowRoot.querySelectorAll('text')].find(t => t.textContent === 'San José de Flores').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }).then(p => pg.mouse.click(...p)); d = await dest(); console.log('por el nombre', d); assert(d.lugar === 'capilla-flores'); await espera(500); await foto(S + '/mapa-flores.png');
  await pg.click('#mp-quita'); assert.equal(await dest(), null); await pg.click('#mp-aca'); await espera(1000); await pg.mouse.click(...await donde('san-francisco')); await pg.keyboard.press('m'); assert(!await abierto());
  await pg.evaluate(() => __plaza.mira([-20, 1.7, -40], .18, .13)); await espera(8000); console.log('visor', await dib.evaluate(() => JSON.stringify(self.__plaza.E.destino)), await pg.textContent('#br-destino')); await foto(S + '/juego-marca.png');
  await pg.evaluate(() => __plaza.mira([-222, 1.7, 4], Math.PI, 0)); await espera(9000); console.log('al llegar', await dest(), await pg.textContent('#br-destino')); assert.equal(await dest(), null);
  await pg.keyboard.press('m'); await espera(800); await pg.keyboard.press('Escape'); await espera(500); assert(!await abierto()); console.log('BIEN');
};
