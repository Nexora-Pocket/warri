// The board, sound and local games. Online play plugs in through the `net` object.
import{start,turn,legal,sum,replay}from'./engine.js';
import{think}from'./cpu.js';
import{openOnline,resumeOnline}from'./online.js';
const $=i=>document.getElementById(i),KEY='saltgrape-warri-2';
let G={...start(),mode:1,past:[]},net=null,busy=false,run=0,note='',sound=true,actx=null;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const name=p=>net?net.names[p]+(p===net.me?' (you)':''):G.mode?(p?'Computer':'You'):p?'Top player':'Bottom player';
const flip=()=>net&&net.me===1?1:0; // online, your own side is always at the bottom
const save=()=>{if(!net)try{localStorage.setItem(KEY,JSON.stringify({G,sound}))}catch{}};
const okState=g=>g&&[0,1,2,3].includes(g.mode)&&Array.isArray(g.b)&&g.b.length===12&&Array.isArray(g.c)&&Array.isArray(g.past)&&g.seen&&g.b.concat(g.c).every(Number.isInteger)&&g.b.concat(g.c).reduce((a,b)=>a+b,0)===48;
/* ---- drawing ---- */
const dot=(x,y,r,i)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${i%3?'#d9d3b8':'#bcc4b0'}" stroke="#5a5a48" stroke-width="1.5"/>`;
const seeds=n=>{const k=Math.min(n,20),r=n>12?8:n>6?9.5:11;let o='';for(let i=0;i<k;i++){const d=k===1?0:(n>12?34:30)*Math.sqrt((i+.45)/k),a=i*2.39996+.6;o+=dot(50+d*Math.cos(a),52+d*Math.sin(a),r,i)}return`<svg viewBox="0 0 100 100" aria-hidden="true">${o}</svg>`};
const heap=n=>{let o='';for(let i=0;i<n;i++){const d=Math.sqrt((i+.45)/Math.max(n,10)),a=i*2.39996+.6;o+=dot(50+30*d*Math.cos(a),150+(n>12?112:60)*d*Math.sin(a),11,i)}return`<svg viewBox="0 0 100 300">${o}</svg>`};
const pits=[];let laid=-1;
for(let i=0;i<12;i++){const e=document.createElement('button'),bowl=document.createElement('span'),n=document.createElement('span');bowl.className='bowl';n.className='n';e.append(bowl,n);e.onclick=()=>choose(i);pits[i]={e,bowl,n,v:-1}}
function lay(){const f=flip();if(laid===f)return;laid=f;for(let k=0;k<6;k++){const lo=pits[f*6+k],hi=pits[(1-f)*6+5-k];lo.e.append(lo.bowl,lo.n);hi.e.append(hi.n,hi.bowl);$('bot').append(lo.e);$('top').append(hi.e)}}
function put(i,v){const p=pits[i];if(p.v!==v){p.v=v;p.bowl.innerHTML=seeds(v);p.n.textContent=v}}
const human=()=>G.over===null&&!busy&&(net?net.live&&G.t===net.me:!(G.mode&&G.t===1));
function result(){
  if(net&&net.end){const l=net.end.lose;return l===net.me?(net.end.why==='time'?'You ran out of time.':'You resigned.')+` ${net.names[1-l]} wins.`:`${net.names[l]} ${net.end.why==='time'?'ran out of time':'resigned'}. You win!`}
  if(G.over===null)return'';const[a,b]=G.c;if(G.over==='draw')return'A draw, 24 each.';
  const w=G.over,s=`${Math.max(a,b)} to ${Math.min(a,b)}.`;return(net?w===net.me:G.mode&&!w)?`You win, ${s}`:`${net?net.names[w]:name(w)} wins, ${s}`}
function draw(){
  lay();const L=human()?legal(G):[],done=result();
  pits.forEach((p,i)=>{put(i,G.b[i]);const can=L.includes(i);p.e.className='pit'+(can?' can':'')+(i===G.last?' from':'');p.e.disabled=!can;p.e.setAttribute('aria-label',`${name(i/6|0)}, house ${i%6+1}, ${G.b[i]} seeds`)});
  for(const p of[0,1]){const q=p^flip(),w=$('w'+q),s=$('s'+q);w.querySelector('b').textContent=name(p);w.querySelector('i').style.width=Math.min(100,G.c[p]*4)+'%';w.querySelector('strong').textContent=G.c[p];w.classList.toggle('on',!done&&G.t===p);s.querySelector('.well').innerHTML=heap(G.c[p]);s.querySelector('.n').textContent=G.c[p]}
  $('local').hidden=!!net;$('live').hidden=!net;$('undo').disabled=busy||!G.past.length;$('hint').disabled=!human();
  document.querySelectorAll('.snd').forEach(b=>{b.textContent=sound?'Sound on':'Sound off';b.setAttribute('aria-pressed',sound)});
  if(net){$('quit').textContent=done||net.bad?'Leave':net.canClaim?'Claim win':'Resign';$('quit').classList.toggle('hot',!!net.canClaim&&!done);$('more').disabled=!done;$('more').textContent=net.offered?'Accept rematch':'Play again';$('more').classList.toggle('hot',!!net.offered)}
  $('msg').textContent=done||(net&&net.bad)||(note?note+' ':'')+(net?(G.t===net.me?'Your turn.':`Waiting for ${net.names[G.t]}.`)+(net.away?` ${net.names[1-net.me]} lost connection.`:''):G.mode?(G.t?'Computer is thinking.':'Your turn. Pick a house.'):name(G.t)+"'s turn.")}
function tick(f,len=.05){if(!sound)return;try{actx=actx||new(window.AudioContext||webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f/2,t+len);g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+len)}catch{}}
/* ---- a turn ---- */
async function choose(i){if(!human()||!legal(G).includes(i))return;if(net){busy=true;draw();const n=net;try{await n.send(i)}catch{if(net===n)note='That move did not go through. Check your connection and try again.'}busy=false;if(net===n){draw();sync()}}else await move(i)}
async function move(i){
  const id=run,who=G.t,b0=G.b,{state,r}=turn(G,i);busy=true;note='';
  const past=net?[]:[...G.past,{b:G.b,c:G.c,t:G.t,last:G.last,seen:G.seen,over:null}].slice(-200);
  pits.forEach(p=>{p.e.disabled=true;p.e.className='pit'});pits[i].e.classList.add('from');$('undo').disabled=$('hint').disabled=true;
  const you=(net?who===net.me:G.mode&&!who),nm=you?'You':net?net.names[who]:name(who);
  $('msg').textContent=`${nm} ${you?'sow':'sows'} ${b0[i]} seed${b0[i]===1?'':'s'}.`;
  const v=b0.slice();v[i]=0;put(i,0);const slow=matchMedia('(prefers-reduced-motion:reduce)').matches?0:r.path.length>10?120:190;
  // the move is settled and saved first, so closing the page mid-animation loses nothing
  G={...G,...state,past};note=r.got?`${nm} captured ${r.got}.`:r.slam?'That would take every seed, so nothing is captured.':'';save();
  for(const p of r.path){await wait(slow);if(id!==run)return;put(p,++v[p]);pits[p].e.classList.add('drop');tick(420+v[p]*25);setTimeout(()=>pits[p].e.classList.remove('drop'),150)}
  if(r.took.length){await wait(slow&&300);for(const p of r.took){if(id!==run)return;pits[p].e.classList.add('take');tick(760,.14);await wait(slow&&260)}if(id!==run)return}
  busy=false;draw();if(net)sync();else if(G.over===null&&G.mode&&G.t===1)cpu()}
async function cpu(){const id=run;busy=true;draw();await wait(450);if(id!==run)return;const i=think(G,G.mode);busy=false;await move(i)}
/* ---- online: catch the board up with the shared list of moves ---- */
async function sync(){
  if(!net||busy)return;const m=net.moves,h=net.shown;if(m===h)return draw();
  const s=replay(m);if(!s){net.bad='The other side sent a move that breaks the rules, so this game has stopped.';net.live=false;return draw()}
  if(m.length===h.length+1&&m.startsWith(h)){net.shown=m;await move(parseInt(m.at(-1),12))}
  else{run++;busy=false;note='';G={...s,mode:0,past:[]};net.shown=m;draw()}}
const app={
  begin(n){run++;busy=false;note='';net=n;n.shown='';G={...start(),mode:0,past:[]};draw();sync()},
  update(){if(net){draw();sync()}},
  isOver:()=>G.over!==null,
  end(){if(!net)return;net=null;run++;busy=false;note='';boot()}};
function local(m){run++;busy=false;note='';net=null;G={...start(),mode:m,past:[]};save();draw()}
function boot(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&okState(d.G)){G=d.G;sound=d.sound!==false}else G={...start(),mode:1,past:[]}}catch{}draw();if(G.over===null&&G.mode&&G.t===1)cpu()}
$('undo').onclick=()=>{if(busy||!G.past.length)return;run++;const past=G.past.slice();let s;do s=past.pop();while(G.mode&&s.t===1&&past.length);G={...G,...s,past};note='';save();draw()};
$('hint').onclick=()=>{if(!human())return;const i=think(G,2);pits[i].e.classList.add('tip');$('msg').textContent=`Try house ${i%6+1}, the one with ${G.b[i]} seed${G.b[i]===1?'':'s'}.`};
document.querySelectorAll('.snd').forEach(b=>b.onclick=()=>{sound=!sound;save();draw();tick(520)});
document.querySelectorAll('.help').forEach(b=>b.onclick=()=>$('rules').scrollIntoView({behavior:'smooth'}));
$('quit').onclick=()=>net?.quit();$('more').onclick=()=>net?.again();
$('new').onclick=()=>{if(net)net.quit();else $('dlg').showModal()};
$('dlg').onclick=e=>{const m=e.target.dataset?.m;if(m===undefined)return;$('dlg').close();if(m==='net')openOnline(app);else if(m!=='x')local(+m)};
boot();resumeOnline(app);
window.warri={state:()=>G,choose,app};
