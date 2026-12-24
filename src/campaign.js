/* 战役分支、局内三选一、养成、持久化存档。不访问网络。 */
(function (G) {
'use strict';
const {heroes}=G;
const chapters=[
  ['桃源云关','meadow','一纸龙诏落入桃源。守住山民撤离的渡口，再从两条山道中择一，夺回云关。','桃源关 竹影渡 花雨坡 龙泉桥 松风栈 飞瀑台 鸣鼓岭 碧霄城','山魈大将','春风'],
  ['赤枫古道','maple','赤枫烽火三日不灭。劫断运兵道，或突袭弓弩营，最后在残阳里与赤鬃王决战。','雁回驿 赤枫岗 夕照峡 丹霞隘 鸦鸣堡 落叶河 烽烟渡 烈阳关','赤鬃王','落枫'],
  ['朔雪长城','snow','白龙掠过冰封的长城。风雪夺走了炊烟，只有三道烽火能够指明前路。','风雪营 霜月湖 冰牙岭 白鹿原 寒星台 银甲岗 望朔桥 玄冰垒','霜铠将军','霜雪'],
  ['幽都夜渡','night','黑潮从夜河漫起。巡夜的灯火接连熄灭，一支无声的军阵正向鬼门集结。','夜行渡 烬火坡 寂照门 离魂桥 烟尘谷 冥灯台 无相狱 幽都城','噬魂罗刹','冥火'],
  ['九重天阙','heaven','最后一道天门悬在云海上。夺回天印，三界便能重开通往人间的云路。','登云阶 琼华台 飞仙阁 斗牛宫 金羽门 玉京桥 观星楼 凌霄殿','镇天神君','金羽']
].map(([name,art,story,str,boss,weather],id)=>({id,name,art,story,names:str.split(' '),boss,weather}));
const conditions=[
 ['初阵','敌军三路齐进，注意补给薄弱路线。','平'],
 ['铁壁','敌方盾卒生命提高 36%，前锋改用重盾。','盾'],
 ['飞羽','敌方增派弓手，弓箭伤害提高 20%。','弓'],
 ['奔袭','敌军铁骑更频繁，首次冲撞造成眩晕。','骑'],
 ['大雾','双方弓手和术士射程缩短 24%。','雾'],
 ['焚地','每隔 12 秒会有火雨落在我军密集的阵地。','火'],
 ['断粮','出兵军令恢复减慢 20%，击败敌兵多得 1 点军令。','令'],
 ['妖阵','敌方妖术师在远处投掷范围火球。','咒'],
 ['回春','敌我士兵每秒恢复 1.5% 最大生命。','疗'],
 ['陷阵','一名小统领率亲兵冲阵，击破可获 25 点军令。','将'],
 ['天罚','首领每隔一段时间唤来陨星，集火击破它。','王']
];
// Five generals telegraph different formations. Aimed siege hits break the cast.
const generals=[
 ['崩山擂','震碎我军最密集的阵列，击晕 1.5 秒。','#ffac47'],
 ['燎原令','火雨覆盖两路，燃烧地面持续 3 秒。','#ff6326'],
 ['千里封霜','寒潮冻结两路 2.5 秒，持盾友军免冻。','#8ae9ff'],
 ['夜渡百鬼','夺取我军生命，在阵前召来冥兵。','#d883ff'],
 ['诛天剑阵','三路同时降下神剑，连续斩击两次。','#ffd755']
].map(([skill,desc,color],id)=>({id,skill,desc,color}));
const layouts=[
 [0,1,2,3,4,7,9,10],[3,6,5,1,7,2,9,10],[4,3,8,7,1,6,5,10],
 [7,5,4,9,6,8,3,10],[9,1,7,5,2,3,6,10]
];
// 关口 1→2 或 3→4→5 或 6→7→8，前置数组内任选其一。
const from=[[],[0],[0],[1,2],[3],[3],[4,5],[6]];
const to=[[1,2],[3],[3],[4,5],[6],[6],[7],[]];
const coords=[
 [[.145,.501],[.298,.336],[.29,.615],[.45,.485],[.556,.337],[.576,.64],[.718,.479],[.86,.342]],
 [[.111,.458],[.251,.349],[.283,.631],[.429,.485],[.539,.331],[.594,.615],[.739,.448],[.875,.593]],
 [[.129,.608],[.258,.38],[.313,.625],[.437,.464],[.581,.334],[.588,.648],[.741,.499],[.874,.369]],
 [[.119,.39],[.278,.327],[.259,.62],[.413,.51],[.552,.369],[.569,.64],[.717,.512],[.849,.335]],
 [[.13,.574],[.258,.365],[.312,.633],[.451,.464],[.588,.34],[.574,.646],[.739,.469],[.87,.374]]
 ];
const levels=chapters.flatMap((c,i)=>c.names.map((name,n)=>{
 const id=i*8+n;
 const cond=layouts[i][n], boss=n===7;
 const side=([0,1,0,1,0,1,0,0][n]+i)%2;
 const r=i*6+[0,1,1.35,2,3,3.35,4,5][n];
 const next=n===7?(i<4?[id+1]:[]):to[n].map(j=>j+8*i);
 const needs=n===0?(id?[id-1]:[]):from[n].map(j=>j+8*i);
 return {id,name,chapter:i,n,label:(i+1)+'-'+(n+1),side,cond,boss,next,needs,coords:coords[i][n],
     diff:r,tip:boss?generals[i].skill+' · '+generals[i].desc:conditions[cond][1],weather:c.weather,bossName:c.boss,general:generals[i],
     // 三条主线波次强度各异
     lanes:[(i+n)%3,(i+n+(n%2?2:1))%3,(i+n+(n%2?1:2))%3],gold:320+32*Math.floor(r)+(boss?210:0),
     jade:20+Math.floor(r*1.6)+(boss?55:0),scroll:boss||n===3||id===0?1:0};
}));
// Finishing a side route earns supplies for later nodes in the same chapter.
const aidKinds={
 shell:['全军生命',.08],archer:['弓手攻击',.18],charge:['英雄充能',.10],wall:['我方据点耐久',.15],
 call:['军令恢复',.20],gun:['军械威力',.22],speed:['行军速度',.12],sharp:['全军攻击',.08],
 tower:['据点弩箭威力',.28],horse:['铁骑攻击',.21]
};
const routeNames=[
 [['竹甲','shell'],['花翎弓','archer'],['松风旗','charge'],['石泉垒','wall']],
 [['赤枫粮','call'],['火药库','gun'],['鸦羽箭','archer'],['乘风符','speed']],
 [['银霜刃','sharp'],['雪狼骑','horse'],['观星弩','tower'],['白银甲','shell']],
 [['明魂灯','charge'],['幽渡仓','call'],['飞烟骑','horse'],['镇夜印','wall']],
 [['琼华炮','gun'],['飞仙履','speed'],['金羽矢','tower'],['玉京剑','sharp']]
];
for(const l of levels){
 const k=[1,2,4,5].indexOf(l.n);if(k<0)continue;
 const [name,key]=routeNames[l.chapter][k],[attr,value]=aidKinds[key];
 l.aid={name,key,value,desc:attr+' +'+Math.round(value*100)+'%',from:k<2?3:6};
}
function routeAid(s,l){
 return levels.filter(z=>z.chapter===l.chapter&&z.aid&&z.aid.from<=l.n&&cleared(s,z.id)).map(z=>z.aid);
}
const buffs=[
 ['破军锋','全军攻击提高 24%','swords','power',.24],
 ['玄甲阵','全军获得 20% 减伤','shield','armor',.20],
 ['风驰鼓','全军攻速和移速提高 22%','ride','haste',.22],
 ['天枢印','英雄技能冷却加速 35%','prism','charge',.35],
 ['令出如山','军令恢复提高 55%，立即获得 40 点','token','supply',.55],
 ['连珠箭','友方弓兵每次射出两支箭','bow','double',1],
 ['神医营','全军每秒恢复 2% 最大生命','jade','regen',.02],
 ['千钧弩','据点弩箭连发，射程增加 160','map','tower',1],
 ['金汤壁','据点恢复 32%，并获得 25% 减伤','helm','fort',.25],
 ['乘胜追击','骑兵冲锋再次发动，骑兵伤害提高 60%','ride','rider',.60],
 ['万灵契','立即重置所有存活英雄的冷却','prism','reset',1],
 ['背水一战','全军暴击率增加 30%，暴击造成双倍伤害','anvil','crit',.30],
 ['百战之师','增援兵力 +2，所有新兵提高 18% 生命','helm','army',.18],
 ['焚城火','冲车威力翻倍，攻击建筑的伤害提高 35%','swords','siege',.35],
 ['落雷旗','每 4 秒对最强敌人降下范围天雷','token','bolt',1]
].map(([name,desc,icon,k,val],id)=>({name,desc,icon,k,val,id}));
const tech=[
 ['精兵营','helm','士卒攻击与生命',6],['烽火台','bow','据点弩箭伤害',12],['坚城诀','shield','据点最大耐久',8],
 ['虎符令','token','军令恢复速度',5],['灵脉泉','prism','英雄技能充能',4],['御风骑','ride','全军移动速度',4]
].map(([name,icon,desc,bonus],id)=>({id,name,icon,desc,bonus}));
const relics=[
 ['行军令','token',0,'开战获得额外 28 点军令'],['回春玉','jade',3,'全军每秒恢复 1% 生命'],['穿云弩','bow',6,'弓手普攻提高 35%，射程 +45'],
 ['龙渊剑','swords',10,'英雄伤害提高 18%'],['镇山印','shield',14,'据点耐久提高 22%，每 10 秒修复 4%'],
 ['聚灵石','prism',20,'击杀每 10 名敌兵，全体技能冷却缩短 2 秒'],
 ['踏云驹','ride',26,'每波自动向告急路线派出 2 名铁骑'],['破天锤','anvil',30,'对首领和建筑的伤害提高 40%']
].map(([name,icon,need,desc],id)=>({name,icon,need,desc,id}));
const missions=[
 ['初入云关','首次赢得战役','wins',1,420,30,1],
 ['横扫千军','累计击破 300 名敌军','kills',300,680,35,0],
 ['开疆辟土','打通 8 个不同关卡','clears',8,950,65,1],
 ['万灵来朝','招募 12 位英雄','heroes',12,520,50,0],
 ['固若金汤','守城获胜 5 次','defend',5,1200,65,1],
 ['陷阵先锋','攻城获胜 5 次','attack',5,1200,65,1],
 ['神迹重现','战役中召唤上神 18 次','ult',18,950,80,0],
 ['星河灿烂','累计获得 50 颗战星','stars',50,2000,140,1],
 ['天门已开','打通凌霄殿','end',1,4500,360,2],
 ['诸神归位','集齐 30 位英雄','heroes',30,3000,280,1],
 ['两军之主','获得 160 颗战星','stars',160,6000,500,3],
 ['云阙无双','集齐所有攻守战星','stars',240,12000,1200,5]
].map(([name,desc,key,need,gold,jade,scroll],id)=>({name,desc,key,need,gold,jade,scroll,id}));
// One optional mastery objective per side of each chapter finale.
// No raw power or extra income is attached to a standard.
const flagRows=[
 ['破阵','破','#a72724','#fc7644','用军械打断敌将蓄力至少 1 次',b=>b.interrupts>=1,b=>'破招 '+b.interrupts+' / 1'],
 ['金汤','固','#126550','#5bd991','城门剩余耐久至少 90%',b=>b.base[1].hp>=.9*b.base[1].max,b=>'耐久 '+Math.floor(b.base[1].hp/b.base[1].max*100)+'%'],
 ['撞关','冲','#ad4515','#ffc84f','护送冲车，至少撞门 1 次',b=>b.ramHits>=1,b=>'撞门 '+b.ramHits+' / 1'],
 ['猎火','焰','#752145','#fc6e9d','不让投石车击中城门',b=>!b.engineHits,b=>'投石命中 '+b.engineHits+' 次'],
 ['踏雪','疾','#195397','#61d4fb','三族齐上阵，35 秒内破门',b=>threeClans(b)&&b.time<=35,b=>threeClans(b)?'用时 '+Math.ceil(b.time)+' / 35 秒':'未齐三族'],
 ['镇北','镇','#255372','#9cf8ea','全场战损不超过 30 人',b=>b.losses<=30,b=>'战损 '+b.losses+' / 30'],
 ['夜袭','影','#472b90','#c691fe','全队不带上神攻破城门',b=>!divineCount(b),b=>'上神 '+divineCount(b)+' 位'],
 ['长明','魂','#762247','#e390d3','三族齐上阵，英雄无人阵亡',b=>threeClans(b)&&!b.heroFalls,b=>threeClans(b)?'阵亡 '+b.heroFalls+' 次':'未齐三族'],
 ['凌霄','霄','#684118','#edb848','全程手动，40 秒内破门',b=>!b.botUsed&&b.time<=40,b=>b.botUsed?'用过自动':'用时 '+Math.ceil(b.time)+' / 40 秒'],
 ['天阙','天','#7d1f19','#fbb342','全程手动，至多 1 位上神，城门耐久至少 90%',b=>!b.botUsed&&divineCount(b)<=1&&b.base[1].hp>=.9*b.base[1].max,b=>b.botUsed?'用过自动':divineCount(b)>1?'上神过多':'耐久 '+Math.floor(b.base[1].hp/b.base[1].max*100)+'%']
];
const divineCount=b=>b.team.filter(i=>heroes[i].rank===2).length;
const threeClans=b=>bonds(b.team).every(n=>n>0);
const flags=flagRows.map(([name,glyph,dark,light,goal,met,progress],id)=>({
 id,name,glyph,dark,light,goal,met,progress,chapter:id>>1,side:id%2,level:(id>>1)*8+7
}));
const flagFor=(l,side)=>l.boss?flags[l.chapter*2+side]:null;
function equipFlag(s,id){
 if(id!==-1&&!s.flags.includes(id))return false;
 s.flag=id;return true
}
const START=[0,15,16,26,11], KEY='yunquesiege.v1',SAVE_VERSION=1;
const asNum=(n,min=0,max=9999999)=>Math.min(max,Math.max(min,Math.floor(+n||0)));
function fresh(){
 const lv=Array(30).fill(0), star=Array(30).fill(1);
 for(const id of [...START,7,19,25])lv[id]=1;
 return {v:SAVE_VERSION,gold:900,jade:78,scroll:3,lv,star,squad:[...START],teams:[[...START],[0,19,7,25,16],[11,26,25,15,7]],team:0,
    tech:Array(6).fill(0),relic:0,flags:[],flag:-1,score:Array(80).fill(0),record:Array(80).fill(0),claims:[],chests:[],pulls:0,offer:null,pick:0,side:0,
    stats:{wins:0,losses:0,kills:0,attack:0,defend:0,ult:0,highest:0,best:0},seen:[],settings:{sound:true,music:true,motion:true,scene:'first',speed:1,auto:false,numbers:true}};
}
const cleared=(s,id)=>Math.max(s.score[id*2],s.score[id*2+1])>0;
const available=(s,id)=>!!levels[id]&&(!id||levels[id].needs.some(p=>cleared(s,p)));
const stars=s=>s.score.reduce((a,b)=>a+b,0);
const count=s=>levels.reduce((a,l)=>a+Number(cleared(s,l.id)),0);
const owned=s=>s.lv.filter(x=>x>0).length;
const metric=(s,k)=>({heroes:owned(s),stars:stars(s),clears:count(s),end:+cleared(s,39)})[k]??s.stats[k]??0;
const chapterStars=(s,i)=>s.score.slice(i*16,i*16+16).reduce((a,b)=>a+b,0);
function nextLevel(s,id=s.pick){
 const n=levels[id].next.filter(j=>!cleared(s,j));
 if(n.length)return n[0];
 const a=levels.filter(l=>available(s,l.id)&&!cleared(s,l.id));
 return a.find(l=>l.id>id)?.id??a[0]?.id??id;
}
function normalize(x){
 if(!x||x.v!==SAVE_VERSION||!Array.isArray(x.score)||x.score.length!==80||!Array.isArray(x.lv)||x.lv.length!==30)throw new Error('存档格式不符');
 const d=fresh();
 for(const k of ['gold','jade','scroll','pulls'])d[k]=asNum(x[k]);
 for(const [k,cap,min] of [['lv',30,0],['star',5,1],['score',3,0],['record',9999,0],['tech',12,0]]){
   d[k]=d[k].map((v,i)=>asNum(x[k]?.[i]??v,min,cap));
 }
 if(Array.isArray(x.flags))d.flags=[...new Set(x.flags.filter(i=>Number.isInteger(i)&&flags[i]&&d.score[flags[i].level*2+flags[i].side]>0))];
 if(d.flags.includes(x.flag))d.flag=x.flag;
 for(const id of START)d.lv[id]=Math.max(1,d.lv[id]);
 const validTeam=a=>Array.isArray(a)&&a.length===5&&new Set(a).size===5&&a.every(i=>Number.isInteger(i)&&d.lv[i]>0);
 d.team=asNum(x.team,0,2);
 d.teams=d.teams.map((a,i)=>validTeam(x.teams?.[i])?[...x.teams[i]]:[...START]);
 d.squad=validTeam(x.squad)?[...x.squad]:[...d.teams[d.team]];
 d.teams[d.team]=[...d.squad];
 for(const k of ['claims','chests','seen'])d[k]=Array.isArray(x[k])?[...new Set(x[k].filter(z=>Number.isInteger(z)&&z>=0&&z<100))]:[];
 if(Array.isArray(x.offer)&&x.offer.length>=1&&x.offer.length<=3&&x.offer.length===new Set(x.offer).size&&x.offer.every(h=>Number.isInteger(h)&&h>=0&&h<30&&!d.lv[h]))d.offer=[...x.offer];
 for(const k in d.stats)d.stats[k]=asNum(x.stats?.[k],0,1e9);
 for(const k in d.settings)if(typeof d.settings[k]==='boolean'&&typeof x.settings?.[k]==='boolean')d.settings[k]=x.settings[k];
 if([1,1.5,2,3].includes(x.settings?.speed))d.settings.speed=x.settings.speed;
 if(['all','first','short'].includes(x.settings?.scene))d.settings.scene=x.settings.scene;
 d.pick=asNum(x.pick,0,39); if(!available(d,d.pick))d.pick=0;
 d.side=asNum(x.side,0,1);
 d.relic=asNum(x.relic,0,relics.length-1);if(relics[d.relic].need>count(d))d.relic=0;
 return d;
}
function loadGame(){try{const raw=localStorage.getItem(KEY);return raw?normalize(JSON.parse(raw)):fresh()}catch{return fresh()}}
function saveGame(s){try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch{return false}}
function gain(s,r){for(const k of ['gold','jade','scroll'])s[k]=Math.max(0,s[k]+Math.round(r[k]||0))}
function recruit(s,rng=Math.random){
 if(s.offer||s.scroll<1)return false;
 const missing=heroes.filter(h=>!s.lv[h.id]), rare=missing.filter(h=>h.rank===2);
 if(!missing.length)return false;
 const pool=[...missing],a=[];
 function pull(allowed){
   if(!allowed.length)allowed=pool;
   const p=allowed[Math.min(allowed.length-1,Math.floor(rng()*allowed.length))]; a.push(p.id); pool.splice(pool.indexOf(p),1);
 }
 if((s.pulls+1)%5===0&&rare.length)pull(rare);
 while(a.length<3&&pool.length){
   const roll=rng(),rank=roll<.06?2:roll<.41?1:0;
   pull(pool.filter(h=>h.rank===rank));
 }
 s.offer=a;s.scroll--;return true;
}
function sign(s,id){
 if(!s.offer?.includes(id))return false;
 if(s.lv[id])s.jade+=60;
 else s.lv[id]=1;
 s.offer=null;s.pulls++;return true;
}
function price(s,k,id){
 if(k==='lv')return s.lv[id]<30?65+s.lv[id]*18:0;
 if(k==='star')return s.star[id]<5?(30+8*(s.star[id]-1))*s.star[id]+heroes[id].rank*5:0;
 return s.tech[id]<12?200+s.tech[id]*110:0;
}
function raise(s,k,i){
 const field=k==='star'?'jade':'gold',n=price(s,k,i);
 if(!n||s[field]<n||(k!=='tech'&&!s.lv[i]))return false;
 s[k][i]++;s[field]-=n;return true;
}
function heroFactor(s,id){return (1+heroes[id].rank*.15)*(1+.056*Math.max(0,s.lv[id]-1)+.17*(s.star[id]-1))}
function bonds(ids){return [0,1,2].map(i=>ids.filter(id=>heroes[id].clan===i).length)}
const bondVal=v=>v>=4?.18:v>=2?.10:0;
function power(s,ids=s.squad){
 const sum=ids.reduce((a,id)=>a+heroFactor(s,id)*((heroes[id].life*.14+heroes[id].power*1.4)*1.42),0);
 return Math.round(sum*(1+bonds(ids).reduce((a,n)=>a+bondVal(n)*.5,0))+s.tech.reduce((a,n)=>a+n,0)*25);
}
function receive(s,b){
 const k=b.level.id*2+b.side,win=b.won;
 if(b.paid)return b.paid;
 const r={gold:0,jade:0,scroll:0,stars:0,first:false,best:false};
 if(b.mode==='trial'||!b.over)return r;
 b.paid=r;
 s.stats.kills+=b.kills;s.stats.ult+=b.ults;
 if(b.mode==='endless'){
  const v=Math.max(0,b.wave-1),prev=s.stats.highest;
  s.stats.highest=Math.max(prev,v);s.stats.best=Math.max(s.stats.best,b.kills);
  r.gold=v*42;r.jade=3*v;r.scroll=Math.max(0,Math.floor(v/4)-Math.floor(prev/4));r.best=v>prev;
 }else if(win){
  const l=b.level,prior=s.score[k],pristine=!cleared(s,l.id);
  r.stars=b.stars();r.first=prior===0;
  if(pristine&&l.aid)r.aid=l.aid;
  s.stats.wins++;s.stats[b.side?'defend':'attack']++;
  const factor=r.first?1:.32;
  r.gold=Math.round(l.gold*factor+Math.max(0,r.stars-prior)*45);
  r.jade=Math.ceil(l.jade*factor+Math.max(0,r.stars-prior)*4);
  r.scroll=r.first?l.scroll:0;
  s.score[k]=Math.max(prior,r.stars);
  const f=flagFor(l,b.side);
  if(f&&!s.flags.includes(f.id)&&f.met(b)){
   s.flags.push(f.id);r.flag=f.id;
  }
  const t=Math.ceil(b.time*10);
  r.best=!s.record[k]||s.record[k]>t;
  if(r.best)s.record[k]=t;
  if(pristine||s.pick===l.id){s.pick=nextLevel(s,l.id);s.side=levels[s.pick].side}
 }else{
  s.stats.losses++;r.gold=Math.min(b.kills*2,160);r.jade=Math.min(Math.floor(b.kills/12),8)
 }
 gain(s,r);return r;
}
function chestPrize(i,v){return {gold:500+300*i+220*v,jade:35+i*12+25*v,scroll:v===2?2:1}}
function collect(st,which='claimAll',i){
 const groups=[];
 for(const m of missions)if((which==='claimAll'||which==='claim'&&m.id===i)&&!st.claims.includes(m.id)&&metric(st,m.key)>=m.need){
  groups.push(m);st.claims.push(m.id)
 }
 chapters.forEach(c=>[8,20,36].forEach((v,j)=>{
  const id=c.id*3+j;if((which==='claimAll'||which==='chest'&&id===i)&&!st.chests.includes(id)&&chapterStars(st,c.id)>=v){
   groups.push(chestPrize(c.id,j));st.chests.push(id)
  }
 }));
 if(!groups.length)return null;
 const total={gold:0,jade:0,scroll:0};
 for(const reward of groups)for(const k in total)total[k]+=reward[k]||0;
 gain(st,total);
 return total;
}
Object.assign(G,{flags,flagFor,equipFlag,routeAid,collect,chestPrize,chapters,levels,conditions,generals,buffs,tech,relics,missions,fresh,normalize,loadGame,saveGame,gain,recruit,sign,price,raise,cleared,available,nextLevel,stars,count,chapterStars,owned,metric,power,heroFactor,bonds,bondVal,receive,KEY});
})(globalThis.YQ);
