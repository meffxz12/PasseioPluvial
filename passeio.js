// Navegação do modo Passeio. Depende de `passoPessoa`, definida em cidade.js.

// Pontos navegáveis sobre as duas ruas e suas três travessas (coordenadas em metros).
const RUAS_HORIZONTAIS=[10.8,19.1];                          // valores de y
const PARADAS_X=[3.4,7,10.5,15,20,25,30.2,35,39.4];          // pontos ao longo de cada rua
const TRAVESSAS_VERTICAIS=[10.5,20,30.2];                    // valores de x
const PARADAS_Y=[3,6.6,14.9,23.1,26.4];                      // pontos ao longo de cada travessa
const paradas=[
 ...RUAS_HORIZONTAIS.flatMap(y=>PARADAS_X.map(x=>({x,y}))),
 ...TRAVESSAS_VERTICAIS.flatMap(x=>PARADAS_Y.map(y=>({x,y})))];

// Parâmetros das setas de destino.
const ALCANCE_MIN=1.15;        // ignora paradas muito próximas (m)
const ALCANCE_MAX=8.2;         // ignora paradas muito distantes (m)
const COS_CAMPO_VISAO=.35;     // só paradas à frente: cerca de 70° para cada lado do olhar
const COS_MESMA_DIRECAO=.91;   // duas paradas a menos de ~24° uma da outra contam como a mesma seta
const MAX_DESTINOS=3;          // quantidade máxima de setas mostradas
const PASSO_CORREDOR=.16;      // distância entre as amostras ao testar um trajeto (m)
const TOLERANCIA_CHEGADA=.025; // erro aceito ao chegar ao fim do trajeto (m)

// Verdadeiro se dá para andar em linha reta de p até q sem esbarrar em prédios ou veículos.
function corredorLivre(p,q){
 const dx=q.x-p.x,dy=q.y-p.y,dist=Math.hypot(dx,dy),passos=Math.ceil(dist/PASSO_CORREDOR);
 const amostra={x:p.x,y:p.y,yaw:Math.atan2(dy,dx)};
 for(let j=0;j<passos;j++)passoPessoa(amostra,dist/passos,0);
 return Math.hypot(amostra.x-q.x,amostra.y-q.y)<TOLERANCIA_CHEGADA;
}

// Escolhe até MAX_DESTINOS paradas à frente de `p`, das mais próximas para as mais distantes,
// descartando as que apontam na mesma direção de uma já escolhida ou cujo trajeto está bloqueado.
// Retorna objetos {q: parada, dist: distância, ang: ângulo até a parada}.
function destinos(p){
 const adiante=paradas
  .map(q=>({q,dist:Math.hypot(q.x-p.x,q.y-p.y),ang:Math.atan2(q.y-p.y,q.x-p.x)}))
  .filter(v=>v.dist>ALCANCE_MIN&&v.dist<ALCANCE_MAX&&Math.cos(v.ang-p.yaw)>COS_CAMPO_VISAO)
  .sort((a,b)=>a.dist-b.dist);
 const escolhas=[];
 for(const v of adiante){
  if(escolhas.some(k=>Math.cos(k.ang-v.ang)>COS_MESMA_DIRECAO)||!corredorLivre(p,v.q))continue;
  escolhas.push(v);
  if(escolhas.length===MAX_DESTINOS)break;
 }
 return escolhas;
}