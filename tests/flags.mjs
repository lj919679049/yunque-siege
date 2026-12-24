// Each run replays all ten banner objectives after the regular story.
// Spend only the proceeds of the same account. Do not grant free upgrades.
import {runStory} from './story.mjs';
import assert from 'node:assert/strict';
const G=globalThis.YQ;
const saved=runStory(100,true).s;
assert.equal(G.flags.length,10);
delete saved.flag;delete saved.flags;
assert.equal(G.normalize(saved).flag,-1);
assert.deepEqual(G.normalize(saved).flags,[]);
function take(s,f,seed){
 assert.ok(G.available(s,f.level));
 assert.ok(!s.flags.includes(f.id));
 const setup=[[0,4,1,5,11],[0,4,1,5,11],[0,15,16,26,11],[0,1,4,5,2],[0,4,1,5,11],[0,1,4,5,11],[14,7,11,13,8],[0,5,11,4,1],[0,4,1,5,11],[4,7,11,8,13]][f.id];
 assert.ok(setup.every(i=>s.lv[i]>0));
 s.squad=[...setup];s.teams[s.team]=[...setup];s.pick=f.level;s.side=f.side;
 for(let t=0;t<30;t++)for(const id of setup){G.raise(s,'lv',id);G.raise(s,'star',id)}
 s.relic=[7,4,0,5,7,5,7,5,7,5][f.id];
 const b=new G.Battle(s,{level:f.level,side:f.side,seed,auto:false});
 // Same public orders a player can enter. Stay off automatic command.
 let n=0;
 while(!b.over&&b.tickNo<=3000){
  if(b.choice)b.chooseAuto();
  if(b.tickNo%9===0){
   const u=b.enemies().find(j=>j.engine);
   b.setLane(u?.lane??b.getThreat());
   if(b.channel){const p=b.bestAim();b.fireVolley(p.x,p.lane)}
   else if(f.id!==0&&b.volley===100&&(u||!b.side&&!b.boss?.hp||b.time>=48)){
    const a=u||b.bestAim();b.fireVolley(a.x,a.lane);
   }
   if(f.id!==0||b.interrupts>0||b.time>7){
    let c=b.cards.find(c=>!c.cd&&!c.dead&&(c.h.rank<2||b.time-b.lastUlt>4&&(b.enemies().length>8||b.boss?.hp>0||!b.side||u)));
    if(c)b.cast(c.slot)
   }
   if(b.money>39){b.order([0,1,2][n++%3])}
  }
  b.tick();
 }
 assert.ok(b.won&&f.met(b),f.name+' '+seed+' '+b.reason+' '+f.progress(b));
 assert.equal(b.botUsed,false);
 assert.equal(G.equipFlag(s,f.id),false);
 const pay=G.receive(s,b);
 assert.equal(pay.flag,f.id);
 assert.equal(G.receive(s,b),pay);
 assert.equal(s.flags.filter(n=>n===f.id).length,1);
 assert.ok(G.equipFlag(s,f.id));assert.equal(s.flag,f.id);
 assert.deepEqual(G.normalize(JSON.parse(JSON.stringify(s))),s);
 if(f.id>=8){
  assert.equal(f.met({...b,botUsed:true}),false);
 }
 return b
}
const n=Number(process.argv[2]||10);
for(let k=0;k<n;k++){
 const s=G.normalize(saved);
 for(const f of G.flags)take(s,f,k+5);
 assert.equal(s.flags.length,10);
 assert.ok(G.equipFlag(s,-1));assert.equal(s.flag,-1);
 assert.ok(s.gold>=0&&s.jade>=0);
}
console.log('✓ 十面战旗，'+n+' 次独立存档，'+(10*n)+' 场攻守挑战全部达成');
