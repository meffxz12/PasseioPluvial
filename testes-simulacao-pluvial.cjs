const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8');
new Function('assert',ler('cidade')+ler('simulacao-chuva-escoamento')+ler('busca-posicao-bueiro')+ler('passeio')+`
const b=bairroNovo(true),ref=bairroNovo();assert(!predio[996]);
assert(alterar(b,'retirar',996));assert(alterar(b,'instalar',996));
assert(!alterar(b,'instalar',996));assert(!alterar(b,'instalar',2+42*2));
for(const taxa of [0,30,90,150]){
 for(const bairro of [b,ref]){
  let s=novo();
  for(let p=0;p<PASSOS;p++){avancar(s,taxa,bairro,40);assert(s.agua.every((v,i)=>v>=0&&(!predio[i]||v===0)));}
  assert(Math.abs(s.chuva-s.drenado-s.agua.reduce((a,b)=>a+b,0))<1e-6);
 }
}
const p={x:1.7,y:3,yaw:0};for(let i=0;i<20;i++)passoPessoa(p,.1,0);assert(p.x<2);
// Colisão e navegação do modo Passeio.
assert(posicaoLivre(10.5,10.8)&&!posicaoLivre(4,4)&&!posicaoLivre(-1,5));
assert(paradas.length===33&&paradas.every(q=>posicaoLivre(q.x,q.y)));
assert(!corredorLivre({x:7,y:10.8},{x:7,y:19.1}));
let setas=destinos({x:3.4,y:10.8,yaw:0});assert(setas.length===1&&setas[0].q.x===7&&setas[0].q.y===10.8);
assert(destinos({x:3.4,y:10.8,yaw:Math.PI}).length===0);
setas=destinos({x:20,y:10.8,yaw:0});assert(setas.length>0&&setas.every(v=>v.q.x>20));
for(const q of paradas)for(let k=0;k<8;k++){
 const pessoa={x:q.x,y:q.y,yaw:k*Math.PI/4},lista=destinos(pessoa);
 assert(lista.length<=MAX_DESTINOS);
 for(const v of lista)assert(v.dist>ALCANCE_MIN&&v.dist<ALCANCE_MAX&&Math.cos(v.ang-pessoa.yaw)>COS_CAMPO_VISAO&&corredorLivre(pessoa,v.q));
}
return buscarPosicao(b,90,8,'pico',false,()=>true,()=>{}).then(r=>{assert(r.melhor&&!predio[r.melhor.i]&&!b.bueiros.has(r.melhor.i));console.log('Modelo, circulação, navegação, drenagem e busca verificados.');});
`)(assert).catch(e=>{console.error(e);process.exitCode=1;});