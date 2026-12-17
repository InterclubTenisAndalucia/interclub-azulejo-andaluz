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
 await page.route('https://**/*',route=>route.abort());
 await page.route('https://qa.invalid/photo/*',async route=>{
 const id=Number(route.request().url().split('/').pop());const [w,h]=[[180,260],[320,180],[240,240]][id%3];
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><rect width="100%" height="100%" fill="#d0dfce"/><rect x="2" y="2" width="'+(w-4)+'" height="'+(h-4)+'" fill="none" stroke="#075b38" stroke-width="4"/><circle cx="'+w/2+'" cy="'+h*.29+'" r="'+Math.min(w,h)*.15+'" fill="#577c69"/><ellipse cx="'+w/2+'" cy="'+h*.75+'" rx="'+w*.33+'" ry="'+h*.25+'" fill="#164b36"/></svg>';
 await route.fulfill({contentType:'image/svg+xml',body:svg});
 });
 await page.evaluate(()=>{const p=Array.from({length:14},(_,id)=>({id,photo:'https://qa.invalid/photo/'+id,n:'Tenista '+(id+1),club:'Club '+(id%7+1),v:[10,7,6,3,3,2][id]||5,owner:id<6?'yo':'',delta:0,clause:15,elo:1500}));localStorage.setItem('fantasyPruebaV6',JSON.stringify({league:'Liga de prueba',team:'Raqueta del Sur',code:'QA2026',cash:19,p,ids:[0,1,2,3,4,5],cap:0,vice:1,bids:{},log:['Plantilla de prueba'],round:0,points:0,rivalPoints:0,cards:{intocable:false,set:false,gigante:false,conquista:false}}));});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.teamboard .athlete').first().waitFor({timeout:10000});
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('.teamboard .player-photo')).length===6&&Array.from(document.querySelectorAll('.teamboard .player-photo')).every(x=>x.complete&&x.naturalWidth>0),{},{timeout:10000});
 const photoIssues=await page.evaluate(()=>Array.from(document.querySelectorAll('.teamboard .player-card')).flatMap(card=>{const frame=card.querySelector('.card-photo'),img=card.querySelector('.player-photo'),meta=card.querySelector('.player-meta');if(!frame||!img||!meta)return ['missing photo or metadata'];const f=frame.getBoundingClientRect(),i=img.getBoundingClientRect(),m=meta.getBoundingClientRect(),style=getComputedStyle(img);return [i.left<f.left-1||i.right>f.right+1||i.top<f.top-1||i.bottom>f.bottom+1?'image outside frame':null,Math.min(m.right,f.right)-Math.max(m.left,f.left)>1&&Math.min(m.bottom,f.bottom)-Math.max(m.top,f.top)>1?'metadata overlaps photo':null,Math.abs(i.width-f.width)>1||Math.abs(i.height-f.height)>1?'photo box leaves gaps':null,style.objectFit!=='cover'?'image does not fill photo frame':null,getComputedStyle(frame).overflow!=='hidden'?'frame not clipped':null].filter(Boolean); }));
 await page.screenshot({path:'artifacts/'+width+'-alineacion.png',fullPage:true});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const axe=await page.evaluate(async()=>{const r=await axe.run();return r.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length}));});
 const screenIssues=[];
 await page.locator('.teamboard .athlete').first().click();
 await page.locator('#sheet[open] .profile-hero').waitFor();
 await page.screenshot({path:'artifacts/'+width+'-ficha.png'});
 await page.locator('#sheet .close').click();
 for(const [label,selector,file] of [['Mercado','.market-card-grid','mercado'],['Cláusulas','.rivalteam','clausulas'],['Bolsa','#stock-list','bolsa'],['Liga','.league-podium','liga'],['Actividad','.historyentry','actividad']]){
   await page.getByRole('button',{name:label,exact:true}).click();
   await page.locator(selector).first().waitFor();
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))screenIssues.push(label+' horizontal overflow');
   await page.screenshot({path:'artifacts/'+width+'-'+file+'.png',fullPage:true});
   if(label==='Mercado'){
      await page.locator('#marketsearch').fill('zzzz-no-match');
      if(await page.locator('#marketlist > :visible').count())screenIssues.push('Market search did not hide unmatched cards');
      await page.locator('#marketsearch').fill('');
      await page.locator('#marketsort').selectOption('desc');
      const prices=await page.locator('#marketlist > *').evaluateAll(rows=>rows.map(x=>Number(x.dataset.price)));
      if(prices.some((v,i)=>i>0&&v>prices[i-1]))screenIssues.push('Market sort failed');
   }
   if(label==='Bolsa'){
      await page.locator('#stock-sort').selectOption('value');
      await page.locator('.stock-row').first().click();
      await page.locator('#sheet[open]').waitFor();
      await page.locator('#sheet .close').click();
   }
 }
 await page.getByRole('button',{name:'Equipo',exact:true}).click();
 const arena=await page.evaluate(async()=>{const r=await fetch('assets/fantasy-court-v34.webp');const blob=await r.blob();const img=await createImageBitmap(blob);return {ok:r.ok,width:img.width,height:img.height,size:blob.size,css:getComputedStyle(document.querySelector('.teamboard .court.grid')).backgroundImage.includes('fantasy-court-v34.webp')}});
 if(!arena.ok||arena.width<600||arena.size>150000||!arena.css)screenIssues.push('Arena asset validation failed');
 const courtGap=await page.evaluate(()=>{const cards=[...document.querySelectorAll('.teamboard .court .player-card')].map(e=>e.getBoundingClientRect());return {horizontal:cards[1].left-cards[0].right,vertical:cards[2].top-cards[0].bottom}});
 if(courtGap.horizontal<30||courtGap.vertical<20)screenIssues.push('Court sightline obstructed');
 await page.screenshot({path:'artifacts/'+width+'-arena34.png',fullPage:true});
 await page.locator('#theme-toggle').click();
 if(await page.locator('html').getAttribute('data-fantasy-theme')!=='night')screenIssues.push('Night mode failed');
 await page.screenshot({path:'artifacts/'+width+'-night34.png',fullPage:true});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.teamboard .athlete').first().waitFor();
 if(await page.locator('html').getAttribute('data-fantasy-theme')!=='night')screenIssues.push('Night mode persistence failed');
 await page.locator('#theme-toggle').click();
 report.push({width,overflow,errors,photoIssues,screenIssues,arena,accessibility:axe});
 await page.close();
}
await browser.close();
await fs.writeFile('artifacts/report.json',JSON.stringify(report,null,2));
if(report.some(x=>x.overflow||x.errors.length||x.photoIssues.length||x.screenIssues.length))process.exitCode=1;
