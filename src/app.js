(function(G){
 'use strict';
 const {game,app,st,$,ui,mix,modal,save}=G;
 // All input is dispatched through the same state gates, including hotkeys.
 function dispatch(code){
   if(!code||code==='noop'||app.lock)return;
   let [act,arg]=code.split(':'),n=Number(arg);
   if(app.anim){if(act==='skip')G.finishCinema();return}
   if(act!=='order'&&act!=='lane'&&act!=='tactic'&&act!=='cast')mix.sfx('click',.98+Math.random()*.11);
   if(app.screen==='battle')G.battleAction(act,arg,n);else G.pageAction(act,arg,n)
 }
 // A touch on a large general's head may be above the lane of its feet.
 function priorityTarget(p){
   const u=app.b?.channel?.owner;
   return u&&Math.abs(p.x-G.project(u.x,u.y))<=70&&p.y>=u.y-147&&p.y<=u.y+32?u:null
 }
 document.addEventListener('pointerdown',()=>mix.open(),{passive:true});
 game.addEventListener('click',e=>{
   const el=e.target.closest('[data-do]');
   if(!el||el.disabled||app.popup&&!app.anim&&!modal.contains(el))return;
   if(app.aim&&el.dataset.do.startsWith('lane:')){
    const lane=Number(el.dataset.do.split(':')[1]);
    const p=G.point(e);
    const target=priorityTarget(p);
    G.launchVolley(target?.lane??lane,target?.x??(e.detail?G.unproject(p.x,G.Y[lane]):undefined));return
   }
   dispatch(el.dataset.do)
 });
 window.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||app.lock)return;
   mix.open();
   const k=e.key.toLowerCase(),close=k==='escape',space=k===' ',enter=k==='enter';
   if(app.anim){if(close||space||enter){e.preventDefault();G.finishCinema()}return}
   if(app.popup){
    if(app.popup==='tactics'&&['1','2','3'].includes(k))dispatch('tactic:'+(+k-1));
    if((space||close)&&app.popup==='pause'){e.preventDefault();G.resume()}
    else if(close&&app.popup==='report')dispatch('toResult');
    else if(close&&$('.winclose'))G.hidePopup();
    return
   }
   if(app.screen==='battle'){
    if(app.b.over)return;
    if(app.aim&&(close||space)){e.preventDefault();dispatch('aim');return}
    if(k==='g'){e.preventDefault();dispatch('aim');return}
    if(close||space||k==='p'){e.preventDefault();G.pauseBattle();return}
    if(['1','2','3'].includes(k))dispatch('lane:'+(+k-1));
    else if('asd'.split('').includes(k))dispatch('order:'+'asd'.indexOf(k));
    else if('qwert'.split('').includes(k))dispatch('cast:'+'qwert'.indexOf(k));
    else if(k==='f')dispatch('auto');else if(k==='x')dispatch('speed');return
   }
   if(close)G.back();
   if(enter&&app.screen==='home'&&!e.target.closest('button')){e.preventDefault();dispatch('play')}
 });
 // Pausing on tab switches keeps timers from jumping after a long background gap.
 document.addEventListener('visibilitychange',()=>{
   mix.stop=document.hidden;mix.set(mix.track,app.paused);
   if(document.hidden&&app.screen==='battle'&&!app.anim&&!app.paused&&!app.b.over&&!app.b.choice)G.pauseBattle(true);
   app.offset=0;last=performance.now()
 });
 window.addEventListener('resize',()=>{if(app.screen==='battle'&&app.view)app.view.draw()});
 game.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){
  app.mouse=G.point(e);
  if(app.aim&&app.mouse.y>=272&&app.mouse.y<=718){
   const l=app.mouse.y<439?0:app.mouse.y<575?1:2;
   const target=priorityTarget(app.mouse);
   app.aim.lane=target?.lane??l;app.aim.x=target?.x??G.clamp(G.unproject(app.mouse.x,G.Y[l]),...G.BASE);
  }
 }},{passive:true});
 game.addEventListener('animationend',e=>{if(e.target.classList?.contains('floatIn'))e.target.remove()});
 game.addEventListener('contextmenu',e=>e.preventDefault());
 // Custom scroll translation for the automatically rotated phone layout.
 let scrollFrom=null;
 game.addEventListener('touchstart',e=>{
  const list=e.target.closest('.scrollArea,.pauseInfo');if(!list||!app.rot)return;
  scrollFrom={el:list,x:e.touches[0].clientX,scroll:list.scrollTop}
 },{passive:true});
 game.addEventListener('touchmove',e=>{
  if(!scrollFrom||!app.rot)return;
  e.preventDefault();scrollFrom.el.scrollTop=scrollFrom.scroll+(e.touches[0].clientX-scrollFrom.x)/app.sy
 },{passive:false});
 game.addEventListener('touchend',()=>{scrollFrom=null});
 let last=0,menuT=-1;
 function tick(now){
   const delta=Math.min(.095,Math.max(0,(now-last)/1000));last=now;
   if(document.hidden){requestAnimationFrame(tick);return}
   app.clock+=delta;
   if(app.anim)G.advanceCinema(delta);
   else if(app.screen==='battle')G.battleFrame(delta);
   else if(app.clock-menuT>=.031){
     menuT=app.clock;G.menuFrame(app.clock);
     if(app.screen==='heroes')G.heroModel(app.clock)
   }
   requestAnimationFrame(tick)
 }
 async function start(){
   app.lock=true;
   try{
    await Promise.all([G.preload(['items','dawn','wordmark','royals']),document.fonts.ready]);
    G.go('home');game.classList.toggle('reduced',!st.settings.motion);
    $('#boot').classList.add('out');setTimeout(()=>$('#boot')?.remove(),600);
    last=performance.now();requestAnimationFrame(tick);
    // Only the currently equipped team and campaign stage need warm textures.
    const warm=()=>G.ensureTeam(st.squad,G.levels[st.pick].chapter).catch(()=>{});
    if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1300});else setTimeout(warm,350);
   }catch(e){console.error(e);$('#boot p').textContent='资源加载失败，请从完整游戏文件打开';$('#boot em').hidden=true}
 }
 G.dispatch=dispatch;start();
})(globalThis.YQ);
