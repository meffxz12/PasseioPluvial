// Compara alternativas independentes no horizonte final, sem modificar o bairro do usuário.
function simularFinal(bairro, chuva, litrosSegundo) {
  const s=novo();
  for(let p=0;p<PASSOS;p++) avancar(s,chuva,bairro,litrosSegundo*5);
  return s;
}
function candidatos(bairro, agua, completa) {
  const livres=Array.from({length:total},(_,i)=>i).filter(i=>!predio[i]&&!bairro.bueiros.has(i));
  if(completa)return livres;
  const setores=Array.from({length:8},()=>[]);
  for(const i of livres){
    const coluna=Math.floor((i%COLUNAS)*4/COLUNAS);
    const linha=Math.floor(Math.floor(i/COLUNAS)*2/LINHAS);
    setores[linha*4+coluna].push(i);
  }
  return setores.flatMap(s=>s.sort((i,j)=>agua[j]-agua[i]||i-j).slice(0,2));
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
    if(performance.now()-fatia>55 || k===pontos.length-1){
      progresso(k+1,pontos.length);
      await new Promise(resolve=>setTimeout(resolve,0));
      fatia=performance.now();
    }
  }
  return vigente()?{melhor,base:medidas(base),n:pontos.length}:null;
}
