// Deterministic in-engine capture for the offline game. No change to the player's save.
// node tools/film.mjs [--sketch]  then  python3 tools/film_audio.py
import {browser} from './deps.mjs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const sketch=process.argv.includes('--sketch'),file=resolve(process.env.GAME||'dist/云阙战歌-迷你军团攻城大战.html');
const dir='work/film/',framesPerSecond=30,rate=1/framesPerSecond;
mkdirSync(dir+'preview',{recursive:true});
const browserInstance=await browser(),p=await browserInstance.newPage({viewport:{width:sketch?960:1920,height:sketch?540:1080},offline:true});
let n=0,seq=0,shots=[],issues=[],makeVideo,rendered;
p.on('pageerror',e=>{console.error(e.message.slice(0,128));issues.push(e.message.slice(0,128))});
p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,150))});
try{
 await p.addInitScript(()=>{
  let anim=[],i=0,clock=0,rnd=213;
  // Render at exactly 30 frames per game second even on a slow encoder.
  Math.random=()=>{rnd=(Math.imul(1664525,rnd)+1013904223)>>>0;return rnd/2**32};
  window.requestAnimationFrame=fn=>{anim.push({id:++i,fn});return i};
  window.cancelAnimationFrame=id=>{anim=anim.filter(t=>t.id!==id)};
  const timers=new Map();
  window.runOneFrame=()=>{
   if(!clock)clock=performance.now();
   clock+=1000/30;
   const pending=anim;anim=[];pending.forEach(a=>a.fn(clock));
   const active=new Set(document.getAnimations());
   for(const item of timers.keys())if(!active.has(item))timers.delete(item);
   for(const a of active){
    const t=(timers.get(a)||0)+1000/30;
    a.pause();a.currentTime=t;timers.set(a,t);
    if(a.effect.target?.classList.contains('floatIn')&&t>=a.effect.getComputedTiming().endTime)a.effect.target.remove()
   }
  };
  window.sounds=[];window.FN=0;window.listening=true;
  window.pickSound=(kind,extra={})=>{if(window.listening)sounds.push({frame:FN,kind,...extra})}
 });
 await p.goto(pathToFileURL(file).href,{waitUntil:'load'});
 await p.waitForFunction(()=>window.YQ?.app&&!YQ.app.lock&&!document.getElementById('boot'),null,{polling:60,timeout:15000});
 await p.evaluate(async()=>{
  const G=YQ;
  await G.preload(['atlas','cast0','cast1','cast2','cast3','forts',...G.chapters.map(c=>c.art),...Array.from({length:6},(_,i)=>'god'+i)]);
  const last={};
  G.mix.sfx=(k,mod=1,vol=1,x=800)=>{
   if(!window.listening)return;
   if((FN-(last[k]??-1000))/30<({bow:.151,clang:.148,hurt:.107,ram:.41,fire:.32,ready:.3}[k]||.035))return;
   last[k]=FN;pickSound(k,{mod,vol,x})
  };
  G.mix.invoke=id=>pickSound('invoke',{id});
  G.mix.quietInvoke=()=>pickSound('invokeEnd');
  G.go('home');
 });
 await p.waitForTimeout(90);
 const cdp=await p.context().newCDPSession(p);
 await cdp.send('Page.enable');
 if(!sketch){
  makeVideo=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-an','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-crf','16','-threads','6','-movflags','+faststart',dir+'silent.mp4'],{stdio:['pipe','ignore','inherit']});
  rendered=once(makeVideo,'exit');
  makeVideo.stdin.on('error',e=>issues.push(String(e)))
 }
 const every=(a)=>p.evaluate(a);
 const press=async a=>{await p.evaluate(v=>YQ.dispatch(v),a)};
 const mark=label=>{shots.push({label,frame:n});seq++;console.log(Math.round(n/3)/10+'s',label)};
 const state=()=>every(()=>{const b=YQ.app.b;return [YQ.app.popup,b?.time,b?.over,b?.won,b?.kills,b?.base[1]?.hp,!!YQ.app.anim]});
 async function frame(){
  const show=sketch?n%15===0:true;
  const status=await p.evaluate(n=>{
   FN=n;runOneFrame();FN=n+1;
   const b=YQ.app.b;return {over:b?.over,result:!!YQ.app.result,choice:!!b?.choice,time:b?.time,cin:!!YQ.app.anim}
  },n);
  if(show){
   const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:sketch?87:95,fromSurface:true,optimizeForSpeed:true});
   const buf=Buffer.from(data,'base64');
   if(!sketch&&!makeVideo.stdin.write(buf))await once(makeVideo.stdin,'drain');
   if(n%15===0)writeFileSync(dir+'preview/'+(sketch?'plan':'movie')+String(n).padStart(5,'0')+'.jpg',buf);
  }
  n++;
  if(issues.length)throw Error(issues.join(', '));
  return status;
 }
 async function span(seconds){for(let i=0;i<Math.round(seconds/rate);i++)await frame()}
 async function skipTo(t){
  await p.evaluate(t=>{
   listening=false;let attempts=0;
   while(YQ.app.b.time<t-.02&&attempts++<1100){if(!YQ.app.b.active())throw Error('Blocked while skipping');runOneFrame()}
   listening=true
  },t);
 }
 async function start(options){
  await p.evaluate(async o=>{await YQ.startBattle(o);if(!YQ.app.b)throw Error('Battle did not start')},options);
 }
 async function menu(s){
  await p.evaluate(s=>YQ.go(s),s);await p.waitForTimeout(120)
 }
 async function godCast(label){
  mark(label);await press('cast:0');
  assert.ok((await state())[6],'No summon '+label);
  await span(4.4);
  assert.equal((await state())[6],false);await span(1.02)
 }
 mark('主城');await span(2.28);await press('play');
 await p.waitForFunction(()=>YQ.app.b&&YQ.app.screen==='battle',null,{polling:30});
 mark('桃源关 · 攻城');await span(.74);await press('lane:2');await span(.43);await press('order:2');await span(1.04);
 await press('lane:1');await span(1.24);
 await godCast('应龙 · 苍龙断岳');
 mark('战策');await skipTo(8.8);await span(1.94);await press('tactic:0');
 await span(.55);await press('speed');await press('speed');await span(.64);
 mark('瞄准');await press('aim');await p.evaluate(()=>{if(YQ.app.aim)Object.assign(YQ.app.aim,{x:1302,lane:1})});
 await span(.77);await p.evaluate(()=>YQ.launchVolley(1,1302));await span(.51);
 mark('破门');await press('cast:1');await span(.61);await press('cast:4');
 let gate=false;
 for(let i=0;i<570;i++){
  const status=await frame();
  if(status.choice)await press('tactic:0');
  if(status.over&&!gate){gate=true;mark('城破')}
  if(status.result)break;
 }
 console.log('result',(await state()).slice(0,6));
 assert.ok((await state())[3]);await span(1.52);await press('next');
 mark('路线');await span(1.65);await press('leave');
 mark('山河图');await span(1.95);await press('standards');
 mark('战旗谱');await span(2.24);await menu('heroes');
 mark('英雄殿');await span(1.33);await press('hero:2');await span(1.24);
 mark('聚灵台');await menu('recruit');await span(.92);await press('pull');await span(1.63);
 mark('演武场');await menu('trial');await press('trialSide:1');await press('trialChap:2');await span(1.43);
 await p.evaluate(()=>{YQ.st.settings.speed=1});
 for(const [id,level,side,label] of [
  [5,16,1,'望舒 · 月落霜天'],[1,8,0,'羲和 · 十日焚天'],[2,31,1,'绯璃 · 九尾幻世'],[3,32,0,'迦罗 · 金羽裂空'],[4,39,0,'青霄 · 万剑归宗']
 ]){
  mark((side?'守城':'攻城')+' · '+level);
  await start({mode:'trial',side,team:[id,15,16,26,11],seed:230+id,level,auto:false});
  if(id===4){
   await skipTo(3.5);await span(1.09);
   await press('aim');await span(.93);
   await p.evaluate(()=>{const a=YQ.app.aim;YQ.launchVolley(a.lane,a.x)});
   await span(1.27);assert.equal(await every(()=>YQ.app.b.interrupts),1)
  }else{
   await skipTo(id===5?1.41:2.54);
   if(id===5){await press('lane:0');await span(.34);await press('order:0')}
   await span(id===5?1.98:.66);
  }
  await godCast(label);
 }
 mark('终幕');await menu('home');await span(2.6);
 assert.deepEqual(issues,[]);
 if(makeVideo){makeVideo.stdin.end();const [code]=await rendered;assert.equal(code,0)}
 const timeline={frames:n,fps:framesPerSecond,shots,sound:await every(()=>sounds)};
 writeFileSync(dir+(sketch?'plan':'timeline')+'.json',JSON.stringify(timeline,null,2));
 console.log('Total',(n/30).toFixed(3)+'s',n+' frames',timeline.sound.length+' cues')
}finally{
 if(makeVideo?.stdin?.writable)makeVideo.stdin.end();
 await browserInstance.close()
}
