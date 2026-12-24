// Six original animated familiars. Units are made of tapered splines, articulated
// joints, curved plumage and faceted metal. The atlas baker needs WebGL only here.
import * as T from './vendor/three/three.module.js';
const {PI,sin,cos,abs,pow,sqrt,min,max}=Math,TAU=PI*2,SS=[-1,1];
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),vec=p=>p.isVector3?p:v(...p);
const scene=new T.Scene(),cam=new T.OrthographicCamera(-6.4,6.4,3.6,-3.6,.1,100);
cam.position.set(0,1,21);cam.lookAt(0,0,0);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setClearColor(0x000000,0);
const geo=new Map(),mat=new Map(),geos=[],VY=v(0,1,0),VZ=v(0,0,1),VX=v(1,0,0);
const W=0xfff7cc,A=0x8fffe9,G=0xc58623,L=0xffca4d,Y=0xffe895,K=0x042432,J=0x0d8a87,F=0x3eede7,D=0x075d6a,SKY=0x70d8ff;
function material(c,gloss=0){
 const id=[c,gloss].join('.');
 if(!mat.has(id)){
  const base=new T.Color(c).convertLinearToSRGB();
  mat.set(id,new T.ShaderMaterial({
   uniforms:{base:{value:base},gloss:{value:gloss}},side:T.DoubleSide,
   vertexShader:[
    'varying vec3 N;varying vec3 P;',
    'void main(){vec4 p=modelViewMatrix*vec4(position,1.0);N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*p;}'
   ].join('\n'),
   fragmentShader:[
    'uniform vec3 base;uniform float gloss;varying vec3 N;varying vec3 P;',
    'void main(){',
    'vec3 n=normalize(N);if(n.z<0.0)n=-n;',
    'vec3 lit=normalize(vec3(.29,.71,.67));vec3 side=normalize(vec3(-.57,.41,-.43));',
    'float lum=dot(n,lit);float hot=max(0.0,dot(n,side));',
    'float rim=pow(max(0.0,1.0-n.z),2.0);float spec=pow(max(0.,dot(n,normalize(lit+vec3(0.,0.,1.)))),20.);',
    'float spec2=pow(max(0.,dot(n,normalize(vec3(-.76,.21,.62)))),11.0);',
    'vec3 high=normalize(base+.015);',
    'vec3 color=base*(.68+.37*max(lum,0.0)+.23*min(lum,0.0))+high*.14*smoothstep(.55,.89,lum);',
    'color*=mix(vec3(.63,.8,1.),vec3(1.11,1.07,1.),smoothstep(-.42,.24,lum));',
    'color+=vec3(1.,.93,.7)*(.07+.33*gloss)*spec+(high+.11)*spec2*.25;',
    'color+=high*(rim*.4+hot*.51)+vec3(.6,.91,1.)*rim*.24;',
    'if(gloss>1.0)color=mix(color,base+vec3(.21),.73);',
    'gl_FragColor=vec4(color,1.);}'
   ].join('\n')
  }));
 }
 return mat.get(id);
}
function group(parent,x=0,y=0,z=0){const q=new T.Group();q.position.set(x,y,z);parent.add(q);return q}
function mesh(p,geom,c,x=0,y=0,z=0,m=0){
 const q=new T.Mesh(geom,material(c,m));q.position.set(x,y,z);p.add(q);return q
}
function cached(k,f){if(!geo.has(k))geo.set(k,f());return geo.get(k)}
function ell(p,c,x,y,z,w,h=w,d=w,m=0){
 const q=mesh(p,cached('uv',()=>new T.SphereGeometry(1,24,16)),c,x,y,z,m);
 q.scale.set(w,h,d);return q
}
function gem(p,c,x,y,z,w,h,d,m=1.2){
 const q=mesh(p,cached('gem',()=>new T.OctahedronGeometry(1)),c,x,y,z,m);q.scale.set(w,h,d);return q;
}
function loop(p,c,x,y,z,r,t,m=1){
 const o=mesh(p,cached('tor'+t/r,()=>new T.TorusGeometry(1,t/r,10,52)),c,x,y,z,m);o.scale.setScalar(r);return o
}
function cyl(p,c,a,b,r,top,m=0,n=14){
 const A=vec(a),B=vec(b),pos=A.clone().lerp(B,.5),d=B.clone().sub(A);
 const q=mesh(p,cached([top,r,n].join('|'),()=>new T.CylinderGeometry(top,r,1,n)),c,pos.x,pos.y,pos.z,m);
 q.scale.y=d.length();q.quaternion.setFromUnitVectors(VY,d.normalize());return q
}
function surface(p,c,verts,ix,m){
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setIndex(ix);geom.computeVertexNormals();
 geos.push(geom);return mesh(p,geom,c,0,0,0,m)
}
function profile(a,t){
 const j=t*(a.length-1),n=Math.floor(j),f=j-n;
 return a[n]+((a[n+1]??a[n])-a[n])*f
}
function horn(p,c,pts,rad,m=0,squash=1,steps=0,axis){
 const line=new T.CatmullRomCurve3(pts.map(vec));
 const len=steps||pts.length*3,sides=rad[0]>.23?20:10;
 const F=line.computeFrenetFrames(len,false);
 let xyz=[],ix=[];
 for(let j=0;j<=len;j++){
  const t=j/len,loc=line.getPointAt(t),r=profile(rad,t);
  const ax=axis?F.tangents[j].clone().cross(axis).normalize():F.normals[j];
  const az=axis?F.tangents[j].clone().cross(ax).normalize():F.binormals[j];
  for(let k=0;k<sides;k++){
   const a=TAU*k/sides;
   const s=loc.clone().addScaledVector(ax,r*cos(a)).addScaledVector(az,r*sin(a)*squash);
   xyz.push(s.x,s.y,s.z);
   if(j<len){
    const q=j*sides+k,b=j*sides+(k+1)%sides;
    ix.push(q,b,q+sides,b,b+sides,q+sides)
   }
  }
 }
 return surface(p,c,xyz,ix,m);
}
// Curved, tapered blade with a raised central spine. Used for feathers and plate mail.
function quill(p,c,pts,width,side=VY,m=0,vein=0,ridge=.32){
 const path=new T.CatmullRomCurve3(pts.map(vec));
 const n=16,xyz=[],ix=[],rail=[];
 for(let i=0;i<=n;i++){
  const t=i/n,origin=path.getPointAt(t),a=path.getTangentAt(t);
  const up=side.clone().cross(a).normalize(),b=a.clone().cross(up).normalize();
  const w=width*(.20+.81*sin(PI*pow(t,.82)))*(1-t*t*t);
  for(let j=0;j<5;j++){
   const flag=(j-2)/2;
   const q=origin.clone().addScaledVector(b,flag*w).addScaledVector(up,w*ridge*(1-abs(flag)));
   xyz.push(q.x,q.y,q.z);if(j===2&&i%4===0)rail.push(q);
   if(i<n&&j<4){const k=i*5+j;ix.push(k,k+1,k+5,k+1,k+6,k+5)}
  }
 }
 surface(p,c,xyz,ix,m);
 if(vein)horn(p,vein,rail,[width*.062,width*.042,.001],1);
}
function limb(p,c,join,elbow,tip,r,diff=0){
 const from=vec(join),to=vec(elbow),end=vec(tip);
 cyl(p,c,from,to,r,r*.62);ell(p,c,...to.toArray(),r*.67);
 cyl(p,c,to,end,r*.67,r*.37);
 const part=group(p,...end.toArray());
 part.quaternion.setFromUnitVectors(VY,to.clone().sub(end).normalize());part.rotateY(diff);
 return part
}
function talon(p,c,r){
 ell(p,c,0,.01,0,1.2*r,.95*r,1.14*r);
 for(let k=-1;k<=1;k++){
  horn(p,c,[[k*r*.57,.02,0],[k*r,-r*.28,r*1.12],[k*r*1.26,-r*.88,r*1.85]],[.49*r,.45*r,.26*r]);
  horn(p,Y,[[k*r*1.26,-r*.88,r*1.85],[k*r*1.27,-r*1.37,r*1.91],[k*r*1.09,-r*1.97,r*1.39]],[.33*r,.23*r,.002],1);
 }
}
function eye(p,s,x,y,z,r,ang,col,dir=.58){
 const q=group(p,x*s,y,z);q.rotation.y=s*dir;q.rotation.z=ang*s;
 ell(q,0x150c23,0,0,0,r,r*.52,r*.27);
 ell(q,col,-r*.074,0,r*.17,r*.79,r*.345,r*.19,1.4);
 ell(q,0x2a1b25,-s*r*.07,0,r*.354,r*.116,r*.27,r*.035);
 ell(q,W,-s*r*.21,r*.046,r*.375,r*.11,r*.092,r*.032,1.6);
}
function dragon(p,t){
 const phi=TAU*t;
 const path=new T.CatmullRomCurve3([
  v(2.64,.28+sin(phi-.84)*.44,2.3),
  v(1.81,-.11+sin(phi-1.15)*.33,1.69),
  v(.21,.34+sin(phi-1.9)*.71,1.24),
  v(-.29,1.17+sin(phi-2.52)*.83,-.43),
  v(-2.38,.67+sin(phi-2.74)*.99,-1.3),
  v(-3.18,-.89+sin(phi-3.75)*.99,-.55),
  v(-4.18,-1.34+sin(phi-4.62)*.79,.49),
  v(-5.16,-.34+sin(phi-5.2)*1.12,.93),
  v(-5.49,.41+sin(phi-5.95)*1.55,.86)
 ]);
 const points=path.getSpacedPoints(35);
 horn(p,D,points,[.52,.46,.445,.4,.34,.22,.01],.8,1,102);
 let lastQ,lastDir;
 for(let j=0;j<=51;j++){
  const u=j/52,z=path.getPointAt(u),dir=path.getTangentAt(u).negate();
  const w=profile([.53,.47,.455,.405,.365,.24,.064],u);
  const part=group(p,...z.toArray());
  if(!lastQ)part.lookAt(z.clone().add(dir));
  else part.quaternion.setFromUnitVectors(lastDir,dir).multiply(lastQ);
  lastQ=part.quaternion.clone();lastDir=dir;
  part.rotateZ(.19*sin(u*19+phi));
  const angles=[-2.28,-1.56,-.78,0,.78,1.56,2.28];
  for(const angle of angles){
   const a=angle+.20*(j%2);
   const b=group(part);b.rotation.z=a;
   const col=abs(angle)>1.7?0x8cdfcd:j%6===0?L:j%2?J:0x17b4a3;
   ell(b,col,0,w*.92,0,w*.484,.116*w,.218,.93).rotation.x=.099;
   if(j%3===0&&abs(angle)<1.6){
    ell(b,0x63ffdd,0,w*1.031,-.105,w*.18,.026,.06,1.36)
   }
  }
  ell(part,Y,0,-w*.82,0,w*.71,w*.2,.248,.58);
  if(j%2===1){
   quill(part,j%4===1?L:F,[[0,.80*w,.16],[0,w*1.26,-.11],[0,w*(1.8+.39*sin(19*u+phi)),-.62]],.181,VZ,.86,W);
   for(const side of SS){
    horn(part,A,[[w*.64*side,w*.58,.18],[w*.91*side,w*.87,-.06],[w*1.15*side,w*.99,-.34]],[w*.135,w*.12,.001],.6)
   }
  }
  if(j===6||j===27){
   const claws=group(p,...z.toArray());
   for(const s of SS){
    const off=sin(phi+s+j*.063),dx=(j===6?.29:-.47)+.43*s;
    const bow=[dx-.55,-.52+s*.14,.73*s],end=[dx-.06+.54*off,-1.16+s*.25+.21*cos(phi+s),.97*s];
    const a=[.09*s,0,s*.26];
    const paw=limb(claws,D,a,bow,end,.224,.74+s*.34);
    ell(claws,J,...a,.295,.329,.23,.71);
    horn(claws,J,[a,[dx-.19,-.39,.61*s],bow],[.237,.204,.142],.75);
    const k=group(claws,...bow);k.rotation.z=off*.4;
    horn(k,L,[[0,.07,.02],[-.08,.071,.13],[-.32,.3,.18]],[.126,.081,.003],1);
    loop(paw,L,0,.128,0,.154,.052).rotation.x=PI/2;
    loop(paw,G,0,.216,0,.143,.031).rotation.x=PI/2;
    for(let n=0;n<3;n++)quill(paw,n===2?Y:A,[[0,.17,0],[-.167,.31,-.15-n*.06],[-.33,.44,.025-.52-n*.11]],.073,VY,.5);
    talon(paw,0xcb9336,.167);
   }
  }
 }
 // Sculpted dragon skull, hinged jaw, flared eyebrows, antlers and whiskers.
 const nose=points[0],head=group(p,...nose.toArray());head.rotation.order='YXZ';
 head.rotation.y=.85+.24*cos(phi-.6);head.rotation.x=-.14*sin(phi)+.055;head.rotation.z=-.13+.071*cos(phi);
 head.scale.setScalar(1.09);
 ell(head,J,0,.096,.18,.67,.66,.714,.82);
 ell(head,D,0,-.06,.74,.557,.363,.655,.6);
 ell(head,0x54d7c4,0,.13,.92,.364,.296,.718,.87);
 ell(head,D,0,.111,1.509,.436,.231,.311,.76);
 ell(head,0x591b32,0,-.147,.98,.47,.17,.714);
 ell(head,0xde4f54,0,-.242,1.07,.359,.106,.58);
 const jaw=group(head,0,-.182,.33);
 jaw.rotation.x=.22+.35*sin(t*PI)+.1*sin(3*phi);
 ell(jaw,J,0,-.092,.64,.452,.189,.813,.85);
 ell(jaw,0xf68167,0,.077,.71,.366,.085,.701);
 horn(jaw,Y,[[0,-.201,.12],[0,-.32,.69],[0,-.36,1.22],[0,-.17,1.46]],[.26,.29,.175,.01],1,.42);
 for(const side of SS){
  const s=side;
  ell(head,0x0f2534,s*.208,.241,1.676,.097,.091,.119,.77);
  eye(head,s,.5,.245,.665,.239,.29,0xffaa1b,.72);
  horn(head,G,[[s*.266,.25,.93],[s*.48,.433,.71],[s*.725,.555,.23],[s*.87,.642,-.046]],[.022,.105,.136,.002],1);
  horn(head,L,[[s*.248,.289,.904],[s*.51,.453,.72],[s*.758,.59,.23],[s*.944,.78,.02]],[.018,.054,.086,.001],1);
  for(let j=0;j<5;j++){
   const x=(.368-.03*j)*s,z=1.46-j*.17;
   cyl(head,W,[x,-.098,z],[x,-.457+(j%2)*.179,z+.061],.075,.005,.85);
   cyl(jaw,Y,[x,.088,z-.273],[x,.295-.104*(j%2),z-.225],.061,.004,.75)
  }
  horn(head,L,[[s*.54,.023,.62],[s*.61,.006,.82],[s*.485,-.011,1.51],[s*.266,.012,1.744]],[.03,.068,.049,.008],1);
  // Beard and long silk whiskers.
  for(let j=0;j<11;j++){
   const h=.79-j*.125,x=.47+sin(j*PI/11)*.3,y2=h*1.48+sin(phi+j)*.12;
   const a=[[s*x*.61,h*.51,.46],[s*x,h,.07],[s*(x+.12),y2,-.42],[s*(x+.28+sin(j)*.16),y2+.089+cos(j+phi)*.18,-1.11-.58*sin(j*.83)]];
   quill(head,[A,0xb3fff3,W,J][j%4],a,.199+j*.003,VY,.5,j%3?0:Y);
  }
  horn(head,Y,[[s*.372,.061,1.53],[s*.71,.041,1.7],[s*1.29,.065+sin(phi)*.31,1.3],[s*1.78,-.251+sin(phi-1)*.53,-.22],[s*1.88,-.81+sin(phi-2)*.74,-1.44]],[.045,.031,.027,.012,.001],1.35);
  // Branched horns sweep backwards.
  horn(head,L,[[s*.36,.547,.048],[s*.49,1.02,-.21],[s*.544,1.15,-.763],[s*.71,1.94,-1.89]],[.164,.13,.122,.003],1);
  horn(head,L,[[s*.48,.971,-.231],[s*.481,1.352,-.398],[s*.416,1.845,-.866]],[.079,.068,.003],1);
  horn(head,Y,[[s*.544,1.15,-.763],[s*.926,1.26,-.966],[s*1.01,1.764,-1.311]],[.069,.046,.001],1);
  quill(head,0x3ad7bd,[[s*.421,.36,-.02],[s*.817,.66,-.204],[s*1.21,.902,-.31]],.173,VY,.72,L);
  for(let j=0;j<4;j++)horn(jaw,j%2?A:W,[[s*j*.075,-.162,1.26-j*.073],[s*j*.083,-.52,1.089-j*.11],[s*j*.112,-.7+sin(phi-j)*.27,.23-j*.08]],[.117,.077,.003],.51)
 }
 gem(head,L,0,.65,.564,.186,.311,.131,.9);
 gem(head,F,0,.66,.619,.131,.228,.126,1.25);
 for(let j=-1;j<=1;j++)quill(head,j?A:Y,[[j*.15,.46,.36],[j*.23,.92,-.1],[j*.36,.84,-.81],[j*.388,1.16,-1.2]],.17,VY,.82,W)
}

function model(id,t){
 const root=group(scene);
 if(id===0)dragon(root,t);
 if(id===1||id===3)bird(root,t,id===3);
 if(id===2||id===5)spirit(root,t,id===5);
 if(id===4)weapon(root,t);
 return root;
}
// Use one orthographic frame for the entire clip, including the wing tips
// and tail at their extremes. Sampling each mesh avoids size pulsation.
function release(root){
 for(const g of geos)g.dispose();
 geos.length=0;scene.remove(root);root.clear()
}
function fit(id){
 let x0=1e5,x1=-1e5,y0=1e5,y1=-1e5;
 const m=new T.Matrix4(),q=v();
 cam.updateMatrixWorld(true);
 for(let f=0;f<24;f++){
  const root=model(id,f/23);root.updateMatrixWorld(true);
  root.traverse(o=>{
   if(o.isMesh){
    const a=o.geometry.attributes.position;
    m.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
    for(let i=0;i<a.count;i++){
     q.fromBufferAttribute(a,i).applyMatrix4(m);
     x0=min(x0,q.x);y0=min(y0,q.y);x1=max(x1,q.x);y1=max(y1,q.y)
    }
   }
  });
  release(root)
 }
 const scale=min(12.04/(x1-x0),6.72/(y1-y0));
 return {scale,x:-scale*(x0+x1)/2,y:-scale*(y0+y1)*.50057}
}
function paint(ids,frames,cols,w,bg=null){
 const sizes=Object.fromEntries(ids.map(id=>[id,fit(id)]));
 const h=w*9/16;
 renderer.setSize(w*1.5,h*1.5,false);
 const can=document.createElement('canvas');can.width=w*cols;can.height=h*Math.ceil(ids.length*frames.length/cols);
 const ctx=can.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';
 if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,can.width,can.height)}
 let i=0;
 for(const id of ids)for(const f of frames){
  const root=model(id,f/23),a=sizes[id];
  root.scale.setScalar(a.scale);root.position.set(a.x,a.y,0);
  renderer.render(scene,cam);
  if(renderer.getContext().isContextLost())throw Error("WebGL context lost");
  const x=i%cols*w,y=Math.floor(i/cols)*h;
  ctx.drawImage(renderer.domElement,x,y,w,h);
  if(!bg){
   const a=ctx.getImageData(x,y,w,h).data;let n=0,ed=0;
   for(let z=3;z<a.length;z+=4)if(a[z]>90){
    n++;const pixel=(z-3)/4;
    if(pixel<w||pixel>=w*(h-1)||pixel%w===0||pixel%w===w-1)ed++;
   }
   if(ed>0)throw Error('Clipped '+id+'/'+f+' pixels '+ed);
   if(n<w*h*.012)throw Error('Empty frame '+id+'/'+f);
  }
  if(bg){ctx.fillStyle='#ddd';ctx.font='14px sans-serif';ctx.fillText(id+' / '+f,x+14,y+21)}
  i++;
  release(root);
 }
 return can.toDataURL('image/png').split(',')[1]
}
window.spirits={paint};

function bird(parent,t,gold){
 const root=group(parent),phi=TAU*t;
 const red=gold?0x934321:0xcc2b16,russet=gold?0x593123:0x831430,orange=gold?0xffae2f:0xf25813;
 const top=gold?0xffdb77:0xff9324,low=gold?0xffe590:0xff7823;
 const wing=sin(phi*1.34-.35),lag=sin(phi*1.34-1.46);
 root.rotation.order='YXZ';root.rotation.y=.28+.29*sin(phi-.9);root.rotation.z=.1*sin(phi+.6);
 root.position.set(.16,.03-.25*wing+.12*cos(phi),0);root.scale.setScalar(.935);
 ell(root,red,0,0,-.02,.658,.682,1.49,.73).rotation.x=-.27;
 ell(root,orange,0,-.283,.561,.602,.549,.88,.74);
 for(const s of SS){
  // A two-joint wing changes sweep as well as elevation. Each vane has a
  // raised midrib and trails the outer phalanges by an increasing phase.
  const arm=group(root,s*.33,.12,.12);
  const alpha=.47+wing*.46,beta=-.37+lag*.54;
  arm.rotation.z=s*alpha;
  arm.rotation.y=s*(.01+.14*lag);
  const wrist=group(arm,s*1.92,.12,.04);wrist.rotation.z=s*beta;
  const span=gold?3.3:3.17;
  horn(arm,red,[[0,.08,-.13],[s*.85,.127,.02],[s*1.96,.072,.13]],[.37,.34,.21],.74);
  horn(arm,L,[[0,.14,.1],[s*.84,.33,.23],[s*1.95,.21,.21]],[.106,.089,.047],1);
  for(let j=0;j<14;j++){
   const u=j/13,x=u*1.92,rise=-1.25+.61*u+.23*lag;
   const path=[[s*x,.18,.22],[s*(x+.27),-.35,.1],[s*(x+.63),rise*.81,-.75],[s*(x+1.06),rise,-1.11]];
   quill(arm,[red,orange,low,orange][j%4],path,.292,VX,.59,j%2?Y:0)
  }
  for(let j=0;j<11;j++){
   const u=j/10,x=1.78*u,span=.65-.19*u;
   quill(arm,j%3===0?Y:top,[[s*x,.25,.31],[s*(x+.39),.12,.37],[s*(x+.93),-span,-.011]],.201,VX,.89,j%3?L:0)
  }
  for(let j=0;j<19;j++){
   const u=j/18,h=sin(phi*1.34-1.11-u*.47)*.31;
   const X=span*(.44+.59*u)+.12*sin(j*1.77),Y0=.26+1.74*(u-1)+h;
   quill(wrist,[red,orange,top,orange,low][j%5],
    [[s*u*.67,.04,.011],[s*(.83+u*.77),Y0*.37,-.18],[s*X*.84,Y0*.72,-1.04+u*.69],[s*X,Y0+.29*(u-.5),-1.31+u*.68]],
    .205+.114*(1-u),VY,.84,j%2===0?Y:0)
  }
  for(let j=0;j<11;j++){
   const u=j/10;
   quill(wrist,j%3?top:Y,[[s*u*.67,.16,.17],[s*(.51+.71*u),.021+(u-.5)*.38,.26],[s*(.79+u*.86),-.76+1.01*u,-.28]],.183,VY,.8,j%2?W:0)
  }
  quill(wrist,G,[[0,.14,.29],[s*.49,.342,.28],[s*1.53,.26,.139],[s*2.44,.4,.02]],.124,VY,.96,Y);
  loop(wrist,L,s*.25,.11,.279,.23,.044);
  gem(wrist,gold?F:0xff4618,s*.25,.11,.302,.167,.215,.114);
  // Flight coverts over the chest.
  for(let j=0;j<9;j++){
   const h=.4-j*.084;
   quill(root,j%3?low:Y,[[.26*s,h+.21,.88],[.61*s,h,.85],[s*(.903+.33*sin(j*.431)),h-.161,.073]],.145,VY,.89,j%2?0:Y)
  }
  const paw=limb(root,G,[s*.29,-.44,.28],[s*.43,-.71,-.222],[s*.514,-.884+.15*wing,.303+sin(phi)*.28],.139);
  talon(paw,L,.144);
 }
 // Tail fans and long trailing sun ribbons.
 for(let i=-6;i<=6;i++){
  const k=i/6,u=k*2,fan=gold?1.54:2.41,a=sin(i+phi);
  const P=[0,-.13,-.64],Q=[.31*u,-.65+.17*sin(6*k),-1.36],
   B=[.61*u+.32*sin(phi+k),-.87-.56*abs(k)+a*.17,-1.98],C=[u*fan*.59+.34*sin(phi+.53*k),gold?-1.65+abs(k)*.5:-2.45+.84*abs(k)+.39*sin(k*4+phi),-3.16+k*.31];
  quill(root,i%2===0?orange:red,[P,Q,B,C],.284,VX,.64,Y);
  if(!gold){
   const X=C[0],Y0=C[1],Z=C[2];
   const end=[X+.53*sin(phi+k*3),Y0-.36-.32*a,Z-.88];
   quill(root,i%3===0?L:top,[P,B,C,end],.127,VX,.75,Y);
   const g=ell(root,0xfe9b25,...C,.116,.177,.099,1);g.rotation.z=k*.72;
   gem(root,W,X,Y0,Z+.082,.067,.106,.031)
  }
 }
 const head=group(root,0,.11+.048*wing,1.22);
 head.rotation.y=.31+.17*cos(phi);head.rotation.x=.08+.2*sin(phi-.98);
 ell(head,gold?Y:orange,0,.122,.13,.475,.503,.615,.74);
 const plumage=gold?W:Y;
 for(let j=0;j<9;j++){
  const k=(j-4)/4,x=sin(k*PI/2)*.45;
  quill(head,j%3?plumage:low,[[x*.6,.31,.21],[x,.58-.51*abs(k),-.08],[x*1.52,.76-abs(k)*.97,-.33],[x*1.85,.89-1.48*abs(k),-.78]],.176,VY,.72,j%2?L:0)
 }
 for(const s of SS){
  eye(head,s,.324,.15,.478,.197,.33,gold?F:0xffdd69);
  horn(head,russet,[[s*.157,.158,.687],[s*.336,.277,.56],[s*.615,.343,.151]],[.029,.085,.002],.78);
  horn(head,L,[[s*.157,.195,.687],[s*.336,.355,.56],[s*.669,.433,.051]],[.028,.079,.001],1);
  for(let j=0;j<6;j++){
   const u=j/5;
   quill(head,j%2?top:plumage,[[s*.223,.01-u*.13,.5],[s*.465,.029-.4*u,.16],[s*(.551+.24*u),.101-u*.762,-.26]],.097,VY,.91,W)
  }
 }
 horn(head,0x662620,[[0,-.094,.42],[0,-.133,.81],[0,-.14,1.103]],[.267,.191,.006],.5,.72);
 horn(head,L,[[0,.091,.471],[0,.051,.846],[0,-.051,1.04],[0,-.341,1.154]],[.272,.213,.13,.001],1,.94);
 horn(head,0xc76c1c,[[0,-.199,.41],[0,-.23,.68],[0,-.21+sin(phi)*.068,.98]],[.183,.152,.004],1,.5);
 for(let j=-1;j<=1;j++){
  const h=1.08+(j===0?.47:0);
  quill(head,j===0?L:top,[[j*.145,.38,.18],[j*.21,.75,-.21],[j*.33,h*.83,-.86],[j*.51,h+.18*sin(phi),-1.423]],.103,VY,1,Y)
 }
 gem(head,gold?SKY:Y,0,.38,.65,.086,.228,.084,1.21)
}

function spirit(parent,t,deer){
 const root=group(parent),phi=TAU*t;
 const fur=deer?0x90c9ff:0xffe6ed,light=deer?0xf3faff:0xfffbee;
 const mid=deer?0x605bdd:0xf05f98,mark=deer?0x4c65cf:0xc62c70,bright=deer?0x9bffff:0xffaee2;
 const jump=sin(PI*t);
 root.rotation.order='YXZ';root.rotation.y=(deer?1.19:.89)+.155*sin(phi-1.3);root.rotation.z=-.077*cos(phi);
 root.position.set(deer?.09:.46,.275*jump-.1,0);
 const body=group(root,0,-.1,0);body.rotation.x=-.147*sin(phi-.44);
 const hip=deer?.92:1.13;
 ell(body,fur,0,-.03,-hip,.635,.692,.725,.52);
 ell(body,fur,0,.088,.01,.552,.577,1.36,.52);
 ell(body,light,0,-.088,hip*.74,.632,.729,.881,.78);
 horn(body,fur,[[0,.047,-hip],[0,.191,.1],[0,.061,hip],[0,.22,hip+.21]],[.642,.551,.71,.52],.55);
 for(const s of SS){
  horn(body,mid,[[s*.527,.251,-hip-.36],[s*.628,.088,-hip],[s*.561,.054,.211],[s*.607,.142,hip]],[.022,.116,.059,.008],.89,.76);
  for(let j=0;j<6;j++){
   const z=-hip+.33*j;
   ell(body,Y,s*(.58-.014*j),.233+.049*sin(j*1.6),z,.042,.052,.069,1)
  }
  for(const front of [false,true]){
   const dir=front?1:-1,phase=phi+(front?.75:2.84)+s*.48;
   const dz=(front?.92:-.82)*hip;
   // Legs fold on recovery and extend through suspension.
   const joint=group(body,.417*s,-.147,dz);
   joint.rotation.x=.72*sin(phase)+(front?-.44:.42);joint.rotation.z=s*.08;
   const span=deer?1.027:.726,r=deer?.201:.23;
   ell(joint,fur,0,-.189,-.029,.252,.449,.27,.41);
   horn(joint,fur,[[0,.12,0],[0,-.36,-.084*dir],[0,-span,-.19*dir]],[r*1.11,r*.99,r*.67],.64);
   const knee=group(joint,0,-span,-.19*dir);
   knee.rotation.x=(front?1.16:-1.08)*max(0,sin(phase-.94))+.48*(-dir);
   ell(knee,fur,0,0,0,r*.731,r*.755,r*.739,.62);
   cyl(knee,fur,[0,0,0],[0,-span*.69,.11*dir],r*.78,r*.48,.65);
   cyl(knee,mid,[0,-span*.65,.11*dir],[0,-span*.914,.12*dir],r*.501,r*.57,.62);
   loop(knee,L,0,-span*.738,.11*dir,r*.56,r*.148).rotation.x=PI/2;
   const foot=group(knee,0,-span*.91,.12*dir);foot.rotation.x=-knee.rotation.x*.66-.27*jump;
   if(deer){
    for(let k of SS)cyl(foot,L,[k*.054,0,0],[k*.054,-.216,.09],.072,.097,.82,7);
   }else{
    ell(foot,mark,0,-.081,.07,.131,.114,.214,.81);
    for(let j=-1;j<=1;j++)ell(foot,Y,j*.086,-.128,.203,.052,.061,.089,.75)
   }
  }
 }
 const Oy=deer?1.469:.838,Oz=deer?1.574:1.66;
 horn(body,light,[[0,-.088,hip],[0,.36,hip+.11],[0,Oy-.2,Oz],[0,Oy,Oz]],[.63,.555,.397,.327],.71);
 for(let j=-6;j<=6;j++){
  const a=j/6,o=sin(a*PI/2);
  quill(body,j%2?light:fur,[[o*.389,.37,hip+.36],[o*.641,.255,hip+.661],[o*.697,-.148,hip+.556],[o*.738,-.59-.17*cos(a*PI/2),hip+.434]],.167,VX,.75)
 }
 const neck=group(body,0,deer?.679:.34,hip+.293);
 loop(neck,G,0,0,0,deer?.463:.616,.072).rotation.x=1.3;
 loop(neck,L,0,-.061,0,deer?.457:.628,.032).rotation.x=1.35;
 gem(neck,mark,0,-.354,deer?.545:.703,.157,.28,.143);
 loop(neck,Y,0,-.345,deer?.517:.686,.179,.037).scale.y*=1.35;
 const head=group(body,0,Oy,Oz);
 head.scale.setScalar(deer?1.067:1.158);head.rotation.order='YXZ';head.rotation.x=.161+.137*sin(phi-.6);head.rotation.y=-.28+.149*cos(phi);
 const rad=deer?.406:.594;
 ell(head,fur,0,.055,.118,rad,.527,.571,.66);
 ell(head,light,0,-.181,.39,rad*.77,.272,.421,.7);
 ell(head,fur,0,-.083,.484,rad*.576,.235,deer?.55:.363,.64);
 ell(head,0x321b39,0,-.14,deer?1.015:.844,.155,.105,.089,.74);
 ell(head,light,0,-.272,deer?.746:.58,.177,.112,.27);
 for(const s of SS){
  eye(head,s,rad*.669,.062,.484,.181,.29,deer?0x42e0ff:0xf14c8a,.86);
  horn(head,mark,[[s*rad*.364,.189,.621],[s*rad*.65,.212,.515],[s*rad*1.13,.37,.271]],[.029,.044,.002],.97);
  const ea=group(head,s*rad*.55,.36,-.059);
  ea.rotation.z=-s*(deer?.96:.46);ea.rotation.x=-.209-.124*sin(phi);
  const h=deer?.71:.99,w=deer?.178:.255;
  horn(ea,fur,[[0,-.071,0],[s*.023,h*.391,0],[s*.089,h,-.116]],[w*.92,w,.006],.6,.84,15,VZ);
  horn(ea,mid,[[0,.081,w*.412],[0,h*.36,w*.56],[s*.08,h*.821,.02]],[w*.41,w*.675,.002],.61,.71,15,VZ);
  if(!deer)for(let j=0;j<5;j++){
   quill(head,j===1?mid:light,[[s*.35,.052-.061*j,.493],[s*.672,.119-.15*j,.267],[s*(.96+.16*sin(j)),.16-.191*j,-.187]],.132,VY,.86);
  }
  if(deer){
   // Five branching tines per side with smaller crystal spurs.
   const a=group(head,s*.17,.39,-.029);a.rotation.y=s*.288;
   horn(a,L,[[0,0,0],[s*.199,.49,-.218],[s*.534,.761,-.651],[s*.791,1.325,-1.14],[s*.981,1.53,-1.892]],[.127,.106,.083,.061,.001],1.01);
   for(let k=0;k<4;k++){
    const x=.187+.19*k,y=.449+k*.212,z=-.187-.26*k;
    horn(a,k%2?L:SKY,[[s*x,y,z],[s*(x+.021),y+.277,z+.075],[s*(x+.151),y+.63,z+.063],[s*(x+.188),y+.824,z-.221]],[.076,.065,.044,.003],1.01);
    horn(a,L,[[s*(x+.013),y+.216,z+.063],[s*(x+.276),y+.39,z+.269],[s*(x+.36),y+.479,z+.272]],[.043,.038,.003],1.02);
    gem(a,bright,s*(x+.171),y+.69,z-.023,.059,.147,.052)
   }
  }
 }
 gem(head,G,0,.358,.54,.133,.235,.064,.84);gem(head,mid,0,.351,.585,.086,.164,.045,1.07);
 if(deer){
  quill(body,light,[[0,.122,-1.39],[0,.209,-1.811],[0,.307,-2.171]],.249,VX,.71,Y);
  for(let j=-3;j<=3;j++){
   const k=j/3,off=sin(phi+k);
   quill(body,j%2?SKY:light,[[k*.231,1.32,1.341],[k*.47,.93,.87],[k*.58,.76,-.23],[k*.61,.49+off*.28,-1.353]],.137,VY,.71,j===0?L:0)
  }
 }else{
  // Nine distinct flexible three-dimensional tails, each with a trailing flame.
  for(let j=-4;j<=4;j++){
   const f=j/4,ang=f*1.61+.057*sin(phi+j),len=3.26-.11*abs(f)+.13*cos(j);
   const end=v(sin(ang)*len,.21+cos(ang)*len-.19*abs(f),-3.52+.19*sin(j*2.1+phi));
   const a=v(.282*f,0,-hip-.33),b=v(.889*f,.31+.281*cos(phi+f),-2.04);
   const d=v(end.x*.65-.28*sin(2.11+phi+f),end.y*.643,-2.9+.19*cos(f*4));
   const e=v(end.x*.904,end.y*.858,-3.47+.124*sin(phi*1.84+j));
   const h=end.clone().add(v(.29*cos(phi+j)+.38*f,.269+.235*sin(phi+j),-.247));
   horn(body,j%2?0xffc6dc:0xfca6c8,[a,b,d,e,end],[.196,.285,.304,.178,.012],.63,.894,29);
   const m=d.clone().lerp(e,.33);
   horn(body,j%2?0xfb387b:0xff5681,[m,e,end,h],[.176,.243,.159,.001],.84,.919,20);
   horn(body,W,[b,d.clone().add(v(-.182,.061,.221)),e.clone().add(v(-.136,0,.168)),end,h],[.044,.121,.096,.024,.001],1.04);
   quill(body,Y,[d.clone().add(v(-.049,.16,.26)),e,end,h],.055,VX,1);
   gem(body,0xff4b98,...end.toArray(),.127,.17,.12,1.21)
  }
 }
}

function weapon(root,t){
 // A six-faced crystal blade with two independently orbiting sets of guard swords.
 function dao(p,z,minor){
  const h=group(p);h.rotation.y=z;
  const pts=[[.38,1.27],[.279,.86],[.253,-1.55],[.216,-2.16],[.008,-3.18]];
  for(const side of SS)for(const face of SS){
   const xyz=[],idx=[],edge=[];
   for(let i=0;i<pts.length;i++){
    const [a,y]=pts[i],r=side*a,mid=face*.51*a;
    xyz.push(0,y,mid,r*.73,y,mid*.413,r,y,0);
    edge.push([r,y,0]);
    if(i<pts.length-1){
     const j=i*3;idx.push(j,j+1,j+3,j+1,j+4,j+3,j+1,j+2,j+4,j+4,j+2,j+5)
    }
   }
   surface(h,face*side<0?0xd9ffff:0x209dcc,xyz,idx,1);
   horn(h,0x9fffff,edge,[.026,.02,.019,.017,.003],1.2);
   if(!minor)for(let j=0;j<5;j++){
    const a=.73-.376*j;
    horn(h,j%2?L:W,[[side*.201,a+.56,face*.095],[side*.191,a+.169,face*.096],[side*.024,a-.13,face*.153]],[.011,.041,.003],1);
   }
  }
  for(const s of SS){
   const blade=[[0,1.11,0],[s*.472,1.127,.026],[s*.879,1.353,.042],[s*1.609,1.64,.041]];
   quill(h,G,blade,.201,VY,1,Y);
   horn(h,L,blade,[.154,.131,.083,.001],1);
   for(let j=0;j<(minor?1:5);j++){
    const f=j*.164;
    quill(h,j%2?0x71e7ff:L,[[s*.121,1.126,0],[s*(.403+f*.28),1.237-f,.112],[s*(1.378-f),1.488-f*1.97,.081]],.131,VY,1,0xf4fbe8)
   }
  }
  cyl(h,K,[0,1.133,0],[0,2.877,0],.147,.127,.72,10);
  for(let j=0;j<(minor?4:12);j++)loop(h,j%3?G:Y,0,1.361+j*.125,0,.146,.033).rotation.x=PI/2;
  gem(h,L,0,2.87,0,.237,.417,.231,.91);
  gem(h,SKY,0,2.87,.087,.151,.33,.204);
  gem(h,L,0,1.175,0,.409,.68,.33,.96);
  gem(h,D,0,1.185,0,.327,.46,.432,.71);
  gem(h,A,0,1.185,0,.149,.365,.478);
  if(!minor){
   loop(h,Y,0,1.16,0,.469,.047).rotation.y=-z*.38;
   loop(h,SKY,0,1.16,0,.643,.027,1.2).rotation.x=t*TAU;
   for(const s of SS)horn(h,F,[[s*.109,2.855,0],[s*.49,2.52,-.25],[s*.96,2.61,-.881],[s*1.88,2.67+sin(t*TAU+.714)*.321,-1.61]],[.051,.077,.044,.001],1.07,.52)
  }
  return h
 }
 dao(root,TAU*t*.91+.29,false);
 for(let j=0;j<12;j++){
  const k=j*TAU/12+t*PI*.73,z=sin(k)*1.88,r=4.548+.499*cos(k*2);
  const sat=group(root,r*cos(k),.63+.659*sin(k)+.311*sin(k*4+t*TAU),z);
  sat.rotation.z=-.37*cos(k);sat.rotation.x=.287*sin(k);
  sat.scale.setScalar(.49+.066*sin(k));
  dao(sat,-TAU*t+j,true)
 }
}
