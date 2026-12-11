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
  const livres=Array.from({length:total},(_,i)=>i).filter(i=>!predio[i]&&!bairro.bueiros.has(i));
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
    const m=medidas(simularFinal({altura:bairro.altura,bueiros},chuva,capacidade));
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