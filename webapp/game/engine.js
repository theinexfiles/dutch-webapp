// Classic Dutch's authoritative rules. Never send raw state to a browser.
const SUITS = ['♠', '♥', '♦', '♣'];
const copy = value => structuredClone(value);
const fail = message => { throw new Error(message); };
const value = card => card.rank === 1 ? 0 : card.rank;
const count = player => player.hand.filter(Boolean).length;
const top = state => state.discard.at(-1);
const player = (state, id) => state.players.find(p => p.id === id);
const active = state => player(state, state.turn);
const eligible = p => p.hand.map((card, slot) => ({card, slot, playerId:p.id})).filter(t => t.card && !t.card.frozen);
function randomInt(max) { const a = new Uint32Array(1); const cap = Math.floor(0x100000000 / max) * max; do { crypto.getRandomValues(a); } while (a[0] >= cap); return a[0] % max; }
function shuffle(cards) { for (let i=cards.length-1;i>0;i--) { const j=randomInt(i+1); [cards[i],cards[j]]=[cards[j],cards[i]]; } return cards; }
function deck() { return shuffle(SUITS.flatMap(suit => Array.from({length:13},(_,i)=>({id:crypto.randomUUID(),rank:i+1,suit,frozen:false})))); }
function log(state, message) { state.log.push(message); state.log=state.log.slice(-40); }
function revealToAll(state, card) { for (const p of state.players) p.known[card.id] = {rank:card.rank,suit:card.suit}; }
function setDeadline(state, now) { state.deadline=state.settings.turnSeconds ? now+state.settings.turnSeconds*1000 : null; }
function beginTurn(state, now) { active(state).matchLocked=false; state.stage='draw'; state.pending=null; state.power=null; state.peek=null; setDeadline(state,now); }
function nextTurn(state, now) { if(state.phase!=='playing') return; const i=state.players.findIndex(p=>p.id===state.turn); state.turn=state.players[(i+1)%state.players.length].id; state.turnNumber++; beginTurn(state,now); }
function finish(state, reason, caller=null) {
  if(state.phase!=='playing') return;
  // First-version policy: unresolved draws are discarded and never enter hand scoring.
  if(state.pending) state.discard.push(state.pending.card);
  state.pending=null; state.power=null; state.peek=null; state.deadline=null;
  const totals=state.players.map(p=>p.hand.filter(Boolean).reduce((sum,c)=>sum+value(c),0));
  const ci=state.players.findIndex(p=>p.id===caller);
  const successful=ci<0 ? null : totals[ci]===Math.min(...totals);
  const scores=state.players.map((p,i)=>{ const points=totals[i]*(i===ci && !successful ? 2:1); p.score+=points; return {id:p.id,name:p.name,total:totals[i],points,cumulative:p.score}; });
  state.results={reason,caller,successful,scores}; state.phase='roundOver';
  log(state,reason==='dutch' ? `${player(state,caller).name} called Dutch${successful ? ' successfully!' : ' — double points.'}` : reason==='emptyHand' ? 'Last card matched! The round is over.' : 'The deck is exhausted. The round is over.');
}
function takeMiddle(state) {
  if(!state.deck.length && state.discard.length>1) { const keep=state.discard.pop(); state.deck=shuffle(state.discard.map(c=>({...c,id:crypto.randomUUID()}))); state.discard=[keep]; log(state,'The discard pile was reshuffled.'); }
  if(!state.deck.length) { finish(state,'exhausted'); return null; }
  return state.deck.pop();
}
function startRound(state, now) {
  state.deck=deck(); state.discard=[]; state.phase='playing'; state.results=null; state.log=[]; state.turnNumber=0; state.reveals=[];
  for(const p of state.players) {p.hand=Array.from({length:4},()=>state.deck.pop());p.matchLocked=false;p.known={};}
  state.turn=state.players[state.starter].id; beginTurn(state,now); log(state,`Round ${state.round}. ${active(state).name} starts.`);
}
export function createGame(players, settings={}, now=Date.now()) {
  if(!Array.isArray(players)||players.length<2||players.length>6) fail('Dutch needs 2–6 players.');
  if(new Set(players.map(p=>p.id)).size!==players.length || players.some(p=>!p.id)) fail('Every player needs a unique identity.');
  const peekSeconds=Number(settings.peekSeconds??5),turnSeconds=Number(settings.turnSeconds??0);
  if(!Number.isInteger(peekSeconds)||peekSeconds<1||peekSeconds>10) fail('Peek duration must be 1–10 seconds.');
  if(![0,15,30,60].includes(turnSeconds)) fail('Choose no timer, 15, 30 or 60 seconds.');
  const state={version:1,round:1,starter:randomInt(players.length),settings:{peekSeconds,turnSeconds},players:players.map(p=>({id:p.id,name:String(p.name||'Player').slice(0,24),bot:!!p.bot,score:0})),hostId:players[0].id};
  startRound(state,now); return state;
}
function hasTargets(state, rank, owner) {
  if(rank===11) return eligible(player(state,owner)).length>0;
  if(rank===12) return state.players.filter(p=>eligible(p).length).length>=2;
  if(rank===13) return state.players.some(p=>p.id!==owner&&eligible(p).length);
  return false;
}
function prunePower(state, now) {
  if(!state.power || state.phase!=='playing') return;
  if(state.peek && !player(state,state.peek.playerId).hand[state.peek.slot]) { nextTurn(state,now); return; }
  if(!hasTargets(state,state.power.rank,state.power.owner)) { log(state,'No targets remain. The power ends.'); nextTurn(state,now); }
}
function checkedTarget(state, t) {
  const p=player(state,t?.playerId),slot=t?.slot,card=p?.hand[slot];
  if(!p||!Number.isInteger(slot)||slot<0||!card||card.frozen) fail('That target is no longer available. Select again.');
  if(t.cardId && t.cardId!==card.id) fail('That card moved. Select again.');
  return {p,slot,card};
}
function doAction(state, pid, action, now) {
  const p=player(state,pid); if(!p) fail('Spectators cannot play cards.');
  if(action.type==='nextRound') {if(pid!==state.hostId) fail('Only the host can start the next round.');if(state.phase!=='roundOver') fail('Finish this round first.');state.round++;state.starter=(state.starter+1)%state.players.length;startRound(state,now);return;}
  if(action.type==='endGame') {if(pid!==state.hostId)fail('Only the host can end the game.');if(state.phase!=='roundOver')fail('Finish this round first.');state.phase='finished';return;}
  if(state.phase!=='playing') fail('This round has ended.');
  if(action.type==='match') {
    if(p.matchLocked) fail('You can match again when your next turn begins.');
    const slots=action.slots; if(!Array.isArray(slots)||!slots.length||new Set(slots).size!==slots.length) fail('Select one or more different cards.');
    const discard=top(state); if(!discard) fail('There is no discard to match yet.');
    if(action.topId!==discard.id) fail('The discard changed. Select again — no penalty.');
    const cards=slots.map((slot,i)=>{ const c=p.hand[slot];if(!Number.isInteger(slot)||slot<0||!c||c.frozen)fail('That selection is no longer available — no penalty.'); if(action.expectedCards?.[i]&&action.expectedCards[i]!==c.id)fail('A selected card moved — no penalty.');return c; });
    if(cards.every(c=>c.rank===discard.rank)) {
      for(let i=0;i<slots.length;i++){p.hand[slots[i]]=null;state.discard.push(cards[i]);revealToAll(state,cards[i]);}
      log(state,`${p.name} matched ${cards.length} card${cards.length===1?'':'s'}.`);
      if(!count(p)) finish(state,'emptyHand'); else prunePower(state,now);
    } else {
      for(const c of cards)revealToAll(state,c);
      state.reveals.push(...cards.map(c=>({id:c.id,until:now+2500})));
      p.matchLocked=true;log(state,`${p.name} missed a match and takes a penalty card.`);
      if(pid===state.turn) {if(state.pending){state.discard.push(state.pending.card);revealToAll(state,state.pending.card);}state.pending=null;state.power=null;state.peek=null;}
      const penalty=takeMiddle(state);if(penalty)p.hand.push(penalty);
      if(pid===state.turn&&state.phase==='playing')nextTurn(state,now);
    }
    return;
  }
  if(pid!==state.turn) fail('Wait for your turn. You can still match.');
  if(action.type==='dutch') {if(state.stage!=='draw')fail('Call Dutch before drawing.');finish(state,'dutch',pid);return;}
  if(action.type==='draw') {
    if(state.stage!=='draw')fail('Finish the card you already drew.');
    let card;
    if(action.pile==='discard') {if(!eligible(p).length)fail('You need an unfrozen card to replace.');if(!top(state))fail('The discard pile is empty.');card=state.discard.pop();}
    else if(action.pile==='middle')card=takeMiddle(state);
    else fail('Choose the middle or discard pile.');
    if(!card)return;
    p.known[card.id]={rank:card.rank,suit:card.suit};state.pending={owner:pid,source:action.pile,card};state.stage='resolve';log(state,`${p.name} drew from the ${action.pile} pile.`);return;
  }
  if(action.type==='discard') {
    if(state.stage!=='resolve'||!state.pending)fail('Draw a card first.');
    if(state.pending.source==='discard')fail('A discard-pile card must replace one of yours.');
    const card=state.pending.card;state.discard.push(card);revealToAll(state,card);log(state,`${p.name} discarded ${rankLabel(card.rank)}${card.suit}.`);nextTurn(state,now);return;
  }
  if(action.type==='replace') {
    if(state.stage!=='resolve'||!state.pending)fail('Draw a card first.');
    const {slot,card}=checkedTarget(state,{playerId:pid,slot:action.slot,cardId:action.cardId});
    p.hand[slot]=state.pending.card;state.discard.push(card);revealToAll(state,card);log(state,`${p.name} replaced a card.`);nextTurn(state,now);return;
  }
  if(action.type==='power') {
    const pending=state.pending;
    if(state.stage!=='resolve'||!pending||pending.source!=='middle'||pending.card.rank<11)fail('This card cannot activate a power.');
    if(!hasTargets(state,pending.card.rank,pid))fail('There are no eligible targets.');
    state.power={rank:pending.card.rank,owner:pid};state.discard.push(pending.card);revealToAll(state,pending.card);state.pending=null;state.stage='power';log(state,`${p.name} activated ${['Peek','Swap','Freeze'][state.power.rank-11]}.`);return;
  }
  if(action.type==='target') {
    if(state.stage!=='power'||!state.power||state.peek)fail('No power needs a target.');
    const rank=state.power.rank,targets=action.targets;
    if(!Array.isArray(targets)||targets.length!==(rank===12?2:1))fail(rank===12?'Select two cards belonging to different players.':'Select one card.');
    const ts=targets.map(t=>checkedTarget(state,t));
    if(rank===11){if(ts[0].p.id!==pid)fail('Peek at one of your own cards.');state.peek={playerId:pid,slot:ts[0].slot,until:now+state.settings.peekSeconds*1000};p.known[ts[0].card.id]={rank:ts[0].card.rank,suit:ts[0].card.suit};state.deadline=Math.max(state.deadline||0,state.peek.until)||null;return;}
    if(rank===12){const [a,b]=ts;if(a.p.id===b.p.id)fail('Swap cards belonging to different players.');a.p.hand[a.slot]=b.card;b.p.hand[b.slot]=a.card;log(state,`${p.name} swapped two cards.`);}
    if(rank===13){const t=ts[0];if(t.p.id===pid)fail('Freeze an opponent’s card.');t.card.frozen=true;revealToAll(state,t.card);log(state,`${p.name} froze ${t.p.name}’s ${rankLabel(t.card.rank)}${t.card.suit}.`);}
    nextTurn(state,now);return;
  }
  fail('Unknown action.');
}
export function act(state,pid,action,now=Date.now()) { const result=copy(state);doAction(result,pid,action,now);result.version++;return result; }
export function tick(state,now=Date.now()) {
  if(state.phase!=='playing')return state;
  if(state.peek && now>=state.peek.until){const s=copy(state);nextTurn(s,now);s.version++;return s;}
  if(!state.deadline||now<state.deadline)return state;
  const s=copy(state);log(s,`${active(s).name} ran out of time.`);
  if(s.stage==='draw'){const card=takeMiddle(s);if(card){s.discard.push(card);revealToAll(s,card);}}
  else if(s.pending){const c=s.pending.card;if(s.pending.source==='discard'){const t=eligible(active(s))[0];if(t){active(s).hand[t.slot]=c;s.discard.push(t.card);revealToAll(s,t.card);}else s.discard.push(c);}else{s.discard.push(c);revealToAll(s,c);}s.pending=null;}
  if(s.phase==='playing')nextTurn(s,now);s.version++;return s;
}
export function rankLabel(rank){return ({1:'A',11:'J',12:'Q',13:'K'})[rank]||String(rank);}
export function view(state,pid,now=Date.now()) {
  const visible=(p,c,slot)=>state.phase!=='playing'||c.frozen||state.reveals.some(r=>r.id===c.id&&r.until>now)||(p.id===pid&&state.peek?.playerId===pid&&state.peek.slot===slot&&state.peek.until>now);
  const publicCard=c=>({...c});
  return {version:state.version,round:state.round,phase:state.phase,stage:state.stage,turn:state.turn,turnNumber:state.turnNumber,hostId:state.hostId,settings:copy(state.settings),deadline:state.deadline,deckCount:state.deck.length,discard:state.discard.map(publicCard),players:state.players.map(p=>({id:p.id,name:p.name,bot:p.bot,score:p.score,matchLocked:p.matchLocked,hand:p.hand.map((c,slot)=>!c?null:visible(p,c,slot)?publicCard(c):{id:c.id,frozen:false,hidden:true})})),pending:state.pending?{owner:state.pending.owner,source:state.pending.source,card:state.pending.owner===pid?publicCard(state.pending.card):{id:state.pending.card.id,hidden:true}}:null,power:copy(state.power),peek:state.peek?copy(state.peek):null,results:copy(state.results),log:[...state.log]};
}
export function botAction(state,pid,now=Date.now()) {
  const p=player(state,pid);if(!p||state.phase!=='playing')return null;
  const t=top(state),known=(c)=>c.frozen?c:p.known[c.id];
  if(t&&!p.matchLocked){const matches=eligible(p).filter(x=>known(x.card)?.rank===t.rank);if(matches.length)return{type:'match',slots:matches.map(x=>x.slot),topId:t.id,expectedCards:matches.map(x=>x.card.id)};}
  if(pid!==state.turn)return null;
  if(state.peek)return null;
  if(state.stage==='draw'){
    const hand=p.hand.filter(Boolean);const allKnown=hand.every(c=>known(c));const estimate=hand.reduce((sum,c)=>sum+(known(c)?value(known(c)):7),0);
    if((allKnown&&estimate<=10)||(state.turnNumber>state.players.length*10&&estimate<=20)||state.turnNumber>state.players.length*24)return{type:'dutch'};
    return{type:'draw',pile:'middle'};
  }
  if(state.stage==='resolve'){
    const c=state.pending.card;if(c.rank>=11&&hasTargets(state,c.rank,pid))return{type:'power'};
    const options=eligible(p).sort((a,b)=>(known(b.card)?value(known(b.card)):7)-(known(a.card)?value(known(a.card)):7));
    if(options.length&&(state.pending.source==='discard'||value(c)<(known(options[0].card)?value(known(options[0].card)):7)))return{type:'replace',slot:options[0].slot,cardId:options[0].card.id};
    return{type:'discard'};
  }
  if(state.stage==='power'){
    const rank=state.power.rank;let targets;
    if(rank===11)targets=[eligible(p).sort((a,b)=>Number(!!known(a.card))-Number(!!known(b.card)))[0]];
    if(rank===13)targets=[state.players.filter(o=>o.id!==pid).flatMap(eligible)[0]];
    if(rank===12){const groups=state.players.map(eligible).filter(a=>a.length);targets=[groups[0][0],groups[1][0]];}
    return{type:'target',targets:targets.map(t=>({playerId:t.playerId,slot:t.slot,cardId:t.card.id}))};
  }
  return null;
}
