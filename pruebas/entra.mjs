export default async({pg,dib,fis,foto,espera})=>{ for(let i=0;i<60&&!(await dib.evaluate(()=>self.__plaza?.gente()));i++)await espera(1000); await espera(5000);
 await fis.evaluate(()=>{self.addEventListener('error',e=>{self.__e=(self.__e||'')+e.message+' '+e.lineno+'|'});self.addEventListener('unhandledrejection',e=>{self.__e=(self.__e||'')+'P'+e.reason+'|'})});
 const d=async t=>console.log(t,JSON.stringify(await dib.evaluate(()=>[...self.__plaza.cam.position.toArray(),...self.__plaza.ACT.yo].map(v=>+v.toFixed(2)))),await fis.evaluate(()=>self.__e||'sin error'));
 const anda=async(k,t)=>{await pg.keyboard.down(k);await espera(t);await pg.keyboard.up(k);await espera(2000);};
 await pg.keyboard.press('4'); await espera(20000);
 const f=async()=>{for(let i=0;i<40&&!(await dib.evaluate(()=>self.__plaza.PUL?.G[2].visible));i++)await espera(1000)}; await f();
 await pg.evaluate(()=>__plaza.mira([-72.6,1.68,-21.2],Math.PI/2,-.08)); await espera(12000); await d('noche, en la vereda'); await anda('KeyW',7000); await espera(14000); await d('noche, después de 7 s adelante'); await foto((process.env.SALE||'/tmp')+'/entraN.png');
 await pg.keyboard.press('2'); await espera(25000); await d('de día, con él adentro'); await anda('KeyW',300); await espera(9000); await d('un rato después'); };
