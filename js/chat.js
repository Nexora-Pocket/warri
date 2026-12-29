// One open chat for everyone here. The limits (length, speed, no links or phone numbers) are also in database.rules.json.
import{TS}from'./backend.js';
import{blocked}from'./config.js';
const $=i=>document.getElementById(i),DAY=86400000,CONTACT=/https?:|www[.]|[.](com|net|org|io|ly|me|gg|ag)|@|([0-9][ ().-]*){7}/i;
const words=new RegExp(blocked.map(w=>w.replace(/[^a-z0-9]/gi,'\\$&')).join('|')||'$^','gi');
export const bad=t=>t.search(words)>=0;
let db,uid,me,offs=[],all={},hidden=new Set(),lastSent=0;
export function startChat(pick){$('chat').hidden=false;$('joinchat').onclick=pick}
export function joinChat(d,u,m){me=m;if(offs.length)return;db=d;uid=u;$('joinchat').hidden=true;$('say').hidden=false;
  offs=[db.last('chat',60,v=>{all=v||{};draw()}),db.watch('slots',v=>{const n=Object.values(v||{}).filter(x=>x&&db.now()-x.at<180000).length;$('here').textContent=n===1?'1 here now':n+' here now'},()=>{}),db.watch('settings/chatOff',v=>{$('line').disabled=!!v;$('line').placeholder=v?'Chat is closed for now':'Say something'},()=>{})]}
export function leaveChat(){offs.forEach(f=>f());offs=[];all={};me=null;$('log').replaceChildren();$('here').textContent='';$('say').hidden=true;$('joinchat').hidden=false}
function draw(){const box=$('log'),low=box.scrollHeight-box.scrollTop-box.clientHeight<60;
  box.replaceChildren(...Object.values(all).filter(m=>m&&!hidden.has(m.uid)&&db.now()-m.at<DAY).sort((a,b)=>a.at-b.at).map(m=>{
    const p=document.createElement('p'),b=document.createElement('button');b.type='button';b.textContent=m.nick;if(m.uid===uid){p.className='me';b.disabled=true}else{b.title='Hide '+m.nick;b.onclick=()=>{if(confirm(`Hide all messages from ${m.nick}?`)){hidden.add(m.uid);draw()}}}
    p.append(b,m.t.replace(words,x=>'*'.repeat(x.length)));return p}));
  if(low)box.scrollTop=box.scrollHeight}
$('say').onsubmit=async e=>{e.preventDefault();const t=$('line').value.trim(),err=x=>{$('ce').textContent=x};err('');if(!t||!me)return;
  if(CONTACT.test(t))return err('Links, email addresses and phone numbers are not allowed here.');
  if(Date.now()-lastSent<2500)return err('Give it a couple of seconds between messages.');
  const id=db.now().toString(36).padStart(9,'0').slice(-9)+Math.random().toString(36).slice(2).padEnd(5,'0').slice(0,5),u={['chat/'+id]:{uid,nick:me.nick,t,at:TS},['talk/'+uid]:TS};
  for(const[k,m]of Object.entries(all))if(m&&db.now()-m.at>DAY+60000)u['chat/'+k]=null; // tidy up day-old messages
  lastSent=Date.now();$('line').value='';
  try{await db.update(u);$('log').scrollTop=1e9}catch{$('line').value=t;lastSent=0;err('That did not send. Wait a moment and try again.')}};
