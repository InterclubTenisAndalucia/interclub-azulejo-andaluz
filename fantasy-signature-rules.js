/* Fantasy Signature: deterministic rules shared by UI and regression tests.
 * Demo only: these functions do not establish multiplayer authority. */
(function(root){
'use strict';
const dateFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'});
const day=now=>dateFmt.format(new Date(now));
const cents=n=>Math.round(n*100);
const amount=n=>cents(n)/100;
const units=n=>Math.round(n*1000);
const balance=n=>units(n)/1000;
function nextMidnight(now){
  const current=day(now);let lo=Math.floor(now/1000),hi=lo+27*3600;
  while(hi-lo>1){let mid=Math.floor((lo+hi)/2);if(day(mid*1000)===current)lo=mid;else hi=mid;}
  return hi*1000;
}
function eligible(state,p){
  return !!p&&!p.inactive&&state.ids.filter(id=>{
    const a=state.p[id];
    return p.sourceClubId&&a.sourceClubId?p.sourceClubId===a.sourceClubId:p.club===a.club;
  }).length<2;
}
function settle(state,marketIds,now){
  const won=[],lost=[],market=new Set(marketIds||[]);
  // Highest offer first; stable tie-break by internal ID.
  const entries=Object.entries(state.bids||{}).map(([id,v])=>[Number(id),v])
    .sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  for(const [id,v] of entries){
    const p=state.p[id];
    if(p&&!p.owner&&market.has(id)&&Number.isFinite(v)&&v>0&&cents(v)>=cents(p.v)&&units(state.cash)>=units(v)&&state.ids.length<6&&eligible(state,p)){
      state.cash=balance(state.cash-v);p.owner='yo';p.protectedUntil=now+86400000;p.clause=amount(v*1.5);state.ids.push(id);won.push({id,v:amount(v)});
    }else lost.push(id);
  }
  state.bids={};return {won,lost};
}
function validateState(x){
  const fail=()=>{throw Error('Copia de seguridad incompatible o dañada.');};
  function scan(v,depth=0){
    if(depth>14)fail();
    if(typeof v==='number'&&!Number.isFinite(v))fail();
    if(typeof v==='string'&&(v.length>3000||/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)))fail();
    if(v&&typeof v==='object'){
      if(Object.keys(v).length>12000)fail();
      for(const [k,val] of Object.entries(v)){if(!/^[a-zA-Z0-9_.-]+$/.test(k)||['__proto__','constructor','prototype'].includes(k))fail();scan(val,depth+1);}
    }
  }
  if(!x||typeof x!=='object'||Array.isArray(x))fail();scan(x);
  const known=new Set(['activeCard','bids','cap','cards','cash','catalogUltimate','code','demoOffset','ids','journeys','last','lastValuationWeek','league','log','market','p','phase','points','proFrames','rewardDay','rivalPoints','round','team','theft','ultimateLastCash','ultimateLedger','v38Favorites','v38Read','vice','weekly']);
  if(Object.keys(x).some(k=>!known.has(k)))fail();
  if(!Array.isArray(x.p)||x.p.length<6||x.p.length>5000||!Array.isArray(x.ids)||x.ids.length>6||new Set(x.ids).size!==x.ids.length)fail();
  if(!Number.isFinite(x.cash)||x.cash<0||typeof x.team!=='string'||typeof x.league!=='string'||typeof x.code!=='string'||!Number.isInteger(x.round)||x.round<0||!Number.isFinite(x.points)||!Number.isFinite(x.rivalPoints)||!Array.isArray(x.log)||x.log.some(v=>typeof v!=='string'))fail();
  if(!x.bids||Array.isArray(x.bids)||typeof x.bids!=='object'||!x.cards||typeof x.cards!=='object')fail();
  for(let i=0;i<x.p.length;i++){const p=x.p[i];if(!p||p.id!==i||typeof p.n!=='string'||typeof p.club!=='string'||!Number.isFinite(p.v)||p.v<=0||!['','yo','rival'].includes(p.owner)||((p.owner==='yo')!==x.ids.includes(i)))fail();}
  if(x.ids.some(id=>!Number.isInteger(id)||!x.p[id]))fail();
  if(x.ids.some(id=>x.ids.filter(other=>x.p[other].club===x.p[id].club).length>2))fail();
  if(Object.entries(x.bids).some(([id,v])=>!Number.isInteger(+id)||!x.p[id]||x.p[id].owner||!Number.isFinite(v)||v<=0||Math.abs(amount(v)-v)>1e-8)||units(Object.values(x.bids).reduce((a,b)=>a+b,0))>units(x.cash))fail();
  if(x.market&&(!Array.isArray(x.market.ids)||typeof x.market.day!=='string'||x.market.ids.some(id=>!Number.isInteger(id)||!x.p[id])))fail();
  if(x.phase&&!['open','grace','locked'].includes(x.phase))fail();
  // Restore only from an explicit backup; reset transient history on incompatible shapes.
  if(x.journeys&&!Array.isArray(x.journeys))fail();
  if(x.catalogUltimate&&!Array.isArray(x.catalogUltimate))fail();
  if(x.ultimateLedger&&!Array.isArray(x.ultimateLedger))fail();
  const finite=v=>typeof v==='number'&&Number.isFinite(v);
  const optional=(v,check)=>v==null||check(v);
  const idx=v=>Number.isInteger(v)&&v>=0&&v<x.p.length;
  const text=v=>typeof v==='string'&&!/[<>\u0000-\u001f]/.test(v);
  const url=v=>{if(typeof v!=='string'||/["'<>]/.test(v))return false;if(!v)return true;try{return new URL(v,'https://example.invalid/').protocol==='https:'}catch{return false}};
  for(const p of x.p){
    for(const k of ['delta','clause','protectedUntil','weeklyRate','weeklyPoints'])if(!optional(p[k],finite))fail();
    if(!optional(p.history,a=>Array.isArray(a)&&a.every(finite)))fail();
    if(!optional(p.photo,url)||!optional(p.crest,url))fail();
    if(!optional(p.sourceId,text)||!optional(p.sourceClubId,text)||!optional(p.listed,text)||!optional(p.lastValuation,text)||!optional(p.inactive,v=>typeof v==='boolean'))fail();
  }
  if(!optional(x.cap,idx)||!optional(x.vice,idx)||!optional(x.demoOffset,finite)||!optional(x.v38Read,v=>Number.isInteger(v)&&v>=0)||!optional(x.ultimateLastCash,finite))fail();
  if(!optional(x.activeCard,v=>['intocable','set','conquista','ladron','gigante'].includes(v)))fail();
  if(Object.values(x.cards).some(v=>typeof v!=='boolean'))fail();
  if(!optional(x.proFrames,o=>Object.entries(o).every(([id,f])=>idx(+id)&&f&&finite(f.x)&&finite(f.y)&&f.x>=0&&f.x<=100&&f.y>=0&&f.y<=100)))fail();
  if(!optional(x.v38Favorites,a=>Array.isArray(a)&&a.every(idx)))fail();
  const score=o=>o&&idx(o.id)&&optional(o.played,v=>typeof v==='boolean')&&optional(o.count,finite)&&optional(o.p,finite)&&optional(o.basePoints,finite)&&optional(o.role,text)&&optional(o.detail,text);
  if(!optional(x.last,o=>o&&finite(o.total)&&optional(o.stolen,finite)&&Array.isArray(o.scores)&&o.scores.every(score)))fail();
  if(!optional(x.journeys,a=>a.every(o=>o&&Number.isInteger(o.round)&&finite(o.total)&&optional(o.rival,finite)&&optional(o.reward,finite)&&optional(o.stolen,finite)&&Array.isArray(o.scores)&&o.scores.every(score))))fail();
  if(!optional(x.catalogUltimate,a=>a.every(o=>o&&Number.isInteger(o.round)&&Array.isArray(o.results)&&o.results.every(r=>Array.isArray(r)&&r.length===3&&idx(r[0])&&[0,1].includes(r[1])&&finite(r[2])))))fail();
  if(!optional(x.ultimateLedger,a=>a.every(o=>o&&text(o.date)&&finite(o.cash)&&optional(o.delta,finite)&&text(o.event))))fail();
  if(!optional(x.weekly,o=>o&&text(o.week)&&o.results&&Object.entries(o.results).every(([id,r])=>idx(+id)&&r&&finite(r.points)&&typeof r.played==='boolean'&&typeof r.scheduled==='boolean')))fail();
  if(!optional(x.theft,o=>o&&idx(o.id)&&text(o.week)))fail();
  return x;
}
function mergeCatalog(state,base,normalize){
  const key=p=>normalize(p.n)+'|'+normalize(p.club||'');
  const byId=new Map(base.map(p=>[p.sourceId,p])),byKey=new Map();
  for(const p of base){const k=key(p);const a=byKey.get(k)||[];a.push(p);byKey.set(k,a);}
  const used=new Set();
  for(const p of state.p){
    let fresh=p.sourceId?byId.get(p.sourceId):undefined;
    if(!p.sourceId){const matches=byKey.get(key(p))||[];if(matches.length===1&&state.p.filter(q=>key(q)===key(p)).length===1)fresh=matches[0];}
    if(fresh&&!used.has(fresh.sourceId)){
      used.add(fresh.sourceId);Object.assign(p,{sourceId:fresh.sourceId,sourceClubId:fresh.sourceClubId,n:fresh.n,club:fresh.club,photo:fresh.photo,crest:fresh.crest,inactive:false});
    }else p.inactive=true;
  }
  for(const p of base)if(!used.has(p.sourceId)&&!state.p.some(old=>!old.sourceId&&key(old)===key(p)))state.p.push({...p,id:state.p.length});
  return state;
}
const api={day,nextMidnight,cents,amount,units,balance,eligible,settle,validateState,mergeCatalog};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.FantasyRules=Object.freeze(api);
})(globalThis);
