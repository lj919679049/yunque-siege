// Reproducible, headless comparison of difficulty without graphics or UI input.
import '../src/content.js';import '../src/campaign.js';import '../src/battle.js';
const G=globalThis.YQ,{Battle,levels}=G;
const gens={
 novice:s=>{},
 full:s=>{s.squad=[0,1,2,4,5];s.lv.fill(30);s.star.fill(5);s.tech.fill(12);s.relic=7},
 normal:(s,l)=>{
  const n=levels[l].diff;
  s.lv.fill(1+Math.floor(n*.46));s.star.fill(1+Math.floor(n*.1));
  s.tech=[.29,.08,.1,.17,.175,.07].map(k=>Math.floor(n*k));
  s.relic=n>=25?5:n>=11?3:n>3?1:0;
  if(n>=4)s.squad=[0,15,8,7,11];if(n>=9)s.squad=[0,4,8,7,11];if(n>=18)s.squad=[0,4,1,7,11];
 },
 casual:(s,l)=>{
  const n=levels[l].diff;s.lv.fill(1+Math.floor(n*.25));s.star.fill(1+Math.floor(n*.08));
  s.tech=[.24,.09,.12,.16,.105,.045].map(k=>Math.floor(n*k));
  s.relic=n>8?1:0
 },
 skilled:(s,l)=>{
  const n=levels[l].diff;s.lv.fill(1+Math.floor(n*.59));s.star.fill(Math.min(5,1+Math.floor(n*.155)));
  s.tech=[.38,.12,.25,.19,.24,.08].map(k=>Math.floor(n*k));
  s.relic=n>=25?5:n>=11?3:n>3?1:0;s.squad=n>=19?[0,3,4,5,11]:n>=10?[0,12,11,7,4]:n>=5?[0,14,26,7,11]:s.squad;
 }
};
function bench(level,side,mode,action='auto',seed=22,debug=false){
 const s=G.fresh();gens[mode](s,level);
 let minHp=1,maxFriends=0,maxEnemies=0,overlap=0,stacks=0,ultKills=0,cart=0;
 const b=new Battle(s,{level,side,seed,auto:action==='auto',emit:(k,e)=>{
   if(k==='ultimate')ultKills+=e.kills;
   if(k==='hit'&&e.kind==='ram'&&e.u.base)cart+=e.amount;
 }});
 while(!b.over&&b.tickNo<3000){
  if(b.choice)b.chooseAuto();
  if(action==='tap'&&b.tickNo%90===0){
   const v=b.cards.find(v=>v.cd===0&&!v.dead);if(v)b.cast(v.slot);
   if(b.money>=40)b.order((b.tickNo/90)%3)
  }
  if(action==='divine'&&b.time>5)b.cast(0);
  b.tick();
  if(b.tickNo%30===0){
   const friends=b.friends(),en=b.enemies(),both=[...en,...friends];maxEnemies=Math.max(maxEnemies,en.length);maxFriends=Math.max(maxFriends,friends.length);
   minHp=Math.min(minHp,b.base[b.side].hp/b.base[b.side].max);
   let cnt=0;
   if(debug){
    for(const a of both)if(both.some(s=>s.id!==a.id&&Math.abs(s.x-a.x)<17&&Math.abs(s.y-a.y)<14))cnt++;
    overlap=Math.max(overlap,Math.round(cnt/both.length*100));stacks+=cnt/both.length;
    if(b.time%3===0)console.log([b.time,b.wave,'f'+friends.length,'e'+en.length,'hp '+b.base.map(u=>Math.floor(u.hp)).join('/'),'lost '+b.losses,'k '+b.kills,cnt+' overlap',b.cards.map(c=>Math.floor(c.u?.hp||0))].join(' '));
   }
  }
 }
 return {win:b.won,star:b.stars(),label:b.level.label,reason:b.reason,time:Math.round(b.time),min:Math.floor(minHp*100),left:Math.ceil(b.base[b.foe].hp/b.base[b.foe].max*100),maxFriends,maxEnemies,overlap,avgOverlap:Math.round(stacks/b.time*100),loss:b.losses,kills:b.kills,ultKills,cart:Math.round(cart)};
}
const arg=process.argv.slice(2);
if(arg[0]==='one'){console.log(bench(+arg[1],+arg[2],arg[3]||'novice',arg[4]||'auto',+arg[5]||8,true))}
else {
 const cols=arg.length?arg:['novice:none','novice:divine','novice:auto','casual:tap','casual:auto','normal:auto','skilled:auto','full:auto'];
 const indices=(process.env.LEVELS||'0,1,3,7,8,11,13,15,16,18,20,23,26,28,31,34,37,39').split(',').map(Number);
 console.log('阶段    '+cols.map(s=>s.padStart(14)).join(' '));
 let rows=[];
 for(const i of indices)for(let side=0;side<=1;side++){
  const tests=cols.map(c=>bench(i,side,...c.split(':')));
  rows.push(tests);
  console.log(levels[i].label+' '+(side?'守':'攻')+'  '+tests.map(r=>((r.win?'✓'+r.star:'×'+(r.left===100?'_':r.left))+' '+r.time+'s/'+r.loss+' '+r.min+'%').padStart(14)).join(' '));
 }
 console.log('wins/n ',cols.map((s,i)=>(rows.filter(r=>r[i].win).length+'/'+rows.length).padStart(14)).join(' '));
}

