// Camina por calles del casco nuevo y choca contra frentes: el largo andado dice si la calle esta libre y si la pared frena.
export default async({pg,dib,fis,foto,espera})=>{ for(let i=0;i<60&&!(await dib.evaluate(()=>self.__plaza?.gente()));i++)await espera(1000); await espera(2000);
 await fis.evaluate(()=>{self.addEventListener('error',e=>{self.__e=(self.__e||'')+e.message+'|'});});
 const yo=async()=>(await dib.evaluate(()=>[...self.__plaza.ACT.ojo])).map(v=>+v.toFixed(2));
 for(const [n,p,a] of JSON.parse(process.env.TT)){ await pg.evaluate(([p,a])=>__plaza.mira(p,a,0),[p,a]); await espera(7000); const u=await yo();
  await pg.keyboard.down('KeyW'); await espera(7000); await pg.keyboard.up('KeyW'); await espera(7000); const v=await yo(); console.log('ANDA',n,JSON.stringify(u.slice(0,3)),JSON.stringify(v.slice(0,3)),'dist',Math.hypot(v[0]-u[0],v[2]-u[2]).toFixed(1),await fis.evaluate(()=>self.__e||'sin error')); }
 await foto((process.env.SALE||'/tmp')+'/anda.png'); };
