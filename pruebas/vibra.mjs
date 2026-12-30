// Mueve la camara de a un centimetro y saca cuatro fotos: lo que cambia mucho entre ellas titila.  TT='[[nombre,[x,y,z],[mirax,y,z],hora]]' node ve.mjs 8700 vibra.mjs
export default async({pg,dib,espera})=>{ const S=process.env.SALE||'/tmp'; for(let i=0;i<60&&!(await dib.evaluate(()=>self.__plaza?.gente()));i++)await espera(1000);
 await pg.evaluate(()=>{for(const i of ['ayuda','tit','vistas','panel','botones','dios','persona','verLibreta','grab','mapa','mira']){const e=document.getElementById(i);if(e)e.style.visibility='hidden'}});
 for(let i=0;i<60&&!(await dib.evaluate(()=>self.__plaza.listo()));i++)await espera(1500);
 const v=()=>dib.evaluate(()=>self.__plaza.reloj.total||0),cuadros=async n=>{const a=await v();for(let q=0;q<150;q++){await espera(300);if(await v()>=a+n)break;}};
 for(const [n,p,m,h] of JSON.parse(process.env.TT)){ const y=Math.atan2(-(m[0]-p[0]),-(m[2]-p[2])),i=Math.atan2(m[1]-p[1],Math.hypot(m[0]-p[0],m[2]-p[2]));
  for(let k=0;k<4;k++){ await pg.evaluate(([p,y,i,h,k])=>{if(!k)__plaza.cambia('hora',h);__plaza.vuela([p[0]+k*.01,p[1]+k*.004,p[2]+k*.007],y,i)},[p,y,i,h,k]); await cuadros(k?3:6); if(!k)for(let i=0;i<30&&!(await dib.evaluate(()=>{const L=self.__plaza.LUCES;return !L||L.hay===L.pide}));i++)await espera(800); await pg.screenshot({path:`${S}/${n}_${k}.png`}); } console.log('VIBRA',n); } };
