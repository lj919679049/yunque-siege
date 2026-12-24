// Offline end-to-end check. All actions use real controls, keyboard and touch.
import {browser} from '../tools/deps.mjs';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const args=process.argv.slice(2);
const only=args.find(s=>s.startsWith('--only='))?.slice(7).split(',');
const shots=args.includes('--shots');
const target=pathToFileURL(resolve(process.env.GAME||'dist/云阙战歌-迷你军团攻城大战.html')).href;
const bench=await browser();
let ctx,p,tap=false,errors=[],anyFailed=false;
mkdirSync('screenshots',{recursive:true});mkdirSync('work',{recursive:true});
const query=x=>p.evaluate(x);
const wait=(f,ms=8000)=>p.waitForFunction(f,null,{timeout:ms});
const time=n=>p.waitForTimeout(n);
const key=k=>p.keyboard.press(k);
const el=k=>p.locator('button[data-do="'+k+'"]').first();
const ui=k=>tap?el(k).tap({timeout:3500}):el(k).click({timeout:3500});
const shot=async label=>{if(shots)await p.screenshot({path:'screenshots/'+label+'.jpg',quality:95})};
const load=async()=>{
 await p.goto(target,{waitUntil:'load',timeout:20000});
 await wait(()=>window.YQ&&!YQ.app.lock&&!document.querySelector('#boot'));
};
const screen=k=>p.waitForFunction(k=>YQ.app.screen===k&&!YQ.app.lock,k,{timeout:7500});
const dialog=k=>p.waitForFunction(k=>YQ.app.popup===k,k,{timeout:5500});
async function scenario(name,fn,viewport={width:1600,height:900},phone=false){
 if(only&&!only.includes(name))return;
 tap=phone;errors=[];
 const start=Date.now();
 ctx=await bench.newContext({viewport,hasTouch:tap,isMobile:tap,deviceScaleFactor:1,offline:true,acceptDownloads:true});
 try{
  p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message.slice(0,280)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('External request '+req.url().slice(0,90))});
  p.setDefaultTimeout(5500);
  await load();
  assert.equal(await query(()=>YQ.app.screen),'home');
  await fn();
  assert.deepEqual(errors,[]);
  console.log('✓',name,Math.round((Date.now()-start)/100)/10+'s')
 }catch(e){
  anyFailed=true;console.error('✘',name,(e.stack||e.message).slice(0,880),errors.slice(0,5));
  try{
   console.error(await query(()=>[YQ.app.screen,YQ.app.popup,YQ.app.b?.time,YQ.app.anim?.t,YQ.app.b?.won,YQ.app.b?.kills,YQ.app.lock]));
   await p.screenshot({path:'work/error-'+name+'.png',timeout:2200})
  }catch{}
 }finally{await ctx.close()}
}
async function closeBattle(){
 await ui('pause');await dialog('pause');await ui('retreat')
}
async function settle(){
 const t=Date.now();
 while(Date.now()-t<46000){
  const [dialog,movie,done]=await query(()=>[YQ.app.popup,!!YQ.app.anim,!!YQ.app.result]);
  if(done)return;
  if(movie){await key('Enter');await time(160)}
  else if(dialog==='tactics'){await key('1');await time(200)}
  else await time(175)
 }
 assert.fail('The battle did not complete')
}
try{
 await scenario('campaign',async()=>{
  await time(320);await shot('01-云阙战歌');
  assert.equal(await query(()=>YQ.st.squad[0]),0);
  assert.equal(await query(()=>[...document.fonts].every(f=>f.status==='loaded')),true);
  await ui('play');await screen('battle');await time(450);await shot('02-攻城开阵');
  await ui('lane:2');await ui('order:0');
  assert.deepEqual(await query(()=>[YQ.app.b.lane,YQ.app.b.reinforcements]),[2,5]);
  await key('2');assert.equal(await query(()=>YQ.app.b.lane),1);
  await wait(()=>YQ.mix.ef&&YQ.mix.spirit&&YQ.mix.mus.siege&&!YQ.mix.mus.siege.paused);
  await wait(()=>YQ.app.b.cards[0].cd===0);
  await key('q');await wait(()=>YQ.app.anim?.t>.12);
  const state=()=>query(()=>{const b=YQ.app.b;return [b.tickNo,b.time,b.kills,b.money,b.nextWave,b.cards.map(c=>c.cd),b.units.map(u=>[u.x,u.y,u.hp,u.cold])]});
  const frozen=await state();await wait(()=>YQ.app.anim?.t>1.51);await shot('03-应龙召唤');
  await key('d');await key('x');assert.equal(await query(()=>YQ.st.settings.speed),1);
  await wait(()=>YQ.app.anim?.t>3.73);await shot('04-青龙降临');
  assert.deepEqual(await state(),frozen);
  await wait(()=>!YQ.app.anim&&YQ.app.b.kills>20);await time(295);await shot('05-雷击破阵');
  assert.equal(await query(()=>YQ.app.b.ults),1);
  await wait(()=>YQ.app.b.volley===100||YQ.app.b.choice);
  if(await query(()=>!!YQ.app.b.choice))await key('1');
  await ui('aim');await wait(()=>!!YQ.app.aim);
  const aim=await state();
  await p.mouse.move(1372,506);await time(182);assert.deepEqual(await state(),aim);
  await p.mouse.click(1372,506);
  assert.equal(await query(()=>YQ.app.b.volleys),1);
  await wait(()=>YQ.app.b.volleyDamage>0);
  await dialog('tactics');const stamp=await state();await time(370);await shot('06-择取战策');
  assert.deepEqual(await state(),stamp);await ui('tactic:1');
  await ui('pause');await dialog('pause');const paused=await state();
  await ui('pauseTab:1');await ui('pauseTab:2');await ui('setBattleScene:2');await ui('pauseTab:0');
  assert.deepEqual(await state(),paused);
  await key('Space');await key('f');await key('x');await key('x');await key('x');
  assert.deepEqual(await query(()=>[YQ.app.b.auto,YQ.st.settings.speed]),[true,3]);
  await settle();await time(640);await shot('07-首战告捷');
  assert.deepEqual(await query(()=>[YQ.app.b.won,YQ.st.stats.wins,YQ.st.pick,YQ.st.side]),[true,1,1,1]);
  const total=await query(()=>YQ.st.gold);assert.ok(total>900);
  await ui('report');await dialog('report');assert.equal(await p.locator('.reportHero:not(.legend)').count(),5);
  await time(335);await shot('08-阵前战报');await ui('toResult');assert.equal(await query(()=>YQ.st.gold),total);
  await ui('next');await dialog('branch');await time(315);await shot('09-分支行军');
  await ui('toLevel:1');await wait(()=>YQ.app.b?.level.id===1&&!YQ.app.lock);
  assert.equal(await query(()=>YQ.app.b.side),1);
  await ui('speed');await ui('auto');await time(435);await shot('10-竹影守城');
  await key('Escape');await dialog('pause');await ui('restart');await wait(()=>!YQ.app.lock&&YQ.app.b?.time<2);
  await closeBattle();await screen('map');await time(460);await shot('11-山河图');
  assert.equal(await query(()=>YQ.app.mapPick),1);
  await ui('node:7');assert.equal(await query(()=>YQ.app.popup),'');
  await ui('node:1');await ui('stageSide:0');await ui('preteam');await screen('heroes');await ui('back');await dialog('stage');
  assert.equal(await query(()=>YQ.app.mapSide),0);await key('Escape');
  await ui('home');await ui('nav:rewards');await ui('claimAll');await dialog('prize');
  assert.ok(await query(()=>YQ.st.claims.includes(0)));
  await key('Escape');await ui('recordTab:1');await ui('recordTab:2');await ui('home');
  await p.reload();await wait(()=>window.YQ&&!YQ.app.lock&&!document.querySelector('#boot'));
  assert.equal(await query(()=>YQ.st.stats.wins),1);
 });
 await scenario('progress',async()=>{
  await ui('help');await key('Escape');await ui('audio');assert.equal(await query(()=>YQ.st.settings.music),false);
  await ui('audio');await ui('settings');await ui('switch:numbers');await ui('scene:0');await key('Escape');
  await ui('nav:heroes');await time(440);await shot('12-英雄殿');
  await ui('raise:lv');await ui('raise:star');await ui('awake');await dialog('stars');await key('Escape');
  assert.deepEqual(await query(()=>[YQ.st.lv[0],YQ.st.star[0]]),[2,2]);
  await ui('slot:2');await ui('hero:7');await ui('assign');assert.equal(await query(()=>YQ.st.squad[2]),7);
  await ui('preset:1');await ui('preset:0');assert.equal(await query(()=>YQ.st.squad[2]),7);
  await ui('filter:4');assert.equal(await p.locator('.heroTile').count(),10);
  await ui('filter:0');await ui('pgh:1');await ui('pgh:1');await ui('hero:29');await ui('lore');await key('Escape');
  await ui('rankfilter');assert.equal(await p.locator('.heroTile').count(),6);
  await ui('hero:1');await ui('assign');await screen('battle');assert.equal(await query(()=>YQ.app.b.trial),true);
  await closeBattle();await screen('heroes');await ui('home');await ui('nav:hall');await ui('tech:0');await time(440);
  assert.equal(await query(()=>YQ.st.tech[0]),1);await shot('13-军团研修');await ui('hallTab:1');
  assert.equal(await el('relic:7').isDisabled(),true);await ui('back');
  await ui('nav:recruit');await ui('pull');await time(820);await shot('14-聚灵台');
  const choices=await query(()=>YQ.st.offer);assert.equal(new Set(choices).size,3);
  await p.reload();await wait(()=>window.YQ&&!YQ.app.lock&&!document.querySelector('#boot'));
  assert.deepEqual(await query(()=>YQ.st.offer),choices);
  await ui('nav:recruit');await ui('sign:'+choices[0]);await dialog('newhero');await ui('viewHero:'+choices[0]);await screen('heroes');
  assert.equal(await query(()=>YQ.owned(YQ.st)),9);
  await ui('home');await ui('settings');
  const trigger=p.waitForEvent('download');await ui('export');const downloaded=await trigger;
  const file=readFileSync(await downloaded.path());const old=JSON.parse(file.toString());
  assert.equal(old.tech[0],1);assert.equal(old.settings.numbers,false);assert.equal(old.settings.scene,'all');
  await ui('switch:numbers');assert.equal(await query(()=>YQ.st.settings.numbers),true);
  const upload=async buffer=>{
   const chooser=p.waitForEvent('filechooser');await ui('import');
   await (await chooser).setFiles({name:'存档.json',mimeType:'application/json',buffer});
  };
  await upload(Buffer.from('{"v":0}'));await wait(()=>YQ.$('#notice').textContent.includes('无法读取'));
  assert.equal(await query(()=>YQ.st.settings.numbers),true);
  await upload(file);await dialog('import');await ui('confirmImport');
  assert.deepEqual(await query(()=>YQ.st),old)
 });
 await scenario('summons',async()=>{
  await ui('nav:heroes');await time(330);
  for(let id=0;id<6;id++){
   await ui('hero:'+id);await ui('preview:'+id);await wait(()=>YQ.app.anim?.t>.16);
   assert.equal(await query(()=>YQ.app.anim.c.h.id),id);
   assert.equal(await query(()=>document.activeElement.dataset.do),'skip');
   await wait(()=>YQ.app.anim?.t>1.72);
   if(id>0)await shot('神迹-'+await query(()=>YQ.app.anim.c.h.name));
   await wait(()=>YQ.app.anim?.t>3.7);
   assert.ok(await query(()=>YQ.img['spirit'+YQ.app.anim.c.h.id].naturalWidth>2000));
   if(id===2||id===4||id===5)await shot('降临-'+await query(()=>YQ.app.anim.c.h.name));
   if(id===5){
    await wait(()=>!YQ.app.anim);
    assert.equal(await query(()=>document.activeElement.dataset.do),'hero:5');
    await key('Space');await time(200);
   }else await key('Space');
   assert.equal(await query(()=>YQ.app.anim),null);
   assert.ok(await query(()=>YQ.app.screen==='heroes'&&!YQ.app.lock))
  }
  assert.equal(await query(()=>YQ.st.stats.ult),0)
 });
 await scenario('arena',async()=>{
  const before=await query(()=>YQ.st);
  await ui('nav:trial');await ui('trialBoss:1');await ui('trialChap:4');await ui('trialSlot:2');await ui('rankfilter');
  await ui('hero:4');await ui('assign');await ui('trialBack');await time(390);
  await shot('15-演武场');await ui('practice');await screen('battle');
  assert.deepEqual(await query(()=>[YQ.app.b.spar,YQ.app.b.cards[2].id,YQ.app.b.volley]),[true,4,100]);
  await wait(()=>!!YQ.app.b.channel);await ui('aim');await p.mouse.move(159,207);await time(290);await shot('16-首领破招');
  const loc=await query(()=>{const u=YQ.app.b.boss;return [YQ.project(u.x,u.y),u.y-67]});
  await p.mouse.click(...loc);await wait(()=>YQ.app.b.interrupts>0);
  assert.equal(await query(()=>YQ.app.b.channel),null);
  await ui('cast:2');await wait(()=>YQ.app.anim?.t>.35);await ui('skip');assert.equal(await query(()=>YQ.app.anim),null);
  await closeBattle();await screen('trial');assert.deepEqual(await query(()=>YQ.st),before);
  await ui('trialSide:1');await ui('trialChap:2');await ui('practice');await screen('battle');
  assert.ok(await query(()=>YQ.app.b.boss?.hp>0&&YQ.app.b.side===1));
  await key('g');await key('2');assert.equal(await query(()=>YQ.app.b.volleys),1);
  await closeBattle();await screen('trial');await ui('endless');await screen('battle');assert.equal(await query(()=>YQ.app.b.endless),true);
  await closeBattle();await dialog('result');await ui('leave');await screen('trial')
 });
 await scenario('standards',async()=>{
  // Import the proof playthrough with flags omitted to mimic a pre-feature v1 save.
  const {runStory}=await import('./story.mjs');
  const {s}=runStory(100,true);s.pick=7;s.side=0;s.settings.auto=true;s.settings.scene='short';
  delete s.flag;delete s.flags;
  await ui('settings');
  const chooser=p.waitForEvent('filechooser');await ui('import');
  await (await chooser).setFiles({name:'战役通关.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
  await dialog('import');await ui('confirmImport');await screen('home');
  await ui('nav:map');await ui('standards');await dialog('standards');
  assert.equal(await p.locator('.standardCard').count(),10);
  assert.ok(await query(()=>YQ.st.flags.length===0&&YQ.st.flag===-1));
  await ui('standard:0');await dialog('stage');await time(350);await shot('17-首领布阵');
  await ui('manualFlag');await screen('battle');
  assert.deepEqual(await query(()=>[YQ.app.b.auto,YQ.st.settings.auto,YQ.app.b.flag.id]),[false,true,0]);
  await ui('boon');await dialog('pause');assert.ok(await query(()=>!!document.querySelector('.flagRule')));
  await ui('resume');await wait(()=>!!YQ.app.b.channel);
  await key('g');const lane=await query(()=>YQ.app.b.boss.lane);await key(String(lane+1));
  await wait(()=>YQ.app.b.interrupts>0);await key('f');await key('x');await key('x');await key('x');
  await settle();await time(370);await shot('18-战旗解锁');
  assert.deepEqual(await query(()=>[YQ.st.flags,YQ.st.flag,YQ.app.result.flag]),[[0],-1,0]);
  await ui('raiseFlag');assert.equal(await query(()=>YQ.st.flag),0);
  await ui('report');await ui('toResult');await ui('leave');await screen('map');await ui('standards');
  await ui('lower');assert.equal(await query(()=>YQ.st.flag),-1);
  await ui('standard:0');await time(380);await shot('19-战旗谱');await key('Escape');
  await p.reload();await wait(()=>window.YQ&&!YQ.app.lock&&!document.querySelector('#boot'));
  assert.equal(await query(()=>YQ.st.flag),0);
  await ui('nav:map');await ui('standards');await ui('standard:9');
  await ui('manualFlag');await screen('battle');await time(365);await shot('20-升旗守城');
  assert.deepEqual(await query(()=>[YQ.app.b.auto,YQ.app.b.side,YQ.app.b.flag.id,YQ.app.b.botUsed]),[false,1,9,false]);
  await closeBattle();await screen('map');
 });
 for(const [name,width,height] of [['phone',844,390],['rotated',390,844]]){
  await scenario(name,async()=>{
   assert.equal(await query(()=>YQ.app.rot),height>width);
   await ui('nav:map');await ui('node:0');await ui('stageSide:1');await ui('playStage');await screen('battle');
   await ui('lane:0');await ui('order:1');
   assert.deepEqual(await query(()=>[YQ.app.b.side,YQ.app.b.lane,YQ.app.b.reinforcements]),[1,0,5]);
   await time(400);if(shots)await p.screenshot({path:'work/'+name+'.png'});
   await wait(()=>YQ.app.b.cards[0].cd===0);await ui('cast:0');await wait(()=>YQ.app.anim?.t>.4);
   await ui('skip');assert.ok(await query(()=>YQ.app.b.kills>20&&!YQ.app.anim));
   await closeBattle();await screen('map');await ui('home');await ui('nav:heroes');await ui('pgh:1');await ui('hero:15');
   assert.equal(await query(()=>YQ.app.focus),15);
  },{width,height},true)
 }
}finally{await bench.close()}
if(anyFailed)process.exitCode=1;
