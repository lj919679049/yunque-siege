import {browser,use} from './deps.mjs';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
fs.mkdirSync('work',{recursive:true});
const sharp=use('sharp');
const b=await browser({studio:true});
try{
 const page=await b.newPage();
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 page.on('pageerror',e=>console.error(e));
 await page.goto(pathToFileURL('tools/studio.html').href);
 await page.waitForFunction(()=>window.studio);
 const ids=await page.evaluate(()=>studio.ids),arg=process.argv[2];
 const create=async (...args)=>Buffer.from(await page.evaluate(a=>studio.paint(...a),args),'base64');
 if(arg==='preview'){
  const arr=process.argv[3]?.split(',')||['guard0','pike0','bow0','ride0','cart0','magus1','chief1','guard1','h0','h1','h2','h4','h9','h11','h17','h25'];
  fs.writeFileSync('work/models.png',await create(arr,216,[3],4,'#b5ab95'));
 }else if(arg==='motions'){
  const arr=process.argv[3]?.split(',')||['guard1','pike0','ride0','h0','h9','h13'];
  fs.writeFileSync('work/motions.png',await create(arr,176,[0,2,4,7,12,13,15,17,20,27],10,'#ccba99'));
 }else for(const id of arg&&arg!=='all'?arg.split(','):ids){
  const out='assets/units/'+id+'.webp';if(!arg&&fs.existsSync(out))continue;
  const png=await create([id],id.startsWith('h')||id.includes('engine')||id.includes('cart')||id.includes('chief')?186:162,Array.from({length:30},(_,i)=>i),6,null);
  const a=await sharp(png).webp({quality:88,alphaQuality:89,effort:4,smartSubsample:true}).toFile(out);
  console.log(id,Math.round(a.size/1024),'KB');
 }
}finally{await b.close()}
