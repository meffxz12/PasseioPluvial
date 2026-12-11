const fs=require('node:fs'),assert=require('node:assert/strict');
const fonte=['cidade','simulacao-chuva-escoamento','busca-posicao-bueiro'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
new Function('assert',fonte+`
return (async()=>{
const base=bairroNovo();const i=pontosSarjeta.find(i=>segundoBueiro(i)!==null);
assert(configurarBueiro(base,i,120,0));assert.equal(base.bueiros.size,1);assert(grelhas(base)[i]);assert(grelhas(base)[segundoBueiro(i)]);assert(!podeInstalar(base,segundoBueiro(i),30));
assert(configurarBueiro(base,i,10,100));assert.equal(grelhas(base)[segundoBueiro(i)],0);
PASSOS=60;let s=simularFinal(base,120,30);assert.equal(s.drenado,0);assert(Math.abs(s.chuva+s.perdas-10*total)<1e-6);assert(Math.abs(s.chuva-s.agua.reduce((a,b)=>a+b,0))<1e-6);
assert(configurarBueiro(base,i,30,0));base.rede=0;s=simularFinal(base,120,30);assert.equal(s.drenado,0);base.rede=2;s=simularFinal(base,120,30);assert(s.drenado>0&&s.drenado<=600+1e-6);
for(let p=0;p<60;p++)avancar(s,0,base,150,120);assert.equal(s.passo,120);assert(Math.abs(s.chuva-s.drenado-s.agua.reduce((a,b)=>a+b,0))<1e-6);
const r=await planejarDrenagem(bairroNovo(),120,30,0,'quantidade',()=>true,()=>{});assert(r&&r.bairro.bueiros.size>0);assert(r.s.picoEvento<=r.inicial.picoEvento+1e-8);assert([...r.bairro.bueiros].every(i=>sarjeta[i]));console.log('Planejamento, sarjetas, tamanho duplo, obstrução, rede e balanço hídrico verificados.');
})();`)(assert).catch(e=>{console.error(e);process.exitCode=1;});
