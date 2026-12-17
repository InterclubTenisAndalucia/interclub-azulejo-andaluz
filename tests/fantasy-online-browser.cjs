const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {mkdirSync,writeFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const out='artifacts/fantasy-online';mkdirSync(out,{recursive:true});
const server=spawn('python3',['-m','http.server','4180','--bind','127.0.0.1'],{stdio:'ignore'});const url='http://127.0.0.1:4180/fantasy-online.html';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{let browser;try{
for(let i=0;i<30;i++){try{if((await fetch(url)).ok)break}catch{}await wait(250)}
browser=await chromium.launch();
const reports=[];
for(const width of [320,390,768,1280]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
 const catalog=Array.from({length:14},(_,i)=>({id:'player-'+i,name:'Tenista de prueba '+i,club:'Club '+i,club_id:'club-'+i,photo:null,crest:null,value_units:5000,slot:i+1,minimum:5000,my_bid:null}));
 let roster=catalog.slice(0,6),market=catalog.slice(6),cash=20000,history=[],lineup=null,joined=false,errors=[];
 const team={id:'team-qa',name:'Gilena QA',points:0};
 const league={id:'league-qa',name:'Liga QA',invite:'QA1234567890'};
 const state=()=>({team:{...team,cash},league,locked:false,server_now:new Date().toISOString(),market_day:'2026-12-17',market_deadline:new Date(Date.now()+3600000).toISOString(),roster,market,rank:[{name:'Gilena QA',points:0},{name:'Rival QA',points:0}],history,lineup});
 await context.route('https://eujxyxlkqgcqwuywzckr.supabase.co/**',async route=>{
  const req=route.request(),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'},respond=(data,status=200)=>route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)});
  if(req.method()==='OPTIONS')return respond({});
  if(req.url().includes('/auth/v1/token'))return respond({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600});
  if(req.url().includes('/auth/v1/logout'))return respond({});
  const {action,payload}=req.postDataJSON();
  if(action==='list')return respond(joined?[{id:league.id,name:league.name,team:team.name}]:[]);
  if(action==='create'){joined=true;return respond({league_id:league.id})}
  if(action==='lineup')lineup={players:payload.players,captain:payload.captain,vice:payload.vice};
  if(action==='sell'){roster=roster.filter(p=>p.id!==payload.player_id);cash+=4750;lineup=null;history.push({operation:'venta',player:'Tenista de prueba 0',amount:4750,created_at:new Date().toISOString()})}
  if(action==='bid'){if(payload.amount>cash)return respond({message:'Saldo insuficiente'},400);market=market.map(p=>p.id===payload.player_id?{...p,my_bid:payload.amount}:p)}
  if(action==='cancel')market=market.map(p=>p.id===payload.player_id?{...p,my_bid:null}:p);
  return respond(state());
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url);await page.screenshot({path:out+'/01-login-'+width+'.png',fullPage:true});
 await page.getByLabel('Correo electrónico').fill('qa@example.invalid');await page.getByLabel('Contraseña de pruebas').fill('fixture-password');await page.getByRole('button',{name:'Entrar',exact:true}).click();
 await page.getByRole('heading',{name:'Crear liga privada'}).waitFor();
 await page.locator('#create-form [name=name]').fill('Liga QA');await page.locator('#create-form [name=team]').fill('Gilena QA');await page.getByRole('button',{name:'Crear liga',exact:true}).click();
 await page.locator('.player').first().waitFor();assert.equal(await page.locator('.player').count(),6);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
 await page.screenshot({path:out+'/02-team-'+width+'.png',fullPage:true});
 await page.getByRole('button',{name:'Guardar alineación'}).click();await page.getByText('Alineación guardada en el servidor.').waitFor();
 assert.equal(lineup.players.length,6);
 await page.getByRole('button',{name:'Vender',exact:true}).first().click();await page.getByRole('button',{name:'Confirmar venta'}).click();
 await page.getByText('Venta realizada.').waitFor();assert.equal(await page.locator('.player').count(),5);
 await page.getByRole('button',{name:'Mercado',exact:true}).click();await page.screenshot({path:out+'/03-market-'+width+'.png',fullPage:true});
 await page.getByRole('button',{name:'Pujar',exact:true}).first().click();await page.getByLabel('Importe en millones virtuales').fill('500');console.log('Bid validity',await page.locator('#bid-form').evaluate(f=>({valid:f.checkValidity(),value:f.elements.amount.value,message:f.elements.amount.validationMessage,busy:document.querySelector('#online-app').getAttribute('aria-busy')})));
 await page.getByRole('button',{name:'Confirmar puja'}).click();await page.waitForFunction(()=>document.querySelector('dialog [data-dialog-status]')?.textContent.includes('Saldo insuficiente'),null,{timeout:10000}).catch(async e=>{console.error('Bid dialog:',await page.locator('dialog').innerText(),'status:',await page.locator('#online-status').innerText());await page.screenshot({path:out+'/error-bid-'+width+'.png',fullPage:true});throw e});
 await page.getByLabel('Importe en millones virtuales').fill('5.5');await page.getByRole('button',{name:'Confirmar puja'}).click();await page.getByText('Puja secreta guardada.').waitFor();
 await page.getByRole('button',{name:'Cancelar puja',exact:true}).click();await page.getByText('Puja cancelada.').waitFor();
 await page.getByRole('button',{name:'Liga',exact:true}).click();await page.getByText('Rival QA',{exact:true}).waitFor();await page.screenshot({path:out+'/04-rank-'+width+'.png',fullPage:true});
 await page.getByRole('button',{name:'Actividad',exact:true}).click();await page.getByText('Tenista de prueba 0',{exact:true}).waitFor();
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const audit=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));reports.push({width,violations:audit.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))});
 await page.reload();await page.getByText('Liga QA',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);await context.close();
}
writeFileSync(out+'/accessibility.json',JSON.stringify(reports,null,2));
console.log('Online browser scenarios passed: four widths, sign-in fixture, create, lineup, sale, rejected overspend, bid, cancel, shared ranking and reload.');
}finally{if(browser)await browser.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
