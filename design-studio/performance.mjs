import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import path from 'node:path';

const require=createRequire(import.meta.url);
const cli=path.join(path.dirname(require.resolve('lighthouse/package.json')),'cli','index.js');
await fs.mkdir('artifacts',{recursive:true});
const url='http://127.0.0.1:8000/fantasy-prueba.html';
const summary=[];
for (const mode of ['mobile','desktop']){
 const output='artifacts/lighthouse-'+mode;
 const args=[cli,url,'--output=json','--output=html','--output-path='+output,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--quiet'];
 if(mode==='desktop')args.push('--preset=desktop');
 const code=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,args,{env:{...process.env,CHROME_PATH:chromium.executablePath()},stdio:'inherit'});child.on('error',reject);child.on('exit',resolve);});
 if(code!==0){summary.push({mode,error:'Lighthouse exited '+code});continue;}
 const r=JSON.parse(await fs.readFile(output+'.report.json','utf8'));
 const v=id=>r.audits[id]?.numericValue??null;
 summary.push({mode,scores:Object.fromEntries(Object.entries(r.categories).map(([k,x])=>[k,x.score===null?null:Math.round(x.score*100)])),LCP_ms:v('largest-contentful-paint'),CLS:v('cumulative-layout-shift'),TBT_ms:v('total-blocking-time'),FCP_ms:v('first-contentful-paint'),speedIndex_ms:v('speed-index'),transfer_bytes:v('total-byte-weight')});
}
await fs.writeFile('artifacts/performance-summary.json',JSON.stringify({note:'Lab measurements of local Fantasy welcome page, not field Core Web Vitals. Baseline only; no thresholds until measured.',results:summary},null,2));
console.log(JSON.stringify(summary,null,2));
if(summary.some(x=>x.error))process.exitCode=1;
