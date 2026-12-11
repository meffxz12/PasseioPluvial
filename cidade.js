// Planta arquitetônica em metros. Lote [x,y,largura,comprimento,altura,fachada,teto verde].
// Ajustada para abrir mais respiro entre edifícios, calçadas e vias sem alterar a malha 42x30 do simulador.
// Bairro de 84 x 60 m; ruas de 6 m e calçadas com recuo de 1,5 m.
const QUADRAS_X=[[6,19],[25,39],[45,59],[65,78]];
const QUADRAS_Y=[[6,18],[24,36],[42,54]];
const lotes=[
 [8,8,9,8,9,'e7dece',0],[27,8,10,8,3.3,'ded1ac',0],[47,8,10,8,12,'d17355',0],[67,8,9,8,9,'f0e8d7',0],
 [8,26,9,8,6,'d67758',0],[27,26,10,8,3.3,'c9c8af',0],[47,26,10,8,9,'d6d5bf',0],[67,26,9,8,3.3,'d8c9ac',0],
 [8,44,9,8,6,'ded9c9',0],[27,44,10,8,9,'eae2d5',0],[47,44,10,8,6,'eddfc9',0],[67,44,9,8,12,'e7e3d0',0]];
const verts=[],veiculos=[];
let seed=173;function sorte(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(x=>x/(Math.hypot(...a)||1));
function face(p,c,mat=0){
 const n=unit(cruz(p[1].map((v,i)=>v-p[0][i]),p[2].map((v,i)=>v-p[0][i]))),rgb=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)/255);
 for(let j=1;j<p.length-1;j++)for(const v of [p[0],p[j],p[j+1]])verts.push(...v,...n,...rgb,mat);
}
function box(x,y,z,w,l,h,c,m=0){
 const a=[[x,y,z],[x+w,y,z],[x+w,y+l,z],[x,y+l,z]],b=a.map(([x,y])=>[x,y,z+h]);
 for(let i=0;i<4;i++){const j=(i+1)%4;face([a[i],a[j],b[j],b[i]],c,m);}face(b,c,m);
}
function prismatoide(x,y,z,w,l,h,topW,topL,c,m=0){
 const dx=(w-topW)/2,dy=(l-topL)/2;
 const a=[[x,y,z],[x+w,y,z],[x+w,y+l,z],[x,y+l,z]];
 const b=[[x+dx,y+dy,z+h],[x+w-dx,y+dy,z+h],[x+w-dx,y+l-dy,z+h],[x+dx,y+l-dy,z+h]];
 for(let i=0;i<4;i++){const j=(i+1)%4;face([a[i],a[j],b[j],b[i]],c,m);}face(b,c,m);
}
function cilindro(x,y,z,r,h,c,seg=14){
 for(let i=0;i<seg;i++){
  const a=i*Math.PI*2/seg,b=(i+1)*Math.PI*2/seg;
  const p0=[x+r*Math.cos(a),y+r*Math.sin(a),z];
  const p1=[x+r*Math.cos(b),y+r*Math.sin(b),z];
  const q0=[p0[0],p0[1],z+h],q1=[p1[0],p1[1],z+h];
  face([p0,p1,q1,q0],c);
  face([[x,y,z],p1,p0],c);
  face([[x,y,z+h],q0,q1],c);
 }
}
function copa(x,y,z,r){
 const pt=(a,b)=>[x+r*Math.cos(a)*Math.cos(b),y+r*Math.cos(a)*Math.sin(b),z+r*.85*Math.sin(a)];
 for(let j=0;j<4;j++)for(let k=0;k<7;k++){
  const a=-Math.PI/2+j*Math.PI/4,b=k*Math.PI*2/7,A=a+Math.PI/4,B=b+Math.PI*2/7;
  let q=[pt(a,b),pt(a,B),pt(A,B),pt(A,b)];if(!j)q.shift();if(j===3)q.pop();face(q,['829951','758b4a','8c9f5b'][Math.floor(sorte()*3)],3);
 }
}
function arvore(x,y,z,h){
 cilindro(x,y,z,.075,h*.74,'816d54',10);
 for(let j=0;j<5;j++)copa(x+(j?Math.cos(j*2.4)*h*.11:0),y+(j?Math.sin(j*2.4)*h*.11:0),z+h*(j?.73:.90),h*.29);
}
const TETOS_VERDES_ATIVOS=false;
const LOTE_SEM_RECUO=6;

function janelaFrente(x,y,z,w,h,frente,sentido){
 const profundidade=0.04,moldura='d8d2c7',vidro='516171';
 if(frente){
  const yy=y+(sentido>0?profundidade:-profundidade);
  box(x-.05,yy-(sentido>0?0:0.025),z-.05,w+.1,.025,h+.1,moldura);
  box(x,yy,z,w,.02,h,vidro,4);
  box(x,y+(sentido>0?profundidade+0.005:-0.025),z+h*.52,w,.012,.02,'e7decb');
 }else{
  const xx=x+(sentido>0?profundidade:-profundidade);
  box(xx-(sentido>0?0:-0.025),y-.05,z-.05,.025,w,h+.1,moldura);
  box(xx,y,z,.02,w,h,vidro,4);
  box(x+(sentido>0?profundidade+0.005:-0.025),y,z+h*.52,.012,w,.02,'e7decb');
 }
}

function portaFrente(x,y,z,w,h,frente,sentido){
 const cor='8c745b',moldura='b8a58e';
 if(frente){
  const yy=y+(sentido>0?0.045:-0.085);
  box(x-.04,yy,z-.02,w+.08,.04,h+.08,moldura);
  box(x,yy+(sentido>0?0.002:0),z,w,.028,h,cor);
  box(x+w*.74,yy+(sentido>0?0.004:0),z+h*.52,.045,.02,.045,'d3c39d');
 }else{
  const xx=x+(sentido>0?0.045:-0.085);
  box(xx,y-.04,z-.02,.04,w,h+.08,moldura);
  box(xx+(sentido>0?0.002:0),y,z,.028,w,h,cor);
  box(xx+(sentido>0?0.004:0),y+w*.74,z+h*.52,.02,.045,.045,'d3c39d');
 }
}

function edificio([x,y,w,l,h,cor,tetoVerde],id){
 const verde=TETOS_VERDES_ATIVOS&&!!tetoVerde;
 const z=.15,recuo=id===LOTE_SEM_RECUO?0.12:.3;
 box(x-.32,y-recuo,.005,w+.64,l+.36+recuo,.14,'c6bdad',2);
 box(x,y,z,w,l,h,cor,1);
 // friso térreo e pilastras para dar leitura mais realista
 box(x-.03,y-.03,z,w+.06,l+.06,.14,'d7cfbf');
 const andares=Math.max(1,Math.round(h/3.0));
 const peDireito=h/andares;
 for(let k=0;k<4;k++){
  const frente=k<2,s=k%2?1:-1,len=frente?w:l,n=Math.max(2,Math.round(len/2.15));
  for(let a=1;a<andares;a++){
   const al=a*peDireito+.18;
   if(frente) box(x,y+(s>0?l:-0.03),z+al-.06,w,.03,.09,'e6ddcd');
   else box(x+(s>0?w:-0.03),y,z+al-.06,.03,l,.09,'e6ddcd');
   for(let j=0;j<n;j++){
    const W=Math.min(1.35,len/n*(frente&&id%4===1?.9:.68));
    const u=(j+.5)*len/n-W/2;
    const alJan=al+.55;
    if(frente) janelaFrente(x+u,y+(s>0?l:0),z+alJan,W,Math.min(1.35,peDireito*.48),true,s);
    else janelaFrente(x+(s>0?w:0),y+u,z+alJan,W,Math.min(1.35,peDireito*.48),false,s);
   }
  }
  // térreo com portas e vitrines simples
  for(let j=0;j<n;j++){
   const W=Math.min(1.55,len/n-.30),u=j*len/n+(len/n-W)/2;
   if((j===0 || (n>3 && j===n-1)) && k===1){
    if(frente) portaFrente(x+u,y+l,z+.15,Math.min(.92,W),2.12,true,s);
    else portaFrente(x+w,y+u,z+.15,Math.min(.92,W),2.12,false,s);
   }else if(frente) janelaFrente(x+u,y+(s>0?l:0),z+.32,W,1.74,true,s);
   else janelaFrente(x+(s>0?w:0),y+u,z+.32,W,1.74,false,s);
  }
  // marquises discretas em alguns edifícios
  if(k===1 && [0,4,8,9,10].includes(id)){
   const count=id%4===0?Math.max(4,Math.round(len/.42)):1,Y=y+(s>0?l:0),v=Y+s*.85;
   for(let j=0;j<count;j++){
    const X=x+.1+j*(len-.2)/count,W=(len-.2)/count;
    const c=count>1&&j%2?'f4e4c6':['bc5b42','69796f','ddad75'][id%3];
    face([[X,Y,z+2.15],[X+W,Y,z+2.15],[X+W,v,z+1.84],[X,v,z+1.84]],c);
    box(X,v-.016,z+1.73,W,.032,.12,c);
   }
  }
 }
 const top=z+h;
 box(x-.05,y-.05,top,w+.1,l+.1,.12,'efe5d2');
 box(x+.14,y+.14,top+.12,w-.28,l-.28,.09,verde?'99a969':'c2b7a9',verde?3:2);
 for(const [a,b,W,L] of [[x,y,w,.1],[x,y+l-.1,w,.1],[x,y,.1,l],[x+w-.1,y,.1,l]])box(a,b,top+.12,W,L,.18,'efe5d2');
 box(x+w*.67,y+l*.58,top+.22,1.02,.78,.44,'aaa298');
 for(let j=0;j<5;j++)box(x+w*.69+j*.14,y+l*.6,top+.63,.06,.52,.012,'77736c');
 if(verde){
  for(let j=0;j<2;j++)arvore(x+.9+sorte()*(w-1.8),y+.9+sorte()*(l-1.8),top+.20,.52+sorte()*.78);
  for(let j=0;j<5;j++){let d=.12+sorte()*.86;box(x+.4+sorte()*(w-.8),y+l+.012,top-d,.08+sorte()*.14,.025,d+.16,'829551',3);}
 }else{
  for(let j=0;j<2;j++)box(x+.64+j*1.04,y+.76,top+.22,.82,1.10,.10,'526d78',4);
  box(x+w*.81,y+.58,top+.2,.045,.045,1.05,'837e79');
 }
}

// Casas térreas com telhado de duas águas, varanda frontal e esquadrias mais legíveis.
function casa([x,y,w,l,h,cor]){
 box(x-.28,y-.28,.01,w+.56,l+.74,.12,'c7beab',2);
 box(x,y,.14,w,l,h,cor,1);
 const z=h+.14,meio=x+w/2;
 for(const Y of [y,y+l])face([[x,Y,z],[x+w,Y,z],[meio,Y,z+.92]],cor,1);
 face([[x-.18,y-.24,z-.04],[meio,y-.24,z+.94],[meio,y+l+.26,z+.94],[x-.18,y+l+.26,z-.04]],'ac745b');
 face([[meio,y-.24,z+.94],[x+w+.18,y-.24,z-.04],[x+w+.18,y+l+.26,z-.04],[meio,y+l+.26,z+.94]],'bd856a');
 // varanda frontal
 box(x+.08,y+l-.26,.14,w-.16,.32,.12,'ddd1b8');
 for(const X of [x+.22,x+w-.28]) box(X,y+l-.22,.14,.08,.08,2.16,'8b7966');
 box(x+.12,y+l+.02,2.18,w-.24,.06,.08,'e6d6b8');
 // portas e janelas
 portaFrente(x+w*.63,y+l,.14,.82,2.10,true,1);
 janelaFrente(x+.34,y+l,.90,Math.max(.92,w*.28),.88,true,1);
 janelaFrente(x+.36,y-.02,.92,Math.max(.86,w*.26),.82,true,-1);
 // soleiras e peitoril lateral simples
 box(x+.28,y+l+.012,.82,1.18,.03,.05,'d6cbb8');
 box(x+.3,y-.062,.82,1.08,.03,.05,'d6cbb8');
}

const LOTES_CASA=[1,5,7];
const AJUSTES_LOTE={
 3:{fachada:'b5c4c8',tetoVerde:0},
 8:{fachada:'d5ae87',tetoVerde:1},
 10:{fachada:'a5b7a0',tetoVerde:0}};
lotes.forEach((lote,i)=>{
 if(LOTES_CASA.includes(i))return casa(lote);
 const ajuste=AJUSTES_LOTE[i];
 edificio(ajuste?[...lote.slice(0,5),ajuste.fachada,ajuste.tetoVerde]:lote,i);
});

// Mobiliário urbano, vitrines, fachadas e veículos dimensionados em metros.
function roda(x,y,z,r,largura){
 for(let k=0;k<20;k++){
  const a=k*Math.PI/10,b=(k+1)*Math.PI/10;
  const p=(t,v,R=r)=>[x+R*Math.cos(t),v,z+R*Math.sin(t)];
  face([p(a,y),p(b,y),p(b,y+largura),p(a,y+largura)],'303436');
  face([[x,y,z],p(b,y),p(a,y)],'303436');
  face([[x,y+largura,z],p(a,y+largura),p(b,y+largura)],'303436');
  for(const v of [y-.003,y+largura+.003])face([[x,v,z],p(a,v,r*.57),p(b,v,r*.57)],'a5adb0');
 }
}
function carro(x,y,c,bus=false){
 const w=bus?10:4.3,l=bus?2.5:1.8,r=bus?.48:.31, e=bus?.24:.19;
 veiculos.push({x,y,w,l});
 const base=bus?.55:.31;
 box(x+.1,y+.04,base,w-.2,l-.08,bus?2.48:.56,c);
 if(bus){
  prismatoide(x+.1,y+.04,3.03,w-.2,l-.08,.13,w-.4,l-.26,c);
  for(const Y of [y+.015,y+l-.035]){
   for(let j=0;j<6;j++)box(x+.52+j*1.37,Y,1.72,1.22,.025,1.06,'83aab7',4);
   box(x+w-1.15,Y,.57,.9,.028,2.19,'536d76',4);
   box(x+w-.72,Y,.57,.055,.033,2.19,c);
   box(x+.14,Y,1.31,w-.28,.025,.12,'e7e0c9');
  }
  for(const X of [x+.07,x+w-.095])box(X,y+.20,1.58,.035,l-.40,1.24,'6b929f',4);
  box(x+w-.08,y+.18,2.83,.045,l-.36,.16,'343b40');
  box(x+3.7,y+.58,3.16,2.1,1.34,.17,'c1c4c3');
 }else{
  prismatoide(x+.83,y+.12,.87,2.6,l-.24,.58,1.58,l-.43,'83aab7',4);
  box(x+1.34,y+.22,1.45,1.58,l-.44,.055,c);
  for(const Y of [y+.03,y+l-.06])box(x+2.13,Y,.86,.07,.04,.53,c);
 }
 for(const X of [x+w*.20,x+w*.79])for(const Y of [y,y+l-e])roda(X,Y,r,r,e);
 for(const Y of [y+.16,y+l-.34]){
  box(x+w-.095,Y,base+.11,.10,.18,.13,'f6ebc8');
  box(x+.005,Y,base+.11,.10,.18,.13,'a73935');
 }
 for(const X of [x+.01,x+w-.11])box(X,y+.12,base-.08,.10,l-.24,.13,'555d61');
}
// Faixas de circulação de 3 m: veículos completamente no asfalto.
[[9,18.5,'b75345'],[29,21.35,'739fa8'],[49,18.35,'c8aa65',true],[68,36.55,'9cafa0'],[9,39.4,'cfb776'],[28,54.4,'739fa8'],[49,57.25,'b75345'],[68,54.3,'d6d0bd']].forEach(args=>carro(...args));
for(const [x1,x2] of QUADRAS_X)for(const [y1,y2] of QUADRAS_Y){
 for(const x of [x1+.85,x2-.85]){
  box(x-.43,y1+.52,.14,.86,.86,.035,'aca18e');arvore(x,y1+.95,.15,3.5);
  cilindro(x,y2-.8,.15,.085,6.1,'666e69',10);
  box(x,y2-.8,6.13,.82,.08,.07,'666e69');box(x+.60,y2-.87,6.10,.34,.19,.08,'d9d6c5');
 }
 box(x1+2,y2-.7,.46,1.8,.40,.09,'aa8b6c');
 for(const x of [x1+2.18,x1+3.55])box(x,y2-.60,.15,.10,.20,.31,'666e69');
}
const cidade=new Float32Array(verts);verts.length=0;
const limitar=(v,a,b)=>Math.max(a,Math.min(b,v));
const BORDA_MAPA=.18,LIMITE_X=83.82,LIMITE_Y=59.82,FOLGA_PESSOA=.12;
const dentroDoMapa=(x,y)=>x>BORDA_MAPA&&y>BORDA_MAPA&&x<LIMITE_X&&y<LIMITE_Y;
const bateEm=(x,y,a,b,w,l)=>x>a-FOLGA_PESSOA&&x<a+w+FOLGA_PESSOA&&y>b-FOLGA_PESSOA&&y<b+l+FOLGA_PESSOA;
const posicaoLivre=(x,y)=>dentroDoMapa(x,y)
 &&!lotes.some(([a,b,w,l])=>bateEm(x,y,a,b,w,l))
 &&!veiculos.some(v=>bateEm(x,y,v.x,v.y,v.w,v.l));
function passoPessoa(p,frente,lado){
 const dx=Math.cos(p.yaw)*frente-Math.sin(p.yaw)*lado,dy=Math.sin(p.yaw)*frente+Math.cos(p.yaw)*lado;
 if(posicaoLivre(p.x+dx,p.y))p.x+=dx;
 if(posicaoLivre(p.x,p.y+dy))p.y+=dy;
}
