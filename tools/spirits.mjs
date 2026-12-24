import {browser,use} from './deps.mjs';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
const sharp=use('sharp');
const b=await browser({studio:true});
const [action='preview',list='0,1,2,3,4,5',size]=process.argv.slice(2),ids=list.split(',').map(Number);
fs.mkdirSync('work',{recursive:true});
try{
 const page=await b.newPage();
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.error(m.text().slice(0,220))});
 page.on('pageerror',e=>console.error(e));
 await page.goto(pathToFileURL('tools/spirits.html').href);
 await page.waitForFunction(()=>window.spirits);
 async function create(...args){
  for(let pass=0;pass<5;pass++){
   try{return Buffer.from(await page.evaluate(a=>spirits.paint(...a),args),'base64')}
   catch(e){
    if(pass>=4||!e.message.match(/context lost|Empty frame/i))throw e;
    console.warn('Recreating rendering context');await page.reload();await page.waitForFunction(()=>window.spirits);
   }
  }
 }
 if(action==='preview'){
  const frames=ids.length===1?[0,7,13,20]:[3,14];
  const buf=await create(ids,frames,2,Number(size)||576,'#071f2e');
  fs.writeFileSync('work/spirit'+ids.join('')+'.png',buf);
 }else for(const id of ids){
  let start=Date.now();
  const buf=await create([id],Array.from({length:24},(_,i)=>i),4,Number(size)||704);
  const out='assets/units/spirit'+id+'.webp';
  const a=await sharp(buf).webp({quality:88,alphaQuality:86,effort:5,smartSubsample:true}).toFile(out);
  console.log(id,Math.round(a.size/1024),'KB',Math.round((Date.now()-start)/1000)+'s');
 }
}finally{await b.close()}
