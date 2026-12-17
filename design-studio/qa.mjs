import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
await fs.mkdir('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true});
const report=[];
for(const width of [360,390,430,1440]){
 const page=await browser.newPage({viewport:{width,height:width>500?1000:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8000/fantasy-prueba.html',{waitUntil:'domcontentloaded'});
 await page.screenshot({path:'artifacts/'+width+'-inicio.png',fullPage:true});
 // Seed a synthetic roster in browser-only memory if the existing demo supports it.
 // Never write to the real database or submit registrations.
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const axe=await page.evaluate(async()=>{const r=await axe.run();return r.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length}));});
 report.push({width,overflow,errors,accessibility:axe});
 await page.close();
}
await browser.close();
await fs.writeFile('artifacts/report.json',JSON.stringify(report,null,2));
if(report.some(x=>x.overflow||x.errors.length))process.exitCode=1;
