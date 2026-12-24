/* Battle controls, deterministic pause points, payout and next nodes. */
(function(G){
'use strict';
const {st,app,game,save,ui,modal,ctx,mix,$,$$,toast,timeText,fmt,cn,round,btn,showPopup,hidePopup,swaps,star,svg,ico,face,item,
   lanes,chapters,levels,Battle,SLOTS,orders,sideText,Effects,playCinema,setBack,ensureTeam}=G;
const keys=['Q','W','E','R','T'],speedModes=[1,1.5,2,3];
const hp=u=>Math.max(0,Math.ceil(u.hp))+' / '+u.max;
const shortTime=n=>n>=60?timeText(n):Math.ceil(n)+' 秒';
const sideCode=i=>i===0?'left':'right';
let refs={},lastUpdate=-2;
function battleHeader(){
 const b=app.b,l=b.level;
 return `<div class="hudTop">
 ${b.base.map((a,i)=>`<div class="hpzone ${sideCode(i)} ${i===b.side?'friend':'enemy'}">
  <div class="crest">${ico(i?'shield':'helm',74)}</div>
  <div class="hptitle"><b>${i===b.side?'我方':'敌方'}${i?'城门':'大营'}</b><span class="hpnum" id="hp${i}">${hp(a)}</span></div>
  <div class="hptrack"><div><i id="life${i}"></i><em></em></div></div></div>`).join('')}
 <div class="watch">
   <div><strong class="modeMark">${b.trial?'演武':b.endless?'无尽':sideText[b.side]}</strong><span>${b.endless?'无尽守关':l.label+' '+l.name}</span></div>
   <em id="timer">00:00</em>
 </div>
 ${round('pause','pause','暂停游戏','pauseButton')}
 </div>
 <div class="battleReadout"><div><b id="wave"></b><i></i><span id="battleGoal"></span></div></div>
 <div id="waveNote"></div><div id="killNote"></div>
 <div class="forces"><b id="kills"></b><div id="boons"></div>${b.flag&&!st.flags.includes(b.flag.id)?cn("boon",G.flagImg(b.flag)+"<span></span>","liveFlag",b.flag.goal):""}</div>
 <div id="hintBox"></div>
 <div id="skillWriting"></div>
 <div id="bossArea"></div>
 ${cn('aim',ico(b.side?'bow':'anvil',62)+'<div><b>'+(b.side?'霜华弩':'破城炮')+'</b><span></span><i><em></em></i></div><kbd>G</kbd>','artillery',b.side?'瞄准战场，冰封敌兵，打断敌将蓄力':'瞄准战场，投石轰击敌军或城门，打断敌将蓄力')}
 <div id="sightHelp"></div>`
}
function mountHud(){
 const b=app.b;
 ui.className='playUI';
 ui.innerHTML=`<div class="arenaTouch">
  ${lanes.map((l,i)=>cn('lane:'+i,'<span><b>'+l.slice(0,1)+'</b><em>'+svg('arrow',19)+'</em></span>','pickLane route'+i+' '+sideCode(b.side),'调兵至'+l)).join('')}
 </div>
 ${battleHeader()}
 <div class="hudBottom">
  <div class="reserves">
   <div class="command"><b>军令</b><div class="cmdtrack"><em></em></div><span id="reserve">88</span><i>/ 100</i><b id="chosenLane">中路</b></div>
   <div class="orderRow">${orders.map(({id,name,cost,desc},i)=>cn('order:'+i,ico(id==='guard'?'shield':id,78)+'<span>'+name+'</span><b>'+cost+'</b><i>'+['A','S','D'][i]+'</i><em></em>','reinforce',desc)).join('')}</div>
  </div>
  <div class="battleTeam">${b.cards.map((c,i)=>{
   const h=c.h;
   return cn('cast:'+i,`<div class="cardFill">${face(h.id)}<div class="timerMask"></div><b class="hkey">${keys[i]}</b><em class="coolVal"></em>
     <div class="cardName">${h.name}</div><span class="activeText">${h.skill}</span><i class="miniHp"></i></div><div class="flare"></div>`,
     'skillCard r'+h.rank,h.name+' · '+h.skill+'　'+h.desc)
  }).join('')}</div>
  <div class="toggles">${cn('speed','<b id="speedVal"></b><span>倍速</span>','modeBtn','切换速度')}
   ${cn('auto',svg('auto',35)+'<span>自动指挥</span>','modeBtn auto','自动选择路线、增援与英雄技能')}
  </div>
 </div>`;
 refs={timer:$('#timer'),wave:$('#wave'),goal:$('#battleGoal'),kills:$('#kills'),reserve:$('#reserve'),cmd:$('.cmdtrack em'),lane:$('#chosenLane'),
   flag:$('.liveFlag'),boons:$('#boons'),gun:$('.artillery'),sight:$('#sightHelp'),boss:$('#bossArea'),speed:$('#speedVal'),auto:$('.auto'),hp:[$('#hp0'),$('#hp1')],life:[$('#life0'),$('#life1')],
   cards:$$('.skillCard').map(el=>({el,mask:el.querySelector('.timerMask'),val:el.querySelector('.coolVal'),hp:el.querySelector('.miniHp')})),
   reserveButtons:$$('.reinforce'),laneButtons:$$('.pickLane'),hint:$('#hintBox')};
 lastUpdate=-2;syncHud(true)
}
function syncHud(force=false){
 const b=app.b;if(!b||app.result||!refs.timer||(!force&&b.time-lastUpdate<.063))return;
 lastUpdate=b.time;
 refs.timer.textContent=timeText(b.endless?b.time:Math.ceil(b.maxTime-b.time));refs.timer.classList.toggle('red',!b.endless&&b.maxTime-b.time<13);
 refs.wave.textContent='第 '+b.wave+(b.endless?'':' / '+b.maxWave)+' 波';
 refs.goal.textContent=b.over?b.reason:b.spar&&b.side?'守住城门，击败首领':b.breached>b.time?'城门破甲 · '+Math.ceil(b.breached-b.time)+' 秒':b.endless?'抵御来敌，坚守城门':!b.side?'向右攻破敌方城门':b.bossOut&&b.boss?.hp>0?'击败敌将，守住城门':'守住右侧城门';
 refs.goal.classList.toggle('breached',b.breached>b.time);
 refs.kills.textContent='击破 '+b.kills;
 if(refs.flag){
   refs.flag.lastChild.textContent=b.flag.name+' · '+b.flag.progress(b);
   refs.flag.classList.toggle('met',b.flag.met(b))
 }
 const full=b.volley>=100;
 refs.gun.classList.toggle('loaded',full);refs.gun.classList.toggle('cancel',!!app.aim);
 refs.gun.querySelector('em').style.width=b.volley+'%';
 refs.gun.querySelector('span').textContent=app.aim?'取消':full?'瞄准':Math.floor(b.volley)+'%';
 const aiming=!!app.aim;
 ui.classList.toggle('aiming',aiming);
 refs.sight.textContent=aiming?'已停时　·　点选落点，命中蓄力中的敌将可打断':'';
 refs.gun.setAttribute('aria-pressed',String(aiming));
 refs.reserve.textContent=Math.floor(b.money);refs.cmd.style.width=b.money+'%';
 refs.lane.textContent=lanes[b.lane];refs.speed.textContent=st.settings.speed+'×';refs.auto.classList.toggle('on',b.auto);
 b.base.forEach((a,i)=>{refs.hp[i].textContent=hp(a);refs.life[i].style.transform='scaleX('+Math.max(a.hp/a.max,0)+')'});
 b.cards.forEach((c,i)=>{
  const v=refs.cards[i],ready=c.cd<=0&&!c.dead;
  if(ready&&!v.el.classList.contains('ready')&&b.time>1&&c.id<6&&!b.auto)mix.sfx('ready');
  v.el.classList.toggle('ready',ready);v.el.classList.toggle('defeated',c.dead>0);
  v.mask.style.height=c.dead?'100%':(100*Math.max(c.cd/c.length,0))+'%';
  v.val.textContent=c.dead?'归阵 '+Math.ceil(c.dead):c.cd>0?Math.ceil(c.cd):'';
  v.hp.style.setProperty('--hp',(c.u?100*c.u.hp/c.u.max:0)+'%');
 });
 for(let i=0;i<3;i++){
  refs.laneButtons[i].classList.toggle('active',b.lane===i);
  const el=refs.reserveButtons[i];el.classList.toggle('waiting',b.money<orders[i].cost||b.supply[i]>0||b.fullLane(i));
  el.querySelector('em').textContent=b.supply[i]>0?Math.ceil(b.supply[i]):b.fullLane(i)?'满':'';
 }
 if(b.boss&&b.boss.hp>0){
   if(!refs.boss.firstChild)refs.boss.innerHTML='<b>'+(b.boss.boss?b.level.bossName:'敌军统领')+'</b><div><i></i></div><span></span>';
   refs.boss.querySelector('i').style.width=(b.boss.hp/b.boss.max*100)+'%';
   refs.boss.querySelector('span').textContent=b.channel?b.channel.skill+' '+(b.channel.end-b.time).toFixed(1)+'s':Math.ceil(b.boss.hp);
   refs.boss.classList.toggle('channel',!!b.channel)
 }else if(refs.boss.firstChild)refs.boss.innerHTML='';
 let hint='';
 if(!b.auto&&!app.paused){
  if(b.trial&&b.time<4)hint='点亮起的英雄头像释放技能';
  else if(!b.trial&&!b.endless&&G.count(st)<1){
   if(b.time<2.93)hint='点战场选路，再调盾、弓、骑增援';
   else if(b.time<10&&b.skillCount===0)hint='点亮起的'+b.cards[0].h.name+'头像，释放'+b.cards[0].h.skill;
   else if(full&&!b.volleys&&b.time<14)hint='点左上角'+(b.side?'霜华弩':'破城炮')+'，再点战场瞄准';
   else if(b.time<16&&b.time>10&&b.money>=69)hint='军令充足，点左下角兵种增援';
  }
 }
 if(b.over||app.aim||b.channel)hint='';
 if(refs.hint.textContent!==hint)refs.hint.textContent=hint;
}
function popText(sel,html,cls=''){
 const p=$(sel);if(!p)return;
 if(sel==='#skillWriting'&&($('#killNote').firstChild||$('#waveNote').firstChild))return;
 if(sel==='#waveNote'&&$('#killNote').firstChild)return;
 for(const other of ['#skillWriting','#waveNote','#killNote'])if(other!==sel)$(other).replaceChildren();
 p.innerHTML='<div class="floatIn '+cls+'">'+html+'</div>'
}
function onBattleEvent(k,e){
 const b=app.b;
 switch(k){
  case 'skill':
   if(e.c.id>=6)popText('#skillWriting',face(e.c.id)+'<span style="color:'+e.c.h.color+'">'+e.c.h.skill+'</span>','callout');
   break;
  case 'ultimate':
   popText('#killNote','<b>'+e.c.h.skill+'</b>　'+(e.kills?'击破 '+e.kills+' 人':'神威降临'),'slay');break;
  case 'engine':
   popText('#waveNote',lanes[e.lane]+' · 投石车出阵','wave alarm');break;
  case 'disrupt':
   popText('#killNote','破招 · '+e.skill+' 已打断','slay');break;
  case 'hazard':
   if(e.owner)popText('#waveNote',e.skill+'　·　'+(b.volley>=100?'瞄准敌将打断':'敌将蓄力'),'wave alarm');
   break;
  case 'wave':
   if(b.side&&b.wave%2===0)break;
   popText('#waveNote','第 '+e.wave+' 波　·　'+lanes[e.lane]+'告急','wave');break;
  case 'banner':popText('#waveNote',e.title+' · '+e.sub,'wave alarm');break;
  case 'choice':tactics();break;
  case 'picked':
   hidePopup();refs.boons.innerHTML=b.chosen.slice(-6).map(n=>cn('boon',ico(G.buffs[n].icon,36),'badge',G.buffs[n].desc)).join('');
   mix.sfx('gold',1.1,.74);popText('#waveNote','战策 · '+e.buff.name,'wave buff');break;
  case 'end':
   if(app.result||app.battleEnd)return;
   app.battleEnd={time:0,pay:G.receive(st,b)};
   if(b.mode!=='trial')save();
   mix.sfx(b.won?'win':'fail',b.won?1:.97);syncHud(true);break;
 }
}
function tactics(){
 const b=app.b;
 showPopup('tactics',`<h2 class="dialogTitle">择取战策</h2><p>选择一项加成，持续至本场结束</p>
  <div class="tacticRow">${b.choice.map((z,i)=>cn('tactic:'+i,ico(z.icon,99)+'<h2>'+z.name+'</h2><p>'+z.desc+'</p><b>选择 '+(i+1)+'</b>','tactic')).join('')}</div>
  <p class="tip">战场已暂停　·　${b.chosen.length?'已获 '+b.chosen.map(i=>G.buffs[i].name).join('、'):'按 1、2、3 也可直接选择'}</p>`,false,false);
 mix.sfx('ready',.75,.84)
}
function pauseBattle(reason=false,tab=0){
 const b=app.b;if(!b||b.over||app.anim||b.choice)return;
 if(app.paused&&!reason){resume();return}
 if(app.aim){app.aim=null;ui.classList.remove('aiming');app.view.draw()}
 app.paused=true;mix.set('siege',true);
 const info=tab===0?
  `<div class="pauseHelp">${b.cards.map(c=>`<div>${face(c.id)}<b>${c.h.name}<br><em>${lanes[SLOTS[c.slot]]}</em></b><p><strong>${c.h.skill} · ${c.h.cd} 秒 ${c.awake?'　✦ '+G.awakeLabel(c.id,c.awake):''}</strong><br>${c.h.desc}</p></div>`).join('')}</div>`:
  tab===1?`<div class="pauseInfo scrollArea">${b.flag?'<p class="flagRule">'+G.flagImg(b.flag)+'<b>'+b.flag.name+'旗</b><span>'+b.flag.goal+'</span><em>'+b.flag.progress(b)+'</em></p>':''}<p>${b.endless?'抵挡不断增强的敌军。每四波敌将率兵出战，城门耐久为零时结算。':b.side?'守住右侧城门。限时内击败末波敌将，歼灭全部来敌可提前取胜。每逢双数波，敌方投石车会从后排轰击城门。':'部队从左向右自动进攻。军营会派出冲车，前方有护卫时冲车移动加快 25%。撞击后城门破甲 5 秒。'}</p><p>点上、中、下任一路，再点左下方兵种。盾卒挡箭，弓手压制，铁骑冲阵。点英雄头像释放技能。英雄阵亡后会重返战场。</p>
  <p>快捷键　1、2、3 切换路线　 A、S、D 增援　 Q、W、E、R、T 放技能　 F 自动　空格暂停</p>
  <p>军械　能量随时间和击杀恢复。按 G 或点左上军械停时瞄准，点战场发射，或按 1、2、3 攻击该路密集处，命中蓄力的敌将可破招。${b.side?'霜华弩能冰封敌兵。':'破城炮还能直接轰击城门。'}${b.level.boss&&!b.trial&&!b.side?'首领存活时敌方城门减伤 60%。':''}</p><p>关卡特性　${b.trial&&!b.spar?'自由演练':b.level.tip}</p>${b.aids.length?'<p>本章支援　'+b.aids.map(a=>a.name+' · '+a.desc).join('　')+'</p>':''}<p>战策　${b.chosen.map(i=>G.buffs[i].name+' · '+G.buffs[i].desc).join('　')||'尚未选择'}</p></div>`:
  `<div class="pauseInfo battleOptions">${[['sound','战斗音效'],['music','战场配乐'],['motion','动态特效与镜头震动'],['numbers','伤害与治疗数字']].map(([k,t])=>cn('toggleBattle:'+k,t+'<i class="switch '+(st.settings[k]?'on':'')+'"></i>','option')).join('')}
  <div class="row"><b>召唤演出</b>${swaps(['每次完整','每场首次','快速'],['all','first','short'].indexOf(st.settings.scene),'setBattleScene','short')}</div></div>`;
 showPopup('pause',`<h2 class="dialogTitle">战斗暂停</h2>${swaps(['出战技能','战场说明','声音与画面'],tab,'pauseTab')}${info}
 <div class="pair">${btn('retreat',b.endless?'结束挑战':'退出战斗','brown mid')}${btn('restart','重新开战','teal mid')}${btn('resume','继续战斗','gold mid')}</div>`,false,false)
}
function resume(){
 if(!app.paused)return;app.paused=false;hidePopup();mix.set('siege');syncHud(true)
}
function results(){
 const b=app.b,r=app.battleEnd.pay,l=b.level;
 app.result=r;const mode=b.trial?'自由演练':b.endless?'无尽挑战':l.label+' · '+l.name+' · '+sideText[b.side];
 const merit=b.damageBy.map((v,i)=>v+b.helpBy[i]);
 const mvp=b.cards[merit.indexOf(Math.max(...merit))];
 const next=l.next.filter(id=>!G.cleared(st,id));
 const doneAll=G.count(st)===40;
 const actions=b.mode!=='campaign'?
   btn('leave',app.bOpts.viaHero?'返回英雄殿':'返回演武场','brown mid')+btn('restart','再次挑战','gold mid'):
   btn('leave','山河图','brown mid')+btn('restart','再战','teal mid')+
   (b.won?btn('next',next.length===2?'选择路线':!next.length&&l.id===39?'返回主城':'下一关','gold mid'):btn('roster','调整阵容','gold mid'));
 const tip=b.trial?'演武不消耗资源，不计入战役进度。':b.endless?'成功抵御 '+Math.max(0,b.wave-1)+' 波　·　最高纪录 '+st.stats.highest+' 波':
  b.won?l.id===39?'天门重开，三界归一。'+(doneAll?'四十关已全部通关。':'尚有未走过的支路，去山河图继续征战。'):
  (r.stars===3?'满星通关':(b.base[b.side].hp<b.base[b.side].max*.6?'护住据点 60% 耐久可再得一星':'')+(b.side?b.losses>65?'　战损不超过 65 人可再得一星':'':b.time>65?'　65 秒内破城可再得一星':'')):
  (b.reason==='敌将尚存'?'留一次上神技能，等末波首领登场再释放。':b.side?'把盾卒派到受压最重的路线，弓手跟在身后。':'冲车临近城门时，集中派兵保护它。');
 mix.set('siege',true);
 showPopup('result',`<div class="resultHead ${b.won||b.endless?'won':'lost'}">
  <p>${mode}</p><h2>${b.endless?'守关战绩':b.won?'大获全胜':'惜败沙场'}</h2>
  ${b.mode==='campaign'&&b.won?star(r.stars):'<h3>'+b.reason+'</h3>'}
  </div>
  <div class="resultStats">${[['用时',timeText(b.time)],['击破',b.kills],['战损',b.losses],['施法',b.skillCount]].map(([n,v])=>'<div><em>'+n+'</em><b>'+v+'</b></div>').join('')}</div>
  <div class="resultRewards">${face(mvp.id)}<div><b>${b.helpBy[mvp.slot]>b.damageBy[mvp.slot]?'功臣':'主攻'} · ${mvp.h.name}</b><p>${b.helpBy[mvp.slot]>b.damageBy[mvp.slot]?'援护 '+fmt(b.helpBy[mvp.slot]):'伤害 '+fmt(b.damageBy[mvp.slot])}</p></div>
   ${cn('report','战报 '+svg('arrow',18),'reportButton')}
   <span>${b.trial?'演武':r.first?'首胜':'战果'}</span>${G.rewardRow(r)}</div>
  ${G.awardFlag(b,r)}
  <p class="resultTip">${r.aid?'获得本章支援 · '+r.aid.name+'　'+r.aid.desc:tip}</p><div class="pair">${actions}</div>`,false,false)
}
function report(){
 const b=app.b;
 const maximum=Math.max(1,...b.damageBy.map((a,i)=>a+b.helpBy[i]));
 const line=b.cards.map((card,i)=>{
  const share=(b.damageBy[i]+b.helpBy[i])/maximum,ratio=b.damageBy[i]/Math.max(1,b.damageBy[i]+b.helpBy[i]);
  return `<div class="reportHero">${face(card.id)}<b>${card.h.name}</b>
    <div class="chartLine"><div style="width:${100*share}%"><i style="width:${100*ratio}%"></i></div></div>
    <strong>${fmt(b.damageBy[i])}</strong><em>${fmt(b.helpBy[i])}</em><span>${card.uses}</span></div>`
 }).join('');
 showPopup('report',`<h2 class="dialogTitle">阵前战报</h2>
  <div class="reportHero legend"><i></i><b>英雄</b><div>贡献对比</div><strong>伤害</strong><em>援护</em><span>施法</span></div>
  ${line}
  <p>伤害含英雄召来的援兵。援护统计有效治疗、修复和施加的护盾。</p>
  <div class="reportFoot"><span>增援 <b>${b.reinforcements} 人</b></span><span>军械 <b>${b.volleys} 次</b></span><span>破招 <b>${b.interrupts} 次</b></span><span>${b.side?'城门耐久':'冲车破门伤害'} <b>${b.side?Math.ceil(b.base[1].hp*100/b.base[1].max)+'%':fmt(b.siegeDamage)}</b></span></div>
  ${btn('toResult','返回战果','gold mid center')}`,false,false)
}
function branch(){
 const b=app.b,opts=b.level.next.map(id=>levels[id]);
 showPopup('branch',`<h2 class="dialogTitle">下一站 · 选择行军路线</h2><p>两条路线通向同一关。各自的支援在汇合后生效，回头补关可兼得。</p>
  <div class="pair">${opts.map(l=>cn('toLevel:'+l.id,ico(l.side?'shield':'swords',94)+
   '<h2>'+l.name+'</h2><b>'+sideText[l.side]+' · '+G.conditions[l.cond][0]+'</b><p>'+l.tip+'</p><strong>'+l.aid.name+' · '+l.aid.desc+'</strong>','routeCard')).join('')}</div>
  ${btn('leave','查看山河图','teal mid center')}`,false,false)
}
async function startBattle(opt={}){
 if(app.lock||app.anim)return;
 const id=opt.level??st.pick,team=opt.team||st.squad;
 if((!opt.mode||opt.mode==='campaign')&&!G.available(st,id))return toast('尚未解锁该关卡');
 app.lock=true;
 hidePopup();game.classList.add('starting');
 try{
  await ensureTeam(team,levels[id].chapter);
  const events=[];
  const b=new Battle(st,{...opt,emit:(k,e)=>events.push([k,e]),cinematic:c=>playCinema(c)});
  app.aim=null;app.paused=false;app.screen='battle';app.result=null;app.battleEnd=null;app.b=b;app.bOpts={...opt,level:id,side:b.side,team:[...team]};
  game.dataset.scene='battle';setBack(chapters[b.level.chapter].art,'fieldBG');
  app.view=new Effects(b);app.view.ui=onBattleEvent;app.offset=0;
  b.emit=(k,e)=>app.view?.on(k,e);
  mountHud();app.view.draw();mix.set('siege');mix.sfx('drum',1.13);
  for(const [k,e] of events)b.emit(k,e);
  if(b.endless)popText('#waveNote','无尽守关 · 四波一将','wave');
 }catch(e){console.error(e);toast('战场资源载入失败，请确认文件完整',3000);G.go('home')}
 finally{app.lock=false;game.classList.remove('starting')}
}
const freshStart=()=>startBattle({...app.bOpts,team:[...app.b.team],auto:app.b.auto});
function toLevel(i){
 const l=levels[i];st.pick=i;st.side=l.side;save();startBattle({level:i,side:l.side})
}
function launchVolley(lane,x){
 const b=app.b;
 if(!app.aim||app.anim||app.paused||app.popup||!b?.active())return;
 if(b.fireVolley(x??b.bestAim(lane).x,lane)){
  app.aim=null;app.offset=0;syncHud(true);app.view.draw()
 }
}
function battleAction(act,arg,num){
 const b=app.b;
 if(!b||app.lock)return;
 if(b.over&&!app.result)return;
 if(app.aim&&!['aim','pause','lane'].includes(act))return;
 switch(act){
  case 'aim':
   if(!b.active()||app.paused)return;
   if(app.aim)app.aim=null;
   else{
    if(b.volley<100){toast('随时间与击杀蓄能，满格即可瞄准',1400);return}
    app.aim=b.bestAim();
   }
   app.offset=0;syncHud(true);app.view.draw();break;
  case 'lane':
   if(app.aim){launchVolley(num);return}
   if(b.auto){b.auto=false;if(!b.trial){st.settings.auto=false;save()}toast('已转为手动指挥')}
   b.setLane(num);syncHud(true);break;
  case 'order':
   if(!b.order(num))toast(b.supply[num]>0?'援军正在整备':b.money<orders[num].cost?'军令不足，击破敌军可加速恢复':'此路已满，请选择其他路线',1050);
   syncHud(true);break;
  case 'cast':
   if(!b.cast(num)){const c=b.cards[num];toast(c.dead?'英雄正在归阵':c.cd>0?c.h.skill+' · '+Math.ceil(c.cd)+' 秒后可用':'稍后再施法',800)}
   syncHud(true);break;
  case 'speed':st.settings.speed=speedModes[(speedModes.indexOf(st.settings.speed)+1)%speedModes.length];save();syncHud(true);break;
  case 'auto':b.auto=!b.auto;if(!b.trial){st.settings.auto=b.auto;save()}syncHud(true);toast(b.auto?'自动指挥已开启，战策仍由你选择':'已切换手动指挥');break;
  case 'pause':pauseBattle();break;
  case 'boon':pauseBattle(true,1);break;
  case 'pauseTab':pauseBattle(true,num);break;
  case 'toggleBattle':st.settings[arg]=!st.settings[arg];save();pauseBattle(true,2);break;
  case 'setBattleScene':st.settings.scene=['all','first','short'][num];save();pauseBattle(true,2);break;
  case 'resume':resume();break;
  case 'retreat':
   if(b.endless){resume();b.end(false,'主动收兵')}else battleAction('leave');break;
  case 'tactic':b.choose(num);syncHud(true);break;
  case 'restart':freshStart();break;
  case 'leave':
   if(app.bOpts.viaHero)G.go('heroes',true);
   else if(b.mode==='campaign'){
    app.mapPick=b.won?st.pick:b.level.id;app.chapter=levels[app.mapPick].chapter;app.mapSide=b.won?st.side:b.side;G.go('map',true)
   }
   else G.go('trial',true);
   break;
  case 'roster':app.chapter=b.level.chapter;app.mapPick=b.level.id;app.mapSide=b.side;G.go('map',true);G.editTeam(0);break;
  case 'raiseFlag':
   if(app.result?.flag!=null&&G.equipFlag(st,app.result.flag)){save();mix.sfx('gold');results();app.view.draw()}
   break;
  case 'report':report();break;
  case 'toResult':results();break;
  case 'toLevel':toLevel(num);break;
  case 'next':{
   const next=b.level.next.filter(j=>!G.cleared(st,j));
   if(next.length>1)branch();
   else if(b.level.id===39)G.go();
   else toLevel(next[0]??b.level.next[0]??st.pick);
   break
  }
 }
}
function battleFrame(delta){
 const b=app.b;if(!b||!app.view||app.lock||app.result||app.paused||b.choice)return;
 if(app.aim){app.view.draw();return}
 const adjusted=delta*st.settings.speed;
 if(app.battleEnd){
   app.battleEnd.time+=delta;app.view.update(delta);app.view.draw();
   if(app.battleEnd.time>(st.settings.motion?(b.base[1].hp<=0?1.5:b.won?1.23:.72):.44))results();return
 }
 app.offset+=adjusted;
 const before=b.time;
 while(app.offset>=G.step&&b.active()){
  app.offset-=G.step;b.tick();
 }
 if(!b.active())app.offset=0;
 if(b.time>before){
  app.view.update(Math.min(.09,b.time-before));app.view.draw();syncHud();
 }
}
Object.assign(G,{launchVolley,startBattle,battleAction,battleFrame,pauseBattle,resume,syncHud,mountHud});
})(globalThis.YQ);
