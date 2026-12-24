import {browser} from '../tools/deps.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
mkdirSync('work',{recursive:true});
const b=await browser();let [width,height]=process.env.SIZE?.split('x').map(Number)||[1440,810];
try{
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1});
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.warn(m.text().slice(0,240))});
 p.on('pageerror',e=>console.error(e));
 const url=process.env.GAME||'index.html';await p.goto(url.startsWith('http')?url:pathToFileURL(resolve(url)).href);
 await p.waitForFunction(()=>window.YQ?.app&&!YQ.app.lock&&document.getElementById('boot')===null,null,{timeout:6000});
 async function snap(id){
  await p.screenshot({path:'work/'+id+'.png'});console.log(id,await p.evaluate(()=>[YQ.app.screen,YQ.app.popup,YQ.app.b?.time.toFixed(1),Math.round(performance.now())]));
 }
 for(const step of process.argv.slice(2)){
  if(step.startsWith('#'))await snap(step.substring(1));
  else if(step.startsWith('@'))await p.waitForTimeout(Number(step.slice(1)));
  else if(step.startsWith('!'))await p.evaluate(step.slice(1));
  else if(step.startsWith('~'))console.log(await p.evaluate(step.slice(1)));
  else if(step.startsWith('+'))await p.keyboard.press(step.slice(1));
  else if(step.startsWith('%'))await p.evaluate((v)=>YQ.dispatch(v),step.slice(1));
  else await p.locator('button[data-do="'+step+'"]').first().click({timeout:3500})
 }
}finally{await b.close()}
