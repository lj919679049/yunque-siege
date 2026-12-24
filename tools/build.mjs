import {readFileSync,writeFileSync,readdirSync,statSync,mkdirSync,copyFileSync} from 'node:fs';
import {extname,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const cwd=join(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(cwd);
const src=p=>readFileSync('src/'+p,'utf8');
const scripts=['content','campaign','battle','base','renderer','standards','cinema','pages','battleui','app'].map(k=>k+'.js');
const mime={'.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const assets={};const paths={};const webPaths={};
for(const category of ['art','units','sound','fonts']){
 for(const f of readdirSync('assets/'+category).sort())if(mime[extname(f)]){
  const p='assets/'+category+'/'+f,key=category+'/'+f.slice(0,-extname(f).length);
  paths[key]=webPaths[key]=p;
  assets[key]='data:'+mime[extname(f)]+';base64,'+readFileSync(p).toString('base64');
  if(category==='fonts'||['sound/spirits','sound/cues'].includes(key))paths[key]=assets[key];
 }
}
const licenses=['mashanzheng','zhimangxing','notoserifsc'].map(n=>readFileSync('licenses/'+n+'.txt','utf8')).join('\n\n');
function build(inline,web=false){
 const js=scripts.map(f=>inline||web?'<script>\n'+src(f).replaceAll('</script','<\\/script')+'\n</script>':'<script src="./src/'+f+'"></script>').join('\n');
 let html=src('index.html').replace('/*ASSET_MAP*/{}',()=>JSON.stringify(web?webPaths:inline?assets:paths)).replace('/*INLINE_STYLE*/',()=>src('style.css')).replace('<!--SCRIPTS-->',()=>js).replace('<!--FONT_LICENSES-->',()=>'<script type="text/plain" id="font-licenses">\n'+licenses+'\n</script>');
 if(web){
  const warm=['dawn','wordmark','items','royals'].map(k=>'<link rel="preload" href="'+webPaths['art/'+k]+'" as="image" type="image/webp">');
  const extras=[...warm,'<meta property="og:title" content="云阙战歌 · 迷你军团攻城大战">',
   '<meta property="og:description" content="神妖仙三族集结，任选攻守。30 位英雄，6 位上神，5 章三路攻防。">',
   '<meta property="og:image" content="https://lj919679049.github.io/yunque-siege/preview.jpg">'];
  html=html.replace('<title>',extras.join('\n ')+'\n <title>');
  for(const p of Object.values(webPaths)){
   mkdirSync(join('dist/pages',dirname(p)),{recursive:true});
   copyFileSync(p,join('dist/pages',p))
  }
  copyFileSync('screenshots/01-云阙战歌.jpg','dist/pages/preview.jpg');
  writeFileSync('dist/pages/.nojekyll','');
 }
 const f=web?'dist/pages/index.html':inline?'dist/云阙战歌-迷你军团攻城大战.html':'index.html';
 writeFileSync(f,html);console.log(f,(statSync(f).size/1048576).toFixed(2)+' MiB',createHash('sha256').update(html).digest('hex').slice(0,12));
}
mkdirSync('dist',{recursive:true});build(false);
if(!process.argv.includes('--dev'))build(true);
if(process.argv.includes('--web'))build(false,true);

