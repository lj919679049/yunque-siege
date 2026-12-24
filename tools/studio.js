// Original miniature figures. Separate 3D skeletons, weapons, cloth and animal gaits.
// Rendered locally to packed transparent animation sheets. No GPU dependency in game.
import * as T from './vendor/three/three.module.js';
const TAU=Math.PI*2,cos=Math.cos,sin=Math.sin,PI=Math.PI;
const scene=new T.Scene();
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setClearColor(0x000000,0);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
const cam=new T.OrthographicCamera(-1.6,1.6,1.6,-1.6,.1,36);
const white=0xfff8ea,ink=0x191726,dark=0x312339,brown=0x682c21,wood=0x9b4930,gold=0xe78a27,lightGold=0xffce5a,coal=0x201a27;
const iron=0x335072,cream=0xffebbe,silver=0xb7dcf0,red=0xe32723;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
scene.add(new T.HemisphereLight(0xfff7f1,0xf4c1a2,1.78));
function sun(x,y,z,col,intensity){
 const a=new T.DirectionalLight(col,intensity);a.position.set(x,y,z);scene.add(a);return a;
}
let key=sun(5,8,5,0xffe1bc,2.52);
key.castShadow=true;key.shadow.mapSize.set(768,768);
Object.assign(key.shadow.camera,{top:3,left:-3,bottom:-3,right:3,near:.1,far:18});
key.shadow.bias=-.00033;key.shadow.normalBias=.019;
sun(-3,3,-4,0xffdaa1,3.58);
sun(-5,2,2,0x96cdff,.96);
let mats=new Map(),shapes=new Map();
function mat(col,sh=0){
 if(col?.isMaterial)return col;
 const k=col+':'+sh;
 if(mats.has(k))return mats.get(k);
 let m=new T.MeshPhongMaterial({color:col,specular:sh===2?0x634934:sh?0x393139:0x100d12,shininess:sh===2?22:sh?32:13,side:T.FrontSide});
 if(sh===3){m.emissive=new T.Color(col).multiplyScalar(.38);m.shininess=18}
 mats.set(k,m);return m;
}
function shape(k,fn){if(!shapes.has(k))shapes.set(k,fn());return shapes.get(k)}
function add(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function group(p,x=0,y=0,z=0){return add(p,new T.Group(),x,y,z)}
function mesh(p,g,c,x,y,z,sh=0){
 const m=new T.Mesh(g,mat(c,sh));m.castShadow=m.receiveShadow=true;return add(p,m,x,y,z)
}
function ball(p,c,x,y,z,w,h=w,d=w,sh=0){
 const o=mesh(p,shape('round',()=>new T.SphereGeometry(1,20,14)),c,x,y,z,sh);o.scale.set(w,h,d);return o
}
function box(p,c,x,y,z,w,h,d,sh=0){
 const o=mesh(p,shape('box',()=>new T.BoxGeometry(1,1,1)),c,x,y,z,sh);o.scale.set(w,h,d);return o
}
function tube(p,c,x,y,z,top,btm,h,rad=16,sh=0){
 const g=shape([top,btm,h,rad].join(','),()=>new T.CylinderGeometry(top,btm,h,rad));
 return mesh(p,g,c,x,y,z,sh)
}
function edge(p,c,a,b,r,r2=r,n=14,sh=0){
 const u=v(...a),w=v(...b),d=w.clone().sub(u),pos=u.clone().add(w).multiplyScalar(.5);
 const o=tube(p,c,pos.x,pos.y,pos.z,r2,r,d.length(),n,sh);
 o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o
}
function ring(p,c,x,y,z,rad,r,sh=1){
 const o=mesh(p,shape('ring'+rad+':'+r,()=>new T.TorusGeometry(rad,r,9,25)),c,x,y,z,sh);return o;
}
function gem(p,c,x,y,z,r,d=1){
 const a=mesh(p,shape('diamond',()=>new T.OctahedronGeometry(1,0)),c,x,y,z,3);
 a.scale.set(r,r*1.26,r*d);return a
}
function tuft(p,c,pts,wid,sh=0,flat=1){
 // Smooth tapering loft with a robust parallel transported circular profile.
 const curve=new T.CatmullRomCurve3(pts.map(q=>v(...q))),len=pts.length*3,F=curve.computeFrenetFrames(len,false);
 const xyz=[],idx=[],sides=10;
 for(let i=0;i<=len;i++){
  const t=i/len,m=t*(wid.length-1),a=Math.floor(m),weight=wid[a]+((wid[a+1]??wid[a])-wid[a])*(m-a);
  const pt=curve.getPointAt(t);
  for(let j=0;j<sides;j++){
   const theta=j*TAU/sides;
   const q=pt.clone().addScaledVector(F.normals[i],cos(theta)*weight*flat).addScaledVector(F.binormals[i],sin(theta)*weight);
   xyz.push(...q.toArray());
   if(i<len){const a=i*sides+j,b=i*sides+(j+1)%sides;idx.push(a,b,a+sides,b,b+sides,a+sides)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();
 return mesh(p,g,c,0,0,0,sh);
}
const heroStyles=[ // 衣饰、头发、披风、冠饰、面色
 [0x007f88,0xf5f5ff,0xe82b25,'dragon'],[0xef411c,0xec5622,0xff9915,'sun'],[0xe4347b,0xffdfea,0xd1276d,'fox'],
 [0x5d3444,0x251929,0xf58a12,'wing',0xd1784a],[0xe4f7ff,0x253046,0x00a5c3,'sage'],[0x9171ea,0x413485,0xcdccff,'moon'],
 [0x7051c8,0xbcb3ee,0x902bda,'spike',0xcf7a56],[0x0da7ce,0x103a61,0x6be9ff,'lotus'],[0x154c40,0xd4c6b8,0x4b9564,'old',0xd78857],
 [0x892830,0x393043,0xdd4229,'bull',0x463347],[0x5e176c,0x4d1b65,0x8ec734,'spider'],[0x226baf,0xfff4dc,0xee8b19,'tiger',0xffdfaf],
 [0xeb8926,0xf6efdc,0xc03322,'elder'],[0x46bf9e,0x242232,0xaef2ca,'lotus'],[0xc62619,0x68151a,0xff6817,'tail'],
 [0xc15b1e,0x9f4223,0xf4af18,'tail',0xe8a272],[0x994f26,0x22253a,0xb63419,'band',0xa14f2f],[0x3d7ede,0x95c9fa,0x7696ff,'bun'],
 [0xb93222,0x2f1c27,0xce241a,'helm'],[0x116a93,0x243253,0x89daf3,'wing'],[0x7f4113,0x87421f,0xd45319,'ape',0xf49b61],
 [0xe4333a,0x171920,0xffdc63,'cat'],[0x198559,0x0c6247,0x76c94e,'sage'],[0x513847,0x5e413b,0xee5b35,'boar',0x905554],
 [0xaf5cc2,0xe69cd8,0x6eefff,'wing'],[0xe4e5df,0x15253b,0x2e5067,'scholar'],[0xf77b98,0xf1a8b4,0x89c978,'bun'],
 [0xae5c1d,0x883617,0xeff784,'gear'],[0x76cafa,0xc6edff,0x2375d5,'spike'],[0x4a796d,0x322934,0xbf4316,'straw',0xe39b6a]
];
function face(head,skin,hair,style,cape,jewel,eye,ordinary){
 const beast=['bull','boar','tiger','ape'].includes(style);
 ball(head,skin,0,0,0,.549,.515,.522);
 for(let s of [-1,1]){
  ball(head,skin,.51*s,-.024,0,.097,.114,.081);
  if(!ordinary)ball(head,lightGold,.549*s,-.092,.057,.039,.052,.041,2);
  const socket=group(head,.217*s,-.042,.467);
  socket.rotation.y=s*.395;
  if(!ordinary)ball(socket,cream,0,0,-.013,.119,.141,.049);
  ball(socket,ink,0,.01,.009,.089,.138,.043,1);
  ball(socket,eye,0,-.015,.039,.063,.096,.024,3);
  ball(socket,ink,0,.014,.055,.045,.078,.025,1);
  ball(socket,white,-.023,.065,.076,.026,.033,.022,3);
  edge(socket,ink,[-.121*s,.115,.047],[.112*s,.185,.004],.038,.029);
  if(beast&&style==='tiger'){
   edge(socket,dark,[.102*s,-.078,.027],[.222*s,-.04,-.03],.015,.045);
   edge(socket,dark,[.093*s,-.128,.014],[.195*s,-.11,-.036],.009,.028);
  }else if(!ordinary)ball(socket,0xee7862,0,-.165,-.022,.092,.031,.017);
 }
 if(!beast){
  edge(head,brown,[-.076,-.228,.467],[.062,-.222,.47],.016,.021);
  ball(head,skin,0,-.137,.498,.04,.035,.038);
 }else{
  const snout=style==='boar'||style==='bull';
  for(const s of [-1,1]){
   ball(head,snout?0xc48b80:cream,s*.1,-.233,.445,.172,.142,.118);
   if(snout){
    ball(head,coal,s*.087,-.199,.558,.05,.04,.021);
    tuft(head,cream,[[.194*s,-.33,.419],[.267*s,-.263,.532],[s*.30,-.14,.586]],[.058,.052,.003]);
   }
  }
  if(!snout)ball(head,ink,0,-.159,.548,.104,.069,.054);
  if(style==='bull')ring(head,lightGold,0,-.325,.564,.083,.022,2);
 }
 const furry=['tiger','cat','fox'].includes(style);
 if(furry){
  for(const s of [-1,1]){
   let ears=group(head,s*.37,.359,-.035);ears.rotation.z=-s*.41;
   tube(ears,hair,0,.086,0,.017,.188,.411,10).scale.z=.78;
   tube(ears,style==='fox'?0xf97987:0xff9c82,0,.086,.057,.002,.127,.318,8).scale.z=.63;
  }
 }
 if(['boar','bull','dragon','demon'].includes(style)){
  for(const s of [-1,1]){
   const x=s*.382,col=style==='dragon'?lightGold:cream;
   const p=group(head,x,.263,-.022);
   tuft(p,col,[[0,0,0],[s*.165,.121,.012],[s*.269,.328,-.046],[.251*s,.527,-.167]],[.105,.106,.077,.004],2);
   if(style==='dragon'){
    edge(p,col,[s*.224,.282,-.03],[s*.159,.467,.014],.061,.004,12,2);
    edge(p,col,[s*.234,.312,-.033],[s*.431,.434,-.14],.064,.002,12,2);
    ball(p,col,0,.031,.021,.157,.104,.161,2);
   }
  }
 }
 if(style==='ape')for(const s of [-1,1])ball(head,hair,.515*s,.055,0,.18,.184,.139);
 if(['old','elder','sage','scholar','helm','straw','bull','spike','demon'].includes(style)){
  if(!['sage','scholar','spike','demon'].includes(style)){
   const c=style==='helm'?ink:hair;
   tuft(head,c,[[0,-.298,.352],[0,-.422,.429],[0,-.555,.46],[0,-.653,.562]],[.19,.137,.112,.003]);
   for(const s of [-1,1])tuft(head,c,[[0,-.183,.515],[s*.127,-.193,.495],[s*.29,-.244,.44]],[.045,.056,.009]);
  }
 }
}
function helmet(h,col,accent,plumeType='guard'){
 const chief=plumeType==='chief',shade=chief?0x301c3e:ink;
 ball(h,shade,0,.141,-.047,.598,.494,.59,1);
 ball(h,col,0,.191,-.053,.6,.50,.589,1);
 tube(h,gold,0,.171,-.038,.595,.624,.093,24,2);
 tube(h,col,0,.211,-.037,.599,.623,.068,24,1);
 for(let i=-1;i<=1;i+=2){
  const plate=group(h,i*.497,-.113,-.098);plate.rotation.y=i*.35;plate.rotation.z=i*.132;
  for(let j=0;j<3;j++){
   box(plate,shade,0,.126-.143*j,0,.176,.202,.504);
   box(plate,col,i*.032,.143-.143*j,0,.16,.146,.504,1);
   box(plate,gold,i*.031,.068-.143*j,0,.173,.029,.531,2);
   ball(plate,lightGold,.125*i,.145-.143*j,.13,.03,.034,.034,2);
  }
  edge(h,gold,[0,.168,.591],[i*.381,.263,.454],.042,.021,12,2);
  if(chief)for(let d=0;d<3;d++)edge(h,gold,[i*.42,.307,-.15+d*.13],[i*(.76-d*.074),.491+d*.111,-.289+d*.148],.118,.009,8,2);
 }
 tuft(h,gold,[[0,.207,.539],[0,.575,.351],[0,.693,-.047],[0,.48,-.52]],[.041,.055,.057,.033],2);
 gem(h,lightGold,0,.205,.567,.108,.51);gem(h,accent,0,.203,.611,.057,.5);
 tube(h,gold,0,.689,-.027,.099,.141,.178,14,2);
 ball(h,lightGold,0,.761,-.026,.116,.084,.113,2);
 const p=group(h,0,.778,-.061);
 tuft(p,accent,[[0,0,0],[0,.133,-.099],[0,.195,-.333],[0,.066,-.657],[0,-.117,-.859]],[.06,.142,.154,.105,.002],1);
 tuft(p,accent,[[0,.017,0],[.013,.134,-.315],[0,.018,-.643],[0,-.264,-.716]],[.049,.124,.114,.003]);
 if(plumeType==='bow')p.scale.setScalar(.7);
 if(plumeType==='pike')p.rotation.x=-.31;
 return p;
}
function hairdo(h,col,hair,cape,style,jewel){
 const p=group(h,0,.335,-.265);
 ball(h,hair,0,.114,-.132,.588,.52,.514,1);
 if(style!=='old'&&style!=='demon'){
  for(let s of [-1,1]){
   tuft(h,hair,[[0,.43,.19],[s*.242,.368,.386],[s*.465,.235,.317],[s*.55,-.194,.136]],[.17,.15,.134,.005],1);
   tuft(h,hair,[[s*.11,.525,.023],[s*.381,.375,.181],[s*.512,.136,.138],[s*.571,-.231,.019],[s*.521,-.44,-.126]],[.17,.19,.133,.079,.004],1);
  }
  tuft(h,hair,[[.23,.52,.091],[.03,.446,.416],[-.085,.327,.514],[-.195,.146,.525]],[.125,.176,.098,.002],1);
 }
 if(['sage','wing','moon','dragon','fox','lotus','sun','tail','spider','elder','spike','bun','cat'].includes(style)){
  for(let i=-1;i<=1;i++){
   tuft(p,hair,[[i*.167,.019,.04],[i*.222,-.151,-.249],[i*.212,-.49,-.444],[i*.26,-.722,-.787],[i*.204,-.733,-1.12+i*.083]],[.148,.22,.193,.11,.002],1)
  }
 }
 if(['tail','elder','sage','spider','moon','scholar'].includes(style)){
  ball(h,hair,0,.631,-.178,.239,.205,.222,1);
  tube(h,lightGold,0,.566,-.145,.198,.223,.115,16,2);
  if(style==='tail'){
   const a=group(p,0,.316,.14);
   tuft(a,hair,[[0,0,0],[0,.11,-.242],[0,-.129,-.549],[0,-.357,-.653],[0,-.394,-1.05]],[.109,.206,.181,.118,.011]);
  }
 }
 if(style==='scholar'){
  box(h,ink,0,.643,-.024,.702,.349,.57);box(h,col,0,.658,.27,.11,.33,.03);
 }
 if(style==='straw'){
  tube(h,0xe69332,0,.572,-.018,.127,.906,.532,22);
  tube(h,0x8a4020,0,.311,-.018,.91,.926,.048,22);
 }
 if(style==='band'||style==='tail'||style==='old'||style==='ape'||style==='gear')tube(h,cape,0,.26,-.012,.54,.576,.129,24,1);
 if(style==='gear')for(let i of [-1,1]){
  const goggles=group(h,i*.175,.273,.512);goggles.rotation.y=i*.33;
  ball(goggles,0x107788,0,0,0,.137,.137,.048,1);
  ring(goggles,gold,0,0,.032,.14,.038,2);
 }
 if(style==='bun')for(let i of [-1,1]){ball(h,hair,i*.416,.479,-.099,.198,.216,.186,1);ball(h,cape,i*.433,.45,.051,.117,.13,.071)}
 if(['wing','spike','sun','moon','lotus','dragon','sage','spider'].includes(style)){
  const trim=style==='moon'||style==='sage'||style==='spike'?silver:lightGold;
  for(let i of [-1,1]){
   edge(h,trim,[0,.233,.589],[i*.403,.404,.341],.039,.046,12,2);
   for(let n=0;n<3;n++)edge(h,trim,[i*(.187+n*.143),.33,.425-.107*n],[i*(.299+.194*n),.597+.079*n,.38-.196*n],.084,.003,7,2);
  }
  gem(h,trim,0,.302,.558,.139,.45);gem(h,jewel,0,.312,.608,.084,.55);
 }
 if(style==='moon')ring(h,silver,0,.623,.006,.211,.040,2);
 return p;
}


function buildWeapon(p,job,col,accent,mag,hero){
 const w=group(p,0,-.025,.035),blade=hero?mag:silver;
 if(job==='盾'){
  const s=group(w,-.052,-.014,.1);s.rotation.y=-.55;
  for(const [r,z,c] of [[.45,0,ink],[.433,.055,gold],[.373,.097,col]]){
    const a=tube(s,c,0,0,z,r,r,.079,10,2);a.rotation.x=PI*.5;
  }
  ring(s,lightGold,0,0,.134,.327,.02,2);
  for(let i=0;i<8;i++)ball(s,lightGold,.257*cos(i*PI/4),.257*sin(i*PI/4),.147,.028,.028,.03,2);
  for(let i of [-1,1])edge(s,gold,[0,-.192,.171],[i*.24,.225,.148],.081,.017,6,2);
  gem(s,lightGold,0,.022,.174,.151);gem(s,accent,0,.025,.277,.079);
  s.scale.y=1.12;
 }else if(job==='弓'){
  for(let s of [-1,1]){
   tuft(w,wood,[[0,s*.052,0],[0,s*.279,.081],[0,s*.54,-.116],[0,s*.704,-.124]],[.057,.052,.041,.014]);
   edge(w,lightGold,[0,s*.566,-.129],[0,s*.704,-.126],.047,.02,12,2);
   edge(w,cream,[0,s*.68,-.136],[0,0,-.345],.009);
  }
  edge(w,gold,[0,-.117,0],[0,.117,0],.053,.053,12,2);
  edge(w,wood,[.04,0,-.43],[.04,0,.42],.016);
  edge(w,blade,[.04,0,.42],[.04,0,.556],.056,.002,6,1);
 }else if(job==='锤'){
  edge(w,brown,[0,-.36,0],[0,.895,0],.055,.062);
  for(let y of [-.29,.512,.631])tube(w,lightGold,0,y,0,.082,.082,.073,12,2);
  let a=group(w,0,.834,0);a.rotation.x=PI/2;
  tube(a,iron,0,0,0,.245,.245,.535,8,1);
  for(let s of [-1,1]){
   tube(a,gold,0,s*.256,0,.279,.279,.127,8,2);
   tube(a,lightGold,0,s*.33,0,.205,.205,.045,8,2);
   tube(a,ink,0,s*.361,0,.148,.148,.045,8);
  }
  gem(a,mag,-.231,0,0,.115);
 }else if(job==='枪'){
  edge(w,wood,[0,-.74,0],[0,1.014,0],.036,.035,12);
  edge(w,lightGold,[0,.809,0],[0,1.049,0],.061,.065,10,2);
  edge(w,blade,[0,1.007,0],[0,1.181,0],.072,.119,5,1);
  edge(w,blade,[0,1.177,0],[0,1.53,0],.119,.001,5,1);
  tuft(w,accent,[[0,.987,.007],[-.092,.844,.041],[-.136,.617,.061],[-.128,.489,.122]],[.076,.089,.063,.004]);
  tube(w,gold,0,-.731,0,.054,.046,.11,10,2);
 }else if(job==='术'||job==='辅'){
  edge(w,0x61312d,[0,-.68,0],[0,.863,0],.042,.042);
  for(let y of [-.589,.529,.694])tube(w,lightGold,0,y,0,.065,.07,.11,12,2);
  const star=group(w,0,1,0);star.rotation.y=-.94;
  ring(star,gold,0,0,0,.231,.036,2);
  if(job==='辅')for(let i=0;i<7;i++){const x=sin(i*TAU/7),y=cos(i*TAU/7);edge(star,lightGold,[x*.211,y*.211,0],[x*.348,y*.348,0],.058,.003,6,2)}
  gem(star,mag,0,0,0,.136);gem(star,white,0,.011,.089,.067);
 }else{
  edge(w,brown,[0,-.287,0],[0,.227,0],.044,.057);
  edge(w,gold,[0,.135,-.236],[0,.135,.236],.044,.056,10,2);
  gem(w,lightGold,0,.148,0,.116);
  const width=hero?.145:.116;
  box(w,blade,0,.654,0,.081,.93,width*1.78,hero?3:1);
  edge(w,blade,[0,1.098,0],[0,1.378,0],width,.003,4,1).scale.x=.55;
  edge(w,lightGold,[-.047,.181,0],[-.047,1.171,0],.029,.007,6,2);
  for(let s of [-1,1])edge(w,gold,[0,.13,s*.097],[0,.27,s*.259],.071,.002,8,2);
 }
 return w;
}
function horse(p,col){
 const body=group(p,0,.64,0);
 ball(body,0x85412c,0,0,0,.416,.43,.839);
 ball(body,col,0,.08,0,.45,.395,.605,1);
 ball(body,brown,0,.34,0,.421,.177,.504);
 const neck=group(body,0,.085,.566);neck.rotation.x=.32;
 tube(neck,wood,0,.279,0,.263,.325,.69);
 const h=group(neck,0,.697,0);
 ball(h,0x994921,0,.019,.084,.305,.317,.372);
 ball(h,wood,0,-.113,.311,.243,.204,.287);
 ball(h,0x3f2430,0,-.143,.475,.235,.179,.166);
 tube(h,col,0,.139,.085,.319,.34,.132,14,1);
 tube(h,gold,0,.075,.081,.347,.343,.046,14,2);
 gem(h,lightGold,0,.155,.411,.108,.66);
 for(let s of [-1,1]){
  tube(h,wood,s*.149,.31,.026,.017,.105,.329,10).rotation.z=-.35*s;
  ball(h,ink,s*.226,.017,.299,.053,.086,.043);
  ball(h,white,s*.248,.031,.324,.019,.022,.017);
  edge(h,lightGold,[s*.218,-.191,.412],[s*.31,.077,.097],.032,.044,12,2);
  edge(h,0x4a2730,[s*.234,-.157,.427],[s*.429,-.564,-.584],.021);
 }
 for(let j=0;j<5;j++)tuft(neck,ink,[[0,.375+j*.112,-.11],[0,.364+j*.119,-.265],[0,.241+j*.124,-.504]],[.159,.136,.009]);
 const tail=group(body,0,.082,-.715);
 tuft(tail,ink,[[0,.05,0],[0,.116,-.218],[0,-.191,-.463],[0,-.343,-.665]],[.106,.146,.131,.018]);
 const legs=[];
 for(let s of [-1,1])for(let f of [-1,1]){
  const thigh=group(body,s*.213,-.066,f*.516);
  ball(thigh,wood,0,-.101,0,.158,.252,.176);
  const shank=group(thigh,0,-.282,0);
  tube(shank,wood,0,-.116,0,.105,.088,.245,12);
  tube(shank,ink,0,-.237,0,.098,.122,.127,12,1);
  legs.push({thigh,shank,s,f});
 }
 return (t,k)=>{
  for(const {thigh,shank,s,f} of legs){
   const a=t+(s===f?0:PI)+f*.63;
   thigh.rotation.x=sin(a)*k*.68;
   shank.rotation.x=Math.max(0,cos(a))*k*.91*f;
  }
  neck.rotation.x=.32-.117*k*cos(t*2);body.position.y=.65+.084*k*(1+cos(2*t));tail.rotation.x=.21*sin(t*2);
 };
}
function siege(p,col,acc){
 const frame=group(p,0,-.02,0),wheels=[];
 box(frame,wood,0,.479,0,.944,.248,2.037);
 box(frame,gold,0,.528,0,.968,.072,2.077,2);
 for(const s of [-1,1]){
  for(const f of [-1,1]){
   let wheel=group(frame,s*.526,.349,f*.679);wheel.rotation.y=s*PI/2;
   for(const [r,z,c] of [[.34,0,ink],[.296,.033,wood],[.223,.065,brown],[.105,.087,gold]]){
    const a=tube(wheel,c,0,0,z,r,r,.115,14,1);a.rotation.x=PI/2;
   }
   ring(wheel,lightGold,0,0,.144,.246,.016,2);
   for(let k=0;k<6;k++)edge(wheel,0xc17a3d,[0,0,.127],[sin(TAU/6*k)*.233,cos(TAU/6*k)*.233,.13],.028);
   wheels.push(wheel);
   edge(frame,brown,[s*.368,.547,f*.819],[s*.368,1.413,f*.451],.083,.083,6);
   box(frame,gold,s*.375,1.378,f*.484,.201,.127,.194);
  }
  const roof=group(frame,s*.318,1.494,0);roof.rotation.z=-.47*s;
  box(roof,col,0,0,0,.873,.122,1.969,1);
  for(let j=0;j<7;j++)box(roof,col,0,.062,-.926+j*.31,.936,.071,.081,1);
  box(roof,gold,s*.439,.024,0,.088,.147,2.035,2);
  for(let n of [-1,1])box(roof,lightGold,0,.056,.983*n,.932,.103,.069,2);
  box(frame,col,s*.461,1.075,0,.06,.486,.548);
  gem(frame,lightGold,s*.501,1.079,0,.133);
 }
 edge(frame,gold,[0,1.75,-1.13],[0,1.75,1.13],.089,.09,8,2);
 const ram=group(frame,0,.964,.068);
 edge(ram,wood,[0,0,-1.228],[0,0,1.13],.192,.192,14);
 for(let z of [-1,-.64,.5,.94])edge(ram,gold,[0,0,z],[0,0,z+.113],.214,.214,14,2);
 ball(ram,iron,0,0,1.21,.276,.268,.249,1);
 edge(ram,lightGold,[0,0,1.314],[0,0,1.672],.23,.015,7,2);
 let flag=group(frame,0,1.674,-.593);
 tube(flag,gold,0,.353,0,.023,.03,.756,8,2);
 box(flag,acc,0,.513,-.205,.041,.326,.452);box(flag,lightGold,0,.537,-.24,.059,.14,.139,2).rotation.x=.785;
 return (phase,a,k)=>{
  wheels.forEach((w,i)=>w.rotation.z=phase*(i<2?-1:1));
  ram.position.z=.041-.24* Math.sin(a*PI*2);
  flag.rotation.x=-.08+.051*sin(phase*2);
  frame.position.y=-.023+.018*cos(phase*4)*k;
 };
}
// Torsion catapult. The counterweight, sling and crew shield follow a shared axle.
function battery(p,col,acc){
 const frame=group(p),wheels=[];
 box(frame,wood,0,.39,0,1.15,.28,2.16);
 for(const s of [-1,1]){
  box(frame,brown,s*.491,.584,0,.166,.18,2.32);
  box(frame,lightGold,s*.511,.614,.08,.187,.047,2.12);
  for(const d of [-1,1]){
   box(frame,gold,s*.49,.489,d*1.004,.185,.312,.148,2);
   const w=group(frame,s*.607,.321,d*.737);w.rotation.y=s*PI/2;
   for(const [rad,z,color] of [[.333,0,ink],[.297,.028,brown],[.224,.071,wood],[.112,.12,gold]]){
    tube(w,color,0,0,z,rad,rad,.096,16,1).rotation.x=PI/2
   }
   for(let i=0;i<8;i++){
    const a=i*PI/4;edge(w,gold,[0,0,.127],[.26*sin(a),.26*cos(a),.127],.021,.021,7,1);
   }
   ring(w,lightGold,0,0,.117,.261,.026,2);wheels.push(w);
   edge(frame,wood,[s*.445,.564,d*.787],[s*.427,1.471,.121],.128,.136,5);
   edge(frame,lightGold,[s*.499,.591,d*.762],[s*.51,1.47,.091],.041,.055,6,2);
  }
  edge(frame,col,[s*.43,.58,-.75],[s*.43,.66,.79],.106,.13,9);
  const badge=box(frame,col,s*.584,1.07,.153,.059,.576,.554,1);
  badge.rotation.x=.785;gem(frame,lightGold,s*.648,1.08,.161,.164,.44);
  edge(frame,iron,[s*.43,.43,-.02],[s*.43,1.48,.111],.072,.074,7);
  ball(frame,gold,s*.541,1.423,.111,.159,.159,.159,2)
 }
 edge(frame,iron,[-.591,1.404,.091],[.591,1.404,.091],.144,.15,11,1);
 const ax=group(frame,0,1.424,.101);
 box(ax,wood,0,.418,0,.224,2.227,.264);
 for(let y of [-.51,-.06,.49,.99,1.29])box(ax,gold,0,y,0,.246,.097,.291,2);
 ball(ax,brown,0,1.55,0,.382,.355,.179);
 ring(ax,gold,0,1.55,.074,.328,.052,2);
 const rock=mesh(ax,shape('rock',()=>new T.DodecahedronGeometry(.287,0)),iron,0,1.55,.197,1);
 box(ax,iron,0,-.656,0,.643,.316,.455);
 for(const s of [-1,1])box(ax,lightGold,s*.27,-.656,0,.079,.357,.485,2);
 const flag=group(frame,.449,.708,-.883);
 edge(flag,brown,[0,0,0],[0,1.177,0],.038,.032,9);
 box(flag,col,0,.847,-.252,.054,.498,.514,1);
 box(flag,acc,0,.834,-.219,.066,.192,.192).rotation.x=.785;
 return (phase,a,k,dead)=>{
  wheels.forEach((w,i)=>w.rotation.z=phase*(i<2?-1:1));
  const trigger=a>.17&&a<.678?sin((a-.17)/.508*PI):0;
  ax.rotation.x=-1.15+1.53*trigger+.038*sin(phase)*k;
  rock.visible=a<.34||a>.908;flag.rotation.x=-.069+.088*cos(phase);
  frame.position.y=.022*sin(phase*4)*k-.045*trigger;
  frame.rotation.x=-.067*trigger+.46*dead;frame.rotation.z=.81*dead
 }
}

function make(name){
 const root=group(scene),hero=name.startsWith('h')?YQ.heroes[+name.substring(1)]:null;
 const side=name.endsWith('1')&&!hero;
 const champion=name.startsWith('lord')?Number(name.slice(4,-1)):-1;
 const kind=hero?'hero':champion>=0?'chief':name.slice(0,-1);
 const job=hero?hero.job:champion>=0?['锤','枪','剑','锤','剑'][champion]:({pike:'枪',bow:'弓',guard:'盾',ride:'枪',magus:'术',chief:'锤'})[kind];
 const boss=kind==='chief',mounted=kind==='ride',cart=kind==='cart',mage=kind==='magus';
 const [color,hair,cape,style,skin=0xffca99]=hero?heroStyles[hero.id]:
    [boss?([0x564339,0xa02b0c,0x2872c3,0x3e126c,0xe4941c][champion]||0x6d153b):side?0xbd1420:0x017b99,ink,side?0xff6d18:0x25e7e4,boss?'demon':'army',boss?0xc17259:0xffbf89];
 const jewel=hero?parseInt(hero.color.slice(1),16):cape;
 root.rotation.y=1.057;
 if(kind==='engine')return {root,draw:battery(root,color,cape),scale:4.44};
 if(cart)return {root,draw:siege(root,color,cape),scale:3.88};
 const ride=mounted?horse(root,color):null;
 const body=group(root,0,mounted?.786:0,mounted?-.132:0);if(mounted)body.scale.setScalar(.83);
 const hips=group(body,0,.556,0),chest=group(hips,0,0,0),head=group(chest,0,.986,0);
 face(head,skin,hair,style,cape,jewel,hero?jewel:0x46261f,!hero);
 let hairAnim;
 if(champion>=0){
  const c=[0x674025,0xc43211,0xd6eaff,0x2e164f,0xe7bc73][champion];hairAnim=hairdo(head,color,c,0x891a29,['ape','tiger','spike','spider','sun'][champion],jewel);
  const r=ring(chest,champion===2?silver:lightGold,0,1,-.42,.82,.041,2);
  for(let i=-3;i<=3;i++)edge(chest,color,[sin(i*.37)*.76,1+cos(i*.37)*.76,-.42],[sin(i*.37)*1.08,1+cos(i*.37)*1.08,-.42],.138,.005,7,2);
 }else if(!hero||style==='helm')hairAnim=helmet(head,color,boss?0xff3918:cape,kind);
 else hairAnim=hairdo(head,color,hair,cape,style,jewel);
 if(mage){
   tube(head,0x4d2141,0,.511,0,.071,.724,.457,10);
   tube(head,gold,0,.295,0,.718,.746,.049,10,2);
 }
 const mantle=group(chest,0,.559,-.24);
 if(hero||boss||mounted||kind==='pike'){
  for(let i=-1;i<=1;i++){
   tuft(mantle,cape,[[i*.147,-.018,0],[i*.219,-.244,-.179],[i*.268,-.504,-.387],[i*.337,-.669,-.626]],[.133,.17,.157,.012],0,.36);
  }
  tube(chest,cape,0,.57,0,.378,.43,.141,18);
 }
 tube(chest,ink,0,.272,0,.402,.296,.512);
 tube(chest,color,0,.348,0,.419,.323,.342,14,1);
 tube(chest,gold,0,.209,0,.369,.357,.042,14,2);
 for(let j=0;j<3;j++){
  tube(hips,color,0,.08-j*.091,0,.323+j*.035,.361+j*.035,.123,14,1);
  tube(hips,j===2?gold:ink,0,.025-j*.091,0,.361+j*.035,.365+j*.035,.033,14,1);
 }
 tube(chest,brown,0,.145,0,.351,.357,.099,14);
 gem(chest,lightGold,0,.169,.362,.091,.55);
 for(let s of [-1,1]){
  edge(chest,gold,[s*.30,.559,.182],[0,.237,.39],.033,.033,8,2);
 }
 if(hero?.id===2)for(let i=-2;i<=2;i++)tuft(hips,hair,[[.034*i,.032,-.192],[i*.169,-.078,-.516],[i*.258,.211,-.8],[i*.316,.572+cos(i)*.259,-.988]],[.087,.13,.178,.004]);
 if([1,3,24].includes(hero?.id))for(const s of [-1,1])for(let j=0;j<5;j++){
  const c=hero.id===3?lightGold:hero.id===24?jewel:(j%2?red:0xffba1b);
  tuft(chest,c,[[s*.232,.421,-.224],[s*.536,.391,-.448],[s*(1.03-.122*j),1.06-j*.214,-.595]],[.051,.157,.003],1,.58);
 }
 const legs=[],arms=[];
 for(const s of [-1,1]){
  let leg=group(hips,s*(mounted?.346:.176),-.071,0);
  tube(leg,dark,0,-.115,0,.159,.123,.265);
  let shin=group(leg,0,-.226,0);
  tube(shin,brown,0,-.092,0,.14,.128,.172);
  tube(shin,gold,0,-.036,0,.155,.151,.052,14,2);
  ball(shin,ink,0,-.17,.054,.137,.106,.197,1);
  legs.push({leg,shin,s});
  const sh=group(chest,s*.373,.436,.033),arm=group(sh,0,-.262,0);
  ball(sh,color,0,-.034,0,.202,.203,.211,1);
  tube(sh,gold,0,-.101,0,.199,.214,.061,14,2);
  tube(sh,color,0,-.192,0,.163,.11,.174);
  tube(arm,brown,0,-.103,0,.113,.131,.192);
  tube(arm,lightGold,0,-.151,0,.134,.128,.062,12,2);
  let fist=group(arm,0,-.22,0);ball(fist,skin,0,0,0,.124,.121,.124);
  arms.push({sh,arm,fist,s});
 }
 const weapon=buildWeapon(arms[0].fist,job,color,cape,jewel,!!hero);
 let sword=null;
 if(job==='盾'||boss)sword=buildWeapon(arms[1].fist,'剑',color,cape,silver,false);
 if(job==='弓'){
  const quiver=group(chest,.17,.43,-.372);quiver.rotation.z=-.29;
  tube(quiver,brown,0,0,0,.151,.129,.643);tube(quiver,gold,0,.29,0,.164,.169,.063,12,2);
  for(let n=-1;n<=1;n++)edge(quiver,cream,[n*.064,.29,.01],[n*.116,.66+.073*n,.013],.027,.046);
 }
 function draw(t,a,k,dead=0){
  const moving=k>0;
  const cycle=sin(t),lift=Math.max(0,sin(a*PI)),sw=Math.max(0,Math.min(1,(a-.22)*5.1))*Math.min(1,(1-a)*2.48),wind=Math.min(1,a*4)*Math.max(0,1-(a-.245)*6.45);
  const stab=sw-.49*wind;
  hips.position.y=.556+(moving?.077*Math.abs(cycle):.017*cos(t))-.048*lift-.38*dead;
  hips.position.z=stab*.142;
  hips.rotation.x=(moving?.084:.007)+stab*.178-dead*1.47;
  hips.rotation.z=(moving?-.061*cycle:0)+dead*.55;
  chest.rotation.y=.065*cycle*k+stab*.32;
  head.rotation.set((moving?cos(t*2)*.039:0)-.079-.12*stab,-.249-.071*sin(t)-stab*.145,cycle*.03);
  hairAnim.rotation.x=(moving?.172:.028)+sin(t*2)*.087-.126*stab;
  mantle.rotation.x=.088+.37*k+.16*cos(t*2.1)+.31*sw;
  for(const {s,leg,shin} of legs){
   const advance=cycle*s*k;
   leg.rotation.x=mounted?-.94:-.091+advance*.713+s*stab*.44;
   leg.rotation.z=s*(mounted?.405:.112);
   shin.rotation.x=mounted?1.153:Math.max(0,cos(t)*s)*.795*k+.12;
  }
  for(const {s,sh,arm,fist} of arms){
   let up=job==='弓'?.997:job==='盾'?.52:job==='辅'||job==='术'?.60:.412;
   sh.rotation.z=.19*s;
   sh.rotation.x=-up+.21*s*cycle*k-(s<0?stab*.74:.35*stab);
   if(job==='弓'&&s>0)sh.rotation.x=-.83+wind*.67;
   arm.rotation.x=-.568-.152*lift;
   fist.rotation.x=-(sh.rotation.x+arm.rotation.x);
   fist.rotation.z=-sh.rotation.z;
  }
  const ready=job==='枪'?(mounted?.635:.78):job==='剑'?.827:job==='盾'?-.144:job==='锤'?.962:job==='弓'?.18:.87;
  weapon.rotation.x=ready+sin(t)*.052+(job==='弓'?-.16*wind:job==='盾'?-.352*wind+.184*sw:job==='枪'?-.41*wind+(mounted?.69:.551)*sw:job==='剑'||job==='锤'?-1.56*wind+.852*sw:-1.54*wind+.32*sw);
  weapon.scale.y=mounted?1.19:(job==='枪'?.94:1);
  weapon.rotation.z=job==='盾'?.062:.104+.168*wind;
  if(sword){sword.rotation.x=.835-.641*wind+.708*sw;sword.scale.y=.849;}
  if(ride){ride(t,k);body.position.y=.784+k*.083*(1+cos(t*2))}
 }
 return {root,draw,scale:mounted?4.18:boss?3.76:hero?3.70:3.59};
}


// 12 running, 9 attacking, 5 idling and 4 knockdown frames, six columns by five rows.
let live=null;
const cache=new Set();
function dispose(){
 if(live){
  live.root.traverse(m=>{if(m.geometry&&!cache.has(m.geometry))m.geometry.dispose()});
  scene.remove(live.root);live=null;
 }
}
function start(name){
 dispose();live=make(name);for(const g of shapes.values())cache.add(g);
 const hh=live.scale/2,cy=live.scale*.323;
 Object.assign(cam,{left:-hh+.144,right:hh+.144,top:hh,bottom:-hh});
 cam.position.set(0,cy+3.94,12);cam.lookAt(0,cy,0);cam.updateProjectionMatrix();
}
function frame(i){
 const walk=i<12,hit=i>=12&&i<21,dead=i>=26;
 const phase=walk?i*TAU/12:hit?0:(i-21)*TAU/5,a=hit?(i-11)/9:0;
 live.draw(phase,a,walk?1:0,dead?(i-25)/4:0);renderer.render(scene,cam)
}
const ids=['engine0','guard0','pike0','bow0','ride0','cart0','magus0','chief0','guard1','pike1','bow1','ride1','cart1','magus1','chief1',...Array.from({length:10},(_,i)=>'lord'+Math.floor(i/2)+(i%2)),...YQ.heroes.map(h=>'h'+h.id)];
function paint(names,size,frames,cols,bg){
 renderer.setSize(size*2,size*2);
 const dest=document.createElement('canvas');dest.width=size*cols;dest.height=size*Math.ceil(names.length*frames.length/cols);
 const g=dest.getContext('2d');g.imageSmoothingQuality='high';
 if(bg){g.fillStyle=bg;g.fillRect(0,0,dest.width,dest.height)}
 let i=0;
 for(const name of names){
  start(name);
  for(const j of frames){
   frame(j);
   const x=(i%cols)*size,y=Math.floor(i/cols)*size;
   g.save();g.shadowBlur=size*.01;g.shadowColor='rgba(34,12,22,.9)';g.shadowOffsetY=size*.009;g.drawImage(renderer.domElement,x,y,size,size);g.restore();
   if(bg){g.fillStyle='#221c30';g.font='16px monospace';g.fillText(name+' / '+j,x+8,y+21)}
   i++;
  }
 }
 dispose();
 return dest.toDataURL('image/png').split(',')[1];
}
window.studio={paint,ids};

