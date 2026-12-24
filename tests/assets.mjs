// Inspect every animation cell and verify that the single file contains the
// shipped resources byte for byte, including all three embedded font notices.
import {readFileSync,readdirSync} from 'node:fs';
import {use} from '../tools/deps.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import '../src/content.js';
const sharp=use('sharp');
const names=dir=>readdirSync('assets/'+dir).filter(k=>!k.startsWith('.')).sort();
const n=(x,f)=>Array.from({length:x},(_,i)=>f(i));
const expectFiles=(name,files,ext)=>assert.deepEqual(names(name),files.map(k=>k+'.'+ext).sort(),name);
const art=['atlas','royals','dawn','forts','wordmark','items','maple','night','meadow','snow','heaven',...n(4,i=>'cast'+i),...n(4,i=>'region'+(i+1)),...n(6,i=>'god'+i)];
const units=['engine0',...n(30,i=>'h'+i),...n(6,i=>'spirit'+i),...['bow','cart','pike','magus','ride','guard','chief',...n(5,i=>'lord'+i)].flatMap(k=>[k+0,k+1])];
expectFiles('art',art,'webp');expectFiles('units',units,'webp');
expectFiles('sound',['siege','heaven','spirits','cues'],'mp3');
expectFiles('fonts',['wild','brush','song'],'woff2');
let cells=0;
const unique=(label,items)=>assert.equal(new Set(items).size,items.length,label);
const digest=p=>createHash('sha256').update(p).digest('hex');
unique('30 hero sheets',n(30,i=>digest(readFileSync('assets/units/h'+i+'.webp'))));
unique('six animated spirits',n(6,i=>digest(readFileSync('assets/units/spirit'+i+'.webp'))));
unique('art',art.map(k=>digest(readFileSync('assets/art/'+k+'.webp'))));
for(const h of YQ.heroes)assert.ok(art.includes(h.icon));
for(const key of art){
 const p=sharp('assets/art/'+key+'.webp'),m=await p.metadata();
 assert.equal(m.format,'webp');
 assert.ok(m.width>=1400&&m.height>=720,key);
 if(/^cast|^royals/.test(key))assert.equal(m.width/3,m.height/2);
 if(['items','forts','wordmark'].includes(key))assert.ok(m.hasAlpha,key);
 await p.resize({width:60}).raw().toBuffer()
}
for(const key of units){
 const spirit=key.startsWith('spirit'),[cols,rows]=spirit?[4,6]:[6,5];
 const p=sharp('assets/units/'+key+'.webp'),info=await p.metadata();
 assert.ok(info.hasAlpha&&info.width%cols===0&&info.height%rows===0,key);
 const W=info.width/cols,H=info.height/rows;
 assert.equal(W/H,spirit?16/9:1,key);
 const alpha=await p.extractChannel('alpha').raw().toBuffer();
 for(let i=0;i<cols*rows;i++){
  const start=(Math.floor(i/cols)*H*info.width)+(i%cols)*W;
  let opaque=0;
  for(let y=0;y<H;y+=3)for(let x=0;x<W;x+=3){
   if(alpha[start+y*info.width+x]>42)opaque++
  }
  assert.ok(opaque>W*H*.003/9&&opaque<W*H*.94/9,key+' blank/solid cell '+i);
  cells++
 }
}
const html=readFileSync(process.env.GAME||'dist/云阙战歌-迷你军团攻城大战.html','utf8');
const prefix='globalThis.YQ_FILES=',start=html.indexOf(prefix)+prefix.length;
const files=JSON.parse(html.slice(start,html.indexOf(';</script>',start)));
let count=0;
for(const d of ['units','art','fonts','sound'])for(const file of names(d)){
 const key=d+'/'+file.slice(0,file.lastIndexOf('.'));
 const x=files[key];assert.ok(x?.startsWith('data:'),key);
 const buf=Buffer.from(x.substring(x.indexOf(',')+1),'base64');
 assert.equal(digest(buf),digest(readFileSync('assets/'+d+'/'+file)),key);
 if(d==='fonts')assert.equal(buf.subarray(0,4).toString(),'wOF2');
 if(d==='sound')assert.ok(buf.length>300000);
 count++;
}
assert.equal(count,Object.keys(files).length);
for(const k of ['mashanzheng','notoserifsc','zhimangxing']){
 assert.ok(html.includes(readFileSync('licenses/'+k+'.txt','utf8')),k)
}
assert.ok(!/<script[^>]*\ssrc=|<link[^>]+href=["']https?:/i.test(html));
console.log('✓ '+art.length+' 幅美术图集，'+units.length+' 组角色和器械动画，'+cells+' 帧');
console.log('✓ '+count+' 项资源均已内嵌，文件内容一致，无外链脚本');

