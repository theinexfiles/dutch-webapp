import { createGame, act, view, tick, botAction } from './engine.js';

const json = (data, status=200) => new Response(JSON.stringify(data), {status, headers:{'content-type':'application/json','cache-control':'no-store'}});
const cleanName = v => String(v || 'Guest').trim().slice(0,24) || 'Guest';
const token = () => crypto.randomUUID() + crypto.randomUUID();
const hash = async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
export class D1Store {
  constructor(db){this.db=db;}
  async get(code){const r=await this.db.prepare('SELECT body, revision FROM rooms WHERE code = ?').bind(code).first();return r ? {room:JSON.parse(r.body),revision:r.revision}:null;}
  async create(room){return (await this.db.prepare('INSERT OR IGNORE INTO rooms (code, body, revision) VALUES (?, ?, 0)').bind(room.code,JSON.stringify(room)).run()).meta.changes>0;}
  async save(room,revision){return (await this.db.prepare('UPDATE rooms SET body = ?, revision = revision + 1 WHERE code = ? AND revision = ?').bind(JSON.stringify(room),room.code,revision).run()).meta.changes>0;}
}
export class MemoryStore {
  constructor(){this.rooms=new Map();}
  async get(code){const r=this.rooms.get(code);return r?structuredClone(r):null;}
  async create(room){if(this.rooms.has(room.code))return false;this.rooms.set(room.code,{room:structuredClone(room),revision:0});return true;}
  async save(room,revision){const r=this.rooms.get(room.code);if(!r||r.revision!==revision)return false;this.rooms.set(room.code,{room:structuredClone(room),revision:revision+1});return true;}
}
function snapshot(room, pid, now){
  const result=room.game ? view(room.game,pid,now) : {phase:'lobby',players:room.players.map(({id,name,bot})=>({id,name,bot})),settings:room.settings};
  return {...result,playerId:pid,room:{code:room.code,hostId:room.hostId,practice:room.practice},spectators:room.sessions.filter(s=>s.spectator&&!s.left).map(s=>({id:s.id,name:s.name}))};
}
function settle(room,now){
  if(!room.game)return false;
  let changed=false;
  const next=tick(room.game,now);if(next!==room.game){room.game=next;changed=true;}
  if(room.game.phase==='playing' && now>=(room.botAt||0)){
    const current=room.game.players.find(p=>p.id===room.game.turn);
    const bot=current?.bot?current:room.game.players.find(p=>p.bot&&botAction(room.game,p.id,now)?.type==='match');
    if(bot){const a=botAction(room.game,bot.id,now);if(a){try{room.game=act(room.game,bot.id,a,now);changed=true;}catch{}}room.botAt=now+1300;changed=true;}
  }
  return changed;
}
export async function handleApi(request,store,now=Date.now()){
  try{
    const url=new URL(request.url);const parts=url.pathname.split('/').filter(Boolean);
    if(parts[0]!=='api'||parts[1]!=='rooms'||parts.length>4||(parts[3]&&!['join','action'].includes(parts[3])))return json({error:'Not found'},404);
    if(request.method!=='GET'&&request.method!=='POST')return json({error:'Method not allowed'},405);
    if(request.method==='POST'&&request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return json({error:'Origin not allowed'},403);
    let body={};if(request.method==='POST'){const text=await request.text();if(text.length>16000)return json({error:'Request too large'},413);try{body=JSON.parse(text||'{}');}catch{return json({error:'Invalid request'},400);}if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'Invalid request'},400);}
    if(parts.length===2&&request.method==='POST'){
      const id=crypto.randomUUID(),t=token();const settings={peekSeconds:Math.max(1,Math.min(10,Math.round(Number(body.peekSeconds)||5))),turnSeconds:[15,30,60].includes(Number(body.timerSeconds))?Number(body.timerSeconds):0};
      const practice=body.practice===true;const players=[{id,name:cleanName(body.name)}];
      if(practice)for(let i=0;i<Math.max(1,Math.min(5,Number(body.bots)||2));i++)players.push({id:'bot-'+i,name:['Jules','Mila','Noor','Finn','Luca'][i],bot:true});
      const room={code:code(),hostId:id,practice,players,settings,createdAt:now,botAt:now+1800,sessions:[{id,name:players[0].name,tokenHash:await hash(t),lastSeen:now}],game:practice?createGame(players,settings,now):null};
      for(let attempt=0;attempt<5;attempt++){if(await store.create(room))return json({code:room.code,token:t,playerId:id},201);room.code=code();}
      return json({error:'Could not create a room. Try again.'},503);
    }
    const roomCode=String(parts[2]||'').toUpperCase();const loaded=await store.get(roomCode);
    if(!loaded||now-loaded.room.createdAt>86400000)return json({error:'Room not found or expired. Create a new room.'},404);
    const {room,revision}=loaded;
    if(parts[3]==='join'&&request.method==='POST'){
      if(room.practice)return json({error:'Practice rooms are solo. Create a friends room instead.'},403);
      if(room.sessions.filter(s=>!s.left).length>=18)return json({error:'This room is full.'},409);
      const spectator=!!room.game; if(!spectator&&room.players.length>=6)return json({error:'All six seats are filled.'},409);
      const id=crypto.randomUUID(),t=token(),name=cleanName(body.name);room.sessions.push({id,name,tokenHash:await hash(t),lastSeen:now,spectator});if(!spectator){room.players.push({id,name});if(!room.hostId)room.hostId=id;}
      if(!await store.save(room,revision))return json({error:'Someone joined at the same time. Please try again.'},409);
      return json({code:room.code,token:t,playerId:id,spectator},201);
    }
    const credential=request.headers.get('authorization')?.replace(/^Bearer /,'')||'';
    const tokenHash=await hash(credential);const session=room.sessions.find(s=>s.tokenHash===tokenHash&&!s.left);
    if(!session)return json({error:'Your seat could not be restored. Join the room again.'},401);
    let changed=settle(room,now);
    if(now-session.lastSeen>20000){session.lastSeen=now;changed=true;}
    if(parts[3]==='action'&&request.method==='POST'){
      if(session.spectator&&body.type!=='leave')return json({error:'Spectators can watch this game.'},403);
      const host=room.hostId===session.id;
      if(body.type==='start'){
        if(!host||room.game)throw Error('Only the host can start a new game.');if(room.players.length<2)throw Error('At least two players are needed.');room.game=createGame(room.players,room.settings,now);room.botAt=now+1500;
      }else if(body.type==='leave'){
        session.left=true;
        if(room.game){const p=room.game.players.find(p=>p.id===session.id);if(p){p.bot=true;room.players.find(p=>p.id===session.id).bot=true;}}
        else room.players=room.players.filter(p=>p.id!==session.id);
        if(host){room.hostId=room.sessions.find(s=>!s.left&&!s.spectator)?.id||null;if(room.game)room.game.hostId=room.hostId;}
      }else if(body.type==='endGame'){
        if(!host||room.game?.phase!=='roundOver')throw Error('The host can end the game between rounds.');room.game.phase='finished';
      }else {
        if(!room.game)throw Error('Wait for the host to start.');if(body.type==='nextRound'&&!host)throw Error('Only the host can deal the next round.');room.game=act(room.game,session.id,body,now);
      }
      changed=true;
    }else if(request.method!=='GET')return json({error:'Not found'},404);
    if(changed&&!await store.save(room,revision))return json({error:'The table changed. Please try again.',stale:true},409);
    return json(snapshot(room,session.id,now));
  }catch(error){return json({error:error.message||'Something went wrong.'},400);}
}
