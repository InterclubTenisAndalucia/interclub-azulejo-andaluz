const { chromium } = require('playwright');
const { readFileSync, mkdirSync, writeFileSync }=require('node:fs');
const { spawn }=require('node:child_process');
const assert=require('node:assert/strict');
const out='artifacts/fantasy';
mkdirSync(out,{recursive:true});
const server=spawn('python3',['-m','http.server','4173','--bind','127.0.0.1'],{stdio:'ignore'});
const url='http://127.0.0.1:4173/fantasy-signature.html';
const clubs=Array.from({length:18},(_,i)=>({id:'club-'+i,name:i%5===0?'Jerez '+i:'Club '+i,crest_url:null}));
const players=Array.from({length:180},(_,i)=>({id:'player-'+i,name:'Tenista '+String(i).padStart(3,'0'),club_id:'club-'+i%18,photo_url:null}));
const mock='export function createClient(){return {from(name){const result={data:name==="clubs"?'+JSON.stringify(clubs)+':'+JSON.stringify(players)+',error:null};return {select(){return this},eq(){return this},order(){return Promise.resolve(result)},then(resolve){return Promise.resolve(result).then(resolve)}}}}}';
const axe=require.resolve('axe-core/axe.min.js');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let browser;try{
 for(let i=0;i<30;i++){try{if((await fetch(url)).ok)break}catch{}await pause(250);}
 browser=await chromium.launch({headless:true});
 const reports=[];
 for(const width of [320,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  await context.route('**/rest/v1/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS'},body:JSON.stringify(r.request().url().includes('/clubs?')?clubs:players)}));
  await context.route('https://fonts.googleapis.com/**',r=>r.abort());
  await context.route('https://fonts.gstatic.com/**',r=>r.abort());
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  page.on('dialog',d=>d.dismiss());
  await page.goto(url);await page.locator('#rosterstatus').getByText(/180 tenistas/).count();
  await page.waitForFunction(()=>document.querySelector('#rosterstatus')?.textContent.includes('180 tenistas'));
  await page.screenshot({path:out+'/01-onboarding-'+width+'.png',fullPage:true});
  await page.locator('#team').fill('Gilena QA');await page.getByRole('button',{name:'Crear liga de prueba'}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('fantasyPruebaSignature')||'null')?.ids?.length===6);
  assert.equal(await page.locator('nav [aria-current="page"]').count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'horizontal overflow '+width);
  await page.screenshot({path:out+'/02-team-'+width+'.png',fullPage:true});
  await page.addScriptTag({path:axe});const audit=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
  reports.push({width,accessibility:audit.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))});
  await page.locator('nav').getByRole('button',{name:'Mercado'}).click();
  await page.screenshot({path:out+'/03-market-'+width+'.png',fullPage:true});
  await page.locator('nav').getByRole('button',{name:'Bolsa'}).click();
  assert.ok(await page.locator('#stock-list .stock-row').count()<=24);
  await page.locator('#stock-q-ultimate').fill('Tenista 010');await page.waitForTimeout(100);
  assert.equal(await page.locator('#stock-list .stock-row').count(),1);
  await page.locator('#stock-q-ultimate').fill('');
  await page.screenshot({path:out+'/04-stock-'+width+'.png',fullPage:true});
  await page.locator('nav').getByRole('button',{name:'Liga'}).click();
  await page.screenshot({path:out+'/05-league-'+width+'.png',fullPage:true});
  await page.locator('nav').getByRole('button',{name:'Actividad'}).click();
  await page.getByText('Restaurar una copia de seguridad',{exact:true}).click();
  await page.screenshot({path:out+'/06-backup-'+width+'.png',fullPage:true});
  assert.deepEqual(errors,[]);
  await page.reload();await page.waitForFunction(()=>document.querySelector('nav [aria-current="page"]'));
  assert.ok(await page.getByText('Gilena QA',{exact:true}).count()>0);
  await context.close();
 }
 writeFileSync(out+'/accessibility.json',JSON.stringify(reports,null,2));
 console.log('Browser smoke tests passed at 320, 390, 768 and 1280px; accessibility findings saved for review.');
 }finally{if(browser)await browser.close();server.kill()}
})().catch(err=>{console.error(err);process.exitCode=1});
