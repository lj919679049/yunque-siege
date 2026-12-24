// Run with node tests/game.mjs. All tests use the shipping rules. No browser needed.
import assert from 'node:assert/strict';
import '../src/content.js';import '../src/campaign.js';import '../src/battle.js';
import {runStory} from './story.mjs';
const G=globalThis.YQ;
const {fresh,Battle,levels,heroes,normalize,random}=G;
let passed=0;
function test(label,fn){
 fn();console.log('✓ '+label);passed++
}
const sum=a=>a.reduce((x,y)=>x+y,0);
function advance(b,t){
 const until=b.tickNo+Math.ceil(t*30);
 while(!b.over&&b.tickNo<until){if(b.choice)b.chooseAuto();if(b.pending)b.resolveCast();b.tick()}
}
function finish(b,limit=3000){
 let steps=0;while(!b.over&&++steps<limit){
  if(b.choice)b.chooseAuto();if(b.pending)b.resolveCast();b.tick();
  if(steps%90===0){
   assert.ok(b.money>=0&&b.money<=100&&b.volley>=0&&b.volley<=100);
   assert.ok(b.units.every(u=>Number.isFinite(u.x+u.y+u.atk+u.hp+u.shield)&&u.hp>=0&&u.hp<=u.max));
   assert.ok(b.base.every(u=>u.hp>=0&&u.hp<=u.max));
  }
 }
 assert.ok(b.over,'Battle never finished '+[b.mode,b.level.label,b.side,b.time]);
 return b
}
function snapshot(b){
 return JSON.stringify([b.tickNo,b.time,b.nextWave,b.money,b.gcd,b.supply,b.nextChoice,b.kills,b.losses,b.base,
  b.cards.map(c=>[c.id,c.cd,c.dead,c.uses]),b.units.map(u=>[u.id,u.x,u.y,u.hp,u.wind,u.attackAt,u.walk,u.cold,u.shield]),b.jobs.map(j=>j.at)])
}
function hero(id,side=0,star=1,level=39,callback){
 const s=fresh();s.lv[id]=1;s.star[id]=star;
 const team=[id,...s.squad.filter(x=>x!==id)].slice(0,5);
 const b=new Battle(s,{level,team,side,seed:429,auto:false,cinematic:callback,emit:(k,e)=>events.push([k,e])});
 return b;
}
let events=[];
test('30 位独立英雄，三族、三品阶与 30 套命星',()=>{
 assert.equal(heroes.length,30);
 for(const key of ['name','skill','lore','desc'])assert.equal(new Set(heroes.map(h=>h[key])).size,30);
 assert.deepEqual([0,1,2].map(i=>heroes.filter(h=>h.rank===i).length),[15,9,6]);
 assert.deepEqual([0,1,2].map(i=>heroes.filter(h=>h.clan===i).length),[10,10,10]);
 assert.deepEqual([0,1,2].map(i=>heroes.filter(h=>h.clan===i&&h.rank===2).length),[2,2,2]);
 for(const h of heroes){
  assert.notEqual(G.awakeLabel(h.id,1),G.awakeLabel(h.id,2));assert.ok(h.cd>0&&h.life>0&&h.power>0&&h.period>0);
 }
 assert.equal(new Set(heroes.map(h=>h.icon+':'+h.cell)).size,30);
});
test('五章节、40 关、80 面与所有分岔的解锁条件',()=>{
 assert.equal(levels.length,40);assert.equal(new Set(levels.map(l=>l.name)).size,40);
 assert.equal(levels.filter(l=>l.boss).length,5);assert.equal(new Set(G.generals.map(g=>g.skill)).size,5);
 assert.deepEqual(levels.filter(l=>G.available(fresh(),l.id)).map(l=>l.id),[0]);
 assert.equal(levels.filter(l=>l.next.length===2).length,10);
 for(const l of levels){
  assert.equal(new Set(l.lanes).size,3);
  for(const to of l.next){assert.ok(to>l.id&&levels[to].needs.includes(l.id))}
  for(const prev of l.needs){
   for(const side of [0,1]){
    const s=fresh();s.score[prev*2+side]=1;assert.ok(G.available(s,l.id));
   }
  }
 }
 let paths=0;
 function walk(id,depth){
  if(id===39){assert.equal(depth,30);paths++;return}
  levels[id].next.forEach(k=>walk(k,depth+1));
 }
 walk(0,1);assert.equal(paths,1024);
});
test('编队、升级、满级上限、阵营羁绊和资源扣减',()=>{
 const s=fresh(),p=G.power(s);
 assert.equal(G.owned(s),8);assert.equal(new Set(s.squad).size,5);
 for(const t of s.teams)assert.ok(t.every(id=>s.lv[id]));
 assert.equal(G.raise(s,'star',1),false);assert.equal(G.raise(s,'lv',1),false);
 for(const key of ['lv','tech','star']){
  const coin=key==='star'?'jade':'gold',before=s[coin],n=G.price(s,key,0);
  assert.ok(G.raise(s,key,0));assert.equal(s[coin],before-n)
 }
 assert.ok(G.power(s)>p);assert.deepEqual(G.bonds([0,1,6,7,8]),[5,0,0]);
 assert.deepEqual([0,1,2,3,4,5].map(G.bondVal),[0,0,.1,.1,.18,.18]);
 s.gold=s.jade=100000;
 for(const key of ['lv','tech','star']){
  for(let j=0;j<30;j++)G.raise(s,key,0);
  assert.equal(G.price(s,key,0),0);assert.equal(G.raise(s,key,0),false);
 }
 assert.deepEqual([s.lv[0],s.tech[0],s.star[0]],[30,12,5]);
});
test('招募三选一、每五次上神、候选保留、从不重复',()=>{
 for(let seed=0;seed<32;seed++){
  const rng=random(seed);let s=fresh();s.scroll=26;
  while(G.owned(s)<30){
   const left=30-G.owned(s),prior=s.scroll;
   assert.ok(G.recruit(s,rng));assert.equal(prior-s.scroll,1);assert.equal(new Set(s.offer).size,Math.min(3,left));
   assert.ok(s.offer.every(id=>!s.lv[id]));
   if((s.pulls+1)%5===0&&s.lv.slice(0,6).includes(0))assert.equal(heroes[s.offer[0]].rank,2);
   assert.equal(G.recruit(s,rng),false);assert.equal(G.sign(s,0),false);
   s=normalize(JSON.parse(JSON.stringify(s)));
   assert.ok(G.sign(s,s.offer.at(-1)));assert.equal(s.offer,null);
  }
  assert.equal(s.pulls,22);assert.equal(G.recruit(s),false);
 }
});
test('导入清理、存档往返、读写异常防护',()=>{
 const a=fresh();assert.deepEqual(normalize(a),a);
 for(const o of [null,'',3,[],{v:1},{...a,v:2},{...a,lv:[1]},{...a,score:[1]}])assert.throws(()=>normalize(o));
 const wrong={...a,team:1,teams:[[],[0,0,0,0,0]],squad:[0,1,2,3,4],lv:Array(30).fill(-2),gold:-1,offer:[0,0,0],tech:[83],pick:39,relic:5,settings:{speed:9,scene:'unknown'}};
 const d=normalize(wrong);
 assert.deepEqual(d.squad,a.squad);assert.equal(d.offer,null);assert.equal(d.gold,0);assert.equal(d.pick,0);assert.equal(d.relic,0);
 assert.equal(d.tech[0],12);assert.equal(d.settings.speed,1);assert.equal(d.settings.scene,'first');
 assert.deepEqual(G.loadGame(),fresh());assert.equal(G.saveGame(a),false)
});
test('三路增援、军令消耗、冷却、上限与战策停时',()=>{
 const b=new Battle(fresh(),{seed:903});
 b.setLane(0);assert.equal(b.lane,0);
 const n=b.friends(0).length,c=b.money;
 assert.ok(b.order(0));assert.equal(b.friends(0).length,n+5);assert.equal(b.money,c-24);assert.equal(b.order(0),false);
 b.order(1);assert.ok(b.fullLane(0));assert.equal(b.order(0),false);
 b.setLane(3);assert.equal(b.lane,0);
 assert.equal(b.cast(0),false);
 advance(b,9);assert.equal(b.choice?.length,3);assert.equal(new Set(b.choice).size,3);
 const shot=snapshot(b);for(let i=0;i<100;i++)b.tick();assert.equal(snapshot(b),shot);
 assert.equal(b.order(1),false);assert.equal(b.cast(0),false);
 assert.ok(b.choose(1));assert.equal(b.choose(0),false);assert.equal(b.chosen.length,1);
 assert.equal(b.choice,null);
});
test('全部英雄在攻守两侧按一、三、五星实际施法，每次只结算一次',()=>{
 for(const {id} of heroes)for(const side of [0,1])for(const star of [1,3,5]){
  events=[];const b=hero(id,side,star);
  const c=b.cards[0];c.cd=0;
  assert.equal(c.awake,(star-1)/2);
  b.base[side].hp*=.5;for(const u of b.friends())u.hp*=.77;
  const killed=b.kills,remaining=b.enemies().length;
  assert.ok(b.cast(0));assert.equal(b.cast(0),false);
  assert.equal(c.uses,1);assert.equal(c.cd,c.length);
  assert.equal(events.filter(([k])=>k==='skill').length,1);
  assert.equal(events.filter(([k])=>k==='ultimate').length,id<6?1:0);
  if(id===2)assert.equal(remaining-b.enemies().length-b.kills+killed,6+2*c.awake);
  if(id===5)assert.ok(b.friends().every(u=>u.hp===u.max));
  if(id===7)assert.ok(b.friends().every(u=>u.shield>0));
  if(id===8)assert.ok(b.has('armor'));
  if(id===14)assert.ok(b.enemies(1).some(u=>u.poison>0));
  if(id===22)assert.ok(b.enemies(1).some(u=>u.slow>0));
  if(id===26)assert.equal(b.global.regen,7+2*c.awake);
  if(id===28)assert.ok(b.enemies(1).every(u=>u.freeze===4+c.awake));
  if(id===29)assert.equal(b.money,100);
  advance(b,1.8);
  assert.equal(b.ults,id<6?1:0);assert.ok(b.damageBy.every(Number.isFinite));
  assert.ok(b.units.every(u=>Number.isFinite(u.hp+u.x+u.y)));
  if(id===4)assert.equal(events.filter(([k,e])=>k==='shot'&&e.kind==='sword').length,12+4*c.awake)
 }
});
test('六位上神全屏演出完全冻结，恢复后造成真实群体伤害',()=>{
 for(const id of [0,1,2,3,4,5])for(const side of [0,1]){
  events=[];let called=0;const b=hero(id,side,1,0,()=>called++);advance(b,3.2);
  assert.ok(b.cast(0));assert.equal(called,1);assert.ok(b.pending);
  const still=snapshot(b);
  for(let i=0;i<180;i++){b.tick();b.setLane(0);b.order(0);b.fireVolley(960,1)}
  assert.equal(snapshot(b),still);assert.equal(b.lane,1);assert.equal(b.kills,0);
  assert.ok(b.resolveCast());assert.equal(b.resolveCast(),false);
  assert.ok(b.kills>=22,id+' killed '+b.kills);
  assert.equal(b.ults,1);assert.equal(b.skillCount,1);
  const at=b.time;b.tick();assert.ok(b.time>at)
 }
});
test('五位首领蓄力、命中与军械破招',()=>{
 for(let i=0;i<5;i++){
  for(const stop of [false,true]){
   const s=fresh(),fx=[];
   const b=new Battle(s,{seed:213,level:i*8+7,side:0,auto:false,emit:(k,e)=>fx.push([k,e])});
   advance(b,4.1);const cast=b.channel;
   assert.equal(cast.skill,G.generals[i].skill);assert.ok(b.telegraphs.length);
   if(stop){
    const a=b.bestAim();assert.equal(a.lane,b.boss.lane);
    assert.ok(b.fireVolley(a.x,a.lane));assert.equal(b.fireVolley(a.x,a.lane),false);
   }
   advance(b,2.67);
   assert.equal(b.channel,null);assert.equal(b.telegraphs.length,0);
   assert.equal(b.interrupts,Number(stop));
   if(!stop)assert.ok(fx.some(([k,e])=>k==='blast'&&e.color===G.generals[i].color));
   assert.equal(fx.filter(([k])=>k==='disrupt').length,Number(stop))
  }
 }
});
test('冲车撞门及破甲，守城弩箭冻结敌兵',()=>{
 const b=finish(new Battle(fresh(),{level:0,side:0,auto:true,seed:8}));
 assert.ok(b.won&&b.ramHits>0&&b.siegeDamage>200);
 const v=new Battle(fresh(),{level:39,side:1,seed:88});
 const x=v.enemies(1)[0].x;assert.ok(v.fireVolley(x,1));advance(v,.47);
 assert.ok(v.enemies(1).some(u=>u.freeze>v.time));
});
test('支路汇合后生效，重打不叠加，章外与演武场不继承',()=>{
 const s=fresh();
 for(let chapter=0;chapter<5;chapter++){
  const i=8*chapter;
  assert.deepEqual(G.routeAid(s,levels[i]),[]);
  for(const k of [1,2,4,5])s.score[(i+k)*2]=3;
  for(const j of [0,1,2,3,4,5,6,7])assert.equal(G.routeAid(s,levels[i+j]).length,j<3?0:j<6?2:4);
  for(const k of [1,2,4,5])s.score[(i+k)*2+1]=2;
  const b=new Battle(s,{level:i+7,seed:7}),c=new Battle(s,{level:i+7,mode:'trial',seed:7});
  assert.equal(b.aids.length,4);assert.equal(Object.keys(b.aid).length,4);
  assert.equal(c.aids.length,0);
  if(chapter===0){
   assert.equal(b.base[0].max,Math.round(3600*1.15));
   assert.equal(b.aid.shell,.08);assert.equal(b.aid.archer,.18);
   assert.equal(b.aid.charge,.10)
  }
 }
});
test('双数波投石车远程轰门，破坏器械或冰封可避免攻击',()=>{
 for(const response of ['none','ice','destroy']){
  const b=new Battle(fresh(),{level:15,side:1,auto:false,seed:148});
  for(const u of b.units)if(!u.base)u.freeze=100;
  b.sendWave();const engine=b.enemies().find(u=>u.engine);
  assert.ok(engine&&b.wave===2);
  for(const u of b.units)if(u!==engine)u.freeze=100;
  if(response==='ice')b.stop(engine,10,true);
  if(response==='destroy')b.hurt(engine,engine.max*5,null,'meteor');
  const hp=b.base[1].hp;
  advance(b,8.6);assert.equal(b.engineHits,response==='none'?1:0);
  assert.equal(b.base[1].hp<hp,response==='none')
 }
});
test('旧版存档可用，战旗在对应首领关获胜后才能佩戴',()=>{
 const a=fresh();delete a.flag;delete a.flags;
 assert.deepEqual(normalize(a),fresh());
 a.flags=[9,1,0,2,-1,'4',1.1,100];a.flag=9;
 assert.deepEqual(normalize(a),fresh());
 a.score[14]=3;a.flag=0;const s=normalize(a);assert.deepEqual(s.flags,[0]);
 assert.equal(s.flag,0);assert.equal(G.equipFlag(s,8),false);
 const lost=finish(new Battle(s,{level:39,side:1,auto:false,seed:25}));
 assert.ok(!lost.won);G.receive(s,lost);assert.deepEqual(s.flags,[0]);
 const trial=finish(new Battle(s,{level:15,side:0,mode:'trial',seed:74,auto:true}));
 G.receive(s,trial);assert.deepEqual(s.flags,[0]);
});
test('败北、重打、战星、首胜奖励与战功防重复领取',()=>{
 const a=fresh(),gold=a.gold;
 const b=finish(new Battle(a,{level:0,side:0,seed:8,auto:true})),pay=G.receive(a,b);
 assert.equal(pay.first,true);assert.equal(pay.stars,3);assert.equal(pay.scroll,1);
 assert.equal(a.gold,gold+pay.gold);
 assert.equal(G.receive(a,b),pay);assert.equal(a.stats.wins,1);assert.ok(G.available(a,1)&&G.available(a,2));
 const second=G.receive(a,finish(new Battle(a,{level:0,side:0,seed:8,auto:true})));
 assert.equal(second.first,false);assert.equal(second.scroll,0);assert.ok(second.gold<pay.gold);
 assert.ok(G.collect(a));assert.equal(G.collect(a),null);
 const loss=finish(new Battle(a,{level:39,side:1,seed:12,auto:false}));
 assert.equal(loss.won,false);G.receive(a,loss);assert.equal(a.stats.losses,1);
});
test('演武独立于存档，无尽模式可结算且能自然结束',()=>{
 const s=fresh(),trial=finish(new Battle(s,{mode:'trial',level:0,team:[2,3,4,5,19],auto:true,seed:71}));
 G.receive(s,trial);assert.deepEqual(s,fresh());
 for(const maxed of [false,true]){
  const st=fresh();
  if(maxed){st.lv.fill(30);st.star.fill(5);st.tech.fill(12);st.squad=[0,1,4,5,11];st.relic=5}
  const b=finish(new Battle(st,{mode:'endless',level:7,auto:true,seed:17}),27000);
  assert.equal(b.won,false);assert.equal(b.side,1);
  const r=G.receive(st,b);assert.ok(b.wave>3);assert.equal(r.gold,(b.wave-1)*42);assert.equal(st.stats.highest,b.wave-1);
  assert.equal(G.count(st),0);
 }
});
test('固定种子可复现，同一输入两局结果一致',()=>{
 const a=new Battle(fresh(),{seed:188,auto:true,level:13}),b=new Battle(fresh(),{seed:188,auto:true,level:13});
 assert.equal(snapshot(finish(a)),snapshot(finish(b)))
});
test('只用游玩所得资源完成 40 关、80 面、240 星、30 人及全部战功',()=>{
 const {s}=runStory(100,true);
 assert.equal(G.owned(s),30);assert.equal(G.stars(s),240);
 assert.deepEqual(normalize(s),s);
});
console.log(passed+' groups passed');
