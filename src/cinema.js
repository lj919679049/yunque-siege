/* Full-screen divine summons. Motion of the seal, lightning, blade trajectories
 * and plumes is calculated independently of the painted cinematic keyframes. */
(function(G){
'use strict';
const {app,st,img,dc:g,world,divine,game,cineUI,mix,random,clamp,glow,ring,blade,starburst,jag,oval,stroke,label,smooth}=G;
const {PI,sin,cos,pow,min,max,sqrt,floor}=Math,T=PI*2;
const mixTo=(a,b,p)=>a+(b-a)*p;
const particles=(()=>{let rng=random(70934);return Array.from({length:204},()=>[rng(),rng(),rng(),rng(),rng(),rng()])})();
const calls=['九天震雷，听吾龙吟','日轮当空，焚尽长夜','狐火作引，万相归真','扶摇直上，金翎破阵','一念御剑，万剑同归','月华如雪，万籁俱寂'];
const colors=['#33ffe6','#ff9a29','#ff69d8','#ffbd39','#58e9ff','#b1acff'];
const shades=['#03242b','#48100c','#3c092d','#2f1906','#021b32','#100e33'];
function seal(x,y,size,c,time,z,f){
 g.save();g.translate(x,y);g.scale(1,z);
 g.lineWidth=2;g.globalAlpha*=f;
 ring(g,0,0,size,c,time*.216,true,1);
 ring(g,0,0,size*.675,'#ffe5a7',-time*.33,true,1);
 for(let j=0;j<2;j++){
  g.save();g.rotate(time*(j?-.41:.39));
  const k=j?size*.73:size*.86;
  for(let i=0;i<72;i++){
   g.rotate(T/72);
   const a=i%6?1:1.7;
   stroke(g,0,k,0,k+size*.039*a,c,a*1.41);
   if(!j&&i%9===0){
    for(let n=0;n<3;n++){
     const v=size*(.81+n*.025),q=size*.045;
     if(i>>n&1)stroke(g,-q,v,q,v,'#ffe0a0',3.2);
     else{stroke(g,-q,v,-q*.18,v,c,3);stroke(g,q,v,q*.18,v,c,3)}
    }
   }
  }
  g.restore()
 }
 g.restore()
}
function dust(sec,scale,id){
 const c=colors[id];g.save();g.globalCompositeOperation='lighter';
 for(let n=0;n<(st.settings.motion?162:34);n++){
  const [a,b,d,j,k,l]=particles[n];
  const p=(sec*.34+j)%1,r=scale*(.34+3.21*b*b),th=a*T+sec*.036;
  const x=800+cos(th)*(1362*p),y=433+sin(th)*p*860;
  g.globalAlpha=sin(PI*p)*.9;
  if(d>.72)stroke(g,x,y,x-cos(th)*r*6,y-sin(th)*r*5,k>.49?c:'#ffe99b',r*.66);
  else if(l>.68)starburst(g,x,y,r*1.86,'#fff5cc',d+sec);
  else oval(g,x,y,r*.77,r*.74,n%3?c:'#ffffdc');
  if(l<.18)glow(g,x,y,r*5,c,.57);
 }
 g.restore()
}
function feather(x,y,len,angle,c,depth){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(len,len);
 g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-.12,.21,-.127,.46,0,1);g.quadraticCurveTo(.21,.4,.03,.12);g.closePath();
 g.fillStyle=c;g.fill();
 g.beginPath();g.moveTo(0,0);g.lineTo(0,.97);g.bezierCurveTo(-.127,.46,-.12,.21,0,0);
 g.fillStyle=depth?'#fffec790':'#ffdda34f';g.fill();
 for(let i=1;i<6;i++)stroke(g,.012,i*.13+.09,.066,i*.13,'#fff7c7a0',.009);
 g.restore()
}
function flashRays(seed,t,n,c,intensity){
 g.save();g.globalAlpha*=intensity;
 const rand=random(seed);
 g.translate(800,425);g.rotate(t*.016);
 const grad=g.createRadialGradient(0,0,219,0,0,870);
 grad.addColorStop(0,c+'00');grad.addColorStop(.75,c+'41');grad.addColorStop(1,c+'80');
 for(let i=0;i<n;i++){
  g.rotate(T/n+rand()*.018);
  const l=212+((rand()*610+t*760)%690);
  g.beginPath();g.moveTo(0,-l);g.lineTo(-23*rand(),-1203);g.lineTo(18*rand(),-1168);g.closePath();g.fillStyle=grad;g.fill()
 }
 g.restore()
}
function spell(id,t,p,c){
 // Particles fly through a shallow virtual camera frustum. Measured in cinematic seconds.
 const exit=smooth((p-.55)/.45);
 g.save();
 g.globalAlpha*=min(1,.4+p*5);g.globalCompositeOperation='lighter';
 if(id===0){
  const pulse=max(0,cos(t*11.2))**3;
  glow(g,445,287,203,c,.22+.49*pulse);
  for(let n=0;n<5;n++)if(sin(t*13+n*8)>.14){
   const x=[0,80,1460,1580,520][n];
   g.globalAlpha=.35+pulse*.41;
   jag(g,x,0,x+81*sin(t*3.1+n),[524,692,816,529,207][n],c,1.8+exit*5,floor(t*12)+n*719,19)
  }
  g.globalAlpha=1;
  for(let k=0;k<3;k++){
   g.beginPath();g.moveTo(1820,1060+k*11);g.quadraticCurveTo(720,448+sin(t*5+k)*47,-250,787-k*62);
   g.strokeStyle=c+'67';g.lineWidth=2+2*k;g.stroke();
  }
 }else if(id===1){
  glow(g,429,197,388,c,.41+.16*sin(t*7));
  for(let j=0;j<37;j++){
   const [a,b,d]=particles[j],f=(a+t*(.178+.106*b))%1;
   const x=-211+d*2081+(1-f)*209,y=-140+f*1262;
   g.globalAlpha=.34+.61*b;
   if(x<829||x>1318||y>536||y<136){
    glow(g,x,y,44*b,c,.68);feather(x,y,28+73*b,.4+sin(t*3+8*a)*.69,j%2?'#fd5815':'#ffad32',true)
   }
  }
 }else if(id===2){
  for(let i=0;i<9;i++){
   const a=T*i/9+t*.73,x=594+cos(a)*(510+exit*443),y=430+sin(a)*(391+exit*263);
   if(x>900&&y<514)continue;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+sin(a)*121,y-cos(a)*143,594+cos(a-.76)*525,430+sin(a-.76)*410);
   g.strokeStyle='#ff67cd63';g.lineWidth=7;g.stroke();glow(g,x,y,81,c,.63);
   g.beginPath();g.moveTo(x,y+13);g.quadraticCurveTo(x-43,y,x+18*sin(t*6+a),y-54);g.quadraticCurveTo(x+34,y,x,y+13);g.fillStyle='#ff9cf2';g.fill();oval(g,x,y-8,9,16,'#fffafb')
  }
 }else if(id===3){
  for(let i=0;i<39;i++){
   const [a,b,d]=particles[i],p=(a+t*(.322+d*.36))%1;
   const x=836+(b-.5)*(470+p*2181),y=-133+p*(540+680*d);
   if(x<860||x>1344||y>482||y<123){
    g.globalAlpha=.38+d*.62;feather(x,y,55+d*124,1.41-b*2.78,.5>b?'#ffdb68':'#ffaa18',true);
    stroke(g,x,y,x-(b-.5)*153,y-126,'#ffe17960',2)
   }
  }
 }else if(id===4){
  for(let i=0;i<38;i++){
   const [a,b,d]=particles[i],p=(a+t*(.36+d*.38))%1;
   const x=1900*b-231*p,y=-310+p*1470;
   if(x<837||x>1340||y>527||y<88){
    const l=(.8+d)*78;g.globalAlpha=.32+.68*d;
    stroke(g,x+53,y-249,x,y,'#b0ffff8a',3);glow(g,x,y+l*.66,48,c,.38,1.9);blade(g,x,y,l*.046,l,.219,c)
   }
  }
 }else{
  for(let i=0;i<62;i++){
   const [a,b,d,j]=particles[i],p=(j+t*.133)%1;
   const x=a*1662+sin(p*11+d)*41-25,y=-48+1050*p,l=9*b+2;
   if(x>927&&x<1233&&y<466)continue;
   g.globalAlpha=.45+.51*d;starburst(g,x,y,l,'#edecff',t+a);if(d>.75)glow(g,x,y,l*4,c,.57);
  }
  for(let i=0;i<3;i++){
   g.beginPath();g.arc(457,276,202+i*29,t+i*1.7,t+2+i*1.7);g.strokeStyle='#f8f2ff9a';g.lineWidth=2.7;g.stroke()
  }
 }
 g.restore();
}
function namePlate(hero,t,k){
 const enter=smooth(t/.32);
 if(!enter)return;
 g.save();g.globalAlpha*=enter;g.translate((enter-1)*151,0);
 const grad=g.createLinearGradient(18,0,1010,0);grad.addColorStop(0,'#04101c00');grad.addColorStop(.14,'#04101cb5');grad.addColorStop(.48,'#06121ca8');grad.addColorStop(1,'#050d1b00');
 g.beginPath();g.moveTo(-3,613);g.lineTo(1000,505);g.lineTo(748,666);g.lineTo(883,793);g.lineTo(-42,863);g.fillStyle=grad;g.fill();
 const x=118,y=642;
 g.translate(x,y);g.rotate(-.049);
 const wash=g.createLinearGradient(0,-48,0,85);wash.addColorStop(0,'#fffff5');wash.addColorStop(.45,'#fff3c9');wash.addColorStop(.81,'#ffc05b');wash.addColorStop(1,'#e09a36');
 g.textBaseline='middle';g.lineJoin='round';g.shadowColor='#180c16';g.shadowBlur=11;g.shadowOffsetY=5;
 label(g,'上 神 降 世    ·    '+hero.title+'   '+hero.name,9,-75,25,'#ffe5a0','song','left',null);
 for(let j=0;j<hero.skill.length;j++){
  const show=smooth((t-.072*j)/.27),size=j%2===0?148:129;
  g.save();g.globalAlpha*=show;g.translate(128*j+39,(j%2===0?-2:12)-(1-show)*42);g.scale(1.26-.26*show,1.26-.26*show);
  g.font=size+'px brush,serif';g.textAlign='center';g.strokeStyle='#32201c';g.lineWidth=3;g.strokeText(hero.skill[j],0,24);
  g.fillStyle=wash;g.fillText(hero.skill[j],0,24);g.restore();
 }
 stroke(g,13,111,502,111,'#ffdaa1b0',1.8);starburst(g,522,111,12,'#fff2b6');
 label(g,calls[hero.id],17,147,26,'#fff4d7','song','left',null);
 g.restore()
}
// The stage is still frozen here. Only the summon camera and its independent
// three-dimensional action clip move. Damage runs exactly once in finishCinema.
function spiritPass(a,p){
 const id=a.c.h.id,c=colors[id],phase=p*PI,shade=shades[id],side=a.preview?0:app.b.side;
 const sign=side?-1:1,surge=smooth((p-.71)/.29),arrive=1-(1-clamp(p/.48,0,1))**3;
 const sw=[1240,1320,1208,1378,1328,1228][id]*(.75+.22*arrive+.08*p+.117*surge),sh=sw*9/16;
 const x=([521,662,588,656,800,565][id]+p*[285,182,287,182,0,351][id])-(1-arrive)*(id===4?0:593)+surge*(id===4?0:222);
 const y=[419,391,441,399,454,472][id]-sin(phase)*57+surge*(id===4?267:136)-(1-arrive)*(id===4?651:155);
 const shake=surge*7*st.settings.motion,age=3.16+p;
 const bg=img[G.chapters[a.preview?id%5:app.b.level.chapter].art];
 g.save();g.clearRect(0,0,1600,900);
 g.translate(800+shake*sin(p*57),450+shake*cos(p*73));const zoom=1.084-.084*smooth(p);
 g.scale(zoom,zoom);g.translate(-800,-450);
 if(bg?.naturalWidth)g.drawImage(bg,0,0,1600,900);
 if(!a.preview)g.drawImage(world,0,0,1600,900);
 g.fillStyle='#031527a3';g.fillRect(-60,-60,1730,1040);
 const sky=g.createRadialGradient(800,480,224,800,460,834);sky.addColorStop(0,shade+'13');sky.addColorStop(1,shade+'cc');
 g.fillStyle=sky;g.fillRect(-40,-40,1680,980);
 g.save();g.globalCompositeOperation='lighter';
 const portal=smooth(p*3);
 glow(g,800,576,732,c,.27,.38);
 for(let k=0;k<2;k++)ring(g,800,559,portal*(509+37*k),k?c:'#ffe5a2',p*(k?1:-1),true,.33);
 for(const [X,Y] of a.targets){
  g.globalAlpha=portal*.69;
  ring(g,X,Y,139-31*p,c,1.17*p,true,.384);
  glow(g,X,Y,122,c,.5+surge,.37)
 }
 g.globalAlpha=1;
 for(let i=0;i<47;i++){
  const [u,d,h]=particles[i];
  const k=(p*.88+u)%1,X=800+sign*(k-.5)*2076,Y=67+d*711;
  stroke(g,X,Y,X-sign*(341*h+45),Y+23,c+'52',1+3*h);
  if(h>.81)starburst(g,X,Y,7*h,'#ffffda',p*9)
 }
 g.restore();g.restore();
 g.save();if(side){g.translate(1600,0);g.scale(-1,1)}
 g.save();g.globalCompositeOperation='lighter';
 glow(g,x,y,sw*.54,c,.34,.53);
 if(id===1||id===3||id===5){
  g.globalAlpha=.46;seal(x,y,253+57*sin(p*PI),c,age,1,.85)
 }
 g.restore();
 // A luminous silhouette and back light preserve the creature's outline.
 g.save();g.translate(x,y);
 g.rotate(([.145,.03,.153,-.085,0,.091][id])*sin(phase*1.63)+surge*(id===4?0:.155));
 g.shadowBlur=20;g.shadowColor=c;g.shadowOffsetY=0;
 G.frame(g,'spirit'+id,min(23,floor(p*24)),-sw*.5,-sh*.5,sw,sh,4,6);
 g.restore();
 g.save();g.globalCompositeOperation='lighter';
 if(id===0){
  const sx=x+sw*.371,sy=y+sin(p*T)*35;
  glow(g,sx,sy,138,c,.59*arrive);
  if(p>.08)for(let j=0;j<4;j++)jag(g,sx+4,sy,x-442-j*81,y-91+j*91,c,1.71,floor(p*23)+j*31,18)
 }else if(id===1||id===3){
  for(let j=0;j<29;j++){
   const [s,d,f]=particles[j],a=(s+p*.72)%1;
   const X=x+(d-.5)*(633+1033*a),Y=y-118+409*a-241*f;
   g.globalAlpha=sin(PI*a);glow(g,X,Y,24,c,.64);feather(X,Y,64*f+20,(d-.5)*3+.67,c,true)
  }
 }else if(id===2){
  for(let k=0;k<9;k++){
   const a=k*T/9+p*2.1,u=x+cos(a)*561,z=y+sin(a)*273;
   glow(g,u,z,66,c,.94);starburst(g,u,z,24,'#ffdaff',p*4)
  }
 }else if(id===4){
  for(let k=-4;k<=4;k++){
   const d=x+k*134;
   stroke(g,d,y-793,d,y+77,c+'65',2.6);starburst(g,d,y-123+97*sin(p*7+k),12,'#eefff9',p)
  }
 }else{
  for(let k=0;k<30;k++){
   const u=x+sin(k*48+p)*645,z=y+306*cos(k*31+p);starburst(g,u,z,6+9*cos(p*6+k),'#edf6ff',k+p)
  }
 }
 g.restore();g.restore();
 if(p>.53){
  const t=smooth((p-.53)/.47);
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=min(1,t*2);
  for(let i=0;i<a.targets.length;i++){
   const [X,Y]=a.targets[i],ax=side?1600-x:x;
   if(id===0){
    const X0=ax+sign*sw*.319;
    jag(g,X0,y,X0+(X-X0)*t,y+(Y-y)*t,c,3+6*t,35*i+floor(p*36),14)
   }else if(id===4){
    for(let l=-2;l<=2;l++)blade(g,X+l*58,Y-166-716*(1-t)-37*sin(l),6.1,161,.116,c);
   }else{
    const X0=X-sign*(1-t)*271,Y0=Y-(1-t)*708;
    stroke(g,X0,Y0,X0-sign*73,Y0-226,c+'86',25);
    glow(g,X0,Y0,136,c,.84);
    starburst(g,X0,Y0,53,'#fff9cf',p*4)
   }
   glow(g,X,Y,92+t*224,c,t,.52)
  }
  g.restore()
 }
 dust(age,1.31,id);
 g.save();g.globalCompositeOperation='lighter';flashRays(84+id,age,55,c,.5+surge*.5);g.restore();
 g.fillStyle='#040e18';const bar=34*(1-surge);
 g.fillRect(0,0,1600,bar);g.fillRect(0,900-bar,1600,bar);
 const fade=max(1-smooth(p/.159),smooth((p-.895)/.105));
 if(fade>0){g.fillStyle='rgba(255,249,220,'+fade+')';g.fillRect(0,0,1600,900)}
}


function draw(a){
 if(a.full&&a.t>=a.cut){
  spiritPass(a,(a.t-a.cut)/(a.length-a.cut));return
 }

 const hero=a.c.h,id=hero.id,t=a.t,T=a.full?a.cut:a.length,p=t/T,c=colors[id],shade=shades[id],lite=!st.settings.motion;
 g.clearRect(0,0,1600,900);g.save();
 const k=a.short?.24:.252,arrive=lite?1:smooth((p-k+.126)/.137),end=smooth((p-.775)/.212);
 if(arrive<1){
  g.fillStyle=shade;g.globalAlpha=min(.86,p*8+.18);g.fillRect(0,0,1600,900);
  g.globalAlpha=1;const r=102+min(p/k,1)*453;
  g.globalCompositeOperation='lighter';glow(g,800,429,r*1.41,c,.84);
  seal(800,451,r,c,t*4,.54+.44*smooth(p/k),1);
  for(let n=0;n<16;n++){const a=n*PI/8+t*1.28;stroke(g,800+cos(a)*1220,453+sin(a)*849,800+cos(a)*r*.8,450+sin(a)*r*.8,c+'8f',2.4)}
  g.globalCompositeOperation='source-over';
  label(g,hero.name,800,425,114,'#fff5c9','brush','center',shade)
 }
 if(arrive>0){
  g.save();
  if(arrive<1){
   g.translate(800,450);g.rotate(-.17);g.beginPath();g.rect(-1100,-660*arrive,2200,1320*arrive);g.clip();g.rotate(.17);g.translate(-800,-450)
  }
  g.fillStyle=shade;g.fillRect(0,0,1600,900);
  const pic=img['god'+id],s=lite?1:1+.125*(1-arrive)+.045*p+.11*end;
  // Flat key art retains its proportions while the camera, foreground and lights move.
  if(pic?.naturalWidth)g.drawImage(pic,1000-1000*s,330-330*s,1600*s,900*s);
  const tone=g.createLinearGradient(0,510,0,913);tone.addColorStop(0,shade+'00');tone.addColorStop(1,'#030a17b8');
  g.fillStyle=tone;g.fillRect(0,510,1600,390);
  if(!lite){
   g.save();g.globalAlpha=.44;g.globalCompositeOperation='lighter';seal(467,300,303,c,t,.98,.42);g.restore();
   spell(id,t,p,c);flashRays(id*103,t,74,c,.63+end*.37);
  }
  g.restore();
  if(!a.short)namePlate(hero,(p-.252)*T*1.18,1);
  else label(g,hero.skill,418,678,132,'#ffefba','brush');
 }
 dust(t,1.8,id);
 if(!lite){
  const first=Math.exp(-Math.abs(p-.235)*43)*.8;
  if(first>.03){g.globalAlpha=first;g.fillStyle='#fff5de';g.fillRect(0,0,1600,900);g.globalAlpha=1}
  if(end){
   g.save();g.globalCompositeOperation='lighter';
   for(let j=0;j<8;j++){
    let x=-200+2120*end,y=780-677*end+(j-4)*52;
    stroke(g,x-1693,y+412,x,y,c+'7a',28+42*end)
   }
   glow(g,800,431,end*2202,c,1);glow(g,823,444,end*1602,'#fff5dc',.94);
   g.restore()
  }
  if(p>.925){g.fillStyle='rgba(255,250,224,'+smooth((p-.925)/.075)+')';g.fillRect(0,0,1600,900)}
 }
 // Moving aperture
 g.fillStyle='#071017';const bars=36*smooth(p*6)*(1-end);
 g.fillRect(0,0,1600,bars);g.fillRect(0,900-bars,1600,bars);g.restore()
}
function playCinema(c,preview=false){
 if(app.anim)return;
 const id=c.h.id,s=st.settings.scene;
 const short=!preview&&(s==='short'||(s==='first'&&app.b.cards[c.slot].uses>1));
 const full=!short&&st.settings.motion&&!!img['spirit'+id]?.naturalWidth;
 const targets=G.Y.map((y,i)=>{
  const enemy=preview?[]:app.b.enemies(i).sort((a,b)=>a.x-b.x);
  const n=enemy[Math.floor(enemy.length/2)];
  return [n?G.project(n.x,n.y):preview?966+i*103:app.b.side?441:1192,y];
 });
 const a=app.anim={c,preview,full,targets,t:0,short,cut:3.26,length:!st.settings.motion?(preview?2.8:.89):short?.69:full?4.38:3.48};
 divine.hidden=false;game.classList.add('showing');cineUI.innerHTML=G.cn('skip','跳过 '+G.svg('speed',23),'skip');
 // Focus the overlay while the arena is frozen. A late Space key-up should
 // never activate the underlying preview button and replay the whole cut.
 cineUI.querySelector('button').focus({preventScroll:true});
 draw(a);mix.set(mix.track,true);
 if(short)mix.sfx('fire',.96,.64);
 else if(mix.invoke)mix.invoke(id);else {mix.sfx('twinkle',.62,.66);mix.sfx('drum',.7,.7)}
}
function finishCinema(){
 const a=app.anim;if(!a)return;
 app.anim=null;divine.hidden=true;game.classList.remove('showing');cineUI.innerHTML='';
 g.clearRect(0,0,1600,900);mix.set(mix.track,false);mix.quietInvoke?.();
 if(a.preview)uiReturnFocus(a.c.h.id);
 if(!a.preview){app.b.resolveCast();app.b.checkEnd();app.view.draw();G.syncHud?.(true)}
}
function uiReturnFocus(id){
 const tile=G.ui.querySelector('button[data-do="hero:'+id+'"]');
 tile?.focus({preventScroll:true})
}
function advanceCinema(dt){
 const a=app.anim;if(!a)return;
 if(a.full&&a.t<a.cut&&a.t+dt>=a.cut)mix.sfx(a.c.h.id===4?'clang':'drum',.81,.93);
 a.t+=dt;if(a.t>=a.length)finishCinema();else draw(a);
}
Object.assign(G,{playCinema,finishCinema,advanceCinema});
})(globalThis.YQ);
