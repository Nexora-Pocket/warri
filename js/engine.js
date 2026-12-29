// Warri rules, shared by every way of playing. Houses 0-5 are seat 0's, 6-11 are seat 1's.
// To change to local house rules, change this file only.
export const mine=(p,i)=>(i/6|0)===p;
export const sum=(b,p)=>{let s=0;for(let i=p*6;i<p*6+6;i++)s+=b[i];return s};
export const start=()=>({b:Array(12).fill(4),c:[0,0],t:0,seen:{},over:null,last:-1});
export function play(s,i){ // sow and capture
  const b=s.b.slice(),c=s.c.slice(),path=[],took=[];let n=b[i],p=i;b[i]=0;
  while(n){p=(p+1)%12;if(p===i)continue;b[p]++;n--;path.push(p)}
  let q=p,t=0;const o=1-s.t;
  while(mine(o,q)&&(b[q]===2||b[q]===3)){took.push(q);t+=b[q];if(q===o*6)break;q--}
  let slam=false;if(t&&t===sum(b,o)){slam=true;took.length=0;t=0}
  for(const h of took)b[h]=0;c[s.t]+=t;
  return{b,c,t:o,path,took,got:t,slam}}
export function legal(s){const r=[],need=sum(s.b,1-s.t)===0;
  for(let i=s.t*6;i<s.t*6+6;i++)if(s.b[i]&&(!need||sum(play(s,i).b,1-s.t)>0))r.push(i);return r}
// One full turn: the new state (over = 0, 1 or 'draw' when finished) and what to animate.
export function turn(s,i){
  const r=play(s,i),seen=r.got?{}:{...s.seen},k=r.b.join()+'/'+r.t;seen[k]=(seen[k]||0)+1;
  const n={b:r.b,c:r.c,t:r.t,seen,over:null,last:i};
  if(n.c[0]<25&&n.c[1]<25&&(seen[k]>2||!legal(n).length)){for(const p of[0,1])n.c[p]+=sum(n.b,p);n.b=Array(12).fill(0)}
  const[a,b]=n.c;if(a>24||b>24||a+b===48)n.over=a===b?'draw':a>b?0:1;
  return{state:n,r}}
// Online games are stored as a string of houses, one character a move (0-9, a, b). Null if a move breaks the rules.
export function replay(m){let s=start();for(const ch of m){const i=parseInt(ch,12);if(s.over!==null||!legal(s).includes(i))return null;s=turn(s,i).state}return s}
