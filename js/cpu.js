import{play,legal,sum}from'./engine.js';
let stop=0,nodes=0;
const weak=(b,p)=>{let w=0;for(let i=p*6;i<p*6+6;i++)if(b[i]===1||b[i]===2)w+=2;return w};
function ab(s,d,a,z){
  const me=s.t,won=s.c[me]>24||s.c[1-me]>24,L=won?[]:legal(s);
  if(!L.length){const e=s.c[me]+(won?0:sum(s.b,me)),f=s.c[1-me]+(won?0:sum(s.b,1-me));return e>24?1000+d:f>24?-1000-d:0}
  if(d<=0)return(s.c[me]-s.c[1-me])*10+L.length-weak(s.b,me)+weak(s.b,1-me);
  if(!(++nodes&511)&&performance.now()>stop)throw 0;
  const k=L.map(i=>play(s,i)).sort((x,y)=>y.got-x.got);
  for(const n of k){const v=-ab(n,d-1,-z,-a);if(v>a)a=v;if(a>=z)break}return a}
export function think(s,lv){ // 1 easy, 2 medium, 3 hard
  const L=legal(s);if(L.length<2)return L[0];
  if(lv===1&&Math.random()<.35)return L[Math.random()*L.length|0];
  const max=lv===1?1:lv===2?4:30;stop=performance.now()+(lv===3?600:400);let best=L[0],order=L.slice().sort(()=>Math.random()-.5);
  try{for(let d=1;d<=max;d++){let a=-1e9;for(const i of order){const v=-ab(play(s,i),d-1,-1e9,-a);if(v>a){a=v;best=i}}
    order=[best,...order.filter(i=>i!==best)];if(a>=1000||a<=-1000)break}}catch(e){if(e!==0)throw e}
  return best}
