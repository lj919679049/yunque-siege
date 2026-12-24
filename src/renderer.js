/* Canvas battlefield compositor and procedural effects. Rendering never owns game state. */
(function(G){
'use strict';
const {img,ctx:g,app,st,frame,spriteKey,clamp,random,Y,BASE,mix}=G;
const PI=Math.PI,TAU=PI*2,{sin,cos,abs,pow,min,max,floor,round,sqrt}=Math;
// Horizontal projection onto the bridge plane, inverted for battlefield clicks.
const project=(x,y)=>800+(x-800)*(1+(y-508)*.00094);
const unproject=(x,y)=>800+(x-800)/(1+(y-508)*.00094);
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}, glows=new Map();
function paint(g,c){g.fillStyle=c;g.fill()}
function line(g,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function oval(g,x,y,rx,ry,c){
 g.beginPath();g.ellipse(x,y,max(.01,rx),max(.01,ry),0,0,TAU);paint(g,c)
}
function glow(g,x,y,r,col='#ffbe42',opacity=1,stretch=1){
 if(opacity<=0||r<=0)return;
 let buf=glows.get(col);
 if(!buf){
  buf=document.createElement('canvas');buf.width=buf.height=128;
  const h=buf.getContext('2d'),gradient=h.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,col);gradient.addColorStop(.25,col+'93');gradient.addColorStop(.63,col+'32');gradient.addColorStop(1,col+'00');
  h.fillStyle=gradient;h.fillRect(0,0,128,128);glows.set(col,buf);
 }
 const old=g.globalAlpha;g.globalAlpha*=min(1,opacity);g.drawImage(buf,x-r,y-r*stretch,r*2,2*r*stretch);g.globalAlpha=old;
}
function stroke(g,ax,ay,bx,by,color,w=1){
 g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);line(g,color,w)
}
function starburst(g,x,y,r,c='#fff6ce',rot=0){
 if(r<.1)return;
 g.save();g.translate(x,y);g.rotate(rot);
 g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(r*.06,-r*.1,r*.81,0);g.quadraticCurveTo(r*.1,r*.12,0,r);
 g.quadraticCurveTo(-r*.08,r*.11,-r*.81,0);g.quadraticCurveTo(-r*.08,-r*.11,0,-r);
 paint(g,c);g.restore();
}
function jag(g,x,y,x1,y1,col,width=3,seed=1,steps=9){
 const rnd=random(seed),dx=x1-x,dy=y1-y,dist=Math.hypot(dx,dy);
 if(dist<1)return;
 g.beginPath();g.moveTo(x,y);
 for(let n=1;n<steps;n++){
  const t=n/steps,d=(rnd()-.5)*sin(PI*t)*min(90,dist*.22);
  g.lineTo(x+dx*t+dy/dist*d,y+dy*t-dx/dist*d);
 }
 g.lineTo(x1,y1);line(g,col+'70',width*4);line(g,col,width*2);line(g,'#ffffe7',width*.82);
}
function blade(g,x,y,w,len,theta,c){
 g.save();g.translate(x,y);g.rotate(theta);g.beginPath();g.moveTo(-w,0);g.lineTo(-w,len*.73);g.lineTo(0,len);g.lineTo(w,len*.73);g.lineTo(w,0);g.closePath();
 paint(g,c);line(g,'#fffce2',1.1);g.beginPath();g.moveTo(0,0);g.lineTo(0,len);g.lineTo(-w,len*.73);g.lineTo(-w,0);paint(g,'#ffffffa0');
 stroke(g,-w*2.46,0,w*2.46,0,'#ffce78',max(1,w*.7));stroke(g,0,-len*.23,0,0,'#ffe7ac',max(1,w*.6));g.restore();
}
function ring(g,x,y,r,col,t=0,isMagic=false,yScale=.39){
 if(r<1)return;
 g.save();g.translate(x,y);g.scale(1,yScale);g.rotate(t);
 for(let i=0;i<(isMagic?3:1);i++){
  g.beginPath();g.arc(0,0,r*(1-i*.067),0,TAU);
  line(g,col,i===0?2.3:1);
 }
 if(isMagic){
  g.beginPath();
  for(let i=0;i<=8;i++){let a=i*3*PI/4;g.lineTo(r*.86*cos(a),r*.86*sin(a))}
  line(g,col,1.2);
  for(let n=0;n<24;n++){
   g.rotate(TAU/24);stroke(g,0,r*.93,0,r*(n%3===0?1.15:1.04),col,n%3===0?2.8:1.1);
   if(n%3===0)starburst(g,0,r*1.08,r*.069,'#fff5c6');
  }
 }
 g.restore()
}
function label(g,str,x,y,size,col='#ffedba',font='song',align='center',strokeColor='#2c1d1b'){
 g.save();g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';g.font=size+'px '+font+',serif';
 if(strokeColor){g.lineWidth=size*.155;g.strokeStyle=strokeColor;g.strokeText(str,x,y)}
 g.fillStyle=col;g.fillText(str,x,y);g.restore();
}
const drops=(()=>{const r=random(8972);return Array.from({length:180},()=>[r(),r(),r(),r(),r(),r()])})();
function leaf(g,x,y,size,a,col,shape=0){
 g.save();g.translate(x,y);g.rotate(a);g.scale(size*(.43+.57*abs(sin(a*1.6))),size);
 if(shape===1){
  g.beginPath();
  g.moveTo(0,1);g.lineTo(-.77,.56);g.lineTo(-.61,.35);g.lineTo(-1.11,-.24);g.lineTo(-.43,-.19);g.lineTo(-.37,-.61);g.lineTo(-.19,-.41);g.lineTo(0,-1.3);g.lineTo(.19,-.41);g.lineTo(.37,-.61);g.lineTo(.43,-.19);g.lineTo(1.1,-.24);g.lineTo(.61,.35);g.lineTo(.77,.56);g.closePath();paint(g,col);
  stroke(g,0,1.38,0,-.87,'#ffe58088',.08);
 }else{
  g.beginPath();g.moveTo(0,.94);g.bezierCurveTo(-1.4,.23,-.46,-1.46,-.04,-.67);g.bezierCurveTo(.28,-1.38,1.19,.14,0,.94);paint(g,col);
 }
 g.restore()
}
function climate(g,t,kind,home=false,front=false){
 if(!st.settings.motion)return;
 g.save();
 const count=home?60:kind===2?132:47;
 for(let i=0;i<count;i++){
  const [a,b,z,s,d,f]=drops[i],near=z>.84;if(near!==front)continue;
  let x=(a*2010+sin(t*1.27+d*13)*61+t*(30+z*86))%2010-229;
  let y=(b*1110+t*(22+f*45)+(sin(a*30+t*2)+1)*18)%1110-120;
  const angle=t*(1.1+f*2.42)+b*43,size=(home?1.3:1)*(.8+z*z*5.5);
  g.globalAlpha=min(1,.23+z*.71);
  if(kind===2)oval(g,x,y,.8+2.2*z,1+2*z,'#faffff');
  else if(kind===3||kind===4||home&&i%3!==0){
   y=930-y;g.globalCompositeOperation='lighter';
   glow(g,x,y,4+size*1.65,kind===3?'#ff7131':'#ffcb64',.68);
   if(z>.74)starburst(g,x,y,size*1.05,'#fff3ab',angle);else oval(g,x,y,size*.42,size*.42,'#fff7cd');
   g.globalCompositeOperation='source-over';
  }else leaf(g,x,y,size,angle,kind===0?['#fff4f4','#ffaaba','#ff82a2'][i%3]:['#f44a12','#ff832c','#d82612'][i%3],kind);
 }
 g.restore()
}
function birds(g,t,ox,oy,scale){
 const n=(t*.025)%1;
 for(let j=0;j<8;j++){
  const x=ox+(n-.5)*710+j*21,y=oy+sin(t*.79+j*.73)*8+abs(5-j)*6+12*sin(n*TAU);
  const s=(4.1+(j%3)*1.6)*scale;
  g.globalAlpha=sin(n*PI)*.69;g.beginPath();g.moveTo(x-s,y+s*.65*sin(t*5.6+j));g.quadraticCurveTo(x-s*.48,y-s*.5,x,y+.4*s);
  g.quadraticCurveTo(x+s*.42,y-.53*s,x+s,y+s*.6*sin(t*5.6+j));line(g,'#273846',1.4);
 }
 g.globalAlpha=1;
}
function menuFrame(t){
 const page=app.screen;
 g.clearRect(0,0,1600,900);
 if(!st.settings.motion)return;
 if(page==='home'){
  g.save();climate(g,t,1,true);birds(g,t+8,550,361,.87);
  g.globalCompositeOperation='lighter';
  glow(g,704,483,115+8*sin(t), '#ffad36',.21+.049*cos(t*2.4),.65);
  glow(g,1439,108,26,'#ffb727',.23+.19*cos(t*3));
  for(const [x,y,d] of [[801,831,1],[1206,690,4],[1180,384,7],[1027,189,9],[1463,565,12],[1147,144,16]]){
   const a=max(0,sin(t*1.68+d))**13;
   glow(g,x,y,49,'#ffeda2',a*.41);starburst(g,x,y,a*21,'#fff5c6',t*.28+d)
  }
  for(let j=0;j<22;j++){
   const a=(t*.26+j*.516)%1,x=1243-a*721,y=695+a*217-(23+19*sin(j*17))*sin(a*PI);
   const alpha=sin(a*PI);
   g.globalAlpha=.72*alpha;glow(g,x,y,8,'#44ffd6',alpha);oval(g,x,y,1.3,1.8,'#a3ffea')
  }
  g.restore();climate(g,t,1,true,true);
 }else if(page==='map'){
  climate(g,t,app.chapter);birds(g,t+4,813,170,1);climate(g,t,app.chapter,false,true)
 }else if(page==='recruit'){
  g.save();g.globalAlpha=.52;g.globalCompositeOperation='lighter';
  ring(g,800,533,428,'#ffdf94',t*.069,true,.28);ring(g,800,533,363,'#6ee9ee',-t*.06,true,.28);
  glow(g,800,462,418,'#38e7ed',.5,.84);
  g.restore();climate(g,t,4,true,true);
 }else if(page==='trial')climate(g,t,4,false,true);
}
function unitFrame(u,t){
 const action=t-Math.max(u.attackAt,u.castAt);
 if(action>=0&&action<(u.cart?.78:.49))return 12+Math.min(8,Math.floor(action/(u.cart?.74:.46)*9));
 if(u.walking)return floor(u.walk/(u.kind==='ride'?7.8:3.65)+u.phase)%12;
 return 21+Math.floor((t*4+u.phase)%5);
}
function sizeOf(u){return (u.lane===0?79:u.lane===1?86:91)*u.size}
function soldier(g,u,b,t,size,idx,dx=0,dy=0,flip=false){
 const im=spriteKey(u,b);if(!img[im]?.naturalWidth)return;
 g.save();
 g.translate(round(u.x+dx),round(u.y+dy));g.scale(flip?-u.dir:u.dir,1);
 frame(g,im,idx,-.46*size,-.811*size,size,size);g.restore();
}
function unitShadow(g,u,size){
 const w=size*(u.cart?.385:u.kind==='ride'?.31:.196);
 glow(g,u.x-6,u.y+1,w*1.48,'#482214',.48,.312);
 oval(g,u.x+2,u.y,w*.87,w*.275,'#35161b52');
}
function body(g,u,b,t,detail=true){
 let n=sizeOf(u),i=unitFrame(u,t);
 const freeze=u.freeze>t,stun=u.stun>t,hit=t-u.hitAt,heal=u.poison>t;
 const dy=u.launch>0?-sin(PI*u.launch/.26)*38:0;
 const shift=hit<.095&&st.settings.motion?-3*u.dir:0;
 const color=u.hero?.color??(u.fr?'#67ebff':'#ff4c29');
 if(u.hero||u.elite){
  g.save();g.globalAlpha=.74;ring(g,u.x,u.y+1,n*.279,u.hero?u.hero.color:'#ff665a',u.phase+t*.8,true);
  g.globalCompositeOperation='lighter';glow(g,u.x,u.y+1,n*.391,color,.38,.34);g.restore();
 }
 soldier(g,u,b,t,n,freeze||stun?21:i,shift,dy);
 if(hit<.064&&detail)glow(g,u.x,u.y-n*.37,n*.26,'#ffcf84',.72);
 if(u.shield>0||freeze){
  g.save();const x=u.x,y=u.y-n*.321+dy,s=n*.341;
  const col=freeze?'#c0f6ff':'#58e6f6';
  g.beginPath();g.arc(x,y,s,0,TAU);paint(g,freeze?'#38d4ff88':'#35e9f626');line(g,col+'db',1.5);
  g.beginPath();g.arc(x,y,s*.89,PI*1.21,PI*1.57);line(g,'#ffffff',2.9);
  if(freeze)for(let k=-2;k<=2;k++)blade(g,x+k*9,y+s*.83,4,24+(k%2)*7,PI+.15*k,col);
  g.restore()
 }
 const top=u.y-n*(u.hero?.72:u.cart?.61:.775)+dy;
 if((stun||heal)&&detail){
  for(let j=0;j<3;j++){
   const a=t*4+j*TAU/3;
   if(stun)starburst(g,u.x+cos(a)*13,top+sin(a)*5,5.5,'#fadb4a',a);
   else oval(g,u.x+cos(a)*9,top+sin(a)*3,3.1,3.1,'#83ed57')
  }
 }
 if(u.hero||u.elite||u.cart||u.hp<u.max*.96&&hit<.68&&detail){
  const major=u.hero||u.elite||u.cart,w=major?n*.394:26,h=major?5:2.8,x=round(u.x-w/2),y=round(top-(major?7:1));
  g.fillStyle='#271d24d9';g.fillRect(x-1.25,y-1.25,w+2.5,h+2.5);
  g.fillStyle=u.fr?'#4de6b8':'#ff533e';g.fillRect(x,y,w*u.hp/u.max,h);
  if(major){g.fillStyle='#fffffd90';g.fillRect(x,y,w*u.hp/u.max,1.15)}
  if(u.hero||u.elite||u.engine){
   const name=u.engine?'投石车':u.hero?.name||(u.boss?b.level.bossName:'统领');
   label(g,name,u.x,y-12,u.boss?19:16,u.elite||u.engine?'#ffcd78':u.hero.rank===2?'#ffe178':'#fffef1','song','center','#252024');
  }
 }
}
class Effects{
 constructor(b){
  this.b=b;this.fx=[];this.debris=[];this.dead=[];this.shake=0;this.clock=0;this.shine=0;this.heat=0;this.choke=false;this.cut=0;this.frameCost=0;this.ui=null;
 }
 quiver(n){if(st.settings.motion)this.shake=Math.max(this.shake,n)}
 add(type,life,o={}){
  if(this.fx.length>340)this.fx.splice(0,50);
  if(Number.isFinite(o.x)&&Number.isFinite(o.y)&&type!=='shot')o.x=project(o.x,o.ground??o.y);
  this.fx.push({...o,type,life,t:0,seed:floor(Math.random()*1e5)})
 }
 sparks(x,y,c,n=5,power=1,style='dust'){
  if(this.debris.length>(this.choke?170:460))return;
  x=project(x,y+24);
  for(let i=0;i<n;i++){
   const a=Math.random()*TAU,d=(32+Math.random()*185)*power;
   this.debris.push({x,y,c,style,vx:cos(a)*d,vy:sin(a)*d-58*power,s:(1+Math.random()*3.3)*power,life:.19+Math.random()*.39,t:0})
  }
 }
 on(type,e){
  const b=this.b,u=e.u,src=e.source;
  switch(type){
   case 'volley':
    this.add('artillery',e.delay,{x:e.x,y:Y[e.lane],def:e.def,c:e.def?'#97faff':'#ffc363',r:e.r});
    mix.sfx(e.def?'bow':'ram',e.def?.72:1.08,.9);break;
   case 'disrupt':
    this.add('lightning',.43,{x:u.x,y:u.y,c:'#ffe877'});mix.sfx('gold',1.3,.82);break;
   case 'order':
    this.add('summon',.87,{x:e.x,y:Y[e.lane],c:'#91edff',r:87});
    mix.sfx(e.i===2?'horse':'order',1.09,.76,e.x);break;
   case 'lane':this.add('stripe',.44,{lane:e.lane,c:'#ffea84'});mix.sfx('tap');break;
   case 'shot':this.add('shot',e.t,{u,x:u?.x??800,y:u?.base?188:(u?.y??520)-42,kind:e.kind,v:e.v,c:e.color||(u?.fr?'#76ecff':'#ff8f45')});
    if(e.kind==='lob')mix.sfx('ram',1.19,.83,u.x);
    if(e.kind==='arrow')mix.sfx('bow',1+.25*Math.random(),.69,u?.x);break;
   case 'swing':if((u.hero||u.elite||u.kind==='ride'||Math.random()<.18)&&!u.cart)
     this.add('arc',.32,{x:u.x+22*u.dir,y:u.y-32,dir:u.dir,c:u.hero?.color||(u.fr?'#fff9cb':'#ffb367'),r:u.hero||u.elite?53:30});break;
   case 'hit':{
    const heavy=['siege','heavy','ram','bolt','slash','charge','ultimate','meteor','skill'].includes(e.kind);
    let x=u.x,y=u.y-30;
    if(u.base){x=u.side?1374:226;y=Y[src?.lane??1]-20}
    const c=e.kind==='burn'?'#f5a244':u.fr?'#ff8559':'#ffdc70';
    if(!this.choke||heavy)this.sparks(x,y,heavy?'#fff4a2':c,heavy?6:2,heavy?1.04:.62,'spark');
    if(u.base){
     if(e.amount>100){this.quiver(5);mix.sfx('ram',.89,.87,x);this.add('blast',.58,{x,y,c:'#ff8d25',r:78})}
     else mix.sfx('hurt',.7,.44,x);
     this.heat=.27;
    }else if(e.kind==='hit'||e.kind==='charge')mix.sfx(Math.random()>.62?'clang':'hurt',.79+Math.random()*.48,.62,x);
    if(st.settings.numbers&&e.amount>6&&(e.crit||heavy||u.base||u.hero||u.elite||Math.random()<.071)){
     if((this.fx.length<145||u.base||e.crit)&&!(e.kind==='ultimate'&&Math.random()<.42))
       this.add('number',.73,{x:x+(Math.random()-.5)*43,y:y-18,str:(e.crit?'暴击 ':'')+Math.ceil(e.amount),color:e.crit?'#ffca45':u.fr?'#ffb09a':heavy?'#ffed9e':'#fffbed',size:e.crit?26:heavy?22:16})
    }
    break}
   case 'heal':
    if(st.settings.numbers&&(u.base||u.hero||Math.random()<.14))this.add('number',.87,{x:u.x,y:u.y-84,str:'+'+round(e.value),color:'#72ffac',size:18});
    this.sparks(u.x,u.y-36,'#99ffaf',3,.67,'holy');break;
   case 'revive':this.add('summon',1.08,{x:u.x,y:u.y,c:e.color,r:63});break;
   case 'bubble':this.add('ring',.54,{x:u.x,y:u.y,c:'#7ffcff',r:49});break;
   case 'fall':this.dead.push({u,t:0,v:(32+Math.random()*71)*(e.force?1.53:.86),life:e.force?.68:.51});
    if(this.dead.length>85)this.dead.shift();this.sparks(u.x,u.y-26,e.force?'#ffda8c':'#ffffff',e.force?5:2,1.04,'dust');break;
   case 'skill':this.skill(e);break;
   case 'ultimate':this.quiver(13);this.shine=1;this.cut=.85;mix.sfx('impact',.79,1);
    this.add('divinity',1.44,{id:e.c.id,c:e.c.h.color,dir:b.side?-1:1});break;
   case 'blast':{
    const col=e.color||(e.kind==='fire'?'#ff5b21':e.kind==='orb'?'#a951ff':'#57d8ff');
    this.add('blast',.55,{x:e.x,y:e.y,c:col,r:e.r});
    if(e.kind!=='orb'){this.quiver(6);mix.sfx('fire',1.1);this.sparks(e.x,e.y,col,15,1.46,'spark')}
    if(e.kind==='bolt')this.add('lightning',.42,{x:e.x,y:e.y,c:col});break;
   }
   case 'chain':this.add('chain',.47,{from:e.from,list:e.list,c:e.color});break;
   case 'hazard':mix.sfx('drum',1.2);break;
   case 'wave':mix.sfx('order',.81,.7);break;
   case 'end':
    this.quiver(b.base[1].hp<=0?14:7);this.shine=.48;
    if(b.base[1].hp<=0)mix.sfx('drum',.65,.95,1281);
    break;
  }
  this.ui?.(type,e);
 }
 skill(e){
  const {c,lane,targets,all}=e,h=c.h,col=h.color,b=this.b;
  this.add('summon',.92,{x:c.u.x,y:c.u.y,c:col,r:96});
  if(h.rank===2){
   for(const v of all){
    this.sparks(v.x,v.y-27,col,8,1.7,'spark');
    if(Math.random()<.38)this.add('blast',.63+Math.random()*.37,{x:v.x,y:v.y,c:col,r:51+Math.random()*54});
   }
   return
  }
  mix.sfx(h.job==='辅'?'twinkle':'fire',.78+(h.id%5)*.16,.68);
  if([7,8,12,13,16,18,19,24,25,26].includes(h.id)){
   for(const v of b.friends([16,18,19,25].includes(h.id)?lane:undefined)){
    if(v.hero||Math.random()>.61)this.add('ring',.86,{x:v.x,y:v.y,c:col,r:53});
    this.sparks(v.x,v.y-29,col,3,.81,'holy');
   }
   if([12,18,19,25].includes(h.id))this.add('summon',1.02,{x:BASE[b.side]+120*(b.side?-1:1),y:Y[lane],c:col,r:99});
  }else if([6,11,17,20,21].includes(h.id)){
   const top=h.id===17?[...all].sort((a,b)=>b.hp-a.hp).slice(0,5+2*c.awake):all;
   for(const u of top)if(h.id===17||Math.random()<.28)this.add(h.id===6?'lightning':'meteor',.6,{x:u.x,y:u.y,c:col,r:51});
  }else{
   this.add('sweep',.79,{lane:h.id===29?1:lane,c:col,dir:b.side?-1:1,id:h.id});
   this.add('stripe',.93,{lane,c:col});
   if(h.id===15||h.id===28||h.id===10)for(const v of targets)this.add('rain',.82,{x:v.x,y:v.y,c:col,r:44,id:h.id});
   this.quiver(3.6);
  }
 }
 update(dt){
  this.clock+=dt;
  this.shake=Math.max(0,this.shake-39*dt);this.shine=Math.max(0,this.shine-dt*2.52);this.heat-=dt;this.cut=Math.max(0,this.cut-dt);
  for(const p of this.debris){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*(p.style==='holy'?-322:445);p.vx*=Math.exp(-dt*1.6)}
  for(const list of [this.fx,this.dead])for(const a of list)a.t+=dt;
  this.debris=this.debris.filter(x=>x.t<x.life);this.fx=this.fx.filter(x=>x.t<x.life);this.dead=this.dead.filter(x=>x.t<x.life);
 }


 drawFx(f){
  const t=f.t/f.life,{x,y,c,seed}=f,q=sin(t*PI),r=f.r||36,b=this.b;
  g.save();
  switch(f.type){
   case 'artillery':{
    const src=f.def?1447:226,h=f.def?135:322,h0=f.def?264:386;
    const a=src+(x-src)*t,d=h0+(y-h0)*t-h*q;
    g.globalAlpha=1-t*.4;
    ring(g,x,y,r,c,t*2,true,.42);
    if(f.def){
     for(let j=-2;j<=2;j++){
      const ox=a+j*37*t,oy=d+sin(j*1.8)*37*t;
      stroke(g,ox+162,oy-54,ox,oy,'#94e9ff8e',10);
      stroke(g,ox+137,oy-45,ox,oy,'#ecffff',3);
      blade(g,ox+54,oy-18,5.2,74,1.24,c);glow(g,ox,oy,33,c)
     }
    }else{
     for(let n=1;n<=15;n++){
      const u=t-n*.012;if(u<0)continue;
      glow(g,src+(x-src)*u,h0+(y-h0)*u-h*sin(PI*u),36-1.53*n,n%2?'#ff5b10':'#ffb723',.94)
     }
     g.save();g.translate(a,d);g.rotate(t*7.5);
     oval(g,0,0,22,20,'#823820');oval(g,-3,-2,19,18,'#432220');oval(g,-7,-9,10,6,'#a36943');
     g.globalCompositeOperation='lighter';glow(g,3,6,41,'#ff8a2e',.66);g.restore()
    }break
   }
   case 'shot':{
    const v=f.v,ty=v.base?Y[f.u?.lane??1]-35:v.y-25;
    const tx=project(v.base?BASE[v.side]:v.x,ty+25),origin=f.u?.base?(f.u.side?1455:145):project(x,y+42);
    const dx=tx-origin,dy=ty-y,arrow=f.kind==='arrow'||f.kind==='tower',h=f.kind==='lob'?241:f.kind==='sword'?340:arrow?Math.abs(dx)*.21:45;
    const a=origin+dx*t,d=y+dy*t-h*q,angle=Math.atan2(dy-Math.cos(t*PI)*PI*h,dx);
    if(f.kind==='lob'){
     for(let j=1;j<=9;j++){
      const p=t-.011*j;
      if(p>0)glow(g,origin+dx*p,y+dy*p-h*sin(p*PI),28-j*1.4,j%2?'#ff671e':'#ffaa46',.92)
     }
     oval(g,a,d,16,15,'#522620');oval(g,a-2,d-5,13,9,'#86513e');
     stroke(g,a-7,d-9,a+6,d+8,'#ffa32f',3);
    }else if(f.kind==='stone'){
     oval(g,a,d,11,10,'#604135');oval(g,a-2,d-3,7.5,5,'#b49166');
    }else if(f.kind==='sword'){
     glow(g,a,d,85,c,.73);blade(g,a,d,6.7,81,angle-PI*.5,c)
    }else{
     g.translate(a,d);g.rotate(angle);
     if(arrow){
      stroke(g,-43,0,0,0,'#fffabc8c',2.3);stroke(g,-19,0,0,0,'#643022',2.3);
      g.beginPath();g.moveTo(5,0);g.lineTo(-3,3.7);g.lineTo(-2,-3.7);paint(g,'#fff7c2');line(g,'#673523',.8);
      if(f.kind==='tower')glow(g,0,0,13,'#ffaa33');
     }else{
      g.globalCompositeOperation='lighter';glow(g,-9,0,34,c,.86,.52);stroke(g,-34,0,1,0,c,3);
      oval(g,0,0,7,5,'#fffadc');
     }
    }break;
   }
   case 'arc':{
    if(t<.18)break;
    g.globalAlpha=q;g.translate(x,y);g.scale(f.dir,1);g.rotate(t*2.77-1.88);
    g.beginPath();g.arc(0,0,r,-1.63,.69);g.arc(2,0,r*.78,.69,-1.63,true);g.closePath();
    paint(g,c+'96');g.beginPath();g.arc(0,0,r,-.89,.71);line(g,'#fffcd4',2.4);break;
   }
   case 'meteor':case 'lightning':case 'rain':{
    g.globalAlpha=Math.min(1,q*3);
    if(f.type==='lightning')jag(g,x-21,86,x,y,c,3.2,seed+floor(t*11),15);
    else{
     const p=Math.min(1,t*1.59),s=f.type==='rain'?3:1;
     for(let j=0;j<s;j++){
      const xx=x+118*(1-p)+j*17-15,yy=y-285*(1-p)-j*27;
      stroke(g,xx+39,yy-96,xx,yy,c+'94',8);
      if(f.id===15)blade(g,xx,yy,2.8,53,.33,c);else glow(g,xx,yy,27,c);
     }
    }
    glow(g,x,y,81,c,.88,.39);break;
   }
   case 'chain':{
    let a=f.from;g.globalAlpha=q;
    for(const u of f.list){jag(g,project(a.x,a.y),a.y-47,project(u.x,u.y),u.y-37,c,2.6,seed+floor(t*14)+u.id,7);a=u}break;
   }
   case 'number':{
    g.globalAlpha=clamp((1-t)*3.7,0,1);
    label(g,f.str,x+(seed%19-9)*t,y-61*(1-(1-t)*(1-t)),f.size*(1+.26*sin(min(1,t*4)*PI)),f.color,'song');
    break;
   }
   case 'sweep':{
    const y=Y[f.lane],x=800+(t-.5)*1270*f.dir;
    g.globalAlpha=q;glow(g,x,y-28,174,c,1,.53);
    for(let i=-1;i<=1;i++){
     g.beginPath();g.moveTo(x-f.dir*393,y+i*33-12);g.quadraticCurveTo(x-f.dir*72,y-139,x+51*f.dir,y-12+i*18);
     line(g,c,9);line(g,'#fffec8',2.7)
    }
    for(let i=0;i<4;i++)jag(g,x,y-21,x-f.dir*156,y+i*21-67,c,1.6,i+seed,6);
    break;
   }
   case 'stripe':{
    g.globalAlpha=q*.39;
    let yy=Y[f.lane],grad=g.createLinearGradient(0,yy-63,0,yy+63);
    grad.addColorStop(0,c);grad.addColorStop(.5,c+'20');grad.addColorStop(1,c);g.fillStyle=grad;g.fillRect(215,yy-63,1170,126);
    break;
   }
   case 'ring':case 'summon':{
    const rc=r*(.41+.59*smooth(t*3));
    g.globalAlpha=min(1,q*1.66);glow(g,x,y,rc*1.11,c,.85,.42);
    ring(g,x,y,rc,c,t*2.1,f.type==='summon');
    if(f.type==='summon'){
     const a=g.createLinearGradient(0,y-212,0,y);
     a.addColorStop(0,c+'00');a.addColorStop(1,c+'bd');g.fillStyle=a;g.fillRect(x-rc*.67,y-215,rc*1.34,215);
     for(let i=0;i<8;i++)starburst(g,x+sin(i*42+seed)*rc,y-(t*189+i*48)%173,5,c);
    }
    break;
   }
   case 'blast':{
    const R=r*(1-pow(1-t,3));g.globalAlpha=1-t;
    glow(g,x,y-23,R*1.32,c,.92);
    glow(g,x,y,R*.97,'#fffed8',.94,.34);ring(g,x,y,R,c,t);
    for(let j=0;j<7;j++){
     const a=TAU*j/7+seed,dx=R*cos(a)*.71,dy=R*sin(a)*.418-20*t;
     stroke(g,x+dx*.15,y-23+dy*.15,x+dx,y-23+dy,'#ffefbc',3*(1-t));
    }break;
   }
   case 'divinity':{
    const {id,dir}=f,A=G.random(seed),p=1-(1-t)**3;
    g.globalAlpha=min(1,2*(1-t));g.globalCompositeOperation='lighter';
    for(let j=0;j<3;j++)ring(g,800,522,496*p+j*45,c,t*2+j,true,.41);
    for(let j=0;j<13;j++){
     const a=TAU*j/13+t*(id===2?2.8:.7),X=800+dir*601*cos(a)*p,Z=489+175*sin(a)*p;
     glow(g,X,Z,116,c,.52,.8);
     if(id===0&&t<.55)jag(g,X+95,Y[0]-363,X,Z,c,5,seed+j+floor(t*12),15);
     else if(id===4||id===3)blade(g,X-102+72*p,Z-493*(1-p)-156,9,172,-.29,c);
     else if(id===5){
      for(let k=0;k<6;k++)stroke(g,X,Z,X+44*q*cos(k*PI/3),Z+44*q*sin(k*PI/3),'#e1faff',4)
     }else if(id===2){
      g.beginPath();g.moveTo(X,Z);g.bezierCurveTo(X-273*dir,Z-151,X-147*dir,676,800,518);line(g,c+'80',21*(1-t));line(g,'#ffdfef',3)
     }else{
      const o=X+A()*177,h=(1-t)*192*(.77+.37*A());
      g.beginPath();g.moveTo(X-46,Z);g.quadraticCurveTo(X-35,Z-h*.58,o,Z-h);g.quadraticCurveTo(X+37,Z-h*.71,X+34,Z);paint(g,c+'83');
     }
    }
    break;
   }
  }
  g.restore()
 }
 field(t){
  const b=this.b,sel=b.lane,to=b.side?-1:1,age=this.clock;
  // Fire bowls, lantern pulse and distant wildlife
  if(st.settings.motion){
   g.save();g.globalCompositeOperation='lighter';
   for(const [x,y,h] of [[205,568,46],[226,382,32],[1508,168,25],[1568,119,26]]){
    const a=.65+sin(x+t*7)*.14+.11*sin(y+t*11.4);
    glow(g,x,y,h*(1+.12*sin(y+t*14)),'#ff9b2d',a*.74);
    if(x<300)for(let j=0;j<7;j++){
     const n=(t*.48+j*.41)%1;oval(g,x+11*sin(j*5+n*3),y-38*n,1.4*(1-n)+.3,2*(1-n)+.5,'#ffc337')
    }
   }
   g.restore();birds(g,t+11,710,165,.93);climate(g,t,b.level.chapter)
  }
  // Low contrast lane lines, bright flag at the reinforcement point.
  g.save();
  const yy=Y[sel],x0=project(b.side?1332:268,yy);
  g.setLineDash([7,11]);for(const y of [443,575]){
   stroke(g,project(258,y),y,project(1342,y),y,'#512b232c',1.8);stroke(g,project(258,y),y+2,project(1342,y),y+2,'#ffffdd3c',1)
  }
  g.setLineDash([]);
  const grad=g.createLinearGradient(x0,0,x0+to*865,0);grad.addColorStop(0,'#ffe77e43');grad.addColorStop(1,'#ffdc5100');
  g.fillStyle=grad;g.fillRect(x0,yy-58,to*865,116);
  for(let y of [yy-58,yy+58]){g.beginPath();g.moveTo(x0,y);g.lineTo(x0+865*to,y);line(g,grad,4)}
  for(let i=0;i<4;i++){
   const p=(i*.25+t*.48)%1;g.globalAlpha=.64*sin(p*PI);
   const x=x0+p*234*to;
   g.beginPath();g.moveTo(x,yy-12);g.lineTo(x+to*12,yy);g.lineTo(x,yy+12);line(g,'#fff3a9',6)
  }
  g.restore();
  for(const a of b.terrain){
   const y=Y[a.lane],x=project(a.x,y);
   g.save();g.globalAlpha=clamp((a.end-t)*2,0,.83);
   oval(g,x,y,a.r,54,'#da340459');
   for(let k=0;k<39;k++){
    const u=(k*.517+t*1.5)%1,xx=x+a.r*sin(k*41)*.85,yy=y+34*sin(k*11)-u*49;
    glow(g,xx,yy,29-17*u,k%4?'#ff5c0d':'#ffff70',1-u,1.8)
   }g.restore()
  }
  for(const a of b.telegraphs){
   const s=(t-a.start)/(a.end-a.start),y=Y[a.lane],x=project(a.x,y),r=a.r*(1+.00094*(y-508));
   g.save();g.globalAlpha=.52+.14*sin(s*25);
   oval(g,x,y,r,60,'#d32418');ring(g,x,y,r,'#fff1bf',-s*1.8,a.boss,60/r);
   oval(g,x,y,r*s,60*s,a.color);g.restore();
   label(g,'！',x,y-83,32,'#ffedbe','song','center','#ad2119')
  }
  for(const base of b.base){
   if(base.hp<=0&&base.side===1)continue;
   const p=1-base.hp/base.max;if(p<.19)continue;
   const r=random(337+base.side);
   const bx=base.x+(base.side?73:-94);
   for(let i=0;i<Math.round(p*68);i++){
    const rise=(t*.69+r())%1,xx=bx-76+153*r()+sin(t*1.7+i)*16,py=613-196*r()-rise*(96+73*p);
    g.save();g.globalAlpha=(1-rise)*.81;
    if(i%3)glow(g,xx,py,38+p*28,i%4?'#ff5108':'#ffdc40',.85,1.54);
    else oval(g,xx,py-rise*71,19+rise*24,26+rise*24,'#3221398a');g.restore()
   }
  }
 }
 // The opening follows the stone arch in each illustrated fortress. Burned wood,
 // lit dust and fragments have independent ballistics in front of the infantry.
 breach(t,front){
  const dx=[0,0,0,-1,0][this.b.level.chapter],dy=[0,0,-1,0,2][this.b.level.chapter];
  const rng=random(416);
  g.save();g.translate(dx,dy);
  const fade=smooth(t/.15);
  if(!front){
   g.globalAlpha=fade;
   g.beginPath();g.moveTo(1408,469);g.lineTo(1413,365);g.quadraticCurveTo(1415,331,1440,319);
   g.quadraticCurveTo(1469,335,1462,406);g.lineTo(1455,474);g.lineTo(1449,476);g.lineTo(1445,490);g.closePath();
   const fire=g.createLinearGradient(0,323,0,482);
   fire.addColorStop(0,'#190f18');fire.addColorStop(.44,'#331519');fire.addColorStop(.77,'#98301a');fire.addColorStop(1,'#ffbe48');
   paint(g,fire);line(g,'#351823',2);
   g.clip();g.fillStyle='#1c1019';
   for(let j=0;j<16;j++){
    const x=1400+j*5;
    g.beginPath();g.moveTo(x,477);g.lineTo(x+1,466-rng()*35);g.lineTo(x+6,496);paint(g,'#441812')
   }
   for(let i=0;i<8;i++){
    const p=(i*.43+t*1.7)%1;
    glow(g,1434+24*cos(i*42+p),478-p*102,30-22*p,'#ff7d19',1-p*.79,2.5)
   }
   g.restore();return
  }
  if(!st.settings.motion){g.restore();return}
  // Smoke rolling outwards, then the hot core and flying staves.
  for(let j=0;j<32;j++){
   const a=rng()*TAU,vel=36+rng()*96,p=clamp((t-rng()*.17)/1.38,0,1);
   const r=17+p*(41+29*rng()),x=1433+(cos(a)*vel-74)*p,y=408+sin(a)*vel*p-118*p*p;
   glow(g,x,y,r*1.45,j%2?'#43212a':'#a95c3d',sin(p*PI)*.7,1.12)
  }
  g.save();g.globalCompositeOperation='lighter';
  const q=max(0,1-t/.75);
  glow(g,1429,411,340*(1-q*.54),'#ff781e',q*1.45);
  glow(g,1430,410,171,'#fff4aa',q*q*1.43);
  if(t<.69){
   const r=285*(1-(1-t/.69)**3);
   g.globalAlpha=(1-t/.69)**1.4;ring(g,1430,441,r,'#ffeb94',t,false,.74);
   for(let j=0;j<19;j++){
    const a=j*TAU/19,X=cos(a)*r*(.53+rng()*.93),Z=sin(a)*r*.71;
    stroke(g,1433+X*.51,410+Z*.51,1433+X,410+Z,'#fff4bc',2+rng()*4)
   }
  }
  g.restore();
  for(let j=0;j<86;j++){
   const k=j%5,p=max(0,t-rng()*.19),v=118+rng()*357;
   const vx=(rng()-.78)*v,vy=-.25*v-rng()*265,angle=rng()*5+p*(k+2)*2;
   const sx=1429+rng()*32,sy=388+rng()*64;
   let x=sx+vx*p,y=sy+vy*p+p*p*475;
   const ground=467+abs(vx)*.31+42*rng();
   if(y>ground){
    const touch=(-vy+sqrt(vy*vy+1900*(ground-sy)))/950;
    const d=max(0,p-touch);x=sx+vx*(touch+min(.24,d)*.39);y=ground+min(0,d*(-95+382*d))
   }
   const w=k===0?4+rng()*5:1+rng()*3;
   g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha=clamp((1.52-p)*2,0,1);
   if(k===0){
    g.beginPath();g.moveTo(-w,-2*w);g.lineTo(w,-2.7*w);g.lineTo(.54*w,2.1*w);g.lineTo(-.7*w,2.8*w);
    paint(g,j%2?'#712a13':'#46211e');line(g,'#de8d3d',1.4);stroke(g,-w,-1.8*w,-w,1.6*w,'#ffc34b',2.4)
   }else{
    glow(g,0,0,w*4.1,'#ff721b',.89);oval(g,0,0,w*.54,w*1.6,'#ffe592')
   }
   g.restore()
  }
  for(let j=0;j<56;j++){
   const p=(t*.74+rng())%1,x=1379+104*rng()+sin(j*41+p*6)*19,y=480-187*p;
   glow(g,x,y,18-11*p,j%4?'#ff961f':'#ffd123',.89*(1-p),1.35);oval(g,x,y,1.1,1.6,'#ffdf78')
  }
  g.restore()
 }
 fireworks(t){
  const rng=random(385);g.save();g.globalCompositeOperation='lighter';
  for(const [x,y,delay,c] of [[355,178,0,'#ffd35b'],[1128,208,.14,'#69fcfe'],[760,157,.29,'#fff893'],[998,254,.44,'#ffc460']]){
   const p=clamp((t-delay)/.84,0,1);if(!p)continue;
   glow(g,x,y,146,c,1-p);
   g.globalAlpha=(1-p)**.89;
   for(let i=0;i<54;i++){
    const a=TAU*i/54,len=89+rng()*126,r=len*(1-(1-p)**3),px=x+r*cos(a),py=y+r*sin(a)*.91+p*p*94;
    stroke(g,px-len*.11*cos(a),py-len*.1*sin(a),px,py,c,2);
    starburst(g,px,py,(1-p)*8,'#fff9da',p*PI)
   }
  }
  g.restore()
 }
 // Symbols are projected in world space so targets line up with the front ranks.
 targeting(){
  const b=this.b,t=b.time;
  if(b.channel){
   const u=b.channel.owner,x=project(u.x,u.y),y=u.y-62;
   const col=b.level.general.color,s=1-(b.channel.end-t)/2.55;
   g.save();g.translate(x,y);g.globalAlpha=.66;
   ring(g,0,0,71,col,t*1.63,true,1);
   g.globalAlpha=.97;g.beginPath();g.arc(0,0,75,-PI/2,-PI/2+TAU*s);line(g,'#ff4e1b',7);
   starburst(g,75*sin(TAU*s),-75*cos(TAU*s),12,'#fffcca');g.restore()
  }
  for(const a of b.telegraphs){
   const u=clamp((t-a.start)/(a.end-a.start),0,1);if(u<.69)continue;
   const y=Y[a.lane],x=project(a.x,y),p=((u-.69)/.31)**2,col=a.color;
   g.save();g.globalAlpha=min(.98,(u-.69)*9);
   if(a.style===3){
    for(let i=0;i<5;i++){
     const k=TAU*i/5+u*5,X=x+89*cos(k),Z=y+32*sin(k)-48;
     jag(g,X,Z,x,y,col,2,i+floor(t*9));
     glow(g,X,Z,43,col)
    }
   }else{
    const count=a.style===0?1:a.style===4||a.style===2?7:4;
    for(let i=0;i<count;i++){
     const v=count===1?0:(i/(count-1)-.5)*a.r*1.4;
     const X=x+v+(1-p)*109,Z=y-(1-p)*(384+71*abs(sin(i*9)))-18+18*sin(i*5);
     stroke(g,X+47,Z-209,X,Z,col+'b3',9);
     if(a.style===4||a.style===2)blade(g,X+33,Z-147,6.5,160,.23,col);
     else{
      glow(g,X,Z,count===1?83:43,col);
      oval(g,X,Z,count===1?41:17,count===1?39:14,'#803017');
      oval(g,X-5,Z-3,count===1?31:12,count===1?29:11,'#f68b32')
     }
    }
   }g.restore()
  }
  if(!app.aim)return;
  const A=app.aim,y=Y[A.lane],x=project(A.x,y),r=(b.side?153:134)*(1+(y-508)*.00094),c=b.side?'#95faff':'#ffe37d';
  g.save();g.fillStyle='#06142647';g.fillRect(0,0,1600,900);
  oval(g,x,y,r,68,c+'46');ring(g,x,y,r,c,app.clock*.77,true,68/r);
  g.setLineDash([10,11]);
  const src=b.side?1447:226;
  g.beginPath();g.moveTo(src,b.side?256:386);g.quadraticCurveTo((src+x)/2,44,x,y);line(g,c,3);
  g.setLineDash([]);
  for(let j=0;j<4;j++){
    const k=j*PI/2;
    stroke(g,x+cos(k)*14,y+sin(k)*14,x+cos(k)*43,y+sin(k)*43,'#452114',5);
    stroke(g,x+cos(k)*14,y+sin(k)*14,x+cos(k)*43,y+sin(k)*43,c,3)
  }
  const target=b.channel?.owner;
  if(target&&A.lane===target.lane&&abs(A.x-target.x)<=(b.side?153:134))
    label(g,'打断',x,y-101,34,'#fff2a5','brush','center','#612318');
  g.restore()
 }
 draw(){
  const start=performance.now(),b=this.b,t=b.time,dt=this.clock;
  g.save();g.clearRect(0,0,1600,900);
  const shake=this.shake;
  if(shake>0||this.cut>0&&st.settings.motion){
   g.translate(800+(Math.random()-.5)*shake,450+(Math.random()-.5)*shake);const z=1+shake*.001+.027*this.cut;
   g.scale(z,z);g.translate(-800,-450);
   g.drawImage(img[G.chapters[b.level.chapter].art],0,0,1600,900);
  }
  this.field(t);G.flyFlag(g,b,t);
  // A battery on the left actually follows the player's firing order.
  if(!b.side){
   const pos=t-b.lastVolley;
   const idx=pos<.62?12+min(8,floor(pos*15)):21+floor(t*4)%5;
   glow(g,226,453,77,'#331821',.56,.23);G.frame(g,'engine0',idx,146,329,156,156)
  }
  for(let i=0;i<2;i++){
   const x=i===0?1338:1452,y=i===0?226:260;
   const d=t-(b.ward[1]-1.34);
   const idx=d>=0&&d<.4?12+min(8,floor(d*23)):21+floor(t*3+i)%5;
   g.save();g.translate(x,y);g.scale(-1,1);G.frame(g,'bow1',idx,-32,-58,72,72);g.restore()
  }
  for(const a of this.fx)if(a.type==='ring'||a.type==='stripe'||a.type==='summon')this.drawFx(a);
  const cap=app.battleEnd?.time??0;
  if(b.base[1].hp<=0)this.breach(cap,false);
  const sorted=b.units.filter(u=>u.hp>0&&(u.x-BASE[u.side])*u.dir>=-38).sort((a,c)=>a.y-c.y);
  // Keep the simulation flat. Only the drawn positions converge toward the horizon.
  for(const u of sorted){
   g.save();g.translate(project(u.x,u.y)-u.x,0);
   g.globalAlpha=clamp(((u.x-BASE[u.side])*u.dir+38)/37,0,1);unitShadow(g,u,sizeOf(u));g.restore()
  }
  for(const a of this.dead){
   const p=a.t/a.life,u=a.u;
   g.globalAlpha=1-smooth(p*1.1);
   soldier(g,u,b,t,sizeOf(u),26+min(3,floor(p*5)),project(u.x,u.y)-u.x-u.dir*p*a.v,-Math.sin(p*PI)*a.v*.36+22*p);
  }
  g.globalAlpha=1;
  for(const u of sorted){
   g.save();g.translate(project(u.x,u.y)-u.x,0);
   g.globalAlpha=clamp(((u.x-BASE[u.side])*u.dir+38)/37,0,1);
   body(g,u,b,t,!this.choke);g.restore()
  }
  this.targeting();
  if(b.base[1].hp<=0)this.breach(cap,true);
  if(b.over&&b.won&&b.side&&st.settings.motion)this.fireworks(cap);
  for(const a of this.fx)if(!['number','ring','stripe','summon'].includes(a.type))this.drawFx(a);
  g.save();
  for(const p of this.debris){
   const s=1-p.t/p.life;g.globalAlpha=s;const r=p.s*s+.41;
   if(p.style==='spark')stroke(g,p.x,p.y,p.x-p.vx*.041,p.y-p.vy*.041,p.c,r);
   else if(p.style==='holy')starburst(g,p.x,p.y,r*2.14,p.c);
   else oval(g,p.x,p.y,r*1.59,r,p.c+'a0')
  }
  g.restore();
  if(this.shine>0){g.fillStyle='rgba(255,243,200,'+this.shine*(st.settings.motion?.64:.19)+')';g.fillRect(0,0,1600,900)}
  for(const a of this.fx)if(a.type==='number')this.drawFx(a);
  climate(g,t,b.level.chapter,false,true);
  g.restore();this.frameCost=this.frameCost*.93+(performance.now()-start)*.07;
  if(this.frameCost>18)this.choke=true;
  if(this.frameCost<10)this.choke=false;
 }
}
Object.assign(G,{project,unproject,glow,oval,starburst,ring,jag,blade,stroke,label,smooth,climate,menuFrame,Effects});
})(globalThis.YQ);
