/* Fixed-step tactics engine. All distances are in 1600 × 900 world coordinates.
 * Rendering and the clock are external. Animations, choices and pause stop tick().
 * Random decisions use one seeded generator. Visual randomness uses a separate stream.
 */
(function(G){
'use strict';
const {heroes,troops,orders,levels,buffs,heroFactor,bonds,bondVal}=G;
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x)),BASE=[219,1381],Y=[379,509,643],SLOTS=[1,0,2,2,0];
const step=1/30;
function random(seed){
 let n=seed>>>0;
 return function(){n=(n+0x6d2b79f5)|0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}
}
class Battle{
 constructor(save,opt={}){
  this.mode=opt.mode||'campaign';this.trial=this.mode==='trial';this.endless=this.mode==='endless';
  this.level=levels[opt.level??save.pick];this.side=this.endless?1:(opt.side??save.side);this.foe=1-this.side;
  this.spar=this.trial&&this.level.boss;
  this.cond=this.trial&&!this.spar?0:this.level.cond;this.seed=opt.seed??Math.floor(Math.random()*2147483647);this.rng=random(this.seed);
  this.team=[...(opt.team||save.squad)];this.tech=this.trial?[1,1,1,1,1,1]:[...save.tech];
  this.relic=this.trial?0:save.relic;this.bond=bonds(this.team).map(bondVal);
  this.aids=this.mode==='campaign'?G.routeAid(save,this.level):[];
  this.aid=Object.fromEntries(this.aids.map(a=>[a.key,a.value]));
  this.diff=this.endless?3:this.spar?13:this.trial?2:this.level.diff;
  this.mult=this.enemyScale();this.tickNo=0;this.time=0;this.maxTime=this.side?(this.level.boss&&!this.trial?75:60):95;
  this.wave=1;this.interval=this.endless?10:this.maxTime===75?12:11;this.maxWave=this.endless?Infinity:this.side?5:8;
  this.nextWave=this.interval;this.nextAllies=10.1;this.nextCart=14;this.nextHazard=10;this.nextBolt=5;this.nextHeal=1;
  this.nextChoice=this.endless?10:9;this.choice=null;this.chosen=[];this.bonuses={};this.global={};
  this.over=false;this.won=false;this.reason='';this.auto=opt.auto??save.settings.auto;this.gcd=0;this.botWait=0;this.lane=1;
  this.money=this.relic===0?88:60;this.supply=[0,0,0];this.kills=0;this.losses=0;this.damage=0;this.ults=0;this.skillCount=0;this.ramHits=0;this.siegeDamage=0;this.breached=0;
  this.serial=0;this.units=[];this.events=[];this.jobs=[];this.corpses=[];this.telegraphs=[];this.boss=null;this.bossOut=false;
  this.emit=opt.emit||(()=>{});this.cinematic=opt.cinematic||null;this.pending=null;this.damageBy=Array(5).fill(0);this.helpBy=Array(5).fill(0);this.regenCard=null;
  this.reinforcements=0;this.volleyDamage=0;
  this.ward=[1.7,1.4];this.lastUlt=-15;this.guardTurn=[0,1];this.pulse=0;this.strongLane=this.level.lanes[0];
  this.base=[0,1].map(i=>{
   const friendly=this.side===i;
   const life=Math.round(friendly?(i===0?3600:4200)*(1+this.tech[2]*.08+(this.relic===4?.22:0)+(this.aid.wall||0)):
    (i===0?5400:4440)*this.mult*(this.level.boss?1.17:1));
   return {id:-1-i,side:i,dir:1-i*2,base:true,x:BASE[i],y:503,lane:1,hp:life,max:life,shield:0,kind:i?'gate':'camp'};
  });
  this.cards=this.team.map((id,slot)=>{
   const h=heroes[id],strength=this.trial?(1+h.rank*.15)*1.16:heroFactor(save,id);
   return {id,h,slot,strength,awake:this.trial?2:G.awakeStep(save.star[id]),cd:this.trial?0:(slot===0?3:4.3+slot*1.2),length:h.cd,dead:0,u:null,uses:0}
  });
  this.volley=this.trial||this.level.boss?100:35;
  this.flag=this.mode==='campaign'?G.flagFor(this.level,this.side):null;
  this.heroFalls=0;this.botUsed=false;
  this.volleys=0;this.lastVolley=-10;this.interrupts=0;this.engineHits=0;this.channel=null;this.terrain=[];
  this.initial();
 }
 enemyScale(){return (this.endless?.91:.82)+this.diff*.072+this.diff*this.diff*.0036}
 now(){return this.time}
 event(type,data={}){this.emit(type,data)}
 after(delay,act){this.jobs.push({at:this.time+delay,act})}
 active(){return !this.over&&!this.pending&&!this.choice}
 group(side,lane){return this.units.filter(u=>u.hp>0&&u.side===side&&(lane==null||lane===u.lane))}
 friends(lane){return this.group(this.side,lane)}
 enemies(lane){return this.group(this.foe,lane)}
 front(list){return list.sort((a,b)=>a.dir*(b.x-a.x))}
 hits(x,y,lane,dir=1){return {x,y,lane,dir}}
 pos(u){return {x:u.x,y:u.y-25,lane:u.lane,dir:u.dir}}
 spawn(kind,side,lane,x=BASE[side],row=0,opts={}){
  if(!opts.card&&kind!=='chief'&&kind!=='cart'&&kind!=='engine'){
   const limit=side===this.side?(opts.mod?25:20):29;
   let n=0;
   for(const u of this.units)if(u.side===side&&u.lane===lane&&u.hp>0&&!u.hero&&!u.cart&&++n>=limit)return null;
  }
  const dir=side===0?1:-1,fr=this.side===side,hero=opts.card?.h,elite=kind==='chief',engine=kind==='engine',cart=kind==='cart'||engine;
  const proto=hero||troops[kind],t=fr?(hero?opts.card.strength:(1+.06*this.tech[0])):this.mult;
  const bossScale=elite?(opts.boss?1.34:.66):1;
  const f=t*(opts.mod||1)*bossScale;
  const max=Math.round(proto.life*f*(fr&&!hero?1+(this.bonuses.army||0):1)*(fr?1+this.bond[1]+(this.aid.shell||0):1)*(!fr&&this.cond===1&&kind==='guard'?1.36:1));
  const atk=proto.power*(elite?Math.sqrt(f):f)*(fr?(1+this.bond[0]+(this.aid.sharp||0)+(kind==='bow'?this.aid.archer||0:kind==='ride'?this.aid.horse||0:0)):1)*(fr&&kind==='bow'&&this.relic===2?1.35:1)*(!fr&&this.cond===2&&kind==='bow'?1.2:1);
  const range=(proto.range+(fr&&this.relic===2&&kind==='bow'?45:0))*(this.cond===4&&proto.range>160?.76:1);
  const r=Math.round(clamp(row,-1,1)),off=r*34+this.rng()*8-4;
  const u={id:++this.serial,kind,side,lane,dir,x,origin:x,row:r,y:Y[lane]+off,off,fr,hp:max,max,shield:0,atk,range,period:proto.period,
   speed:proto.speed*(fr?1+this.tech[5]*.04+(this.aid.speed||0):1)*( .94+this.rng()*.12),size:hero?(hero.rank===2?1.56:1.36):(proto.size||1)*(elite&&opts.boss?1.14:1),
   cold:this.rng()*.4,hitAt:-5,attackAt:-5,action:0,wind:0,locked:null,walk:0,walking:true,travel:0,age:0,
   phase:this.rng()*7,card:opts.card,summoner:opts.summoner,hero,elite,boss:!!opts.boss,cart,engine,
   stun:0,freeze:0,slow:0,weak:0,weakPct:0,poison:0,poisonPower:0,dotOwner:null,launch:0,charge:kind==='ride',castAt:-7,retask:0};
  this.units.push(u);return u;
 }
 line(kind,n,side,lane,x=BASE[side],opt={}){
  const dir=1-side*2;
  for(let j=0;j<n;j++)this.spawn(kind,side,lane,x-dir*(Math.floor(j/3)*47+(j%3===1?0:15)+this.rng()*9),j%3-1,opt);
 }
 heroIn(c,first=false){
  const l=SLOTS[c.slot],fr=c.h.range>160;
  const behind=fr?258:349;
  const x=BASE[this.side]+(this.side?-1:1)*(first?(behind+(c.slot>2?-40:0)):24);
  c.u=this.spawn('hero',this.side,l,x,(c.slot===0?.2:c.slot<=2?-.6:.65),{card:c});c.dead=0;
  if(!first)this.event('revive',{u:c.u,color:c.h.color});
 }
 initial(){
  for(let l=0;l<3;l++){
   const d=this.side?-1:1,enemy=BASE[this.foe]-d*(281+this.rng()*57),friend=BASE[this.side]+d*(284+this.rng()*42);
   this.line('guard',3,this.side,l,friend);
   this.line('pike',2,this.side,l,friend-53*d);
   this.line('bow',2,this.side,l,friend-129*d);
   this.line('guard',3,this.foe,l,enemy);
   this.line(this.cond===3?'ride':'pike',3,this.foe,l,enemy+52*d);
   this.line(this.cond===7?'magus':'bow',3,this.foe,l,enemy+129*d);
   if(this.diff>=9||this.trial)this.line('guard',3,this.foe,l,enemy+199*d);
  }
  this.cards.forEach(c=>this.heroIn(c,true));
  this.spawn('cart',0,1,373,0);this.formRanks(true);
  if(this.cond===9)this.spawnBoss(false);
  if((!this.side||this.spar)&&this.cond===10)this.spawnBoss(true);
  if(this.cond===3)this.line('ride',2,this.foe,this.strongLane,BASE[this.foe]+(this.foe?-165:165));
 }
 spawnBoss(big=true){
  const l=this.level.lanes[(this.wave-1)%3],x=BASE[this.foe]+(this.foe?-165:165);
  this.boss=this.spawn('chief',this.foe,l,x,0,{boss:big,mod:this.endless?1+this.wave*.022:1});
  this.bossOut=true;this.nextSmash=this.time+(big?4:3);
  if(this.endless&&big)this.volley=Math.min(100,this.volley+20);
  this.event('banner',{title:big?this.level.bossName:'敌军统领',sub:'率亲兵出阵',danger:true});
 }
 sendWave(){
  this.wave++;
  if(this.endless){this.diff+=1+this.wave*.24;this.mult=this.enemyScale()}
  this.strongLane=this.level.lanes[(this.wave-1)%3];
  const side=this.foe,d=side?-1:1;
  for(let l=0;l<3;l++){
   const strong=l===this.strongLane;
   let count=(strong?6:4)+(this.diff>=7?1:0)+(this.diff>=17?1:0)+(this.side?1:0);
   this.line((this.wave+l)%2===0||this.cond===1?'guard':'pike',count,side,l,BASE[side]+d*32);
   const mg=this.cond===7||((this.wave+l)%4===1&&this.diff>=3);
   this.line(mg?'magus':'bow',(this.cond===2?4:strong?3:2),side,l,BASE[side]-d*38);
   if(this.cond===3||(strong&&this.wave%2===0))this.line('ride',strong?3:2,side,l,BASE[side]+d*81);
  }
  if(this.side&&this.wave%2===0){
   const a=this.spawn('engine',0,this.strongLane,BASE[0]+73,0);
   a.cold=1.15;this.event('engine',{u:a,lane:this.strongLane});
  }
  if(this.relic===6)this.line('ride',2,this.side,this.strongLane);
  const spawn=this.endless?this.wave%4===0:(this.side&&!this.spar&&this.wave===this.maxWave);
  if(spawn)this.spawnBoss(this.level.boss||this.endless);
  else this.event('wave',{wave:this.wave,lane:this.strongLane});
 }
 sendAllies(){
  for(let l=0;l<3;l++){
   if(this.friends(l).length>=10)continue;
   this.line((l+this.wave)%2?'guard':'pike',3,this.side,l);
   if(this.wave%2===0||l===this.strongLane)this.line('bow',1,this.side,l,BASE[this.side]+(this.side?51:-51));
  }
 }
 getThreat(){
  const pressure=[-1,-1,-1];
  for(const u of this.units)if(u.hp>0){
   const val=Math.min(5,u.hp/200)*(u.fr?-.33:1+Math.max(0,1-Math.abs(u.x-BASE[this.side])/960)*1.8);
   pressure[u.lane]+=val;
  }
  pressure[this.strongLane]+=.35;
  return pressure.indexOf(Math.max(...pressure));
 }
 setLane(l){if(l<0||l>2||!this.active())return;this.lane=l;this.event('lane',{lane:l})}
 fullLane(i,l=this.lane){
  const n=this.friends(l).filter(v=>!v.cart&&!v.hero).length;
  return n+(orders[i]?.count||0)+(this.bonuses.army?2:0)>20
 }
 order(i){
  if(!this.active()||!orders[i]||this.supply[i]>0)return false;
  const spec=orders[i];if(this.money<spec.cost||this.fullLane(i))return false;
  this.money-=spec.cost;this.supply[i]=[3,4.5,6][i];
  const x=BASE[this.side]+(this.side?-1:1)*56;
  this.reinforcements+=spec.count+(this.bonuses.army?2:0);
  this.line(spec.id,spec.count+(this.bonuses.army?2:0),this.side,this.lane,x);
  this.event('order',{i,lane:this.lane,x,dir:this.side?-1:1});return true;
 }
 setBuff(k,seconds){this.global[k]=Math.max(this.global[k]||0,this.time+seconds)}
 has(k){return this.global[k]>this.time}
 addMoney(n){this.money=Math.min(100,this.money+n)}
 askChoice(){
  let list=buffs.filter(b=>!this.chosen.includes(b.id)&&(b.k!=='siege'||!this.side));
  if(list.length<3)list=buffs.filter(b=>['power','haste','supply','crit','regen','reset','charge','rider'].includes(b.k));
  this.choice=[];while(this.choice.length<3)this.choice.push(list.splice(Math.floor(this.rng()*list.length),1)[0]);
  this.event('choice',{choice:this.choice});
 }
 choose(i){
  const b=this.choice?.[i];if(!b||this.over)return false;
  this.choice=null;this.chosen.push(b.id);
  this.bonuses[b.k]=(this.bonuses[b.k]||0)+b.val;
  if(b.k==='fort')this.repair(.32);
  if(b.k==='supply')this.addMoney(40);
  if(b.k==='reset')for(const c of this.cards)c.cd=0;
  if(b.k==='rider')for(const u of this.friends())if(u.kind==='ride')u.charge=true;
  if(b.k==='bolt')this.nextBolt=this.time+.35;
  this.event('picked',{buff:b});return true;
 }
 chooseAuto(){
  const priority=['bolt','reset','double','power','haste','regen','army','charge','armor','siege','crit','tower','fort','supply','rider'];
  if(!this.choice)return;
  this.choose(this.choice.map((b,i)=>[priority.indexOf(b.k),i]).sort((a,b)=>a[0]-b[0])[0][1]);
 }
 commandBot(){
  if(this.botWait>0)return;
  this.botUsed=true;this.botWait=.47;this.lane=this.getThreat();
  if(this.volley===100){
   const a=this.bestAim();
   if((this.channel||!this.boss?.hp||this.nextSmash>this.time+4)&&(a.score>=3||this.time>this.maxTime-4))this.fireVolley(a.x,a.lane);
  }
  const other=this.enemies(),on=other.filter(o=>o.lane===this.lane);
  if(this.gcd<=0){
   const ready=this.cards.filter(c=>!c.dead&&c.cd<=0).sort((a,b)=>b.h.rank-a.h.rank);
   const next=ready.find(c=>{
    if(c.h.rank===2)return this.time-this.lastUlt>4.7&&(other.length>=12||(!this.side&&this.time>10&&other.length>0)||!!other.find(x=>x.elite||x.cart)||this.time>this.maxTime-4);
    if(c.h.job==='辅')return other.length>3||this.friends().some(x=>x.hp<x.max*.7);
    return on.length>0||!this.side;
   });
   if(next){this.cast(next.slot);if(this.pending)return}
  }
  if(this.money>=40||this.friends(this.lane).length<3){
   const front=this.friends(this.lane).filter(u=>u.range<160);
   if(this.fullLane(0)){
    let alt=[0,1,2].filter(l=>!this.fullLane(0,l)).sort((a,b)=>this.friends(a).length-this.friends(b).length);
    if(!alt.length)return;
    this.lane=alt[0];
   }
   const i=front.length>=5?1:front.length>1?2:0;
   this.order(i)||this.order(0);
  }
 }
 heal(u,amt,quiet=false,card=null){
  if(!u||u.hp<=0)return;const actual=Math.max(0,Math.min(amt,u.max-u.hp));u.hp+=actual;
  if(card&&actual>0)this.helpBy[card.slot]+=actual;
  if(actual>0&&!quiet)this.event('heal',{u,value:actual})
 }
 repair(pct,c){this.heal(this.base[this.side],this.base[this.side].max*pct,false,c)}
 shield(u,pct,card=null){
  const old=u.shield;u.shield=Math.min(u.max*.8,u.shield+u.max*pct);
  if(card)this.helpBy[card.slot]+=u.shield-old;
  this.event('bubble',{u})
 }
 weaken(u,pct,dur){
  if(u.weak<=this.time)u.weakPct=0;
  u.weak=Math.max(u.weak,this.time+dur);u.weakPct=Math.max(u.weakPct,pct)
 }
 dot(u,power,t,card){
  if(u.poison<=this.time)u.poisonPower=0;
  u.poison=Math.max(u.poison,this.time+t);
  if(power>=u.poisonPower){u.poisonPower=power;u.dotOwner=card}
 }
 stop(u,dur,freeze=false){
  if(u.hp<=0||u.base)return;
  const k=freeze?'freeze':'stun';u[k]=Math.max(u[k],this.time+dur*(u.elite?.42:1));
  u.locked=null;u.wind=0;
 }
 knock(u,x){
  if(u.hp<=0||u.base||u.cart||u.elite)return;
  u.x=clamp(u.x-x*u.dir,BASE[0]+14,BASE[1]-14);u.launch=.26;
 }
 kill(u,source,force=false){
  u.hp=0;
  if(u.base)return;
  if(u===this.channel?.owner)this.cancelChannel(false);
  if(u.fr){this.losses++;if(u.card){this.heroFalls++;u.card.dead=this.trial?4:10;u.card.u=null}}
  else{
   this.kills++;this.volley=Math.min(100,this.volley+1.45);this.addMoney((this.cond===6?1.78:.78)+(u.elite?25:0));
   if(this.relic===5&&this.kills%10===0)for(const c of this.cards)c.cd=Math.max(0,c.cd-2);
  }
  this.event('fall',{u,force,source});
 }
 hurt(u,raw,source=null,kind='hit',crit=false){
  if(!u||u.hp<=0||this.over)return 0;
  const fr=this.side===u.side,c=source?.card??source?.summoner??(source?.h?source:null);
  let n=raw;
  if(fr){
   if(u.base)n*=1-(this.bonuses.fort||0);
   else n*=(1-(this.bonuses.armor||0))*(this.has('armor')?.65:1);
  }else{
   n*=1+(this.has('power')?.30:0)+(this.bonuses.power||0);
   if(c&&!source?.summoner&&this.relic===3)n*=1.18;
   if(u.weak>this.time)n*=1+u.weakPct;
   if((u.base||u.elite)&&this.relic===7)n*=1.4;
   if(u.base){
    n*=1+(this.bonuses.siege||0);
    if(this.boss?.boss&&this.boss.hp>0)n*=.4;
   }
   if(crit)n*=2;
  }
  if(u.base&&u.side===1){
   if(kind==='ram'){this.ramHits++;this.breached=this.time+5;}
   else if(source?.kind&&!['siege','ultimate'].includes(kind))n*=this.breached>this.time?1.25:.75;
  }
  if(u.kind==='guard'&&(kind==='arrow'||kind==='tower'))n*=.62;
  if(u.shield>0){const a=Math.min(n,u.shield);u.shield-=a;n-=a}
  n=Math.min(u.hp,Math.max(0,n));u.hp-=n;u.hitAt=this.time;
  if(!fr){this.damage+=n;if(c)this.damageBy[c.slot]+=n}
  if(u.base&&kind==='ram')this.siegeDamage+=n;
  this.event('hit',{u,source,amount:n,kind,crit});
  if(u.hp<=0)this.kill(u,source,['ultimate','meteor','bolt','charge','slash'].includes(kind));
  return n;
 }
 area(x,l,r,at,power,source,kind){
  const victims=this.group(at,l).filter(u=>Math.abs(u.x-x)<r);
  for(const v of victims)this.hurt(v,power,source,kind);
  this.event('blast',{x,y:Y[l],r,kind,color:source?.h?.color||source?.hero?.color});
 }


 cast(slot){
  const c=this.cards[slot];
  if(!this.active()||!c||c.dead>0||c.cd>0||this.gcd>0||!c.u||c.u.hp<=0)return false;
  const lane=this.lane;
  c.uses++;this.skillCount++;c.cd=c.length;c.u.castAt=this.time;this.gcd=.32;
  if(c.h.rank===2){
   this.ults++;this.lastUlt=this.time;
   // Every gameplay clock stops from this point until the explicit impact callback.
   this.pending={slot,lane,c};
   if(this.cinematic)this.cinematic(c);else this.resolveCast();
  }else this.effect(c,lane);
  return true;
 }
 resolveCast(){
  if(!this.pending||this.over)return false;
  const {c,lane}=this.pending;this.pending=null;
  this.effect(c,lane);
  return true;
 }
 effect(c,l){
  const h=c.h,f=c.strength,m=c.awake,foe=this.foe,me=this.side,gate=this.base[foe],en=this.enemies(),on=this.enemies(l),mates=this.friends(),raw=this.kills;
  const lane=()=>this.enemies(l);
  const hurt=(v,n,k='skill')=>this.hurt(v,n*f,c,k);
  const all=(n,k='ultimate')=>{for(const v of en)hurt(v,n,k)};
  const siege=n=>{if(!me)hurt(gate,n,'siege');else for(const u of en)if(u.cart||u.elite)hurt(u,n*1.15,'siege')};
  const call=(kind,n)=>this.line(kind,n,me,l,BASE[me]+(me?-100:100),{mod:1.15*f,summoner:c});
  const fire=(v,n,k='magic')=>{
   if(!v||v.hp<=0)return;
   this.event('shot',{u:c.u,v,kind:k,color:h.color,t:.18});
   this.after(.18,()=>{if(v.side===foe)hurt(v,n,'bolt')})
  };
  const ax=(v,n,r=98)=>this.area(v.x,v.lane,r,foe,n*f,c,'meteor');
  const chain=list=>this.event('chain',{from:c.u,list,color:h.color});
  const first=(num)=>this.front([...en]).slice(0,num);
  this.event('skill',{c,lane:l,targets:on,all:en});
  switch(h.id){
   case 0:
    all(362);for(const u of en){this.knock(u,136);this.stop(u,1.35)}siege(340+115*m);break;
   case 1:
    all(295);for(const u of en)this.dot(u,60*f,6+2*m,c);siege(168);break;
   case 2:{
    all(280);const surviving=en.filter(u=>u.hp>0&&!u.cart&&!u.elite).sort((a,b)=>b.max-a.max).slice(0,6+2*m);
    for(const u of surviving){
     u.fr=true;u.side=me;u.dir=1-me*2;u.hp=u.max;u.hitAt=-2;u.locked=null;u.wind=0;u.stun=0;u.poison=0;u.cold=0;u.slow=0;u.weak=0;u.freeze=0;
     this.event('revive',{u,color:h.color});
    }
    for(const u of this.units)if(u.locked?.side===u.side){u.locked=null;u.wind=0}
    siege(218);break;
   }
   case 3:
    for(const v of en){v.shield=0;hurt(v,326,'ultimate');if(v.hp>0&&!v.elite&&v.hp<v.max*(.35+.08*m))hurt(v,v.max*2,'slash')}
    siege(270);break;
   case 4:
    all(279);
    for(let n=0;n<12+4*m;n++)this.after(.075*n,()=>{
     const vs=this.enemies().sort((a,b)=>Number(b.elite)-Number(a.elite)||b.hp-a.hp);
     if(vs.length)fire(vs[0],73,'sword');else if(!me)hurt(gate,21,'siege');
    });break;
   case 5:
    all(256);for(const v of en)this.stop(v,3,true);
    for(const u of mates)this.heal(u,(.28+.08*m)*u.max,false,c);siege(131);break;
   case 6:{
    const list=first(10+3*m);chain(list);for(const u of list){hurt(u,153,'bolt');this.stop(u,1.8)}break;
   }
   case 7:
    for(const u of mates){this.heal(u,u.max*.24,false,c);this.shield(u,.18+.07*m,c)}break;
   case 8:
    this.setBuff('armor',9+2*m);this.repair(.08,c);for(const u of mates)this.event('bubble',{u});break;
   case 9:
    for(const u of on){hurt(u,120);this.knock(u,130);this.stop(u,1)}
    this.setBuff('power',10+2*m);break;
   case 10:
    for(const u of on){hurt(u,75);this.stop(u,4+m);this.dot(u,38*f,7,c)}break;
   case 11:
    for(let i=0;i<3;i++)for(const u of this.front(this.enemies(i)).slice(0,3+m)){hurt(u,162,'slash');this.weaken(u,.35,8)}
    break;
   case 12:
    for(const a of this.cards)if(a.dead>0)this.heroIn(a);
    for(const u of mates)this.heal(u,u.max*.18,false,c);call('guard',3+2*m);break;
   case 13:
    this.setBuff('haste',9);
    for(const a of this.cards)if(a!==c)a.cd=Math.max(0,a.cd-3-m);break;
   case 14:
    for(const u of on){hurt(u,152);this.dot(u,29*f,5,c)}siege(363+110*m);break;
   case 15:
    for(let i=0;i<3+m;i++)this.after(.16+i*.22,()=>{for(const u of lane())hurt(u,u.range>160?79:48,'arrow')});break;
   case 16:
    for(const u of this.friends(l))this.shield(u,.45+.10*m,c);
    for(const u of this.front(on).slice(0,4)){this.stop(u,2);hurt(u,65)}break;
   case 17:
    for(const u of [...en].sort((a,b)=>b.hp-a.hp).slice(0,5+2*m))this.after(.3,()=>ax(u,67,80));break;
   case 18:call('guard',5);this.repair(.04+.04*m,c);break;
   case 19:
    call('ride',3+m);for(const u of this.front(on).slice(0,5)){this.knock(u,100);this.stop(u,1.6);hurt(u,66,'charge')}break;
   case 20:{
    const list=[...en].sort((a,b)=>(b.cart*3+(b.kind==='guard'))-(a.cart*3+(a.kind==='guard'))||b.hp-a.hp).slice(0,3+m);
    for(const v of list){this.weaken(v,.4,7);fire(v,180,'stone')}if(!list.length)siege(181);break;
   }
   case 21:{
    const list=this.front([...en]).reverse().slice(0,6+2*m);chain(list);
    for(const u of list)hurt(u,u.range>160?220:110,'slash');break;
   }
   case 22:
    for(const u of on){this.dot(u,31*f,8+2*m,c);u.slow=this.time+8;this.weaken(u,.25,8+2*m)}break;
   case 23:
    for(const u of on){this.knock(u,120);hurt(u,88,'charge')}
    this.addMoney(Math.min(24,on.length*2)+9*m);break;
   case 24:
    for(const u of first(12+4*m)){this.stop(u,3.5);this.event('bubble',{u})}
    for(const u of mates.sort((a,b)=>a.hp/a.max-b.hp/b.max).slice(0,5))this.heal(u,u.max*.45,false,c);break;
   case 25:
    call('bow',4+2*m);for(const u of on)u.slow=this.time+6;break;
   case 26:this.regenCard=c;this.setBuff('regen',7+2*m);break;
   case 27:
    for(let i=0;i<8+3*m;i++)this.after(.09*i,()=>{const vs=lane();if(vs.length)fire(vs[i%vs.length],67,'arrow');else if(!me)hurt(gate,25,'siege')});
    if(me)this.repair(.06,c);else siege(138);break;
   case 28:
    for(const v of on){hurt(v,v.slow>this.time?248:124);this.stop(v,4+m,true)}break;
   case 29:
    this.heal(c.u,c.u.max,false,c);this.addMoney(30);
    for(const v of this.front(this.enemies(1)).slice(0,7))hurt(v,129+60*m,'slash');break;
  }
  if(h.rank===2)this.event('ultimate',{c,kills:this.kills-raw,count:en.length});
 }
 findTarget(u){
  // The ram has a dedicated track. It always strikes the gate when in reach,
  // but stops to clear blockers when the way to the wall is contested.
  if(u.cart&&BASE[1]-u.x<=91)return this.base[1];
  let near=Infinity,v=null;
  // Each lane has three staggered files. Prefer the nearest enemy, even if in another file.
  for(const a of this.units){
   if(a.hp<=0||a.side===u.side||a.lane!==u.lane)continue;
   if((a.x-BASE[a.side])*a.dir< -10)continue;
   const dx=(a.x-u.x)*u.dir;
   if(u.cart&&dx>68)continue;
   if(dx<-72)continue;
   const rating=Math.abs(dx)+Math.abs(a.row-u.row)*12;
   if(rating<near){near=rating;v=a}
  }
  if(!v&&u.side===0)return this.base[1];
  if(!v&&u.side===1&&this.side===0)return this.base[0];
  return v;
 }
 melee(u,v){
  const isBase=!!v.base;
  if(!isBase&&(v.hp<=0||u.side===v.side||v.lane!==u.lane||Math.abs(v.x-u.x)>u.range+43))return;
  const charge=u.charge&&u.travel>87;
  const power=u.atk*(u.cart&&isBase?11*(u.fr&&this.bonuses.siege?2:1):1)*(charge?2.2:1)*(u.fr&&u.kind==='ride'?1+(this.bonuses.rider||0):1);
  const crit=u.fr&&this.rng()<.075+(this.bonuses.crit||0);
  this.hurt(v,power,u,u.cart?'ram':charge?'charge':u.elite?'heavy':'hit',crit);
  if(charge&&!isBase){u.charge=false;this.knock(v,43);this.stop(v,.65)}
  if(u.elite||u.hero?.job==='锤')for(const p of this.units){
   if(p!==v&&p.hp>0&&p.side!==u.side&&p.lane===u.lane&&Math.abs(p.x-v.x)<67)this.hurt(p,power*.44,u,'cleave')
  }
 }
 shoot(u,v,second=false){
  const mage=u.kind==='magus'||u.hero?.job==='术',magic=mage||u.hero?.job==='辅';
  const kind=magic?'magic':'arrow',t=Math.min(.52,Math.abs(v.x-u.x)/735+.06),pos={x:v.x,lane:v.lane};
  this.event('shot',{u,v,t,color:u.hero?.color,kind});
  this.after(t,()=>{
   if(v.side===u.side)return;
   if(mage&&!v.base){
    this.area(v.hp>0?v.x:pos.x,pos.lane,54,v.side,u.atk*.73,u,'orb');
    if(v.hp>0)this.hurt(v,u.atk*.31,u,'orb');
   }else this.hurt(v,u.atk,u,kind,u.fr&&this.rng()<.07+(this.bonuses.crit||0));
  });
  if(!second&&u.kind==='bow'&&u.fr&&this.bonuses.double)this.after(.104,()=>{if(v.hp>0)this.shoot(u,v,true)});
 }
 move(u,dt,haste,target){
  u.walking=false;const d=u.dir;
  let reach=u.range+(target?.elite||target?.cart?17:0)+(u.row+1)*5;
  if(u.cart)reach=target?.base?84:56;
  let dest=target?target.x-d*reach:702;
  if(this.side===1&&u.side===1&&!target?.engine)dest=Math.max(698+(u.range>160?Math.max(112,u.range*.69):0),dest);
  let advance=(dest-u.x)*d;
  if(u.cart&&target?.base&&u.x<BASE[1]-91){
   // Escorting soldiers in front of the ram accelerate it by 25%.
   for(const other of this.units)if(other.hp>0&&other.side===u.side&&other.lane===u.lane&&other.x>u.x+25&&other.x<u.x+327){haste*=1.25;break}
  }
  // Do not let equal-speed troops stack on top of one another. A charging horse
  // and the siege engine can pass through their friendly infantry.
  if(advance>0){
   for(const a of this.units){
    if(a===u||a.side!==u.side||a.hp<=0||a.lane!==u.lane||Math.abs(a.row-u.row)>.47||a.cart!==u.cart)continue;
    const dx=(a.x-u.x)*d;
    if(dx<0||(dx===0&&u.id<a.id))continue;
    if(u.cart&&a.engine)continue;
    if(a.range>160&&u.range<160||u.kind==='ride'&&a.kind!=='ride'||u.hero&&!a.hero)continue;
    const sep=u.cart?104:(a.hero||u.hero?41:32);
    if(dx<sep+10&&u.range>160)advance=Math.min(advance,dx-sep);
    else if(dx<sep+10&&u.range<=160&&advance>49)advance=Math.min(advance,dx-sep);
   }
  }
  const n=Math.max(0,Math.min(advance,u.speed*dt*haste*(u.slow>this.time?.5:1)));
  if(n>.002){u.x+=n*d;u.travel+=n;u.walk+=n;u.walking=true}
  // Keep defenders from sticking behind the attacking army after a charge.
  if(!u.side&&u.x>BASE[1]-25)u.x=BASE[1]-25;
  if(u.side&&u.x<BASE[0]+25)u.x=BASE[0]+25;
 }
 formRanks(force=false){
  // A column queues behind its front fighter. Archers let charging infantry
  // pass and the cart has room to roll up to a fortified target.
  const list=Array.from({length:18},()=>[]);
  for(const v of this.units)if(v.hp>0&&!v.cart){
   list[(v.side*3+v.lane)*3+v.row+1].push(v);
  }
  for(const row of list){
   if(row.length<2)continue;
   row.sort((a,b)=>(b.x-a.x)*a.dir||a.id-b.id);
   let lead=null;
   for(const u of row){
    if(lead){
     const gap=(lead.x-u.x)*u.dir;
     let wanted=(lead.size+u.size)*(lead.cart||u.cart?21:16);
     const overtaking=(u.kind==='ride'&&u.charge&&lead.walking||lead.range>160&&u.range<=160||u.hero&&lead.walking&&!lead.hero||u.cart&&lead.range>160);
     if(overtaking)wanted=0;
     if(gap<wanted&&u.launch<=0){
      const shift=Math.min(force?160:7,wanted-gap);
      u.x-=shift*u.dir;
      if(shift>.2)u.walking=false;
     }
    }
    lead=u;
   }
  }
 }
 advanceEngine(u,dt){
  // The sling winds up in full view. Stun, frost or destruction can stop
  // a rock before release. A rock already in the air follows a fixed arc.
  u.walking=false;
  if(u.x<BASE[1]-u.range){
   const d=u.speed*dt*(u.slow>this.time?.5:1);
   u.x+=d;u.walk+=d;u.travel+=d;u.walking=true;return
  }
  u.cold-=dt*(u.slow>this.time?.6:1);
  if(u.wind>0){
   u.wind-=dt;
   if(u.wind<=0){
    const v=this.base[1];this.event('shot',{u,v,kind:'lob',t:.93});
    this.after(.93,()=>{
     if(v.hp<=0)return;
     this.engineHits++;this.hurt(v,u.atk,u,'siege');
     this.event('blast',{x:BASE[1],y:Y[u.lane],r:88,kind:'fire'});
    });
   }
  }else if(u.cold<=0){
   u.cold=u.period;u.wind=.46;u.attackAt=this.time;
  }
 }
 advanceUnit(u,dt){
  u.age+=dt;u.launch=Math.max(0,u.launch-dt);
  if((u.x-BASE[u.side])*u.dir< -10){
   u.x+=dt*u.speed*u.dir;u.walking=true;u.walk+=dt*u.speed;return
  }
  if(u.stun>this.time||u.freeze>this.time||u.launch>0||this.channel?.owner===u){u.walking=false;return}
  if(u.engine)return this.advanceEngine(u,dt);
  const haste=u.fr?(1+(this.bonuses.haste||0)+(this.has('haste')?.32:0)):1;
  u.cold-=dt*haste*(u.slow>this.time?.60:1);
  if(u.wind>0){
   u.walking=false;u.wind-=dt*haste;
   if(u.wind<=0){
    const v=u.locked;u.locked=null;
    if(v&&v.hp>0&&v.side!==u.side){
     if(u.range>160)this.shoot(u,v);else this.melee(u,v)
    }
   }
   return;
  }
  const v=this.findTarget(u);
  const dist=v?Math.abs(v.x-u.x):Infinity;
  const radius=u.range+(v?.elite||v?.cart?17:0)+12;
  if(dist<=radius||u.cart&&v?.base&&dist<=91){
   u.walking=false;
   if(u.cold<=0){
    u.wind=(u.cart?.35:u.elite?.30:u.range>160?.18:.155);
    u.locked=v;u.cold=u.period*(.94+.12*this.rng());u.attackAt=this.time;
    if(u.range<160)this.event('swing',{u,v});
   }
  }else this.move(u,dt,haste,v);
 }
 tower(i){
  const fr=i===this.side,base=this.base[i],extra=fr&&this.bonuses.tower;
  const range=(i?394:330)+(extra?160:0);
  const candidates=this.group(1-i).filter(u=>Math.abs(u.x-base.x)<range).sort((a,b)=>Math.abs(a.x-base.x)-Math.abs(b.x-base.x));
  if(candidates.length){
   const n=(extra?3:1)+(i?1:0),strength=fr?(1+this.tech[1]*.12+(this.aid.tower||0)):this.mult;
   for(let j=0;j<n;j++){
    const v=candidates[j%candidates.length];
    this.event('shot',{u:base,v,t:.35,kind:'tower'});
    this.after(.35,()=>{if(v.side!==i)this.hurt(v,(i?32:25)*strength,base,'tower')});
   }
  }
  this.ward[i]=this.time+(candidates.length?(i?1.34:1.7):.32);
 }
 // Pinpoint artillery is independent of hero cooldowns and recruitment.
 bestAim(lane){
  const v=this.enemies(lane).filter(u=>(u.x-BASE[u.side])*u.dir>=-8);
  let target={lane:lane??this.lane,x:this.side?618:BASE[1],score:this.side?0:3};
  for(const u of v){
   if(u.elite&&u===this.channel?.owner)return {lane:u.lane,x:u.x,score:1000};
   let p=0;
   for(const a of v)if(a.lane===u.lane&&Math.abs(a.x-u.x)<=130)p+=a.elite?12:a.engine?10:a.cart?4:1;
   if(!this.side&&u.x>=BASE[1]-132)p+=3;
   if(p>target.score)target={x:u.x,lane:u.lane,score:p};
  }
  return target;
 }
 fireVolley(x,lane){
  if(!this.active()||this.volley<100||!Number.isFinite(x)||!Y[lane])return false;
  x=clamp(x,...BASE);
  this.volleys++;this.volley=0;this.lastVolley=this.time;
  const def=!!this.side,r=def?153:134,delay=def?.38:.56;
  this.event('volley',{x,lane,def,r,delay});
  this.after(delay,()=>{
   const units=this.enemies(lane).filter(v=>Math.abs(v.x-x)<=r);
   const power=(def?135:179)*(1+this.tech[1]*.082+this.tech[0]*.043)*(1+(this.aid.gun||0));
   if(this.channel&&units.includes(this.channel.owner))this.cancelChannel(true);
   for(const v of units){
    this.volleyDamage+=this.hurt(v,power*(v.cart||v.elite?2.1:1),null,def?'frost':'meteor');
    if(def)this.stop(v,2.6,true);else this.knock(v,42);
   }
   if(!def&&BASE[1]-x<=r)this.volleyDamage+=this.hurt(this.base[1],power*1.33,null,'siege');
   this.event('blast',{x,y:Y[lane],kind:def?'frost':'meteor',r,color:def?'#7cecff':'#ff8c26'});
  });
  return true;
 }
 cancelChannel(interrupt){
  const cast=this.channel;if(!cast)return;
  this.channel=null;
  this.telegraphs=this.telegraphs.filter(x=>x.owner!==cast.owner);
  if(interrupt){
   this.interrupts++;this.stop(cast.owner,3);
   this.event('disrupt',{u:cast.owner,skill:cast.skill});
  }
 }
 hazard(boss=false){
  const people=this.friends().filter(v=>(v.x-BASE[v.side])*v.dir>=-4);
  if(!people.length)return;
  const owner=boss?this.boss:null;
  const spell=owner?.boss?this.level.general:null;
  const id=spell?.id??-1;
  const count=[1,2,2,1,3][id]||1,delay=boss?2.55:1.9;
  const areas=[];
  for(let k=0;k<count;k++){
   let picked,max=-1;
   for(const u of people){
    if(areas.some(a=>a.lane===u.lane))continue;
    let n=0;for(const a of people)if(u.lane===a.lane&&Math.abs(u.x-a.x)<124)n++;
    if(n>max){max=n;picked=u}
   }
   if(!picked)break;
   const a={lane:picked.lane,x:picked.x,start:this.time,end:this.time+delay,r:[145,121,147,159,129][id]||119,
    owner,boss,style:id,color:spell?.color||'#ff6a23'};
   areas.push(a);this.telegraphs.push(a);
  }
  const cast={owner,skill:spell?.skill||'陨石重击',end:this.time+delay};
  if(owner){this.channel=cast;owner.wind=0;owner.locked=null}
  this.event('hazard',{...cast,areas});
  const scale=Math.sqrt(this.mult);
  this.after(delay,()=>{
   this.telegraphs=this.telegraphs.filter(a=>!areas.includes(a));
   if(owner){if(this.channel!==cast||owner.hp<=0)return;this.channel=null}
   for(const a of areas){
    const {x,lane:l,r,color}=a;
    const victims=()=>this.friends(l).filter(v=>Math.abs(v.x-x)<=r);
    const strike=(n,kind,action)=>{
     for(const v of victims()){
      const ward=v.shield>0;
      const lost=this.hurt(v,n*scale,owner,kind);
      if(action)action(v,lost,ward);
     }
     this.event('blast',{x,y:Y[l],r,kind,color});
    };
    switch(id){
     case 0:strike(144,'heavy',v=>this.stop(v,1.5));break;
     case 1:
      strike(84,'fire');this.terrain.push({...a,start:this.time,end:this.time+3});
      for(let j=1;j<=3;j++)this.after(j,()=>{for(const v of victims())this.hurt(v,32*scale,owner,'burn')});
      break;
     case 2:strike(77,'frost',(v,_,ward)=>{if(!ward)this.stop(v,2.5,true)});break;
     case 3:{
      let drain=0;strike(116,'drain',(_,lost)=>{drain+=lost});
      this.heal(owner,Math.min(owner.max*.14,drain*.65));
      this.line('magus',3,this.foe,l,clamp(owner.x-owner.dir*64,BASE[0]+44,BASE[1]-44),{mod:.85});break;
     }
     case 4:strike(97,'blade');this.after(.58,()=>strike(78,'blade'));break;
     default:strike(owner?125:90,'fire');
    }
   }
  });
 }
 periodic(){
  for(const u of this.units)if(u.hp>0){
   if(u.poison>=this.time)this.hurt(u,u.poisonPower,u.dotOwner,'burn');
   let heal=this.cond===8?.015:0;
   if(u.fr&&this.has('regen'))this.heal(u,.05*u.max,false,this.regenCard);
   if(u.fr)heal+=(this.bonuses.regen||0)+(this.relic===1?.01:0);
   if(heal)this.heal(u,u.max*heal,true);
  }
  if(this.relic===4&&this.nextHeal%10===0)this.repair(.04);
  this.nextHeal++;
 }
 stars(){
  if(!this.won)return 0;
  const b=this.base[this.side];
  return 1+Number(b.hp>=.60*b.max)+Number(this.side?this.losses<=65:this.time<=65);
 }
 end(won,reason){
  if(this.over)return;
  this.over=true;this.won=won;this.reason=reason;this.event('end',{won,reason});
 }
 checkEnd(){
  if(this.base[this.side].hp<=0)return this.end(false,this.side?'城门失守':'大营陷落');
  if(!this.side&&this.base[1].hp<=0)return this.end(true,'城门已破');
  if(this.endless)return;
  if(this.side&&this.spar&&this.boss?.hp<=0)return this.end(true,'击败首领');
  if(this.side&&this.wave===this.maxWave&&this.bossOut&&this.boss?.hp<=0&&!this.enemies().length)return this.end(true,'尽歼来敌');
  if(this.time>=this.maxTime){
   if(!this.side)return this.end(false,'未能及时破门');
   if(this.boss?.hp>0)return this.end(false,'敌将尚存');
   this.end(true,'守住城门');
  }
 }
 tick(){
  if(!this.active())return;
  const dt=step,t=this.time=++this.tickNo*step;
  this.volley=Math.min(100,this.volley+dt*(this.trial?9:3.5));
  if(this.terrain.length)this.terrain=this.terrain.filter(a=>a.end>=t);
  if(this.jobs.length){
   const list=this.jobs;this.jobs=[];
   for(const job of list){if(job.at<=t)job.act();else this.jobs.push(job)}
  }
  this.checkEnd();if(this.over)return;
  this.gcd=Math.max(0,this.gcd-dt);this.botWait-=dt;
  const charge=1+this.tech[4]*.04+this.bond[2]+(this.aid.charge||0)+(this.bonuses.charge||0);
  for(const c of this.cards){
   if(c.dead>0){c.dead=Math.max(0,c.dead-dt);if(!c.dead)this.heroIn(c)}
   c.cd=Math.max(0,c.cd-dt*charge*(this.trial?2:1));
  }
  this.supply=this.supply.map(x=>Math.max(0,x-dt));
  this.addMoney(dt*3.7*(1+.05*this.tech[3]+(this.aid.call||0)+(this.bonuses.supply||0))*(this.cond===6?.8:1));
  if(this.wave<this.maxWave&&t>=this.nextWave){this.nextWave+=this.interval;this.sendWave()}
  if(t>=this.nextAllies){this.nextAllies+=10.4;this.sendAllies()}
  if(t>=this.nextCart&&(!this.side||this.wave<this.maxWave||this.endless)){
   const l=(Math.round(t/14)+1)%3;
   this.spawn('cart',0,l,BASE[0],0);this.nextCart+=14;
  }
  if(t>=this.nextHeal)this.periodic();
  if(t>=this.nextHazard&&this.cond===5){this.nextHazard+=12;this.hazard(false)}
  if(this.boss?.hp>0&&t>=this.nextSmash){this.nextSmash=t+8.2;this.hazard(true)}
  if(this.bonuses.bolt&&t>=this.nextBolt){
   this.nextBolt=t+4;const u=this.enemies().sort((a,b)=>b.hp-a.hp)[0];
   if(u)this.area(u.x,u.lane,111,this.foe,187*(1+this.diff*.019),null,'bolt');
  }
  for(let i=0;i<2;i++)if(t>=this.ward[i])this.tower(i);
  for(const u of this.units)if(u.hp>0)this.advanceUnit(u,dt);
  this.units=this.units.filter(u=>u.hp>0);this.formRanks();
  this.checkEnd();if(this.over)return;
  if(t>=this.nextChoice&&!this.trial){this.nextChoice=this.endless?t+17:this.chosen.length===0?30:Infinity;this.askChoice();return}
  if(this.auto)this.commandBot();
 }
}
Object.assign(G,{Battle,random,step,BASE,Y,SLOTS,clamp});
})(globalThis.YQ);
