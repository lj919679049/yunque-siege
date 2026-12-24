/* Navigation and the campaign screens. Only trusted built-in text is interpolated. */
(function(G){
'use strict';
const {app,st,game,ui,modal,save,saveTeam,mix,$,$$,assets,img,res,preload,fmt,timeText,chapterText,toast,setBack,heroes,clans,ranks,tiers,tech,relics,missions,levels,chapters,conditions,
 svg,ico,face,item,star,cn,btn,round,header,dot,cash,titleDec,swaps,showPopup,hidePopup}=G;
const cid=['gold','jade','scroll'];
const rewardRow=pay=>'<div class="rewards">'+cid.filter(k=>pay[k]>0).map(k=>item(k,pay[k])).join('')+'</div>';
const rankTag=h=>'<b class="quality r'+h.rank+'">'+ranks[h.rank]+'</b>';
const sideText=['攻城','守城'];
const powerText=(s=st,ids=st.squad)=>'<span class="pwr">'+ico('swords',34)+' 战力 <strong>'+fmt(G.power(s,ids))+'</strong></span>';
const cat=(id)=>G.cleared(st,id)?'passed':G.available(st,id)?'open':'locked';
const readyAward=()=>missions.some(m=>!st.claims.includes(m.id)&&G.metric(st,m.key)>=m.need)||chapters.some(c=>[8,20,36].some((v,i)=>G.chapterStars(st,c.id)>=v&&!st.chests.includes(c.id*3+i)));
const readyCast=()=>st.offer||st.scroll>0&&G.owned(st)<30;
const navItems=[['map','map','山河图'],['heroes','helm','英雄殿'],['hall','anvil','军备营'],['recruit','prism','聚灵台'],['rewards','chest','战功簿'],['trial','swords','演武场']];
function home(){
 const level=levels[st.pick],side=st.side;
 setBack('dawn','mainArt');
 ui.innerHTML=`<div class="homeShade"></div>
 <div class="homeBar">${cash()}<s></s>${round('audio',st.settings.sound||st.settings.music?'sound':'mute','声音开关')}${round('full','full','全屏游戏','fullscreenBtn')}${round('settings','gear','设置与进度')}</div>
 <div class="logo" aria-label="云阙战歌">
  <div class="logotype" aria-hidden="true">${[...'云阙战歌'].map((k,i)=>'<i class="l'+i+'" data-char="'+k+'">'+k+'</i>').join('')}<b class="seal">三<br>界</b></div>
  <div class="logorule"><i></i><span>迷你军团<em>◆</em>攻城大战</span><i></i></div>
 </div>
 <section class="homeAction">
   <div class="routeLabel"><i></i>${chapterText(level.chapter)}<em>·</em>${level.name}<b class="sideTag d${side}">${sideText[side]}</b><i></i></div>
   ${cn('play','<i class="edgeL"></i><span>'+(G.count(st)?'继续征战':'开始征战')+'</span><i class="edgeR"></i><em></em>','launch')}
 </section>
 <div class="dock">
 ${navItems.map(([act,k,n])=>cn('nav:'+act,`<div class="tileArt">${ico(k,92)}${(act==='rewards'&&readyAward()||act==='recruit'&&readyCast())?dot:''}</div><span>${n}</span>`,'navItem')).join('')}
 </div>${round('help','help','玩法说明','homeHelp')}`;
}
function pathData(a,b){const x0=a[0]*1600,y0=a[1]*900,x1=b[0]*1600,y1=b[1]*900;
 return 'M'+x0+' '+y0+' Q '+((x1+x0)/2+(y0-y1)*.18)+' '+((y0+y1)/2+(x1-x0)*.17)+' '+x1+' '+y1;
}
function mapPage(){
 const chap=chapters[app.chapter],arr=levels.slice(app.chapter*8,app.chapter*8+8);
 setBack(app.chapter?'region'+app.chapter:'atlas','atlas land'+app.chapter);
 const traced=arr.flatMap(z=>z.next.filter(k=>levels[k].chapter===app.chapter).map(k=>{
  const d=pathData(z.coords,levels[k].coords);return `<g class="${G.cleared(st,z.id)?'pathOn':''}"><path d="${d}"/><path d="${d}"/></g>`;
 })).join('');
 const num=G.chapterStars(st,app.chapter);
 const nodes=arr.map(z=>{
  const status=cat(z.id),chosen=app.mapPick===z.id,kind=z.boss?'boss':z.cond===9?'elite':'';
  const rating=st.score[z.id*2]+st.score[z.id*2+1];
  const fort=[0,1,2,3,4,5,6,7][z.n],loc='background-position:'+(fort%4*100/3)+'% '+Math.floor(fort/4)*100+'%';
  return `<button data-do="node:${z.id}" style="left:${z.coords[0]*100}%;top:${z.coords[1]*100}%" class="node fortNode ${kind} ${status} ${chosen?'chosen':''}" aria-label="${z.label} ${z.name}">${chosen?'<b class="pin"></b>':''}<div class="fort" style="${loc}"></div>
    <em><i>${status==='locked'?svg('lock',17):z.boss?'王':z.n+1}</i>${z.name}</em>${rating?'<div class="earned">'+svg('stars',18)+' '+rating+' / 6</div>':''}</button>`
 }).join('');
 ui.innerHTML=`<div class="mapShade"></div>${header('山河图',G.count(st)+' / 40 关　·　'+G.stars(st)+' / 240 星',G.flagLink()+round('help','help','攻守规则'))}
 <div class="chaplist">${chapters.map(c=>cn('chapter:'+c.id,(!G.available(st,c.id*8)?svg('lock',20):'')+' '+c.name,app.chapter===c.id?'active':'')).join('')}</div>
 <svg class="paths" viewBox="0 0 1600 900">${traced}</svg>${nodes}
 <div class="mapFooter">
  <div class="mapTitle"><div>${chapterText(chap.id)} <b>${chap.name}</b></div><p>${chap.story}</p></div>
  <div class="mapProg">${svg('stars',31)} <b>${num}</b> / 48 ${cn('rewards:1',ico('chest',75)+(readyAward()?dot:''),'miniChest','章回宝箱')}</div>
  <div class="mapEnd">${G.available(st,app.mapPick)?btn('node:'+app.mapPick,levels[app.mapPick].name+' · 布阵 '+svg('arrow',25),'gold wide'):btn('locate','返回当前进度','teal wide')}</div>
 </div>`
}
function stagePopup(id,side=levels[id].side){
 const l=levels[id],k=id*2+side,stage=chapters[l.chapter],name=sideText[side],first=!st.score[k];
 app.mapPick=id;app.mapSide=side;
 const need=side?'守住城门，在时限内击败末波敌将。':'掩护冲车，95 秒内攻破敌方城门。';
 const turns=side?(l.boss?'75 秒':'60 秒'):'95 秒';
 const gold=first?l.gold:Math.round(l.gold*.32),jade=first?l.jade:Math.ceil(l.jade*.32);
 const top=first?'初胜奖励':'再次获胜',aids=G.routeAid(st,l);
 const perk=l.aid&&!G.cleared(st,id)?'拿下此路 · '+l.aid.name+'，本章第 '+(l.aid.from+1)+' 关起'+l.aid.desc:
   aids.length?'<b>本章支援</b>'+aids.map(a=>'<span>'+a.name+' · '+a.desc+'</span>').join(''):'';
 const roster=st.squad.map(id=>face(id,'r'+heroes[id].rank)).join('');
 const rating=st.score[k],best=st.record[k];
 showPopup('stage',`<div class="stagePic" style="background-image:var(--${stage.art})">
   <div><small>${chapterText(l.chapter)} · ${l.label}　${stage.name}</small><h2>${l.name} ${l.boss?'<small>首领关</small>':''}</h2></div>
   <span>${conditions[l.cond][0]}　|　${stage.weather}</span></div>
 ${G.stageFlag(l,side)}
 <div class="stageGrid">
  <section>
   ${swaps(['攻城方','守城方'],side,'stageSide')}
   <div class="stageGoal"><strong>${name} · ${turns}</strong>${star(rating)} ${best?'<small>纪录 '+(best/10)+'s</small>':''}</div>
   <p>${need}${l.boss?(side?'末波出战 · '+l.bossName+'。':l.bossName+'在场时城门减伤 60%。'):''}</p>
   <p class="fine">三星需据点耐久 ≥ 60%，${side?'战损不超过 65 人':'65 秒内破城'}。</p>
   <div class="stageTip">${ico('map',43)}<span>${l.tip}</span></div>
  </section>
  <section class="stageRight"><div class="row"><b>出征阵容</b>${powerText()}</div>
    ${cn('preteam',roster+svg('swap',28),'stageTeam','调整出征阵容')}
    <div class="row lootTitle"><b>${top}</b>${rewardRow({gold,jade,scroll:first?l.scroll:0})}</div>
    <p class="fine">每新增一星另得 45 铜钱和 4 灵玉</p>
    ${btn('playStage',ico(side?'shield':'swords',43)+' 立即'+name,'gold wide')}
  </section>
 </div>${perk?'<div class="routeAid">'+perk+'</div>':''}`);
}
function chapterPick(i){
 app.chapter=i;
 const arr=levels.slice(i*8,i*8+8);
 app.mapPick=i===levels[st.pick].chapter?st.pick:
    (arr.find(l=>G.available(st,l.id)&&!G.cleared(st,l.id))||arr.find(l=>G.available(st,l.id))||arr[0]).id;
 app.mapSide=app.mapPick===st.pick?st.side:levels[app.mapPick].side;
 mapPage()
}
function troopsLine(team,slot,act='slot'){
 return '<div class="squadLine">'+team.map((id,i)=>{
  const h=heroes[id];return cn(act+':'+i,face(id)+'<em>'+G.lanes[G.SLOTS[i]]+'</em><b>'+h.name+'</b>','slot r'+h.rank+' '+(slot===i?'picked':''))
 }).join('')+'</div>'
}
function heroTile(h,team,mode=false){
 const id=h.id,a=team.includes(id),free=mode||st.lv[id];
 return cn('hero:'+id,face(id)+`<div class="nameFade"></div><i class="lineage">${clans[h.clan]}</i>${free?'':svg('lock',25)}${a?'<span class="onDuty">出战</span>':''}
 <div class="heroCaption">${rankTag(h)}<b>${h.name}</b></div>`,'heroTile r'+h.rank+(free?'':' notowned')+(app.focus===id?' picked':''),h.name+' · '+h.skill)
}
function heroPage(){
 const practice=app.trialEdit,tm=practice?app.trialTeam:st.squad,id=app.focus,h=heroes[id],flag=tm.includes(id);
 const own=st.lv[id]>0,lv=st.lv[id]||1,rank=practice?5:st.star[id],normal=own&&!practice;
 const tier=G.awakeStep(rank);
 const b=G.bonds(tm),clause=['攻击','生命','充能'];
 const list=heroes.filter(h=>app.heroFilter==='全'||app.heroFilter==='有'&&(practice?tm.includes(h.id):st.lv[h.id])||app.heroFilter===clans[h.clan]).filter(h=>app.heroRank<0||app.heroRank===h.rank);
 const npage=Math.max(1,Math.ceil(list.length/12));app.page=Math.min(app.page,npage-1);
 const visible=list.slice(app.page*12,app.page*12+12);
 const val=practice?(1+h.rank*.15)*1.16:G.heroFactor(st,id);
 setBack('god'+(id<6?id:4),'blurArt');
 const upgrade=(k,txt)=>{const n=G.price(st,k,id),key=k==='lv'?'gold':'jade';
  return btn('raise:'+k,'<b>'+txt+'</b>'+(n?item(key,n):'已满'),'brown '+(st[key]<n?'shortage':''),!n)
 };
 ui.innerHTML=`<div class="deepShade"></div>${header(practice?'演武配队':'英雄殿',practice?'三十英灵均可试用':'已招募 '+G.owned(st)+' / 30',round('bondHelp','help','阵容与羁绊'))}
  <div class="rosterPage">
   <article class="heroFeature panel r${h.rank}">
    <div class="artHero">${face(id)}
     <div class="artGrad"></div><div class="artName"><div>${rankTag(h)}<em>${h.title}</em></div>
       <h2>${h.name}</h2>
       <div>${star(rank,5)} <b>${practice?'演武':own?'Lv.'+lv:'未招募'}</b></div>
     </div>
     ${h.rank===2?cn('preview:'+id,svg('play',22)+' 神迹','preview','全屏预览召唤') : cn('lore',svg('info',21)+' 小传','preview')}
     <canvas class="model" width="336" height="336"></canvas>
    </div>
    <div class="heroText">
     <div class="statsline"><b>${clans[h.clan]}族 · ${h.job}</b><span>攻击 <strong>${Math.round(h.power*val)}</strong></span><span>生命 <strong>${Math.round(h.life*val)}</strong></span></div>
     <div class="ability"><h3>${h.skill}</h3><b>${h.role}</b><em>${h.cd} 秒</em></div>
     <p>${h.desc}</p>
     ${cn('awake','<b>'+svg('stars',18)+(tier===2?'满星':tier?'三星':'三星解锁')+'</b><span>'+G.awakeLabel(id,tier||1)+'</span>'+svg('arrow',18),'awake'+(tier?' active':''),'查看命星效果和小传')}
     <div class="upgradeRow">${normal?upgrade('lv','升级')+upgrade('star','升星'):practice?'<span class="muted">演武场统一练度，所有命星已解锁</span>':btn('recruitFrom','前往聚灵台','brown wide')}</div>
     ${btn('assign',flag?(tm[app.slot]===id?'已在'+G.lanes[G.SLOTS[app.slot]]+'出战':'与 '+heroes[tm[app.slot]].name+' 换位'):(practice||own?'替换 '+heroes[tm[app.slot]].name:ico('swords',37)+' 试用 '+h.name),'gold wide',id===tm[app.slot])}
    </div>
   </article>
   <div class="rosterList">
    <div class="rosterTools">${swaps(['全部',practice?'出战':'已招募','神','妖','仙'],['全','有','神','妖','仙'].indexOf(app.heroFilter),'filter')}
     ${cn('rankfilter',(app.heroRank<0?'全部品阶':ranks[app.heroRank])+' '+svg('swap',18),'rankFilter')}</div>
    <div class="heroTiles">${visible.map(h=>heroTile(h,tm,practice)).join('')||'<p class="noHero">当前筛选没有英雄</p>'}</div>
    <div class="pager">${cn('pgh:-1',svg('back',23),'', '',!app.page)}${list.length?app.page+1:0} / ${list.length?npage:0}${cn('pgh:1',svg('arrow',23),'','',app.page>=npage-1)}</div>
    <section class="squadPanel panel">
      <div class="row"><h3>${practice?'演武阵容':'出征阵容'}</h3>
       ${practice?btn('trialBack','配队完成','teal small'):swaps(['队一','队二','队三'],st.team,'preset','short')}
       ${practice?'':powerText(st,tm)}${round('bondHelp','help','羁绊说明','tiny')}</div>
      <div class="unitPick">${troopsLine(tm,app.slot)}
       <div class="bonds">${b.map((v,i)=>`<span class="${v>=2?'lit':''}"><b>${clans[i]} × ${v}</b>${v>=2?clause[i]+' +'+Math.round(G.bondVal(v)*100)+'%':'未结缘'}</span>`).join('')}</div>
      </div>
    </section>
   </div>
  </div>`;
 G.res('h'+id).catch(()=>{});
}
function heroModel(t){
 const can=$('.model');if(!can)return;
 const h=app.focus,ct=can.getContext('2d'),key='h'+h;
 if(!img[key]?.naturalWidth)return;
 ct.clearRect(0,0,336,336);G.glow(ct,162,273,145,heroes[h].color,.57,.29);
 G.ring(ct,162,273,129,heroes[h].color,t*.62,true,.29);
 const pose=!st.settings.motion?21:t%6.5>5.88?12+Math.min(8,Math.floor((t%6.5-5.88)*14)):21+Math.floor(t*4)%5;
 G.frame(ct,key,pose,22,7,323,323)
}
function hall(){
 setBack('maple','blurArt');
 const n=G.count(st),val=G.power(st);
 ui.innerHTML=`<div class="deepShade"></div>${header('军备营','军备加成对三套阵容均有效')}
 <section class="mainPanel panel hall">
  <div class="row">${swaps(['军团研修','镇军法宝'],app.hall,'hallTab')}${powerText()}</div>
  ${!app.hall?`<div class="techGrid">${tech.map(t=>{
    const lv=st.tech[t.id],cost=G.price(st,'tech',t.id);
    return `<article class="techItem"><div class="techTitle">${ico(t.icon,105)}<div><h2>${t.name}</h2><span>${t.desc} <strong>+${lv*t.bonus}%</strong></span></div></div>
     <div class="levels">${Array.from({length:12},(_,i)=>'<i class="'+(i<lv?'lit':'')+'"></i>').join('')}</div>
     <div class="row"><span>${lv} / 12 阶</span>${btn('tech:'+t.id,cost?'研修 '+item('gold',cost):'已满阶','teal mid '+(cost>st.gold?'shortage':''),!cost)}</div>
    </article>`
   }).join('')}</div><div class="hallNote">每阶增加固定加成，军备最高可升至十二阶。当前阵容战力 ${fmt(val)}</div>`:
   `<div class="relicGrid">${relics.map(r=>{
    const owned=n>=r.need,using=st.relic===r.id;
    return `<article class="relic ${!owned?'closed':using?'equipped':''}">${ico(r.icon,91)}<h2>${r.name}</h2>
     <p>${r.desc}</p>${btn('relic:'+r.id,using?'已装备':owned?'装备':svg('lock',21)+' 通关 '+r.need+' 关',using?'gold mid':'teal mid',!owned||using)}</article>`
   }).join('')}</div><div class="hallNote">已通关 ${n} / 40 关。每次出征可携带 1 件镇军法宝。</div>`}
 </section>`
}
function recruitment(){
 const offer=st.offer,total=G.owned(st),gap=5-st.pulls%5,left=heroes.filter(h=>!st.lv[h.id]&&h.rank===2).length;
 setBack('heaven','recruitBG');
 ui.innerHTML=`<div class="recruitVeil"></div>${header('聚灵台','已缔结 '+total+' / 30',round('recruitHelp','help','聚灵说明'))}
 <div class="callTitle">${titleDec(offer?'灵契已应，择一入阵':total<30?'共结灵契':'万灵齐聚')}
  <p>${total===30?'多余的灵契可在此兑换灵玉':left?'再结 '+gap+' 次灵契，必有上神现身':'上神已齐，继续结契解锁全部英灵'}</p>
 </div>
 ${offer?`<div class="offers">${offer.map((id,i)=>{const h=heroes[id];return `<article style="--delay:${i*.12}s" class="offer r${h.rank}">
 <div class="offerArt">${face(id)}<b class="faction">${clans[h.clan]}</b>${rankTag(h)}</div>
 <h2>${h.name}</h2><h4>${h.skill}　·　${h.role}</h4><p>${h.desc}</p>${btn('sign:'+id,'结契入队','gold mid')}</article>`}).join('')}</div>`:
 `<div class="prism">${ico('prism',316)}<div class="prismLight"></div></div>
 <div class="inviteAction">${btn('pull',total===30?'兑换 60 灵玉 '+item('scroll',1):'召唤英灵 '+item('scroll',1),'gold big')}
 <p>${total===30?'每枚灵契可换 60 灵玉':'消耗 1 枚灵契，至多三选一，候选不会重复已有英雄'}</p>
 ${st.scroll?'':cn('nav:map','前往战役获取灵契 '+svg('arrow',20),'linkbtn')}</div>`}`;
}
function rewardPage(){
 setBack('atlas','blurArt');
 const tab=app.recordTab;
 const ordered=[...missions].sort((a,b)=>{
  const score=m=>st.claims.includes(m.id)?2:G.metric(st,m.key)>=m.need?0:1;
  return score(a)-score(b)||a.id-b.id
 });
 ui.innerHTML=`<div class="deepShade"></div>${header('战功簿','已获 '+G.stars(st)+' 颗战星')}
 <div class="mainPanel panel rewardsPage"><div class="row">${swaps(['军功成就','章回宝箱','征战记录'],tab,'recordTab')}
 ${tab<2?btn('claimAll','一键领取','gold mid',!readyAward()):''}</div>
 ${tab===0?`<div class="missionList scrollArea">${ordered.map(m=>{
   const got=st.claims.includes(m.id),num=G.metric(st,m.key);return `<div class="mission ${got?'taken':''}">
    ${ico(['swords','helm','map','prism'][m.id%4],66)}<section><h3>${m.name}</h3><p>${m.desc}</p></section>
    <span><b>${Math.min(m.need,num)}</b> / ${m.need}</span>${rewardRow(m)}
    ${btn('claim:'+m.id,got?'已领取':num>=m.need?'领取':'进行中',num>=m.need?'gold mid':'teal mid',got||num<m.need)}
   </div>`}).join('')}</div>`:
 tab===1?`<div class="chapterList">${chapters.map(c=>`<div class="chestRow"><div><h3>${c.name}</h3><p>${star(1,1)} ${G.chapterStars(st,c.id)} / 48</p></div>
   ${[8,20,36].map((v,i)=>{let got=st.chests.includes(c.id*3+i),can=G.chapterStars(st,c.id)>=v;
    return cn('chest:'+(c.id*3+i),ico('chest',77)+'<div><b>'+(got?'已领取':can?'领取':v+' 星')+'</b>'+rewardRow(G.chestPrize(c.id,i))+'</div>','chest '+(got?'taken':can?'ready':''),'',got||!can)
   }).join('')}</div>`).join('')}</div>`:
 `<div class="ledger">${[['战役通关',G.count(st)+'/40'],['攻城胜场',st.stats.attack],['守城胜场',st.stats.defend],['击破敌军',fmt(st.stats.kills)],['召唤上神',st.stats.ult],['契约英雄',G.owned(st)+'/30'],['战役失利',st.stats.losses],['无尽守关',st.stats.highest+' 波'],['无尽最高击破',st.stats.best]].map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('')}</div>`}</div>`;
}
function trial(){
 const team=app.trialTeam;
 setBack(chapters[app.trialChapter].art,'trialBG');
 ui.innerHTML=`<div class="deepShade"></div>${header('演武场','自由演练与无尽挑战')}
 <div class="trialCards">
 <article class="trialPanel panel"><h2>自由演练</h2><p>试用全部英雄。全员五星命星，技能开场就绪，充能翻倍。</p>
 <div class="row">${swaps(['军团','首领'],app.trialBoss,'trialBoss','short')}${swaps(sideText,app.trialSide,'trialSide','short')}</div>
 <div class="landscapes">${chapters.map(c=>cn('trialChap:'+c.id,'<i style="background-image:var(--'+c.art+')"></i><b>'+(app.trialBoss?c.boss:c.name)+'</b>',app.trialChapter===c.id?'picked':'')).join('')}</div>
 <div class="row"><h3>试用阵容</h3>${cn('editTrial',svg('swap',25)+' 自由配队','linkbtn')}</div>
 ${troopsLine(team,-1,'trialSlot')}
 ${btn('practice',ico('swords',43)+' 开始演练','gold wide')}
 </article>
 <article class="trialEndless panel">
  <div class="endArt"></div><h2>无尽守关</h2><p>使用战役阵容，迎击不断增强的敌人。每四波将有首领现身。</p>
  <div class="recordBest">最高纪录　<strong>${st.stats.highest}</strong> 波</div>
  <div class="row">${powerText()}<span>${relics[st.relic].name}</span></div>
  ${btn('endless',ico('shield',43)+' 镇守城关','teal wide')}
 </article></div>`;
}


const pages={home,map:mapPage,heroes:heroPage,hall,recruit:recruitment,rewards:rewardPage,trial};
function go(page='home',keep=false){
 if(!pages[page])page='home';
 hidePopup();
 if(app.screen==='battle'){
  app.b=null;app.view=null;app.paused=false;app.aim=null;app.result=null;app.battleEnd=null;
  mix.set('heaven')
 }
 if(!keep&&page==='heroes'){
   app.focus=st.squad[0];app.heroRank=-1;app.heroFilter='全';app.page=0;app.slot=0;app.trialEdit=false;app.heroReturn=null;
 }
 if(!keep&&page==='map'){app.chapter=levels[st.pick].chapter;app.mapPick=st.pick;app.mapSide=st.side}
 if(!keep&&page==='rewards')app.recordTab=0;
 if(!keep&&page==='recruit')app.recruitReturn=false;
 if(page!=='heroes'&&page!=='recruit')app.trialEdit=false;
 app.screen=page;game.dataset.scene=page;app.lock=false;
 ui.className='';void ui.offsetWidth;ui.className='enter';
 G.ctx.clearRect(0,0,1600,900);pages[page]();
}
function editTeam(slot=0,trial=false){
 app.slot=slot;app.trialEdit=trial;app.heroFilter='全';app.heroRank=-1;
 app.focus=(trial?app.trialTeam:st.squad)[slot];app.page=Math.floor(app.focus/12);
 app.heroReturn=trial?'trial':app.screen==='map'?'map':'home';
 go('heroes',true);
}
function back(){
 if(app.popup){hidePopup();return}
 if(app.screen==='battle'){G.pauseBattle();return}
 if(app.screen==='heroes'&&app.heroReturn==='map'){go('map',true);stagePopup(app.mapPick,app.mapSide);return}
 if(app.screen==='heroes'&&app.trialEdit){app.trialEdit=false;go('trial',true);return}
 if(app.screen==='recruit'&&app.recruitReturn){go('heroes',true);return}
 if(app.screen!=='home')go('home')
}
function help(){
 showPopup('help',`<h2 class="dialogTitle">点将出征</h2><div class="helpGrid">
 ${[
 ['swords','攻城','从左侧军营进攻。掩护冲车，95 秒内击破右侧城门。冲车撞门有 11 倍伤害，并令城门破甲 5 秒。'],
 ['shield','守城','守住城门并击败末波敌将，歼灭全部来敌可提前取胜。留意双数波会远程轰击城门的投石车。'],
 ['token','选路增援','点上、中、下路，再选盾阵、弓阵或铁骑。左上军械蓄满后点选落点，可打断敌将蓄力。'],
 ['helm','点将施法','战斗自动交锋。点亮起的英雄释放技能，单路技能瞄准选中路线。阵亡英雄 10 秒后重返战场。'],
 ['prism','上神降临','战场停时，召唤神灵。可点右上角跳过演出。每局有战策三选一，效果仅限本局。'],
 ['map','双线征战','任一面获胜即可推进。支路会为本章后续关卡提供加成，回头补齐两条路线可同时获得两份支援。']
 ].map(([k,t,d])=>`<article>${ico(k,60)}<div><h3>${t}</h3><p>${d}</p></div></article>`).join('')}
 </div><p class="helpKeys">快捷键　1 / 2 / 3 选路　A / S / D 出兵　Q / W / E / R / T 施法　G 军械　空格 暂停　F 自动</p>
 ${btn('dismiss','我知道了','gold center mid')}`)
}
function textPopup(title,content){
 showPopup('text','<h2 class="dialogTitle">'+title+'</h2><div class="infoText">'+content+'</div>'+btn('dismiss','知道了','gold center mid'),true)
}
function settings(){
 const rows=[['music','背景音乐'],['sound','战斗音效'],['motion','动态特效与镜头震动'],['numbers','伤害与治疗数字']];
 showPopup('settings',`<h2 class="dialogTitle">游戏设置</h2>
  <div class="settings">${rows.map(([k,title])=>cn('switch:'+k,title+'<i class="switch '+(st.settings[k]?'on':'')+'"></i>','option')).join('')}
   <div class="row"><h3>召唤演出</h3>${swaps(['每次完整','每场首次','快速'],['all','first','short'].indexOf(st.settings.scene),'scene','short')}</div>
   <div class="row saves">${btn('export',svg('down',24)+' 导出进度','teal mid')}${btn('import',svg('upload',24)+' 导入进度','teal mid')}</div>
   <p>进度自动保存在当前浏览器。换设备或更换文件前，建议先导出。</p>
   <div class="row"><small>云阙战歌　v1.0.0 · 本地单机版</small>${cn('full',svg('full',20)+' 全屏','linkbtn')}</div>
  </div>`,true);
}
function exportFile(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(st,null,2)],{type:'application/json'})),a=document.createElement('a');
 a.download='云阙战歌-进度-'+new Date().toISOString().slice(0,10)+'.json';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 toast('已导出进度')
}
$('#readSave').addEventListener('change',async e=>{
 const f=e.currentTarget.files[0];e.currentTarget.value='';if(!f)return;
 try{
  if(f.size>240000)throw new Error();
  const y=G.normalize(JSON.parse(await f.text()));app.imported=y;
  showPopup('import','<h2 class="dialogTitle">确认导入存档</h2><div class="infoText"><p>已通关 '+G.count(y)+' 关，拥有 '+G.owned(y)+' 位英雄。导入将替换本浏览器当前进度。</p></div><div class="pair">'+btn('settings','取消','teal mid')+btn('confirmImport','确认导入','gold mid')+'</div>',true)
 }catch{toast('无法读取，请使用《云阙战歌》导出的存档')}
});
function claim(which,i){
 const total=G.collect(st,which,i);
 if(!total)return;
 save();rewardPage();mix.sfx('gold');
 showPopup('prize','<h2 class="dialogTitle">战功赏赐</h2>'+ico('chest',165)+rewardRow(total)+btn('dismiss','收下','gold mid center'),true)
}
function locate(){
 app.mapPick=st.pick;app.mapSide=st.side;app.chapter=levels[st.pick].chapter;mapPage()
}
function selectHero(i){
 app.focus=i;heroPage();mix.sfx('tap')
}
function pageAction(act,arg,num){
 const practice=app.trialEdit,tm=practice?app.trialTeam:st.squad;
 switch(act){
  case 'nav':go(arg);return;
  case 'home':go();return;
  case 'back':back();return;
  case 'audio':{
    const on=!(st.settings.music||st.settings.sound);st.settings.music=on;st.settings.sound=on;mix.set(mix.track);save();home();toast(on?'已开启声音':'已静音');return
  }
  case 'full':{
   try{
    const doc=document.documentElement;
    if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else if(doc.requestFullscreen||doc.webkitRequestFullscreen)Promise.resolve((doc.requestFullscreen||doc.webkitRequestFullscreen).call(doc)).catch(()=>toast('当前浏览器未允许全屏'));
    else toast('当前浏览器不支持全屏');
   }catch{toast('请使用浏览器的全屏功能')}return
  }
  case 'help':help();return;
  case 'settings':settings();return;
  case 'export':exportFile();return;
  case 'import':$('#readSave').click();return;
  case 'confirmImport':
   if(app.imported){Object.assign(st,app.imported);app.imported=null;app.trialTeam=[...st.squad];save();go();mix.set('heaven');toast('已载入进度')}return;
  case 'switch':st.settings[arg]=!st.settings[arg];mix.set(mix.track);settings();save();home();return;
  case 'scene':st.settings.scene=['all','first','short'][num];settings();save();return;
  case 'currency':
   textPopup(({gold:'铜钱',jade:'灵玉',scroll:'灵契'})[arg],ico(arg,112)+({
    gold:'用于英雄升级与军团研修。攻守战役、战功奖励与无尽守关均可获取。',
    jade:'用于英雄升星，升星同时增强基础属性和主动伤害。通过关卡、领取战功或开启宝箱获得。',
    scroll:'在聚灵台召唤新英雄。首关、各章第四关和首领关的攻守两面均有首胜灵契，战功、宝箱和无尽挑战也有灵契。'
   })[arg]);return;
  case 'play':G.startBattle({level:st.pick,side:st.side});return;
  case 'standards':G.collection();return;
  case 'standard':G.openStandard(num);return;
  case 'lower':G.equipFlag(st,-1);save();mapPage();G.collection();return;
  case 'chapter':chapterPick(num);return;
  case 'locate':locate();return;
  case 'node':{
    if(!G.available(st,num)){const need=levels[num].needs;toast('先通过'+need.map(k=>'「'+levels[k].name+'」').join('或'));return}
    const side=num===app.mapPick?app.mapSide:num===st.pick?st.side:levels[num].side;
    app.mapPick=num;mapPage();stagePopup(num,side);return
  }
  case 'preteam':editTeam(0);return;
  case 'stageSide':stagePopup(app.mapPick,num);return;
  case 'manualFlag':case 'playStage':
   st.pick=app.mapPick;st.side=app.mapSide;save();G.startBattle({level:st.pick,side:st.side,auto:act==='manualFlag'?false:st.settings.auto});return;
  case 'slot':app.slot=num;selectHero(tm[num]);return;
  case 'hero':selectHero(num);return;
  case 'assign':{
   const id=app.focus,x=tm.indexOf(id);
   if(!practice&&!st.lv[id]){
    app.trialTeam=[...st.squad];app.trialTeam[app.slot]=id;
    G.startBattle({mode:'trial',team:[...app.trialTeam],side:0,level:st.pick,auto:false,viaHero:true});return;
   }
   if(x!==-1)tm[x]=tm[app.slot];tm[app.slot]=id;saveTeam();mix.sfx('gold',1.35,.54);heroPage();toast('阵容已更新');return
  }
  case 'preset':
   if(practice)return;
   st.team=num;st.squad=[...st.teams[num]];app.slot=0;save();selectHero(st.squad[0]);return;
  case 'filter':app.heroFilter=['全','有','神','妖','仙'][num];app.page=0;heroPage();return;
  case 'pgh':app.page=Math.max(0,app.page+num);heroPage();return;
  case 'rankfilter':app.heroRank=app.heroRank<0?2:app.heroRank-1;app.page=0;heroPage();return;
  case 'raise':case 'tech':{
    const k=act==='tech'?'tech':arg,id=k==='tech'?num:app.focus;
    if(G.raise(st,k,id)){
     if(k==='star'&&[3,5].includes(st.star[id])){save();heroPage();mix.sfx('win',1.09);pageAction('awake');return}
     save();if(k==='tech')hall();else heroPage();mix.sfx('gold',k==='lv'?1.48:1.02,.6);toast((k==='tech'?tech[id].name:heroes[id].name)+' · '+(k==='lv'?'已升级至 Lv.'+st.lv[id]:k==='star'?'升至 '+st.star[id]+' 星':'研修至 '+st.tech[id]+' 阶'))}
    else toast((k==='star'?'灵玉':'铜钱')+'不足，可前往战役或战功簿获取');return
  }
  case 'awake':{
   const h=heroes[app.focus],rank=practice?5:st.star[h.id];
   showPopup('stars',`<h2 class="dialogTitle">命星 · ${h.name}</h2>
   <div class="starLore">${face(h.id,'newPortrait r'+h.rank)}<div><h3>${h.title}</h3><p>${h.lore}</p></div></div>
   <div class="starAbility"><h3>${h.skill}</h3><p>${h.desc}</p></div>
   ${[3,5].map((n,i)=>'<div class="starTier '+(rank>=n?'active':'')+'">'+star(n,5)+'<span>'+G.awakeLabel(h.id,i+1)+'</span><b>'+(rank>=n?'已激活':n+' 星')+'</b></div>').join('')}
   <p class="tierTip">三星觉醒，五星强化。高阶效果取代低阶效果。</p>
   ${btn('dismiss','知道了','gold mid center')}`);
   return
  }
  case 'lore':textPopup(heroes[app.focus].title+' · '+heroes[app.focus].name,heroes[app.focus].lore);return;
  case 'preview':{
   app.lock=true;G.preload(['god'+num,'spirit'+num,chapters[num%5].art]).then(()=>{app.lock=false;G.playCinema({h:heroes[num]},true)}).catch(()=>{app.lock=false;toast('召唤画面未能载入')});return
  }
  case 'bondHelp':textPopup('三界羁绊','<p>先点阵容里的位置，再点一名英雄替换。两名已上场的英雄可以互换路线。阵容会自动保存。</p><p>同族出战 2 位激活 10% 加成，4 位升级至 18%。神族提高攻击，妖族提高生命，仙族加快充能。加成全军共享。</p><p>升级和升星增强英雄属性与主动伤害。所有英雄最多 30 级、5 星。升至 3 星和 5 星还能提升技能效果，点技能下方的星标查看。</p>');return;
  case 'hallTab':app.hall=num;hall();return;
  case 'relic':
   if(G.count(st)>=relics[num].need){st.relic=num;save();mix.sfx('gold');toast('已装备 '+relics[num].name);hall()}return;
  case 'recruitFrom':app.recruitReturn=true;go('recruit',true);return;
  case 'recruitHelp':textPopup('聚灵规则','<p>每次消耗 1 枚灵契。每位候选先确定品阶，英灵 59%、玄灵 35%、上神 6%。该品阶已集齐时，从其余未招募英雄中随机选取。</p><p>每 5 次召唤，第一个位置必定出现一位未拥有的上神，直到上神全部集齐。每次最多三选一，选择前离开会保留候选。</p><p>集齐全部英雄后，灵契可在此兑换灵玉。所有资源只通过游玩获得。</p>');return;
  case 'pull':
   if(st.scroll<=0){toast('灵契不足，完成战役或领取战功可得');return}
   if(G.owned(st)===30){st.scroll--;st.jade+=60;save();recruitment();toast('获得 60 灵玉');mix.sfx('gold');return}
   if(G.recruit(st)){save();recruitment();mix.sfx('burst',1.4,.55)}return;
  case 'sign':
   if(G.sign(st,num)){
    save();recruitment();mix.sfx('win',1.22,.76);
    const h=heroes[num];showPopup('newhero',`<h2 class="dialogTitle">结契成功</h2>${face(num,'newPortrait r'+h.rank)}<h3>${rankTag(h)} ${h.name}</h3>
     <p>${h.lore}</p><div class="pair">${btn('dismiss','继续聚灵','teal mid')}${btn('viewHero:'+num,'查看英雄','gold mid')}</div>`,true)
   }return;
  case 'viewHero':
   app.focus=num;app.page=Math.floor(num/12);app.heroFilter='全';app.heroRank=-1;app.trialEdit=false;app.heroReturn=null;
   go('heroes',true);return;
  case 'rewards':app.recordTab=num;go('rewards',true);return;
  case 'recordTab':app.recordTab=num;rewardPage();return;
  case 'claimAll':case 'claim':case 'chest':claim(act,num);return;
  case 'trialBoss':app.trialBoss=num;trial();return;
  case 'trialChap':app.trialChapter=num;trial();return;
  case 'trialSide':app.trialSide=num;trial();return;
  case 'trialSlot':case 'editTrial':editTeam(num||0,true);return;
  case 'trialBack':app.trialEdit=false;go('trial',true);return;
  case 'practice':G.startBattle({mode:'trial',team:[...app.trialTeam],level:8*app.trialChapter+(app.trialBoss?7:0),side:app.trialSide,auto:false});return;
  case 'endless':G.startBattle({mode:'endless',level:Math.min(39,Math.floor(st.pick/8)*8+7),side:1});return;
  case 'dismiss':hidePopup();return;
 }
}
Object.assign(G,{go,pages,back,pageAction,stagePopup,editTeam,heroModel,help,rewardRow,powerText,sideText,rankTag,textPopup});
})(globalThis.YQ);
