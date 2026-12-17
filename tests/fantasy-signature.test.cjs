const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../fantasy-signature-rules.js');
function state(){
 const p=Array.from({length:12},(_,id)=>({id,n:'Tenista '+id,club:'Club '+Math.floor(id/2),v:2,owner:id<4?'yo':'',sourceId:'player-'+id,sourceClubId:'club-'+Math.floor(id/2)}));
 return {team:'Gilena',league:'Prueba',code:'TEST',cash:9.125,round:0,points:0,rivalPoints:0,p,ids:[0,1,2,3],cap:0,vice:1,bids:{},cards:{intocable:false,set:false,conquista:false,ladron:false},log:[]};
}
test('midnight Madrid respects spring and autumn DST',()=>{
 assert.equal(new Date(R.nextMidnight(Date.parse('2026-03-29T00:00:00Z'))).toISOString(),'2026-03-29T22:00:00.000Z');
 assert.equal(new Date(R.nextMidnight(Date.parse('2026-10-25T00:00:00Z'))).toISOString(),'2026-10-25T23:00:00.000Z');
});
test('settles valid bids in descending order, without exceeding six players',()=>{
 const s=state();s.bids={4:2,6:3,8:4};
 const r=R.settle(s,[4,6,8],1000);
 assert.deepEqual(r.won.map(x=>x.id),[8,6]);assert.deepEqual(r.lost,[4]);
 assert.equal(s.ids.length,6);assert.equal(s.cash,2.125);assert.deepEqual(s.bids,{});
 assert.equal(s.p[8].protectedUntil,86401000);
});
test('does not debit twice when settlement repeats',()=>{
 const s=state();s.bids={4:3};
 R.settle(s,[4],0);const cash=s.cash;
 assert.deepEqual(R.settle(s,[4],0).won,[]);assert.equal(s.cash,cash);
});
test('rejects stale market, unavailable player, invalid price and overspending',()=>{
 const s=state();s.p[6].owner='rival';s.p[9].inactive=true;s.bids={4:1,5:20,6:3,7:3,9:2};
 const r=R.settle(s,[4,5,6,9],0);
 assert.equal(r.won.length,0);assert.equal(s.cash,9.125);assert.equal(s.ids.length,4);
});
test('honors club cap using stable club IDs despite a rename',()=>{
 const s=state();s.p[4].sourceClubId=s.p[0].sourceClubId;s.p[4].club='Renombrado';s.bids={4:3};
 assert.equal(R.settle(s,[4],0).won.length,0);
});
test('backup validation accepts valid state and rejects duplicate player, negative cash, overspent bids, injection',()=>{
 const s=state();assert.equal(R.validateState(s),s);
 for(const modify of [x=>x.ids.push(0),x=>x.cash=-1,x=>x.bids={4:50},x=>x.p[4].v='bad',x=>x.p[0].n='<img onerror=alert(1)>',x=>x.proFrames={0:{x:'bad',y:0}},x=>x.weekly={week:'2026-12-14',results:{0:{points:'bad',played:true,scheduled:true}}}]){const x=state();modify(x);assert.throws(()=>R.validateState(x));}
});
test('refreshes names and photos by UUID without reindexing an existing team or changing prices',()=>{
 const s=state(),before=s.p[0].v;
 const fresh=s.p.map(p=>({...p,owner:'',v:9})).reverse();
 fresh.find(p=>p.sourceId==='player-0').n='Nombre actualizado';
 fresh.push({id:12,n:'Alta',club:'Nuevo',sourceId:'new',sourceClubId:'new-club',v:4,owner:''});
 R.mergeCatalog(s,fresh,x=>String(x).toLowerCase());
 assert.equal(s.p[0].n,'Nombre actualizado');assert.equal(s.p[0].v,before);assert.equal(s.p[0].owner,'yo');assert.equal(s.p[12].sourceId,'new');assert.deepEqual(s.ids,[0,1,2,3]);
});
test('legacy matching is unambiguous and departed players remain historical but inactive',()=>{
 const s=state();delete s.p[0].sourceId;const fresh=s.p.slice(0,11).map(p=>({...p,sourceId:'player-'+p.id,owner:''}));
 R.mergeCatalog(s,fresh,x=>String(x).toLowerCase());assert.equal(s.p[0].sourceId,'player-0');assert.equal(s.p[11].inactive,true);
});
