// Checks the security rules: every write made in the two-player run must be allowed, and a set of cheats refused.
import fs from'fs';import targaryen from'targaryen';
const rules=JSON.parse(fs.readFileSync(new URL('../database.rules.json',import.meta.url)));
const log=JSON.parse(fs.readFileSync(new URL('./writes.json',import.meta.url)));
const can=(before,uid,u,now)=>targaryen.database(rules,before||{},now).as(uid?{uid}:null).update('/',u,now);
let bad=0;
for(const w of log){const r=can(w.before,w.uid,w.u,w.now);if(!r.allowed){bad++;if(bad<6)console.log('REFUSED',JSON.stringify(w.u).slice(0,300),'\n',r.info?.slice(-500))}}
console.log('real writes',log.length,'refused',bad);
const now=Date.now(),G='games/abcdefghijkl',seat=(u,n)=>({uid:u,nick:n});
const base={slots:{0:'ann',1:'bob',2:'cat'},players:{ann:{nick:'Ann',slot:'0'},bob:{nick:'Bob',slot:'1'},cat:{nick:'Cat',slot:'2'}},games:{abcdefghijkl:{seats:{0:seat('ann','Ann'),1:seat('bob','Bob')},play:{m:'06',at:now-1000}}}};
const full={slots:Object.fromEntries([...Array(50).keys()].map(i=>[i,'u'+i])),players:{}};
const open=structuredClone(base);delete open.games.abcdefghijkl.seats[1];open.games.abcdefghijkl.play.m='';
const late=structuredClone(base);late.games.abcdefghijkl.play.at=now-400000;
const t=[
 ['good move',1,base,'ann',{[G+'/play']:{m:'061',at:now}}],
 ['move out of turn',0,base,'bob',{[G+'/play']:{m:'067',at:now}}],
 ['move by a stranger',0,base,'cat',{[G+'/play']:{m:'061',at:now}}],
 ['move by nobody',0,base,null,{[G+'/play']:{m:'061',at:now}}],
 ['play from the other side',0,base,'ann',{[G+'/play']:{m:'067',at:now}}],
 ['rewrite history',0,base,'ann',{[G+'/play']:{m:'171',at:now}}],
 ['two moves at once',0,base,'ann',{[G+'/play']:{m:'0617',at:now}}],
 ['fake the clock',0,base,'ann',{[G+'/play']:{m:'061',at:now-900000}}],
 ['resign for the other player',0,base,'ann',{[G+'/end']:{lose:1,why:'resign'}}],
 ['resign',1,base,'ann',{[G+'/end']:{lose:0,why:'resign'}}],
 ['claim time too early',0,base,'bob',{[G+'/end']:{lose:0,why:'time'}}],
 ['claim time after 5 minutes',1,late,'bob',{[G+'/end']:{lose:0,why:'time'}}],
 ['claim time on own turn',0,late,'ann',{[G+'/end']:{lose:1,why:'time'}}],
 ['delete a running game',0,base,'ann',{[G]:null}],
 ['take a seat already taken',0,base,'cat',{[G+'/seats/1']:seat('cat','Cat')}],
 ['join an open game',1,open,'cat',{[G+'/seats/1']:seat('cat','Cat'),[G+'/play']:{m:'',at:now}}],
 ['join under a false name',0,open,'cat',{[G+'/seats/1']:seat('cat','Ann')}],
 ['play both seats',0,open,'ann',{[G+'/seats/1']:seat('ann','Ann')}],
 ['join without a nickname',0,open,'zed',{[G+'/seats/1']:seat('zed','Zed')}],
 ['sign up',1,base,'zed',{'slots/3':'zed','players/zed':{nick:'Zed',slot:'3'}}],
 ['51st player',0,full,'zed',{'slots/50':'zed','players/zed':{nick:'Zed',slot:'50'}}],
 ['steal a place',0,full,'zed',{'slots/4':'zed','players/zed':{nick:'Zed',slot:'4'}}],
 ['sign up without a place',0,base,'zed',{'players/zed':{nick:'Zed',slot:'3'}}],
 ['take a second place',0,base,'ann',{'slots/9':'ann'}],
 ['free a place but keep playing',0,base,'ann',{'slots/0':null}],
 ['delete account',1,base,'ann',{'slots/0':null,'players/ann':null}],
 ['leave the place behind',0,base,'ann',{'players/ann':null}],
 ['code in a nickname',0,base,'zed',{'slots/3':'zed','players/zed':{nick:'<b>x',slot:'3'}}],
 ['edit another player',0,base,'ann',{'players/bob/nick':'Bad'}],
 ['write anywhere else',0,base,'ann',{'junk':1}]];
let wrong=0;for(const[n,want,b,u,w]of t){const r=can(b,u,w,now);if(r.allowed!==!!want){wrong++;console.log('WRONG',n,'allowed =',r.allowed,r.info?.slice(-400))}}
const rd=(u,p)=>targaryen.database(rules,base,now).as(u?{uid:u}:null).read(p).allowed;
for(const[u,p,want]of[['ann','players/ann',true],['ann','players/bob',false],['ann','players',false],[null,'games/abcdefghijkl',false],['ann','games',false],[null,'slots',false]])if(rd(u,p)!==want){wrong++;console.log('WRONG read',u,p)}
console.log('cheat checks',t.length+6,'wrong',wrong);process.exit(bad||wrong?1:0);
