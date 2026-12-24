import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {join} from 'node:path';
const require = createRequire(import.meta.url);
export function use(name){
  try{return require(name)}catch{
    return require(join(homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules',name));
  }
}
import {existsSync} from 'node:fs';
export async function browser({studio=false}={}){
  const chromium=use('playwright').chromium;
  const executablePath=[process.env.CHROME_BIN,join(homedir(),'Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell'),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
  return chromium.launch({headless:true,executablePath,args:studio?['--enable-unsafe-swiftshader','--allow-file-access-from-files']:[]});
}
