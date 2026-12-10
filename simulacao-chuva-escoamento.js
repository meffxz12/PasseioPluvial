// Cada célula recebe e envia uma lâmina de água em milímetros por passo.
const COLUNAS = 42, LINHAS = 30, PASSOS = 180, LIMIAR = 10;
const total = COLUNAS * LINHAS;
const cota = new Float64Array(total);
const predio = new Uint8Array(total);
const vizinhos = [];
for (let i = 0; i < total; i++) {
  const x = i % COLUNAS, y = Math.floor(i / COLUNAS);
  predio[i] = lotes.some(([a,b,w,l])=>x>=a && x<a+w && y>=b && y<b+l);
  cota[i] = 2.8 * Math.hypot(x - 30, y - 23) + 5 * Math.sin(x / 8);
}
for (let i = 0; i < total; i++) {
  const x = i % COLUNAS;
  vizinhos[i] = [x > 0 ? i-1 : -1, x < COLUNAS-1 ? i+1 : -1, i-COLUNAS, i+COLUNAS]
    .filter(j => j >= 0 && j < total && !predio[j]);
}
function novo() {
  return {agua:new Float64Array(total), saldo:new Float64Array(total), chuva:0, drenado:0, passo:0};
}
function avancar(s, intensidade, bairro, capacidade) {
  if (s.passo >= PASSOS) return;
  const entrada = intensidade * 5 / 3600; // 5 segundos simulados por passo
  s.saldo.fill(0);
  for (let i = 0; i < total; i++) {
    if (predio[i]) continue;
    s.agua[i] += entrada;
    s.chuva += entrada;
  }
  for (let i = 0; i < total; i++) {
    if (!s.agua[i]) continue;
    const nivel = bairro.altura[i] + s.agua[i];
    let soma = 0;
    for (const j of vizinhos[i]) soma += Math.max(0, nivel - bairro.altura[j] - s.agua[j]);
    if (!soma) continue;
    const escala = Math.min(0.16, s.agua[i] / soma);
    for (const j of vizinhos[i]) {
      const fluxo = escala * Math.max(0, nivel - bairro.altura[j] - s.agua[j]);
      s.saldo[i] -= fluxo;
      s.saldo[j] += fluxo;
    }
  }
  for (let i = 0; i < total; i++) s.agua[i] = Math.max(0, s.agua[i] + s.saldo[i]);
  for (const bueiro of bairro.bueiros) {
    const saida = Math.min(s.agua[bueiro], capacidade);
    s.agua[bueiro] -= saida;
    s.drenado += saida;
  }
  s.passo++;
}
function medidas(s) {
  return {alagadas:s.agua.reduce((n,h) => n + (h >= LIMIAR),0), pico:Math.max(...s.agua)};
}

function bairroNovo(comBueiro=false) {
  return {altura:Float64Array.from(cota), bueiros:new Set(comBueiro ? [996] : [])};
}
function alterar(bairro, ferramenta, i) {
  if (i<0 || i>=total || predio[i]) return false;
  if (ferramenta === 'instalar') {
    if (bairro.bueiros.has(i)) return false;
    bairro.bueiros.add(i);
    return true;
  }
  if (ferramenta === 'retirar') return bairro.bueiros.delete(i);
  if (!['elevar','baixar'].includes(ferramenta)) return false;
  // Pincel suave com raio de duas células. O centro muda até 20 mm por clique.
  let mudou=false;
  for(let j=0;j<total;j++) {
    const d=Math.hypot(i%COLUNAS-j%COLUNAS,Math.floor(i/COLUNAS)-Math.floor(j/COLUNAS));
    if (d>=2 || predio[j]) continue;
    const h=bairro.altura[j];
    bairro.altura[j]=Math.max(cota[j]-100,Math.min(cota[j]+100,h+(ferramenta==='elevar'?1:-1)*20*(1-d/2)));
    mudou ||= h!==bairro.altura[j];
  }
  return mudou;
}
