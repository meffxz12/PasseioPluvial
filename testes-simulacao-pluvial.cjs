const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8');
new Function('assert',ler('cidade')+ler('simulacao-chuva-escoamento')+ler('busca-posicao-bueiro')+ler('passeio')+`
const b=bairroNovo(true),ref=bairroNovo();assert(!predio[BUEIRO_INICIAL]);
assert(alterar(b,'retirar',BUEIRO_INICIAL));assert(alterar(b,'instalar',BUEIRO_INICIAL));
assert(!alterar(b,'instalar',BUEIRO_INICIAL));assert(!alterar(b,'instalar',9+84*9));
for(const taxa of [0,30,90,150]){
 for(const bairro of [b,ref]){
  let s=novo();
  for(let p=0;p<PASSOS;p++){avancar(s,taxa,bairro,40);assert(s.agua.every((v,i)=>v>=0&&(!predio[i]||v===0)));}
  assert(Math.abs(s.chuva-s.drenado-s.agua.reduce((a,b)=>a+b,0))<1e-6);
 }
}
const p={x:7,y:10,yaw:0};for(let i=0;i<20;i++)passoPessoa(p,.1,0);assert(p.x<8);
assert(posicaoLivre(22,21)&&!posicaoLivre(9,9)&&!posicaoLivre(-1,5));
assert(paradas.length>60&&paradas.every(q=>posicaoLivre(q.x,q.y)));
assert(!corredorLivre({x:10,y:3},{x:10,y:21}));
assert(destinos({x:22,y:21,yaw:0}).length>0);
for(const v of veiculos){assert(v.x>=0&&v.x+v.w<=84&&v.y>=0&&v.y+v.l<=60);assert(!QUADRAS_Y.some(([a,b])=>v.y<b&&v.y+v.l>a));}
for(const q of paradas)for(let k=0;k<8;k++){
 const pessoa={x:q.x,y:q.y,yaw:k*Math.PI/4},lista=destinos(pessoa);
 assert(lista.length<=MAX_DESTINOS);
 for(const v of lista)assert(v.dist>ALCANCE_MIN&&v.dist<ALCANCE_MAX&&Math.cos(v.ang-pessoa.yaw)>COS_CAMPO_VISAO&&corredorLivre(pessoa,v.q));
}
return buscarPosicao(b,90,8,'pico',false,()=>true,()=>{}).then(r=>{assert(r.melhor&&!predio[r.melhor.i]&&!b.bueiros.has(r.melhor.i));console.log('Modelo, circulação, navegação, drenagem e busca verificados.');});
`)(assert).catch(e=>{console.error(e);process.exitCode=1;});