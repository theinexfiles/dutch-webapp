import test from 'node:test';
import assert from 'node:assert/strict';
import {handleApi, MemoryStore, D1Store} from '../game/server.js';

const NOW=1800000000000;
async function call(store,path,body,token,now=NOW){
  const response=await handleApi(new Request('https://dutch.test'+path,{method:body===undefined?'GET':'POST',headers:{...(token?{authorization:'Bearer '+token}:{}),'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}),store,now);
  return {status:response.status,data:await response.json()};
}
async function room(store,options={}){const result=await call(store,'/api/rooms',{name:'Host',...options});assert.equal(result.status,201);return result.data;}
async function join(store,code,name='Friend'){const r=await call(store,`/api/rooms/${code}/join`,{name});assert.equal(r.status,201);return r.data;}
const read=(store,s,now=NOW)=>call(store,`/api/rooms/${s.code}`,undefined,s.token,now);
const action=(store,s,body,now=NOW)=>call(store,`/api/rooms/${s.code}/action`,body,s.token,now);

test('private seats require tokens and store only token digests',async()=>{
  const store=new MemoryStore(),host=await room(store);
  assert.equal((await call(store,`/api/rooms/${host.code}`)).status,401);
  assert.equal((await call(store,`/api/rooms/${host.code}`,undefined,'wrong')).status,401);
  const stored=await store.get(host.code);
  assert.equal(stored.room.sessions[0].tokenHash.length,64);
  assert.ok(!JSON.stringify(stored).includes(host.token));
  const r=await read(store,host);assert.equal(r.status,200);assert.equal(r.data.playerId,host.playerId);
  assert.ok(!JSON.stringify(r.data).includes('tokenHash'));
});

test('host controls start, and a reload restores the same seat',async()=>{
  const store=new MemoryStore(),host=await room(store),friend=await join(store,host.code);
  assert.equal((await action(store,friend,{type:'start'})).status,400);
  const started=await action(store,host,{type:'start'});assert.equal(started.status,200);
  const first=await read(store,friend),resumed=await read(store,friend,NOW+21000);
  assert.equal(resumed.data.playerId,friend.playerId);
  assert.deepEqual(resumed.data.players.map(p=>p.hand),first.data.players.map(p=>p.hand));
  assert.equal(resumed.data.players.length,2);
  const p=resumed.data.players.find(p=>p.id===friend.playerId);assert.ok(p.hand.every(c=>c.hidden&&!('rank' in c)));
  assert.ok(!('deck' in resumed.data));
});

test('mid-game joins spectate and cannot submit gameplay actions',async()=>{
  const store=new MemoryStore(),host=await room(store);await join(store,host.code);await action(store,host,{type:'start'});
  const spectator=await join(store,host.code,'Watcher'),v=await read(store,spectator);
  assert.equal(spectator.spectator,true);assert.equal(v.data.players.length,2);assert.equal(v.data.spectators.length,1);
  assert.ok(v.data.players.every(p=>p.hand.every(c=>c.hidden&&!('rank' in c))));
  assert.equal((await action(store,spectator,{type:'draw',pile:'middle'})).status,403);
});

test('drawn card is private to its owner',async()=>{
  const store=new MemoryStore(),host=await room(store),friend=await join(store,host.code);
  const started=await action(store,host,{type:'start'});const current=started.data.turn===host.playerId?host:friend,other=current===host?friend:host;
  const drawn=await action(store,current,{type:'draw',pile:'middle'});assert.equal(drawn.status,200);assert.ok(drawn.data.pending.card.rank);
  const unseen=await read(store,other);assert.deepEqual(unseen.data.pending.card,{id:drawn.data.pending.card.id,hidden:true});
});

test('six-seat capacity is enforced before starting',async()=>{
  const store=new MemoryStore(),host=await room(store);for(let i=0;i<5;i++)await join(store,host.code);
  assert.equal((await call(store,`/api/rooms/${host.code}/join`,{name:'Overflow'})).status,409);
  assert.equal((await read(store,host)).data.players.length,6);
});

test('host transfer keeps the lobby playable after departure',async()=>{
  const store=new MemoryStore(),host=await room(store),friend=await join(store,host.code);
  assert.equal((await action(store,host,{type:'leave'})).status,200);
  assert.equal((await read(store,friend)).data.room.hostId,friend.playerId);
  await join(store,host.code,'Third');assert.equal((await action(store,friend,{type:'start'})).status,200);
  assert.equal((await read(store,host)).status,401);
});

test('the first new lobby joiner becomes host after everyone leaves',async()=>{
  const store=new MemoryStore(),host=await room(store);await action(store,host,{type:'leave'});
  const newcomer=await join(store,host.code);assert.equal((await read(store,newcomer)).data.room.hostId,newcomer.playerId);
});

test('explicit in-game departure leaves a bot and transfers host',async()=>{
  const store=new MemoryStore(),host=await room(store),friend=await join(store,host.code);await action(store,host,{type:'start'});
  await action(store,host,{type:'leave'});const v=await read(store,friend);
  assert.equal(v.data.room.hostId,friend.playerId);assert.equal(v.data.hostId,friend.playerId);
  assert.equal(v.data.players.find(p=>p.id===host.playerId).bot,true);
});

test('compare-and-swap conflicts reject action without losing accepted state',async()=>{
  const store=new MemoryStore(),host=await room(store),friend=await join(store,host.code);const started=await action(store,host,{type:'start'});
  const current=started.data.turn===host.playerId?host:friend;
  const before=await store.get(host.code);const realSave=store.save.bind(store);store.save=async()=>false;
  const r=await action(store,current,{type:'draw',pile:'middle'});assert.equal(r.status,409);assert.equal(r.data.stale,true);
  assert.deepEqual(await store.get(host.code),before);store.save=realSave;
  assert.equal((await action(store,current,{type:'draw',pile:'middle'})).status,200);
});

test('practice begins immediately and excludes joins',async()=>{
  const store=new MemoryStore(),host=await room(store,{practice:true,bots:2,peekSeconds:4.6});const v=await read(store,host);
  assert.equal(v.data.phase,'playing');assert.equal(v.data.players.filter(p=>p.bot).length,2);assert.equal(v.data.settings.peekSeconds,5);
  assert.equal((await call(store,`/api/rooms/${host.code}/join`,{name:'Nope'})).status,403);
});

test('room expiry, malformed bodies and unknown routes return clear errors',async()=>{
  const store=new MemoryStore(),host=await room(store);
  assert.equal((await read(store,host,NOW+86400001)).status,404);
  assert.equal((await call(store,'/api/rooms',null)).status,400);
  assert.equal((await call(store,'/api/not-rooms',{})).status,404);
  assert.equal((await call(store,`/api/rooms/${host.code}/unknown`,{},host.token)).status,404);
  const response=await handleApi(new Request('https://dutch.test/api/rooms',{method:'POST',body:'{'}),store,NOW);assert.equal(response.status,400);
});

test('cross-origin writes are rejected',async()=>{
  const response=await handleApi(new Request('https://dutch.test/api/rooms',{method:'POST',headers:{origin:'https://other.test'},body:'{}'}),new MemoryStore(),NOW);assert.equal(response.status,403);
});

test('D1 store queries are parameterized and revision checked',async()=>{
  const calls=[];const db={prepare(sql){const c={sql};calls.push(c);return {bind(...values){c.values=values;return {first:async()=>({body:'{"code":"ABC"}',revision:8}),run:async()=>({meta:{changes:1}})}}}}};
  const store=new D1Store(db);assert.deepEqual(await store.get('ABC'),{room:{code:'ABC'},revision:8});
  assert.equal(await store.create({code:'ABC'}),true);assert.equal(await store.save({code:'ABC'},8),true);
  assert.match(calls[2].sql,/revision = \?/);assert.deepEqual(calls[2].values,['{"code":"ABC"}','ABC',8]);
});
