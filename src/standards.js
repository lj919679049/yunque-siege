/* Ten earned campaign standards. The collection, combat HUD and actual flag
 * above the home fort all use a single design. The fabric has a fixed top bar
 * and free bottom edge. No cosmetic affects combat decisions or hit boxes. */
(function(G){
'use strict';
const {app,st,flags,cn,svg,btn,clamp,chapters,levels}=G;
const cache=new Map();
function banner(id){
 if(cache.has(id))return cache.get(id);
 const f=flags[id],c=document.createElement('canvas');c.width=264;c.height=384;
 const g=c.getContext('2d');g.scale(2,2);g.lineJoin='round';g.lineCap='round';
 const fill=(a,stroke,w=1)=>{if(a){g.fillStyle=a;g.fill()}if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}};
 function shape(p,color,line,width,close=true){
  g.beginPath();g.moveTo(p[0],p[1]);
  for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
  if(close)g.closePath();fill(color,line,width)
 }
 function grad(x,y,x1,y1,colors){
  const a=g.createLinearGradient(x,y,x1,y1);
  colors.forEach((z,i)=>a.addColorStop(i/(colors.length-1),z));return a
 }
 function circle(x,y,r,bg,line,w=1){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);fill(bg,line,w)
 }
 const ink='#441908',gold=grad(12,0,115,0,['#8f511a','#f5bd4c','#fff5b6','#ae6c28','#ffec99','#99561e']);
 const cloth=grad(8,0,118,0,[f.dark,f.light,f.dark,f.dark,f.light,f.dark]);
 const trim=grad(0,0,0,176,['#f2bb5c','#fff5b0','#ce7d21','#f5d785','#ffd769','#9e5a20']);
 const side=f.side;
 for(let i=0;i<2;i++){
  g.save();if(i){g.translate(132,0);g.scale(-1,1)}
  shape([10,24,20,24,20,124,16,155,9,143,8,94],f.dark,'#ffce72',1.3);
  shape([14,28,14,129,12,141],null,gold,2,false);
  circle(14,28,4,'#ecb14c','#65381a');
  g.restore()
 }
 const textile=side?[20,20,112,20,112,149,97,147,66,182,35,147,20,149]:[20,20,112,20,112,155,94,141,66,184,38,141,20,155];
 shape(textile,cloth,ink,5);shape(textile,null,trim,3);
 g.save();g.clip();g.fillStyle=grad(0,30,0,193,['#05071939','#07071870','#1d04147b']);g.fillRect(0,0,132,193);
 for(let y=26;y<180;y+=3){g.fillStyle='#fff4be10';g.fillRect(0,y,132,.65)}
 shape([25,30,107,30,107,139,96,134,66,172,36,134,25,139],null,'#f8ce75',1.6);
 for(let i=0;i<2;i++){
  g.save();if(i){g.translate(132,0);g.scale(-1,1)}
  shape([23,57,39,41,35,37,29,43,29,34,48,34],null,trim,2,false);
  shape([25,115,42,137,40,125,60,159,45,144,54,157,26,128],trim);
  shape([28,80,34,88,28,96,24,88],gold);
  g.restore()
 }
 g.save();g.translate(66,85);
 const n=[6,8,4,7,10][f.chapter];
 for(let i=0;i<n;i++){
  g.rotate(2*Math.PI/n);
  shape([0,-(i%2?37:42),9,-23,0,-12,-9,-23],'#fff8b445','#ffdd8990',1);
 }
 circle(0,0,31,f.dark,'#ffda7b',1.7);
 circle(0,0,28,'#140c209c',gold,1);
 circle(0,0,24,'#120e2461','#e4bd613a',1);
 g.textAlign='center';g.textBaseline='middle';g.font='50px brush';
 g.strokeStyle=ink;g.lineWidth=2;g.strokeText(f.glyph,0,2);
 g.fillStyle=grad(0,-19,0,21,['#fffecd','#ffeca6','#ffbd47']);g.fillText(f.glyph,0,1);
 g.restore();
 for(const [y,r] of [[42,6],[132,5],[147,3]])shape([66-r,y,66,y-r*1.36,66+r,y,66,y+r*1.36],gold,ink,.8);
 g.restore();
 // Lacquered crosspiece, spear point and tassels.
 shape([66,1,75,16,66,23,57,16],gold,ink,1.6);
 shape([66,4,69,15,66,18,63,15],f.light,'#fffab5',.8);
 shape([7,17,125,17,125,25,7,25],grad(0,17,0,25,['#e4ac36','#fff3a0','#dc882a','#65280f']),ink,1.3);
 for(const x of [7,125])circle(x,21,5.2,trim,ink,1.2);
 for(const x of [25,41,66,91,107]){
  shape([x-3,15,x+3,15,x+3,27,x,31,x-3,27],trim,ink,1)
 }
 const result={c,url:c.toDataURL('image/png')};cache.set(id,result);return result
}
function flagImg(f){
 return '<img draggable="false" class="standard" aria-hidden="true" alt="" src="'+banner(f.id).url+'">'
}
function flyFlag(g,b,time){
 if(st.flag<0||b.trial||b.base[b.side].hp<=0)return;
 const {c}=banner(st.flag),def=b.side;
 const x=def?1515:260,y=def?214:264;
 const t=st.settings.motion?time:0;
 g.save();g.translate(x,y);
 if(!def){
  G.stroke(g,0,13,0,127,'#452108',6);G.stroke(g,-1,14,-1,126,'#e7ad4b',2.1);
  G.oval(g,0,125,11,4,'#613522a1')
 }
 const w=def?75:67,h=w*16/11;
 g.globalAlpha=.29;
 g.drawImage(c,-w/2+3,5,w,h);
 g.globalAlpha=1;
 // Slightly overlap adjacent strips so scales such as 0.9 leave no gaps.
 for(let i=0;i<48;i++){
  const v=i/48;
  const drift=(Math.sin(5.2*t-v*5.2)*3.6+Math.sin(t*2.2-v*3)*1.7)*v;
  const dx=(def?-1:1)*v*v*5+drift;
  const edge=1-.025*v*(1+Math.sin(6.5*t-v*8.9));
  g.drawImage(c,0,i*8,c.width,8,dx-w*edge/2,h*v,w*edge,h/48+.88)
 }
 g.restore()
}
const tagFor=f=>levels[f.level].label+' · '+G.sideText[f.side];
// Prefer a natural break between tactical conditions on compact cards.
const cardGoal=f=>({
 0:'用军械打断敌将蓄力<br>至少 1 次',
 2:'护送冲车<br>至少撞门 1 次',
 4:'三族齐上阵<br>35 秒内破门',
 7:'三族齐上阵<br>英雄无人阵亡',
 8:'全程手动<br>40 秒内破门',
 9:'手动，至多 1 位上神<br>城门耐久至少 90%'
})[f.id]||f.goal;
function collection(){
 const card=f=>{
  const selected=st.flag===f.id,owned=st.flags.includes(f.id),open=G.available(st,f.level);
  const title=selected?'已升旗':owned?'升旗':open?'前往布阵':'关卡未开';
  return cn('standard:'+f.id,
   '<div class="flagScene" style="background-image:var(--'+chapters[f.chapter].art+')"></div>'+
   '<div class="flagName">'+flagImg(f)+'<div><small>'+tagFor(f)+'</small><h3>'+f.name+'</h3></div></div>'+
   '<p>'+cardGoal(f)+'</p><span>'+(!open?svg('lock',19):selected?svg('stars',20):'')+title+(open&&!selected?svg('arrow',19):'')+'</span>',
   'standardCard'+(owned?' collected':'')+(selected?' raised':''),f.name+' · '+tagFor(f)+' · '+f.goal+' · '+title,!open||selected)
 };
 const order=flags.filter(x=>!x.side).concat(flags.filter(x=>x.side));
 G.showPopup('standards',`<h2 class="dialogTitle">战旗谱</h2>
 <p>赢下首领关并完成对应目标，即可在我方据点升旗。战旗不影响战力。</p>
 <div class="flagGrid">${order.map(card).join('')}</div>
 <div class="row"><b>已获得　${st.flags.length} / 10</b><span>${st.flag>=0?'当前战旗 · '+flags[st.flag].name:'尚未升旗'}</span>${st.flag>=0?btn('lower','收起战旗','teal small'):btn('dismiss','返回地图','teal small')}</div>`)
}
function openStandard(id){
 const f=flags[id];if(!f)return;
 if(st.flags.includes(id)){
  G.equipFlag(st,id);G.save();G.pages.map();collection();G.mix.sfx('gold');return
 }
 if(G.available(st,f.level)){
  app.chapter=f.chapter;app.mapPick=f.level;app.mapSide=f.side;
  G.pages.map();G.stagePopup(f.level,f.side)
 }
}
function flagLink(){
 return cn('standards',flagImg(flags[st.flag<0?0:st.flag])+'战旗谱 <b>'+st.flags.length+'/10</b>','flagLink','战旗挑战与升旗')
}
function stageFlag(l,side){
 const f=G.flagFor(l,side);
 if(!f)return '';
 const got=st.flags.includes(f.id);
 return '<div class="stageFlag">'+flagImg(f)+'<b>'+f.name+'旗</b><span>'+f.goal+'</span><em>'+(got?'已收集':'获胜可得')+'</em>'+
  (!got&&st.settings.auto?btn('manualFlag','手动挑战','teal small'):'')+'</div>'
}
function awardFlag(b,r){
 if(!b.flag||!b.won)return '';
 const f=b.flag,awarded=r.flag===f.id,own=st.flags.includes(f.id);
 if(own&&!awarded)return '';
 const a=awarded?'<b>获得战旗 · '+f.name+'</b>'+ (st.flag===f.id?'<span>已升旗</span>':cn('raiseFlag','立即升旗 '+svg('arrow',20),'reportButton')):
   '<b>'+f.name+'旗</b><span>'+f.goal+'</span>';
 return '<div class="flagPrize '+(awarded?'unlocked':'')+'">'+flagImg(f)+a+'</div>'
}
Object.assign(G,{flagImg,flyFlag,collection,openStandard,flagLink,stageFlag,awardFlag});
})(globalThis.YQ);
