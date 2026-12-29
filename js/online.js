// Sign-in, the lobby and live games. Everything here must also be allowed by database.rules.json.
import{connect,TS}from'./backend.js';
import{replay}from'./engine.js';
const $=i=>document.getElementById(i),MAX=50,LIMIT=300000; // players, and 5 minutes a move
const PLACES=['Saint George','Saint John','Saint Mary','Saint Paul','Saint Peter','Saint Philip','Barbuda','Elsewhere in Caribbean','Africa','North America','UK and Europe','Rest of the world'];
let db,app,uid=null,me=null,screen='',cur=null,search=null,ready;
const newId=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>'abcdefghijklmnopqrstuvwxyz012345'[x&31]).join('');
const inviteId=()=>(location.hash.match(/^#play=([a-z0-9]{12})$/)||[])[1];
const dropInvite=()=>{if(inviteId())history.replaceState(null,'',location.pathname+location.search)};
const fail=t=>{$('ne').textContent=t||''};
/* ---- dialog ---- */
function show(title,parts){fail();$('nt').textContent=title;$('nb').replaceChildren(...parts);if(!$('net').open)$('net').showModal()}
const el=(t,text,o={})=>Object.assign(document.createElement(t),{textContent:text},o);
const para=t=>el('p',t),shut=()=>{if($('net').open)$('net').close()};
function btn(text,f,cls=''){const b=el('button',text,{className:cls,type:'button'});b.onclick=async()=>{fail();b.disabled=true;try{await f()}catch(e){console.warn(e);
  fail(/popup-closed|cancelled/.test(e?.code)?'Sign-in was closed before it finished.':/popup-blocked/.test(e?.code)?'Your browser blocked the sign-in window. Allow pop-ups and try again.':e?.say||'Something went wrong. Check your connection and try again.')}b.disabled=false};return b}
const say=t=>Object.assign(Error(t),{say:t});
const closeBtn=t=>btn(t||'Close',()=>{shut();dropInvite()},'no');
$('net').addEventListener('cancel',e=>{if(search)e.preventDefault()});
/* ---- start-up ---- */
const link=()=>ready??=connect().then(d=>{db=d;if(!db)return;return new Promise(ok=>db.onUser(async u=>{
  uid=u?.uid||null;me=null;if(uid)try{me=await db.get('players/'+uid)}catch{}ok();if(screen)home()}))}).catch(e=>{ready=null;throw e});
export async function openOnline(a){app=a;screen='on';show('Play online',[para('Connecting.')]);
  try{await link()}catch(e){console.warn(e);return show('Play online',[para('Could not connect. Check your internet and try again.'),closeBtn()])}home()}
export async function resumeOnline(a){app=a;
  if(inviteId())return openOnline(a);
  if(localStorage.getItem('warri-online')){try{await link();if(me?.game)await enter(me.game)}catch{}}}
function home(){
  if(cur||search)return;
  if(!db)return show('Online play is coming soon',[para('For now you can play the computer, or a friend on the same screen.'),closeBtn()]);
  if(!uid)return show('Play online',[para('Sign in to play warri live with people anywhere. Other players see only your nickname and where you play from.'),btn(db.demo?'Try the demo (no sign-in)':'Sign in with Google',()=>db.signIn()),para('')
    ,Object.assign(el('a','What we keep about you'),{href:'privacy.html'}),closeBtn()]);
  if(!me)return signUp();
  const inv=inviteId();
  show(`Hello, ${me.nick}`,[...(inv?[para('You have been invited to a game.'),btn('Join the game',()=>join(inv),'two')]:[]),
    ...(me.game?[btn('Back to your game',async()=>{if(!await enter(me.game))throw say('That game has finished.')},'two')]:[]),
    btn('Play now',find,inv||me.game?'':'two'),btn('Invite a friend',invite),btn('Sign out',()=>{localStorage.removeItem('warri-online');return db.signOut()},'no'),btn('Delete my account',confirmDelete,'no'),closeBtn()])}
function signUp(){
  const nick=el('input','',{maxLength:16,autocomplete:'off',required:true}),from=document.createElement('select');from.append(...['Rather not say',...PLACES].map(p=>el('option',p,{value:p==='Rather not say'?'':p})));
  const wrap=(t,x)=>{const l=el('label',t);l.append(x);return l};
  show('Pick a nickname',[para("Don't use your full name. Other players will see this."),wrap('Nickname',nick),wrap('Playing from',from),btn('Start playing',async()=>{
    const n=nick.value.trim().replace(/\s+/g,' ');if(!/^[^<>&]{2,16}$/.test(n))throw say('Use 2 to 16 characters, without < > or &.');
    await claim(n,from.value);localStorage.setItem('warri-online','1');home()},'two'),btn('Sign out',()=>db.signOut(),'no')]);nick.focus()}
// One of 50 numbered places. The database refuses a place that is taken, so the limit holds even if two people join at once.
async function claim(nick,from){
  for(let t=0;t<6;t++){const s=await db.get('slots')||{},free=[...Array(MAX).keys()].filter(i=>s[i]==null);if(!free.length)throw say('Warri is full for now. Please try again another day.');
    const n=String(free[Math.random()*free.length|0]),p={nick,slot:n,...(from?{from}:{})};
    try{await db.update({['slots/'+n]:uid,['players/'+uid]:p});me=p;return}catch(e){if(t===5)throw e}}}
function confirmDelete(){show('Delete your account?',[para('This removes your nickname, your place and your sign-in from this game. It cannot be undone.'),btn('Yes, delete it',async()=>{
  const finish=await db.deleteUser();if(me.game){const g=me.game;const o=await db.get('games/'+g).catch(()=>null);if(o)await leaveGame(g,o)}
  await db.update({['players/'+uid]:null,['slots/'+me.slot]:null});localStorage.removeItem('warri-online');me=null;await finish()},'two'),btn('Keep it',()=>home(),'no')])}
/* ---- finding a game ---- */
const seat=()=>({uid,nick:me.nick,...(me.from?{from:me.from}:{})});
const mySeat=g=>g?.seats?[0,1].find(s=>g.seats[s]?.uid===uid):undefined;
async function make(){const id=newId();await db.update({['games/'+id]:{seats:{[Math.random()<.5?0:1]:seat()},play:{m:'',at:TS}},['players/'+uid+'/game']:id});me.game=id;return id}
async function clearOld(){if(!me.game)return;const id=me.game,g=await db.get('games/'+id);if(g&&g.seats&&g.seats[0]&&g.seats[1]&&!g.end&&replay(g.play.m)?.over===null)throw say('You still have a game going. Go back to it, or resign it first.');await leaveGame(id,g)}
async function find(){
  await clearOld();const id=await make();let other=null;search={id};
  const queue=()=>db.tx('wait',w=>{other=null;if(w&&w.uid!==uid&&db.now()-w.at<600000){other=w.game;return null}if(w&&w.uid!==uid)return{uid,game:id,at:TS};return{uid,game:id,at:TS}});
  await queue();
  if(other){search=null;await db.update({['games/'+id]:null});if(await take(other))return;return find()}
  waiting(id,'Looking for a player','Stay on this page. The game starts as soon as someone else presses Play now.',queue)}
async function invite(){await clearOld();const id=await make(),url=location.origin+location.pathname+location.search+'#play='+id;search={id};
  const box=el('input','',{readOnly:true,value:url});box.setAttribute('aria-label','Invite link');box.onfocus=()=>box.select();
  const b=btn(navigator.share?'Share the link':'Copy the link',async()=>{if(navigator.share)await navigator.share({title:'Play warri with me',url}).catch(()=>{});else{await navigator.clipboard.writeText(url);b.textContent='Copied'}});
  waiting(id,'Invite a friend','Send this link to one person. The game starts when they join, so stay on this page.',null,[box,b])}
function waiting(id,title,text,queue,extra=[]){
  const undrop=queue&&db.dropRemove('wait'),s=search;let timer;
  const offQ=queue&&db.watch('wait',w=>{clearTimeout(timer);if(!w)timer=setTimeout(()=>{if(search===s)queue().then(()=>db.dropRemove('wait')).catch(()=>{})},3000)});
  const off=db.watch('games/'+id+'/seats',x=>{if(x&&x[0]&&x[1]&&search===s){stop();enter(id)}});
  const stop=()=>{clearTimeout(timer);off();offQ?.();undrop?.();search=null};
  show(title,[para(text),...extra,btn('Cancel',async()=>{stop();if(queue)await db.tx('wait',w=>!w||w.uid===uid?null:undefined).catch(()=>{});await db.update({['games/'+id]:null,['players/'+uid+'/game']:null}).catch(()=>{});delete me.game;home()},'no')])}
async function take(id){ // sit in the empty seat
  const g=await db.get('games/'+id);if(!g||!g.seats)return false;if(mySeat(g)!==undefined)return enter(id);
  const s=[0,1].find(k=>!g.seats[k]);if(s===undefined)return false;
  try{await db.update({['games/'+id+'/seats/'+s]:seat(),['games/'+id+'/play']:{m:'',at:TS},['players/'+uid+'/game']:id})}catch{return false}
  me.game=id;return enter(id)}
async function join(id){if(me.game&&me.game!==id)await clearOld();if(!await take(id)){dropInvite();home();fail('That game is already full or has been closed.')}else dropInvite()}
/* ---- a live game ---- */
async function enter(id){
  const g=await db.get('games/'+id),s=mySeat(g);if(s===undefined||!g.seats[0]||!g.seats[1])return false;
  cur?.stop();shut();const o=1-s;let last=g;
  const n={me:s,names:[g.seats[0].nick,g.seats[1].nick],moves:g.play.m,live:true,
    send:i=>db.update({['games/'+id+'/play']:{m:n.moves+i.toString(12),at:TS}}),
    async quit(){const over=n.end||n.bad||app.isOver();
      if(over)return leave();
      if(n.canClaim)return db.update({['games/'+id+'/end']:{lose:o,why:'time'}}).catch(()=>{});
      show('Resign this game?',[para(`${n.names[o]} will win.`),btn('Resign',async()=>{await db.update({['games/'+id+'/end']:{lose:s,why:'resign'}});shut()},'two'),btn('Keep playing',shut,'no')])},
    async again(){const x=last?.next;if(x){stop();await leaveGame(id,last).catch(()=>{});if(!await take(x)){app.end();screen='on';home();fail('They have left. Try Play now.')}return}
      stop();const nid=await make();await db.update({['games/'+id+'/next']:nid,['games/'+id+'/done/'+s]:true}).catch(()=>{});app.end();search={id:nid};waiting(nid,'Play again',`Waiting for ${n.names[o]} to accept.`,null)}};
  const check=()=>{const was=n.canClaim;n.canClaim=!n.end&&!app.isOver()&&n.moves.length%2===o&&db.now()-last.play.at>LIMIT;if(was!==n.canClaim)app.update()};
  const offPres=db.presence(`games/${id}/on/${s}`),clock=setInterval(check,5000);
  const off=db.watch('games/'+id,x=>{if(!x)return;last=x;n.moves=x.play.m;n.end=x.end||null;if(n.end)n.live=false;n.away=typeof x.on?.[o]==='number'&&!n.end;n.offered=!!x.next&&!x.done?.[s];check();app.update()},()=>{});
  const stop=()=>{off();offPres();clearInterval(clock);cur=null};
  const leave=async()=>{stop();await leaveGame(id,last).catch(()=>{});app.end();screen='on';home()};
  cur={id,stop};screen='on';app.begin(n);return true}
// Leave tidily. When both players have left, or nobody ever joined, the game is erased.
async function leaveGame(id,g){
  const s=mySeat(g),u={['players/'+uid+'/game']:null};delete me.game;
  if(s!==undefined){if(!g.seats[1-s])u['games/'+id]=null;
    else{if(!g.end&&replay(g.play.m)?.over===null)u['games/'+id+'/end']={lose:s,why:'resign'};u['games/'+id+'/done/'+s]=true}}
  await db.update(u);
  if(s!==undefined&&g.seats[1-s]){const x=await db.get('games/'+id);if(x?.done?.[0]&&x.done[1])await db.update({['games/'+id]:null})}}
