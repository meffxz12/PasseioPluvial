// Cada célula recebe e envia uma lâmina de água em milímetros por passo.
const COLUNAS = 84, LINHAS = 60, LIMIAR = 10;
let PASSOS = 180;
const PASSO_SEGUNDOS = 5;      
const FLUXO_MAXIMO = 0.16;    
const BUEIRO_INICIAL = 3037;    
const PINCEL_RAIO = 2;         
const PINCEL_MM = 20;         
const RELEVO_LIMITE_MM = 100;  
const total = COLUNAS * LINHAS;
const cota = new Float64Array(total);
const predio = new Uint8Array(total);
const vizinhos = [];
// Altura original do terreno (mm): cresce com a distância ao ponto baixo (60, 39) e ondula em x.
const alturaOriginal = (x, y) => 2.8 * Math.hypot(x - 60, y - 39) + 5 * Math.sin(x / 8);
for (let i = 0; i < total; i++) {
  const x = i % COLUNAS, y = Math.floor(i / COLUNAS);
  predio[i] = lotes.some(([a,b,w,l])=>x+0.5>=a && x+0.5<a+w && y+0.5>=b && y+0.5<b+l);
  cota[i] = alturaOriginal(x, y);
}
for (let i = 0; i < total; i++) {
  const x = i % COLUNAS;
  vizinhos[i] = [x > 0 ? i-1 : -1, x < COLUNAS-1 ? i+1 : -1, i-COLUNAS, i+COLUNAS]
    .filter(j => j >= 0 && j < total && !predio[j]);
}
// Células de sarjeta: faixa de asfalto imediatamente vizinha à quadra.
const quadra = (x,y) => QUADRAS_X.some(([a,b])=>x>=a&&x<b) && QUADRAS_Y.some(([a,b])=>y>=a&&y<b);
const sarjeta = new Int8Array(total); // 1: longitudinal X; 2: longitudinal Y
const pontosSarjeta=[];
for(let i=0;i<total;i++) {
 const x=i%COLUNAS,y=Math.floor(i/COLUNAS),X=x+.5,Y=y+.5;
 if(quadra(X,Y)||predio[i]||veiculos.some(v=>X>=v.x-.5&&X<=v.x+v.w+.5&&Y>=v.y-.5&&Y<=v.y+v.l+.5))continue;
 if(quadra(X,Y-1)||quadra(X,Y+1)) sarjeta[i]=1;
 else if(quadra(X-1,Y)||quadra(X+1,Y)) sarjeta[i]=2;
 if(sarjeta[i])pontosSarjeta.push(i);
}
const TIPOS_BUEIRO=[{q:10,w:.4,h:.4},{q:30,w:.6,h:.6},{q:60,w:1,h:.6},{q:120,w:2,h:.6}];
const tipoBueiro=q=>TIPOS_BUEIRO.find(t=>q<=t.q)||TIPOS_BUEIRO[3];
function dadosBueiro(b,i,q=30){return b.config?.get(i)||{q,ob:0};}
function segundoBueiro(i){const d=sarjeta[i]===1?1:COLUNAS;const j=i+d;return sarjeta[j]===sarjeta[i] && (d!==1||Math.floor(j/COLUNAS)===Math.floor(i/COLUNAS))?j:null;}
function ocupadoBueiro(b,i,ignorar=-1){return [...b.bueiros].some(j=>j!==ignorar&&(j===i||(dadosBueiro(b,j).q>60&&segundoBueiro(j)===i)));}
function podeInstalar(b,i,q,ignorar=-1){if(!Number.isInteger(i)||i<0||i>=total||!sarjeta[i]||ocupadoBueiro(b,i,ignorar))return false;const j=segundoBueiro(i);return q<=60||(j!==null&&!ocupadoBueiro(b,j,ignorar));}
function configurarBueiro(b,i,q,ob=0){if(!Number.isFinite(q)||q<1||q>120||!Number.isFinite(ob)||!podeInstalar(b,i,q,i))return false;b.bueiros.add(i);(b.config??=new Map()).set(i,{q,ob:Math.max(0,Math.min(100,ob))});return true;}
function aproximarSarjeta(b,i,q){let melhor=null,d=Infinity;for(const j of pontosSarjeta){const dist=Math.hypot(j%COLUNAS-i%COLUNAS,Math.floor(j/COLUNAS)-Math.floor(i/COLUNAS));if(dist<d&&podeInstalar(b,j,q)){melhor=j;d=dist;}}return d<=4?melhor:null;}
function grelhas(b){const m=new Uint8Array(total);for(const i of b.bueiros){const q=dadosBueiro(b,i).q,t=TIPOS_BUEIRO.indexOf(tipoBueiro(q))+1;const cod=(sarjeta[i]===2?4:0)+Math.min(t,3);m[i]=cod;if(q>60&&segundoBueiro(i)!==null)m[segundoBueiro(i)]=cod;}return m;}
// Telhados escoam para a célula livre mais próxima (hipótese didática).
const destinoChuva=new Int32Array(total).fill(-1),fila=[];
for(let i=0;i<total;i++)if(!predio[i]){destinoChuva[i]=i;fila.push(i);}
for(let k=0;k<fila.length;k++){const i=fila[k],x=i%COLUNAS;for(const j of [x?i-1:-1,x<COLUNAS-1?i+1:-1,i-COLUNAS,i+COLUNAS])if(j>=0&&j<total&&destinoChuva[j]<0){destinoChuva[j]=destinoChuva[i];fila.push(j);}}
const coefChuva=new Float64Array(total);
for(let i=0;i<total;i++)coefChuva[destinoChuva[i]]+=predio[i]?.95:quadra(i%COLUNAS+.5,Math.floor(i/COLUNAS)+.5)?.65:.9;
const areaEfetiva=coefChuva.reduce((a,b)=>a+b,0);
function novo() {
  return {agua:new Float64Array(total), saldo:new Float64Array(total), chuva:0, drenado:0, passo:0, perdas:0, picoEvento:0, areaEvento:0};
}
function avancar(s, intensidade, bairro, capacidade, limitePassos=PASSOS) {
  if (s.passo >= limitePassos) return;
  const entrada = intensidade * PASSO_SEGUNDOS / 3600; 
  s.saldo.fill(0);
  for (let i = 0; i < total; i++) {
    if (predio[i]) continue;
    s.agua[i] += entrada * coefChuva[i];
  }
  s.chuva += entrada * areaEfetiva;
  s.perdas += entrada * (total-areaEfetiva);
  for (let i = 0; i < total; i++) {
    if (!s.agua[i]) continue;
    const nivel = bairro.altura[i] + s.agua[i];
    let soma = 0;
    for (const j of vizinhos[i]) soma += Math.max(0, nivel - bairro.altura[j] - s.agua[j]);
    if (!soma) continue;
    const escala = Math.min(FLUXO_MAXIMO, s.agua[i] / soma);
    for (const j of vizinhos[i]) {
      const fluxo = escala * Math.max(0, nivel - bairro.altura[j] - s.agua[j]);
      s.saldo[i] -= fluxo;
      s.saldo[j] += fluxo;
    }
  }
  for (let i = 0; i < total; i++) s.agua[i] = Math.max(0, s.agua[i] + s.saldo[i]);
  // Vazão nominal limitada pela lâmina disponível, obstrução e capacidade da rede.
  const captacoes=[]; let demanda=0;
  for(const i of bairro.bueiros){
    const d=dadosBueiro(bairro,i,capacidade/PASSO_SEGUNDOS),j=d.q>60?segundoBueiro(i):null;
    for(const k of j===null?[i]:[i,j]){
      const q=d.q*(1-d.ob/100)*PASSO_SEGUNDOS/(j===null?1:2);
      const saida=Math.min(s.agua[k],q*Math.min(1,Math.sqrt(s.agua[k]/50)));
      captacoes.push([k,saida]);demanda+=saida;
    }
  }
  const fator=demanda?Math.min(1,(bairro.rede??Infinity)*PASSO_SEGUNDOS/demanda):1;
  for(const [i,v] of captacoes){const saida=v*fator;s.agua[i]-=saida;s.drenado+=saida;}
  let pico=0,area=0;for(const h of s.agua){pico=Math.max(pico,h);if(h>=LIMIAR)area++;}
  s.picoEvento=Math.max(s.picoEvento,pico);s.areaEvento=Math.max(s.areaEvento,area);
  s.passo++;
}
function medidas(s) {
  return {alagadas:s.agua.reduce((n,h) => n + (h >= LIMIAR),0), pico:Math.max(...s.agua)};
}

function bairroNovo(comBueiro=false) {
  return {altura:Float64Array.from(cota), bueiros:new Set(comBueiro ? [BUEIRO_INICIAL] : []), config:new Map(comBueiro?[[BUEIRO_INICIAL,{q:30,ob:0}]]:[]), rede:Infinity};
}
// Instala ou retira um bueiro. Devolve false se nada mudou.
function alterarBueiro(bairro, ferramenta, i) {
  if (ferramenta === 'instalar') {
    if (bairro.bueiros.has(i)) return false;
    return configurarBueiro(bairro,i,30);
  }
  bairro.config?.delete(i);
  return bairro.bueiros.delete(i);
}
// Eleva ou baixa o terreno ao redor da célula i. Devolve false se nada mudou.
function pintarRelevo(bairro, ferramenta, i) {
  // Pincel suave: o centro muda até PINCEL_MM por clique e o efeito some a PINCEL_RAIO células.
  let mudou=false;
  for(let j=0;j<total;j++) {
    const d=Math.hypot(i%COLUNAS-j%COLUNAS,Math.floor(i/COLUNAS)-Math.floor(j/COLUNAS));
    if (d>=PINCEL_RAIO || predio[j]) continue;
    const h=bairro.altura[j];
    bairro.altura[j]=Math.max(cota[j]-RELEVO_LIMITE_MM,Math.min(cota[j]+RELEVO_LIMITE_MM,h+(ferramenta==='elevar'?1:-1)*PINCEL_MM*(1-d/PINCEL_RAIO)));
    mudou ||= h!==bairro.altura[j];
  }
  return mudou;
}
// Aplica uma ferramenta ('instalar', 'retirar', 'elevar' ou 'baixar') na célula i.
function alterar(bairro, ferramenta, i) {
  if (i<0 || i>=total || predio[i]) return false;
  if (ferramenta === 'instalar' || ferramenta === 'retirar') return alterarBueiro(bairro, ferramenta, i);
  if (ferramenta === 'elevar' || ferramenta === 'baixar') return pintarRelevo(bairro, ferramenta, i);
  return false;
}