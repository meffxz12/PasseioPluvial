// Pontos navegáveis sobre as duas ruas e suas três travessas.
const paradas=[];
for(const y of [10.8,19.1])for(const x of [3.4,7,10.5,15,20,25,30.2,35,39.4])paradas.push({x,y});
for(const x of [10.5,20,30.2])for(const y of [3,6.6,14.9,23.1,26.4])paradas.push({x,y});
function corredorLivre(p,q){
 const dx=q.x-p.x,dy=q.y-p.y,dist=Math.hypot(dx,dy),passos=Math.ceil(dist/.16);
 const amostra={x:p.x,y:p.y,yaw:Math.atan2(dy,dx)};
 for(let j=0;j<passos;j++)passoPessoa(amostra,dist/passos,0);
 return Math.hypot(amostra.x-q.x,amostra.y-q.y)<.025;
}
function destinos(p){
 const lista=paradas.map(q=>({q,dist:Math.hypot(q.x-p.x,q.y-p.y),ang:Math.atan2(q.y-p.y,q.x-p.x)}))
 .filter(v=>v.dist>1.15&&v.dist<8.2 && Math.cos(v.ang-p.yaw)>.35).sort((a,b)=>a.dist-b.dist);
 const escolhas=[];
 for(const v of lista){
  if(escolhas.some(k=>Math.cos(k.ang-v.ang)>.91)||!corredorLivre(p,v.q))continue;
  escolhas.push(v);if(escolhas.length===3)break;
 }
 return escolhas;
}
