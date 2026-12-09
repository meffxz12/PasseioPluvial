// Planta arquitetônica em metros. Lote [x,y,largura,comprimento,altura,fachada,teto verde].
const lotes=[
 [2,2,7,6,6.8,'e7dece',1],[13,2,5,4,2.7,'ded1ac',0],[22,2,6,5,7.1,'d17355',0],[32,2,7,6,5.8,'f0e8d7',1],
 [2,13,5,4,6.4,'d67758',1],[14,14,3,3,2.45,'c9c8af',0],[22,11,6,7,7.2,'d6d5bf',1],[33,13,5,4,3.1,'d8c9ac',0],
 [2,22,7,5,4.6,'ded9c9',0],[12,21,6,6,6.1,'eae2d5',0],[22,22,6,5,3.7,'eddfc9',1],[32,21,7,6,7.7,'e7e3d0',1]];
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
function copa(x,y,z,r){
 const pt=(a,b)=>[x+r*Math.cos(a)*Math.cos(b),y+r*Math.cos(a)*Math.sin(b),z+r*.85*Math.sin(a)];
 for(let j=0;j<4;j++)for(let k=0;k<7;k++){
  const a=-Math.PI/2+j*Math.PI/4,b=k*Math.PI*2/7,A=a+Math.PI/4,B=b+Math.PI*2/7;
  let q=[pt(a,b),pt(a,B),pt(A,B),pt(A,b)];if(!j)q.shift();if(j===3)q.pop();face(q,['829951','758b4a','8c9f5b'][Math.floor(sorte()*3)],3);
 }
}
function arvore(x,y,z,h){box(x-.04,y-.05,z,.09,.11,h*.72,'816d54');for(let j=0;j<5;j++)copa(x+(j?Math.cos(j*2.4)*h*.15:0),y+(j?Math.sin(j*2.4)*h*.15:0),z+h*(j?.73:.90),h*.29);}
function edificio([x,y,w,l,h,cor,verde],id){
 verde = false;
 const z=.15;const recuo = id === 6 ? 0 : 0.5;
 box(x-.52,y-recuo,.005,w+1.04,l+.5+recuo,.14,'c6bdad',2);box(x,y,z,w,l,h,cor,1);
 const andares=Math.max(2,Math.round(h/2.3));
 for(let k=0;k<4;k++){
  const frente=k<2,s=k%2?1:-1,len=frente?w:l,n=Math.round(len/1.45);
  function placa(u,al,W,H,e,c,m=0,off=.01){
   const d=s>0?off:-off-e;
   if(frente)box(x+u,y+(s>0?l:0)+d,z+al,W,e,H,c,m);else box(x+(s>0?w:0)+d,y+u,z+al,e,W,H,c,m);
  }
  for(let a=1;a<andares;a++)for(let j=0;j<n;j++){
   const W=len/n*(id%4===1?.84:.52),u=(j+.5)*len/n-W/2,al=a*h/andares+.22,H=h/andares*.57;
   placa(u-.05,al-.055,W+.1,H+.11,.05,'bdb8a8');
   placa(u,al,W,H,.035,'516171',4,.065);
   placa(u+W*.56,al,.03,H,.02,'acaa9a',0,.11);
   placa(u-.06,al-.08,W+.12,.07,.14,'e7decb');
  }
  for(let j=0;j<n;j++){const u=j*len/n+.12;placa(u,.06,len/n-.24,1.43,.035,'475b60',4);
   placa(u,.20,len/n-.24,.33,.018,id%2?'999879':'ba967a',0,.055);}
  if(k===1 && [0,4,9].includes(id)){
   const count=id%4===0?16:1,Y=y+(s>0?l:0),v=Y+s*.68;
   for(let j=0;j<count;j++){
    const X=x+.1+j*(len-.2)/count,W=(len-.2)/count,c=count>1&&j%2?'f4e4c6':['bc5b42','69796f','ddad75'][id%3];
    face([[X,Y,z+1.94],[X+W,Y,z+1.94],[X+W,v,z+1.62],[X,v,z+1.62]],c);
    box(X,v-.018,z+1.49,W,.036,.14,c);
   }
  }
  if(id%4===1)for(let a=1;a<andares;a++)placa(0,a*h/andares-.1,len,.13,.13,'e6ddcd');
 }
 const top=z+h;box(x-.06,y-.06,top,w+.12,l+.12,.12,'efe5d2');
 box(x+.12,y+.12,top+.12,w-.24,l-.24,.095,verde?'99a969':'c2b7a9',verde?3:2);
 for(const [a,b,W,L] of [[x,y,w,.12],[x,y+l-.12,w,.12],[x,y,.12,l],[x+w-.12,y,.12,l]])box(a,b,top+.12,W,L,.19,'efe5d2');
 box(x+w*.67,y+l*.57,top+.23,1.20,.92,.53,'aaa298');for(let j=0;j<7;j++)box(x+w*.68+j*.15,y+l*.59,top+.763,.07,.62,.012,'77736c');
 if(verde){for(let j=0;j<2;j++)arvore(x+.8+sorte()*(w-1.8),y+.72+sorte()*(l-1.65),top+.22,.60+sorte()*1.05);
 for(let j=0;j<5;j++){let d=.12+sorte()*.86;box(x+.4+sorte()*(w-.8),y+l+.012,top-d,.08+sorte()*.16,.025,d+.20,'829551',3);}}
 else {for(let j=0;j<2;j++)box(x+.55+j*1.03,y+.71,top+.23,.95,1.37,.11,'526d78',4);box(x+w*.81,y+.55,top+.2,.045,.045,1.2,'837e79');}
}
// Casas térreas com telhado de duas águas e varanda aberta.
function casa([x,y,w,l,h,cor]){
 box(x-.32,y-.35,.01,w+.64,l+.88,.13,'c7beab',2);
 box(x,y,.14,w,l,h,cor,1);
 const z=h+.14,meio=x+w/2;
 for(const Y of [y,y+l])face([[x,Y,z],[x+w,Y,z],[meio,Y,z+.82]],cor,1);
 face([[x-.2,y-.28,z-.06],[meio,y-.28,z+.87],[meio,y+l+.30,z+.87],[x-.2,y+l+.30,z-.06]],'ac745b');
 face([[meio,y-.28,z+.87],[x+w+.2,y-.28,z-.06],[x+w+.2,y+l+.30,z-.06],[meio,y+l+.30,z+.87]],'bd856a');
 for(const Y of [y-.06,y+l+.015]){
  box(x+.33,Y,.93,w*.31,.06,.87,'647877',4);
  box(x+w*.66,Y,.14,.75,.065,1.91,'8c745b');
 }
 box(x+.1,y+l,2.20,w-.2,.74,.10,'e6d6b8');
 for(const X of [x+.2,x+w-.25])box(X,y+l+.61,.14,.065,.065,2.1,'8b7966');
}
// Biblioteca recuada com panos de vidro e pórtico sombreado.
function biblioteca([x,y,w,l,h]){
 box(x-.42,y-.4,.01,w+.84,l+.80,.13,'c5beae',2);
 box(x,y+.54,.15,w,l-.54,h,'e5e1d2',1);
 box(x+.25,y+.50,.45,w-.5,.06,h-.83,'607b80',4);
 box(x-.14,y-.22,h,w+.28,l+.40,.22,'e8e2cc');
 for(let j=0;j<4;j++)box(x+.16+(w-.48)*j/3,y-.14,.15,.15,.19,h-.12,'b59674');
 box(x+w*.14,y+l+.01,.89,w*.67,.02,1.0,'728787',4);
}
lotes.forEach((lote,i)=>{
 if([1,5,7].includes(i))casa(lote);
  else if ([3, 8, 10].includes(i)) {
    const cores = {
        3: "b5c4c8",
        8: "d5ae87",
        10: "a5b7a0"
    };

    const novoLote = [...lote];

    novoLote[5] = cores[i];
    novoLote[6] = i === 8 ? 1 : 0;

    edificio(novoLote, i);
 }
 else edificio(lote,i);
});
// Área livre diante do pequeno pavilhão central.
arvore(12.95,14.45,.06,2.65);
box(12.65,15.8,.30,1.3,.32,.10,'aa8b6c');
for(const X of [12.78,13.68])box(X,15.85,.03,.09,.17,.28,'6a716b');

function carro(x,y,c,bus=false){
 const w=bus?3.7:2,l=bus?1.08:.87,h=bus?.93:.33,z=.19;veiculos.push({x,y,w,l});
 box(x,y,z,w,l,h,c);box(x+w*.17,y+.055,z+h,w*.65,l-.11,bus?.25:.31,'526a75',4);
 box(x+w*.21,y+.075,z+h+(bus?.25:.31),w*.56,l-.15,.042,bus?'e4dcb5':c);
 for(let s of [-1,1]){let Y=y+(s<0?-.02:l-.015);
 for(let dx of [.17,.77])box(x+w*dx,Y,.11,.25,.045,.20,'363b3c');
 if(bus)for(let k=0;k<7;k++)box(x+.19+k*.49,Y,.60,.38,.035,.33,'4d6472',4);}
 for(let yy of [.08,l-.21])box(x+w,y+yy,.34,.02,.13,.07,'ecdeba');
}
[[4.5,8.65,'cfb776'],[25,8.65,'739fa8'],[33,8.65,'c8aa65',true]].forEach(args=>carro(...args));
for(const [x,y] of [[1.2,8.6],[11,17.6],[19,21],[30.85,16.8],[39.6,23.4],[20.4,5.9],[9.7,24.7]]){box(x-.35,y-.34,.025,.70,.68,.13,'aca18e');arvore(x,y,.15,2.45);}
for(const [x,y] of [[9.7,8],[19,10],[29.5,17],[19.6,25],[8.9,19]]){box(x,y,.04,.07,.07,3.18,'666e69');box(x,y,3.18,.55,.065,.06,'666e69');box(x+.36,y-.065,3.19,.37,.16,.08,'626966');}
for(const [x,y] of [[9.8,9],[19.1,8.6],[29.2,18.6],[9.9,18.8]])for(let i=0;i<6;i++)box(x+i*.24,y,.105,.12,.8,.009,'d4ccb5');
const cidade=new Float32Array(verts);verts.length=0;
const limitar=(v,a,b)=>Math.max(a,Math.min(b,v));
function passoPessoa(p,frente,lado){
 const dx=Math.cos(p.yaw)*frente-Math.sin(p.yaw)*lado,dy=Math.sin(p.yaw)*frente+Math.cos(p.yaw)*lado;
 const livre=(x,y)=>x>.18&&y>.18&&x<41.82&&y<29.82&&!lotes.some(([a,b,w,l])=>x>a-.14&&x<a+w+.14&&y>b-.14&&y<b+l+.14)&&!veiculos.some(v=>x>v.x-.14&&x<v.x+v.w+.14&&y>v.y-.14&&y<v.y+v.l+.14);
 if(livre(p.x+dx,p.y))p.x+=dx;if(livre(p.x,p.y+dy))p.y+=dy;
}



