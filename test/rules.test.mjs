// Random full games: 48 seeds always, every game ends, and replaying the move list gives the same board.
import{start,turn,legal,replay}from'../js/engine.js';
let n=0,longest=0,res={0:0,1:0,draw:0};
for(let g=0;g<3000;g++){let s=start(),m='';while(s.over===null){const L=legal(s);if(!L.length)throw Error('stuck '+m);const i=L[Math.random()*L.length|0];m+=i.toString(12);s=turn(s,i).state;
  if(s.b.concat(s.c).reduce((a,b)=>a+b)!==48)throw Error('seeds lost '+m);if(m.length>1900)throw Error('too long')}
  if(!/^([0-5][6-9ab])*[0-5]?$/.test(m))throw Error('turn order '+m);const r=replay(m);if(!r||r.b.join()!==s.b.join()||r.over!==s.over)throw Error('replay '+m);res[s.over]++;longest=Math.max(longest,m.length);n++}
if(replay('00')!==null||replay('7')!==null)throw Error('accepted an illegal move');
console.log('engine ok',n,'games, longest',longest,res);
