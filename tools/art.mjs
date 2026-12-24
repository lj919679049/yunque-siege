// Optional re-encoding of matching replacement artwork. Runtime textures ship
// with the project. This tool never scans screenshots or unrelated PNG files.
import {existsSync,readdirSync,mkdirSync,renameSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {use} from './deps.mjs';
const arg=process.argv.slice(2);
const dir=resolve(arg.find(s=>!s.startsWith('--'))||'masters/art');
const atlas=resolve('assets/art');
const replace=arg.includes('--replace');
if(!existsSync(dir)){
 console.log('已附完整 WebP 图集。如需替换美术，请指定含同名 PNG 的文件夹。');
 process.exit(0)
}
const keys=readdirSync(atlas).filter(s=>s.endsWith('.webp')).map(s=>s.slice(0,-5));
const sources=keys.filter(key=>existsSync(join(dir,key+'.png')));
if(!sources.length){console.log('未找到同名 PNG，图集未变更。');process.exit(0)}
const sharp=use('sharp');
const destination=replace?atlas:resolve('work/preview-art');
const pending=[];
for(const key of sources){
 const src=join(dir,key+'.png');
 const [a,b]=await Promise.all([sharp(src).metadata(),sharp(join(atlas,key+'.webp')).metadata()]);
 if(a.format!=='png'||a.width!==b.width||a.height!==b.height||b.hasAlpha&&!a.hasAlpha)
  throw Error(key+'.png 需要与现有贴图的尺寸和透明通道相符，尺寸为 '+b.width+' × '+b.height);
 pending.push({src,key})
}
mkdirSync(destination,{recursive:true});
for(const {src,key} of pending){
 const f=join(destination,key+'.webp'),img=sharp(src);
 const out=await img.webp({quality:key==='dawn'?94:key.startsWith('god')?91:89,effort:5,smartSubsample:true}).toFile(f+'.tmp');
 renameSync(f+'.tmp',f);console.log(f,Math.round(out.size/1024)+' KiB')
}
