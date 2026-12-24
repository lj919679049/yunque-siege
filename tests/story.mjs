// Prove progression from a real fresh save. No coins, gear, stats or heroes are
// granted by the harness. The same reward, recruitment and upgrade functions
// used by the menus run between battles. Pass --full for all 80 sides.
import assert from 'node:assert/strict';
import '../src/content.js';import '../src/campaign.js';import '../src/battle.js';
const G=globalThis.YQ;
const pri=[0,4,1,5,3,2,7,11,14,13,8,6,18,16,15,26,12,27,10,19,25];
function develop(s,rng){
 G.collect(s);
 while(s.scroll&&G.owned(s)<30){
  assert.ok(G.recruit(s,rng));
  const id=pri.find(i=>s.offer.includes(i))??s.offer[0];
  assert.ok(G.sign(s,id));G.collect(s)
 }
 // Flexible lineup uses two supports early and up to three divine heroes later.
 const keep=pri.filter(i=>s.lv[i]&&i<6).slice(0,3);
 const fill=[7,11,14,16,15,26,19].filter(i=>s.lv[i]);
 s.squad=[...keep,...fill].slice(0,5);s.teams[s.team]=[...s.squad];
 const count=G.count(s);
 const relic=[5,3,1,0].find(i=>G.relics[i].need<=count);
 s.relic=relic;
 // Select the next most efficient purchase with no knowledge of the enemy seed.
 for(let iter=0;iter<150;iter++){
  const plans=s.squad.map((i,k)=>['lv',i,s.lv[i]*(k===0?.8:k<3?1:1.44)]);
  for(const i of [0,4,3,5,2,1])plans.push(['tech',i,(s.tech[i]+1)*[1.18,3.6,3.6,2.54,1.44,2.72][i]]);
  const wish=plans.filter(([k,i])=>G.price(s,k,i)>0).sort((a,b)=>a[2]-b[2])[0];
  if(!wish||!G.raise(s,wish[0],wish[1]))break;
 }
 for(let j=0;j<26;j++){
  const wish=s.squad.filter(i=>s.star[i]<5).sort((a,b)=>s.star[a]-s.star[b])[0];
  if(wish===undefined||!G.raise(s,'star',wish))break;
 }
 assert.ok(s.gold>=0&&s.jade>=0&&s.scroll>=0);
}
function play(s,id,side,rng){
 assert.ok(G.available(s,id),'locked '+id);
 s.pick=id;s.side=side;
 const b=new G.Battle(s,{level:id,side,seed:Math.floor(rng()*2**31),auto:true});
 while(!b.over&&b.tickNo<3000){
  if(b.choice)b.chooseAuto();
  b.tick()
 }
 assert.ok(b.over);
 const r=G.receive(s,b);
 assert.equal(G.receive(s,b),r);
 assert.deepEqual(G.normalize(JSON.parse(JSON.stringify(s))),s);
 return b
}
export function runStory(seed=100,completion=false,verbose=false){
 let s=G.fresh(),rng=G.random(seed),route=[],attempts=0;
 const log=[];
 const target=(id,side)=>{
  for(let retry=0;retry<4;retry++){
   develop(s,rng);s=G.normalize(s);
   const b=play(s,id,side,rng);attempts++;
   if(verbose||!b.won)console.log([b.level.label,side?'守':'攻',b.reason,Math.ceil(b.time)+'s',b.stars()+'★',G.owned(s)+'人','级'+s.squad.map(i=>s.lv[i]).join('/'),'星'+s.squad.map(i=>s.star[i]).join('/'),'研修'+s.tech.join('/')].join(' '));
   log.push({id,side,won:b.won,time:b.time,stars:b.stars(),kills:b.kills,interrupted:b.interrupts});
   if(b.won)return b
  }
  throw Error('Cannot advance '+id+'/'+side+' after four attempts');
 };
 // One route through both forks in every chapter. Replay other branches only
 // after seeing the end of the campaign.
 while(!G.cleared(s,39)){
  const id=s.pick;route.push(id);target(id,s.side);assert.ok(route.length<=40);
 }
 const main={attempts,wins:G.count(s),heroes:G.owned(s),stars:G.stars(s)};
 assert.equal(main.wins,30);assert.equal(main.heroes,30);
 if(completion){
  for(let i=0;i<40;i++)for(const side of [0,1])if(s.score[2*i+side]===0)target(i,side);
  for(let i=0;i<80;i++)if(s.score[i]<3)target(i>>1,i%2);
  assert.equal(G.count(s),40);assert.equal(G.stars(s),240);
  G.collect(s);
  assert.equal(s.chests.length,15);assert.equal(s.claims.length,12);
 }
 return {s,log,main,attempts,route};
}
if(import.meta.main){
 const args=process.argv.slice(2),run=runStory(Number(args.find(k=>!k.startsWith('--'))||100),args.includes('--full'),args.includes('--verbose'));
 console.log('Main route',run.main,'Total',run.attempts+' battles',G.stars(run.s)+' stars',run.s.stats.kills+' kills');
}
