const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8');
new Function('assert',ler('cidade')+ler('simulacao-chuva-escoamento')+ler('busca-posicao-bueiro')+`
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
return buscarPosicao(b,90,8,'pico',false,()=>true,()=>{}).then(r=>{assert(r.melhor&&!predio[r.melhor.i]&&!b.bueiros.has(r.melhor.i));console.log('Modelo, circulação, drenagem e busca verificados.');});
`)(assert).catch(e=>{console.error(e);process.exitCode=1;});
