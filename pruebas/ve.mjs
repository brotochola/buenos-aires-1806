// abre la plaza y corre pasos: node ve.mjs <puerto> <guion.mjs>. El guion recibe {pg, dib, fis, foto, espera}
import pw from 'playwright'; import { sirve } from './servidor.mjs'; import path from 'path'; import { fileURLToPath } from 'url';
const W=process.env.REPO||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), PU=+process.argv[2];
await sirve({raiz:W,puerto:PU,falta:u=>console.log('404',u)});
const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
b.on('disconnected',()=>console.log('SE FUE EL NAVEGADOR',Date.now()-t00));const t00=Date.now();const pg=await b.newPage({viewport:{width:+(process.env.W||900),height:+(process.env.H||506)}}); pg.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,500))}); const vistos={};pg.on('crash',()=>console.log('CRASH',Date.now()-t00));pg.on('pageerror',e=>{const q=(e.stack||e.message).slice(0,500);if(!vistos[q]){vistos[q]=1;console.log('PAGEERR',q);}});
await pg.route('https://fonts.**',r=>r.abort()); if(process.env.LS) await pg.addInitScript(l=>localStorage.setItem('plaza1806',l),process.env.LS);
const t0=Date.now(); await pg.goto('http://localhost:'+PU+'/index.html'); await pg.waitForFunction(()=>!document.getElementById('carga'),null,{timeout:400000}).catch(async()=>console.log('no cargo:',await pg.evaluate(()=>document.getElementById('ct')?.textContent))); console.log('visible a los',Date.now()-t0,'ms');
const de=n=>pg.workers().find(w=>w.url().includes(n)); const espera=ms=>new Promise(r=>setTimeout(r,ms));
const {default:g}=await import(path.resolve(process.argv[3])); try{ await g({pg,dib:de('pinta'),fis:de('fisica'),espera,foto:async o=>{await pg.screenshot({path:o,timeout:120000});console.log('FOTO',o);}}); }catch(e){console.log('GUION',e.message.slice(0,600));} await b.close(); srv.close(); process.exit(0);
