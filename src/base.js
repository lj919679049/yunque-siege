/* Resources, coordinate mapping, common UI and audio mixer */
(function(G){
'use strict';
const W=1600,H=900,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],F=globalThis.YQ_FILES;
const game=$('#game'),back=$('#back'),world=$('#world'),ui=$('#ui'),modal=$('#modal'),divine=$('#divine'),cineUI=$('#cineUI');
const ctx=world.getContext('2d'),dc=divine.getContext('2d');
const img={},decoded={},st=G.loadGame();
const app={screen:'home',popup:'',paused:false,lock:false,b:null,view:null,win:null,offset:0,focus:st.squad[0],
 slot:0,heroFilter:'全',heroRank:-1,page:0,teamMode:false,pageInfo:0,chapter:Math.floor(st.pick/8),mapPick:st.pick,mapSide:st.side,
 hall:0,recordTab:0,trialSide:0,trialChapter:0,trialBoss:0,trialTeam:[...st.squad],trialEdit:false,mouse:{x:0,y:0},clock:0,rot:false,scale:1,anim:null};
const fmt=n=>Math.floor(n).toLocaleString('en-US'),timeText=n=>String(Math.floor(Math.max(0,n)/60)).padStart(2,'0')+':'+String(Math.max(0,Math.floor(n))%60).padStart(2,'0');
const chapterText=n=>'第'+'一二三四五'[n]+'章';
const assets=(key,group='art')=>F[group+'/'+key];
const file=(key)=>F['units/'+key]?'units/'+key:'art/'+key;
const arts=['forts','region1','region2','region3','region4','wordmark','dawn','atlas','royals','items','meadow','cast0','cast1','cast2','cast3','maple','snow','night','heaven','god0','god1','god2','god3','god4','god5'];
const sheet={map:0,helm:1,anvil:2,prism:3,chest:4,swords:5,gold:6,jade:7,token:8,shield:9,bow:10,ride:11,scroll:8};
const spriteKey=(u,b)=>u.hero?'h'+u.hero.id:(u.boss?'lord'+b.level.chapter:u.kind)+u.side;
for(const k of ['brush','wild','song']){
 const face=new FontFace(k,'url("'+F['fonts/'+k]+'") format("woff2")',{weight:'normal',style:'normal',display:'swap'});document.fonts.add(face);face.load().catch(()=>{});
}
for(const id of arts)document.documentElement.style.setProperty('--'+id,'url("'+assets(id)+'")');
function res(key){
 if(decoded[key])return decoded[key];
 const im=new Image();im.decoding='async';img[key]=im;
 return decoded[key]=new Promise((resolve,reject)=>{
   im.onload=()=>{if(im.decode)im.decode().then(()=>resolve(im)).catch(()=>resolve(im));else resolve(im)};
   im.onerror=()=>reject(new Error('加载资源失败 '+key));
   im.src=F[file(key)];
 }).catch(e=>{delete decoded[key];throw e});
}
const preload=async(list)=>Promise.all([...new Set(list)].map(res));
function ensureTeam(team,chapter){
 const a=['guard','bow','ride','magus','pike','chief','cart','lord'+chapter].flatMap(x=>[x+'0',x+'1']);
 for(const id of team){a.push('h'+id,G.heroes[id].icon);if(id<6)a.push('god'+id,'spirit'+id)}
 return preload([...a,'engine0',G.chapters[chapter].art,'items']);
}
function frame(g,key,cell,x,y,w,h,cols=6,rows=5){
 const im=img[key];if(!im?.complete||!im.naturalWidth)return;
 const sw=im.naturalWidth/cols,sh=im.naturalHeight/rows;
 g.drawImage(im,Math.floor(cell%cols)*sw,Math.floor(cell/cols)*sh,sw,sh,x,y,w,h)
}
function resize(){
 const vpW=window.innerWidth,vpH=window.innerHeight;
 const rot=vpH>vpW*1.07;app.rot=rot;
 const w=rot?vpH:vpW,h=rot?vpW:vpH;
 const s=Math.min(w/W,h/H),sx=Math.min(w/W,s*1.041),sy=Math.min(h/H,s*1.041);
 Object.assign(app,{scale:s,sx,sy,vpW,vpH});
 game.style.transform='translate(-50%,-50%) '+(rot?'rotate(90deg) ':'')+'scale('+sx+','+sy+')';
 const dpr=G.clamp(Math.max(sx,sy)*(window.devicePixelRatio||1),.72,1.48);
 for(const c of [world,divine]){
  c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);const g=c.getContext('2d');
  g.setTransform(c.width/W,0,0,c.height/H,0,0);g.imageSmoothingQuality='high';
 }
 game.classList.toggle('compact',s<.68);
}
function point(ev){
 const x=ev.clientX-app.vpW*.5,y=ev.clientY-app.vpH*.5;
 return {x:W*.5+(app.rot?y:x)/app.sx,y:H*.5+(app.rot?-x:y)/app.sy}
}
window.addEventListener('resize',resize);window.addEventListener('orientationchange',resize);resize();
function setBack(key,mode=''){
 back.className=mode;back.style.backgroundImage='var(--'+key+')';
 $('#surround').style.backgroundImage='var(--'+key+')';
}
let noticeId=0;
function toast(str,span=1550){
 const n=$('#notice');clearTimeout(noticeId);n.textContent=str;
 n.className='';void n.offsetWidth;n.className='show';
 noticeId=setTimeout(()=>n.className='',span)
}
function save(){game.classList.toggle('reduced',!st.settings.motion);if(!G.saveGame(st))toast('浏览器限制存档，请在设置中导出进度',3000)}
const iconPaths={
 back:'<path d="M13 6 5 14l8 8M6 14h18"/>',
 home:'<path d="M2 13 14 3l12 10M6 12v12h6v-7h4v7h6V12"/>',
 arrow:'<path d="m10 5 9 9-9 9"/>',close:'<path d="m6 6 16 16M22 6 6 22"/>',
 sound:'<path d="M3 11h5l6-6v18l-6-6H3zM18 9q5 5 0 10M21 5q9 9 0 18"/>',
 mute:'<path d="M3 11h5l6-6v18l-6-6H3zM19 11l6 6m0-6-6 6"/>',
 full:'<path d="M4 11V5h7m6 0h7v6M4 17v6h7m6 0h7v-6"/>',
 gear:'<path d="m11 3 1-2h4l1 3 3 1 3-1 3 5-2 2v5l2 2-3 5-3-1-3 2-1 3h-4l-1-3-3-2-3 1-3-5 2-2v-5L2 9l3-5 3 1Z"/><circle cx="14" cy="14" r="4"/>',
 help:'<circle cx="14" cy="14" r="11"/><path d="M10 10a4 4 0 1 1 6 3.5l-2 1v2M14 21v-.4"/>',
 plus:'<path d="M5 14h18M14 5v18"/>',minus:'<path d="M5 14h18"/>',
 lock:'<rect x="6" y="12" width="16" height="13" rx="2"/><path d="M9 12V8a5 5 0 0 1 10 0v4m-5 5v3"/>',
 pause:'<path d="M9 6v16m10-16v16" stroke-width="5"/>',play:'<path fill="currentColor" d="M8 5v18l15-9Z"/>',
 auto:'<path d="M23 10a10 10 0 0 0-18-1m18-6v7h-7M5 18a10 10 0 0 0 18 1M5 25v-7h7"/><path d="m12 11 5 3-5 3Z" fill="currentColor"/>',
 retry:'<path d="M23 14a9 9 0 1 1-4-7l4 3m0-7v7h-7"/>',
 ok:'<path d="M4 15l6 6L24 7"/>',swap:'<path d="M3 9h21l-5-5M25 19H4l5 5"/>',
 flag:'<path d="M6 25V4m0 1c6-6 12 5 18 0v12c-6 5-12-6-18 0"/>',
 stars:'<path fill="currentColor" d="M14 2l3 8 9 1-7 6 2 8-7-4-7 4 2-8-7-6 9-1z"/>',
 info:'<circle cx="14" cy="14" r="11"/><path d="M14 12v8m0-13v.4"/>',
 speed:'<path d="m3 7 8 7-8 7M14 7l8 7-8 7"/>',
 gift:'<path d="M3 10h22v5H3zM5 15v9h18v-9m-9-5v14m0-14C0 9 7-3 14 10c7-13 14-1 0 0Z"/>',
 list:'<path d="M8 6h16M8 14h16M8 22h16M3 6h.6M3 14h.6M3 22h.6"/>',
 upload:'<path d="M4 18v6h20v-6M14 19V4M7 11l7-7 7 7"/>',
 down:'<path d="M4 18v6h20v-6M14 3v15M7 11l7 7 7-7"/>',
};
const svg=(k,size=28)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+iconPaths[k]+'</svg>';
const cssCell=(id,c,r)=>'background-size:'+c*100+'% '+r*100+'%;background-position:'+(id%c)*100/(c-1)+'% '+(Math.floor(id/c)*100/(r-1))+'%';
const ico=(k,n=42)=>'<i aria-hidden="true" class="ico i-'+k+'" style="width:'+n+'px;height:'+n+'px;'+cssCell(sheet[k],4,3)+'"></i>';
const face=(id,cls='')=>{const h=G.heroes[id];return '<i class="portrait '+cls+'" style="background-image:var(--'+h.icon+');'+cssCell(h.cell,3,2)+'"></i>'};
const item=(k,v)=>'<span class="loot">'+ico(k,31)+fmt(v)+'</span>';
const star=(n,max=3)=>'<span class="stars">'+Array.from({length:max},(_,i)=>'<i class="'+(i<n?'lit':'')+'">'+svg('stars',23)+'</i>').join('')+'</span>';
const cn=(act,html,cls='',tip='',dis=false)=>'<button type="button" data-do="'+act+'" class="'+cls+'"'+(tip?' title="'+tip+'" aria-label="'+tip+'"':'')+(dis?' disabled':'')+'>'+html+'</button>';
const round=(a,k,title,cls='')=>cn(a,svg(k),'round '+cls,title);
const btn=(a,html,cls='',off=false)=>cn(a,'<span>'+html+'</span>','btn '+cls,'',off);
const titleDec=str=>'<div class="titledec"><i></i><span>'+str+'</span><i></i></div>';
const dot='<i class="dot"></i>';
const cash=()=>'<div class="resources">'+[['gold','铜钱'],['jade','灵玉'],['scroll','灵契']].map(([id,name])=>cn('currency:'+id,ico(id,45)+'<b>'+fmt(st[id])+'</b>','counter',name+' · 查看用途')).join('')+'</div>';
const header=(title,subtitle='',tail='')=>'<header>'+round('back','back','返回')+'<h1>'+title+'</h1><div class="headingSub">'+subtitle+'</div><div class="end">'+tail+cash()+round('home','home','返回主城')+'</div></header>';
const swaps=(items,sel,act,cls='')=>'<div class="tabs '+cls+'">'+items.map((v,i)=>cn(act+':'+i,v,i===sel?'active':'')).join('')+'</div>';
function showPopup(id,html,narrow=false,close=true){
 app.popup=id;modal.innerHTML='<div class="shade" data-do="'+(close?'dismiss':'noop')+'"></div><section role="dialog" aria-modal="true" class="window '+(narrow?'narrow ':'')+'p-'+id+'">'+(close?round('dismiss','close','关闭','winclose'):'')+html+'</section>';
}
function hidePopup(){app.popup='';modal.innerHTML=''}
function saveTeam(){if(!app.trialEdit){st.teams[st.team]=[...st.squad];save()}}
const cueData={
 click:[.225,.094,.41,1],tap:[.479,.107,.41,1.04],gold:[1.974,1.4,.43,1],clang:[6.052,.50,.24,1],
 hurt:[7.985,.29,.42,1],bow:[9.98,.28,.32,1.36],horse:[11.925,2.07,.55,1.06],
 drum:[15.98,1.14,.65,1],order:[17.98,.86,.49,1.22],impact:[19.96,1.02,.65,.78],
 burst:[19.96,3.14,.75,1],twinkle:[20.4,2.55,.46,1.18],ram:[16.20,.77,.8,.64],ready:[2.027,.67,.30,1.58],
 win:[20.006,3.19,.66,1.12],fail:[16,1.12,.68,.67],fire:[19.985,.53,.45,1.27],
};
class Mixer{
 constructor(){this.ctx=null;this.main=null;this.last={};this.track='heaven';this.ef=null;this.mus={};this.stop=false}
 open(){
  if(!this.ctx)try{
   const ctx=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
   this.main=ctx.createGain();this.main.gain.value=.72;
   const cap=ctx.createDynamicsCompressor();cap.threshold.value=-13;cap.ratio.value=5;
   this.main.connect(cap);cap.connect(ctx.destination);
   const x=F['sound/cues'];
   if(x.startsWith('data:'))ctx.decodeAudioData(Uint8Array.from(atob(x.split(',')[1]),ch=>ch.charCodeAt(0)).buffer).then(v=>this.ef=v).catch(()=>{});
   else {const req=new XMLHttpRequest();req.open('GET',x);req.responseType='arraybuffer';req.onload=()=>ctx.decodeAudioData(req.response).then(v=>this.ef=v).catch(()=>{});req.send()}
   const inv=F['sound/spirits'];
   if(inv.startsWith('data:'))ctx.decodeAudioData(Uint8Array.from(atob(inv.split(',')[1]),ch=>ch.charCodeAt(0)).buffer).then(v=>this.spirit=v).catch(()=>{});
   else{const r=new XMLHttpRequest();r.open('GET',inv);r.responseType='arraybuffer';r.onload=()=>ctx.decodeAudioData(r.response).then(v=>this.spirit=v).catch(()=>{});r.send()}
   this.set(this.track);
  }catch{}
  if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{});
 }
 set(track,duck=false){
  this.track=track;
  if(!this.ctx)return;
  for(const key of ['heaven','siege']){
   let mus=this.mus[key],play=st.settings.music&&key===track&&!this.stop;
   if(!mus&&play){
    const a=new Audio(F['sound/'+key]);a.loop=true;a.volume=0;a.preload='auto';
    mus=this.mus[key]=a;
   }
   if(!mus)continue;
   clearInterval(mus.fade);
   if(play&&mus.paused)mus.play().catch(()=>{});
   const goal=!play?0:duck?.11:key==='siege'?.37:.36;
   const val=mus.volume,then=performance.now();
   if(this.stop){mus.pause();mus.volume=0;continue}
   mus.fade=setInterval(()=>{
    const ratio=Math.min(1,(performance.now()-then)/350);
    mus.volume=G.clamp(val+(goal-val)*ratio,0,1);
    if(ratio===1){clearInterval(mus.fade);if(!play)mus.pause()}
   },35)
  }
 }
 quietInvoke(){
  if(!this.inv||!this.ctx)return;
  const t=this.ctx.currentTime;
  this.inv.gain.cancelScheduledValues(t);this.inv.gain.setTargetAtTime(0,t,.043);this.inv=null
 }
 invoke(id){
  this.quietInvoke();if(!this.ctx||!st.settings.sound)return;
  if(!this.spirit){this.sfx('twinkle',.58);return}
  const offsets=[.11,3.97,8.1,11.96,15.91,20.09];
  const node=this.ctx.createBufferSource();node.buffer=this.spirit;
  const gain=this.inv=this.ctx.createGain();node.connect(gain);gain.connect(this.main);
  const t=this.ctx.currentTime;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.78,t+.045);
  gain.gain.setValueAtTime(.78,t+3.06);gain.gain.linearRampToValueAtTime(0,t+3.49);
  node.start(t,offsets[id],3.54);
 }
 sfx(k,mod=1,vol=1,x=800){
  if(!this.ctx||!this.ef||!st.settings.sound||this.stop)return;
  const now=this.ctx.currentTime;
  if(now-(this.last[k]??-10)<({bow:.151,clang:.148,hurt:.107,ram:.41,fire:.32,ready:.3}[k]||.035))return;
  this.last[k]=now;const [at,dur,g,r]=cueData[k]||cueData.click;
  const c=this.ctx,s=c.createBufferSource(),gain=c.createGain();s.buffer=this.ef;s.playbackRate.value=r*mod;
  const end=now+dur/(r*mod);
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(g*vol,now+.005);
  gain.gain.setValueAtTime(g*vol,Math.max(now+.005,end-.05));gain.gain.linearRampToValueAtTime(0,end);
  s.connect(gain);
  if(c.createStereoPanner&&x!==800){const pan=c.createStereoPanner();pan.pan.value=G.clamp((x-800)/1500,-.7,.7);gain.connect(pan);pan.connect(this.main)}
  else gain.connect(this.main);
  s.start(now,at,dur)
 }
}
const mix=new Mixer();
Object.assign(G,{W,H,$,$$,F,game,world,ui,modal,divine,cineUI,ctx,dc,img,st,app,fmt,timeText,chapterText,assets,arts,res,preload,frame,resize,point,setBack,toast,save,ensureTeam,spriteKey,
 svg,ico,face,item,star,cn,round,btn,titleDec,dot,cash,header,swaps,showPopup,hidePopup,saveTeam,mix});
})(globalThis.YQ);
