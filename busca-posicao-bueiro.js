// Parâmetros da busca. A busca rápida divide o mapa em 4x2 setores e testa os 2 pontos mais
// alagados de cada um (16 candidatos); a completa testa todas as células livres.
const SETORES_COLUNAS=4, SETORES_LINHAS=2, CANDIDATOS_POR_SETOR=2;
const FATIA_MS=55; 

function simularFinal(bairro, chuva, litrosSegundo) {
  const s=novo();
  for(let p=0;p<PASSOS;p++) avancar(s,chuva,bairro,litrosSegundo*PASSO_SEGUNDOS);
  return s;
}

function candidatos(bairro, agua, completa) {
  const livres=pontosSarjeta.filter(i=>podeInstalar(bairro,i,Math.min(60,30)));
  if(completa)return livres;
  const setores=Array.from({length:SETORES_COLUNAS*SETORES_LINHAS},()=>[]);
  for(const i of livres){
    const coluna=Math.floor((i%COLUNAS)*SETORES_COLUNAS/COLUNAS);
    const linha=Math.floor(Math.floor(i/COLUNAS)*SETORES_LINHAS/LINHAS);
    setores[linha*SETORES_COLUNAS+coluna].push(i);
  }
  return setores.flatMap(s=>s.sort((i,j)=>agua[j]-agua[i]||i-j).slice(0,CANDIDATOS_POR_SETOR));
}

async function buscarPosicao(bairro,chuva,capacidade,objetivo,completa,vigente,progresso) {
  const base=simularFinal(bairro,chuva,capacidade);
  const pontos=candidatos(bairro,base.agua,completa);
  const outro=objetivo==='pico'?'alagadas':'pico';
  let melhor=null, fatia=performance.now();
  for(let k=0;k<pontos.length;k++){
    if(!vigente())return null;
    const i=pontos[k], bueiros=new Set(bairro.bueiros);
    bueiros.add(i);
    const m=medidas(simularFinal({altura:bairro.altura,bueiros,config:bairro.config,rede:bairro.rede},chuva,capacidade));
    if(!melhor || m[objetivo]<melhor.m[objetivo] ||
      (m[objetivo]===melhor.m[objetivo] && m[outro]<melhor.m[outro])) melhor={i,m};
    if(performance.now()-fatia>FATIA_MS || k===pontos.length-1){
      progresso(k+1,pontos.length);
      await new Promise(resolve=>setTimeout(resolve,0));
      fatia=performance.now();
    }
  }
  return vigente()?{melhor,base:medidas(base),n:pontos.length}:null;
}
// Planejamento heurístico: ensaia distribuições crescentes em sarjetas, sem prometer ótimo global.
async function planejarDrenagem(base, chuva, q, limite, objetivo, vigente, progresso, fim=PASSOS){
 const copiar=b=>({altura:b.altura.slice(),bueiros:new Set(b.bueiros),config:new Map(b.config||[]),rede:b.rede});
 const passosChuva=PASSOS;
 const sim=async b=>{const s=novo();let t=performance.now();for(let p=0;p<fim;p++){avancar(s,p<passosChuva?chuva:0,b,q*PASSO_SEGUNDOS,fim);if(performance.now()-t>45){await new Promise(r=>setTimeout(r,0));if(!vigente())return null;t=performance.now();}}return s;};
 let b=copiar(base),s=await sim(b);if(!s)return null;
 const inicial=s, vazao=chuva*areaEfetiva/3600;
 const capacidade=b=>[...b.bueiros].reduce((a,i)=>{const d=dadosBueiro(b,i,q);return a+d.q*(1-d.ob/100);},0);
 if(objetivo==='avaliar')return {bairro:b,s,inicial,vazao,capacidade:capacidade(b),ensaios:1};
 let melhor={bairro:copiar(b),s},ensaios=1;
 const score=s=>objetivo==='minimizar'?s.picoEvento+s.areaEvento*.01:Math.max(0,s.picoEvento-limite)*100+s.areaEvento*.01;
 for(let rodada=0;rodada<7&&(objetivo==='minimizar'||s.picoEvento>limite);rodada++){
  if(!vigente())return null;
  const novos=Math.min(32, Math.max(1,rodada===0?Math.ceil(Math.max(0,vazao-capacidade(b))/q):Math.ceil(b.bueiros.size*.5)));
  for(let k=0;k<novos;k++){
   let melhorI=null,nota=-Infinity;
   for(const i of pontosSarjeta){if(!podeInstalar(b,i,q))continue;const x=i%COLUNAS,y=Math.floor(i/COLUNAS);let dist=20;for(const j of b.bueiros)dist=Math.min(dist,Math.hypot(x-j%COLUNAS,y-Math.floor(j/COLUNAS)));const n=s.agua[i]+Math.min(dist,15)*3-b.altura[i]*.1;if(n>nota){nota=n;melhorI=i;}}
   if(melhorI===null)break;configurarBueiro(b,melhorI,q,0);
  }
  progresso(rodada+1,b.bueiros.size);s=await sim(b);if(!s)return null;ensaios++;
  if(score(s)<score(melhor.s))melhor={bairro:copiar(b),s};
  if(objetivo!=='minimizar'&&s.picoEvento<=limite){melhor={bairro:copiar(b),s};break;}
 }
 // Para quantidade, tenta remover entradas novas em blocos, mantendo o limite.
 if(objetivo==='quantidade'&&melhor.s.picoEvento<=limite){
  for(let r=0;r<3;r++){const tentativa=copiar(melhor.bairro),novos=[...tentativa.bueiros].filter(i=>!base.bueiros.has(i));if(!novos.length)break;for(const i of novos.slice(-Math.max(1,Math.floor(novos.length/4)))){tentativa.bueiros.delete(i);tentativa.config.delete(i);}const teste=await sim(tentativa);if(!teste)return null;ensaios++;if(teste.picoEvento<=limite)melhor={bairro:tentativa,s:teste};else break;}
 }
 return {...melhor,inicial,vazao,capacidade:capacidade(melhor.bairro),ensaios};
}
