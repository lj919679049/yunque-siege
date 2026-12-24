// Exercise the shipping layouts on desktop and compact screens. All changes
// happen in temporary browser contexts and never touch a real player's save.
import {browser} from '../tools/deps.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const b=await browser(),errors=[];
try{
 const url=pathToFileURL(resolve(process.env.GAME||'dist/云阙战歌-迷你军团攻城大战.html')).href;
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
 p.on('pageerror',e=>errors.push(e.message.slice(0,230)));
 await p.goto(url);await p.waitForFunction(()=>window.YQ?.app&&!YQ.app.lock&&!document.getElementById('boot'));
 await p.addStyleTag({content:'*,*:before,*:after{animation:none!important;transition:none!important}'});
 for(const [width,height] of [[1366,768],[844,390],[390,844]]){
  await p.setViewportSize({width,height});await p.waitForFunction(()=>YQ.app.vpW===innerWidth&&YQ.app.vpH===innerHeight);
  const result=await p.evaluate(()=>{
   const G=YQ,s=G.st,app=G.app,actions=G.dispatch,problems=[],labels=new Set();
   const bounds=el=>el.getBoundingClientRect();
   function diag(anno,info){
    if(problems.length<60)problems.push([anno,info]);
   }
   function check(label){
    labels.add(label);
    const panel=document.querySelector('.window'),root=panel||G.ui,screen=bounds(G.game);
    if(G.game.scrollTop||G.game.scrollLeft)diag(label,'Unexpected scroll');
    if(panel&&panel.scrollHeight>panel.clientHeight+7)diag(label,'height of dialog '+panel.scrollHeight+' / '+panel.clientHeight);
    for(const button of root.querySelectorAll('button')){
     const r=bounds(button);
     if(!r.width||!r.height||button.closest('.scrollArea'))continue;
     if(r.x<screen.x-2||r.y<screen.y-2||r.right>screen.right+2||r.bottom>screen.bottom+2)diag(label,'bounds '+button.dataset.do);
    }
    for(const node of root.querySelectorAll('.artist,.heroText p,.heroText .awake,.nameFade,.stageTeam,.routeCard,.starTier,.ability,.heroCaption,.reportHero,.stageGrid>section,.techTitle,.trialPanel,.relic,.mission,.starLore,.stageTip,.hptitle,.standardCard,.flagName,.stageFlag,.flagRule,.upgradeRow,.offer,.row,.squadLine,.legend,.squadPanel,.pauseHelp>div')){
     if(node.clientWidth>0&&node.scrollWidth-node.clientWidth>4)diag(label,'overflow '+node.className+' '+Math.round(node.scrollWidth-node.clientWidth));
    }
    const adjacent=(a,b)=>{
     const x=root.querySelector(a),y=root.querySelector(b);if(!x||!y)return;
     const r=bounds(x),z=bounds(y);
     if(app.rot?r.x<z.right-1:r.bottom>z.y+1)diag(label,'overlap '+a+' / '+b);
    };
    if(app.screen==='map'&&!panel){
     const left=bounds(root.querySelector('.headingSub')),right=bounds(root.querySelector('.flagLink'));
     if(app.rot?left.bottom>=right.y:left.right>=right.x)diag(label,'map heading overlaps standards')
    }
    if(app.screen==='heroes'&&!panel){
     adjacent('.heroText p','.awake');adjacent('.awake','.upgradeRow');adjacent('.upgradeRow','.heroText>.btn');
    }
   }
   G.go('home');check('home');
   for(const a of ['settings','help','currency:gold','currency:jade','currency:scroll']){actions(a);check(a);G.hidePopup()}
   for(const k of ['hall','rewards','recruit','trial']){G.go(k);check(k)}
   G.go('hall');actions('hallTab:1');check('relics');
   G.go('trial');actions('trialBoss:1');check('boss');
   G.go('rewards');for(const t of [0,1,2]){actions('recordTab:'+t);check('rewards'+t)}
   s.lv.fill(1);s.score.fill(3);s.record.fill(949);s.star.fill(1);s.gold=120000;s.jade=12000;s.scroll=180;
   G.go('map');s.settings.auto=true;
   actions('standards');check('standards');G.hidePopup();
   s.flags=G.flags.map(f=>f.id);s.flag=9;
   actions('standards');check('raised');G.hidePopup();
   s.flags=[];s.flag=-1;
   for(const c of G.chapters){
    actions('chapter:'+c.id);check('chapter'+c.id)
   }
   for(const l of G.levels)for(const side of [0,1]){
    G.stagePopup(l.id,side);check('stage'+l.label+'/'+side);G.hidePopup();
   }
   G.go('heroes');
   for(const h of G.heroes){
    app.page=Math.floor(h.id/12);actions('hero:'+h.id);check('hero'+h.id);actions('awake');check('awakening'+h.id);G.hidePopup()
   }
   for(let k=0;k<30;k+=3){
    s.offer=[k,k+1,k+2];G.go('recruit');check('offer'+k)
   }
   s.offer=null;Object.assign(s,G.fresh());G.go('home');
   return {frames:labels.size,problems}
  });
  console.log(width+'×'+height,result.frames+' views',result.problems.length+' findings',result.problems.slice(0,6));
  if(result.problems.length)errors.push(...result.problems.slice(0,2))
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
