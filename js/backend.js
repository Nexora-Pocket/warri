// The only file that talks to the database. Same small set of calls for Firebase and for the two-tab demo.
import{firebaseConfig}from'./config.js';
export const TS='__now__';
export const isReady=()=>!!firebaseConfig||new URLSearchParams(location.search).has('demo');
export async function connect(){
  if(new URLSearchParams(location.search).has('demo'))return demo();
  return firebaseConfig?firebase():null}

async function firebase(){
  const[A,U,D]=await Promise.all([import('../vendor/firebase-app.js'),import('../vendor/firebase-auth.js'),import('../vendor/firebase-database.js')]);
  const app=A.initializeApp(firebaseConfig),auth=U.getAuth(app),db=D.getDatabase(app),at=p=>D.ref(db,p);
  const fix=v=>v===TS?D.serverTimestamp():v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fix(x)])):v;
  let off=0;D.onValue(at('.info/serverTimeOffset'),s=>{off=s.val()||0});
  const whenUp=f=>D.onValue(at('.info/connected'),s=>{if(s.val())f()});
  return{demo:false,
    onUser:cb=>U.onAuthStateChanged(auth,u=>cb(u&&{uid:u.uid})),
    // no account: Firebase gives this browser a random ID, so the rules know whose seat is whose
    signIn:async()=>(await U.signInAnonymously(auth)).user.uid,
    forget:()=>U.deleteUser(auth.currentUser).catch(()=>U.signOut(auth)),
    now:()=>Date.now()+off,
    get:async p=>(await D.get(at(p))).val(),
    watch:(p,cb,bad)=>D.onValue(at(p),s=>cb(s.val()),bad),
    last:(p,n,cb)=>D.onValue(D.query(at(p),D.limitToLast(n)),s=>cb(s.val()),()=>{}),
    update:u=>D.update(at('/'),fix(u)),
    tx:async(p,f)=>(await D.runTransaction(at(p),v=>fix(f(v)),{applyLocally:false})).committed,
    presence(p){const r=at(p),stop=whenUp(()=>{D.onDisconnect(r).set(D.serverTimestamp()).then(()=>D.set(r,true)).catch(()=>{})});return()=>{stop();D.onDisconnect(r).cancel().catch(()=>{})}},
    dropRemove(p){const r=at(p);D.onDisconnect(r).remove().catch(()=>{});return()=>D.onDisconnect(r).cancel().catch(()=>{})}}}

// Demo: add ?demo to the address and open it in two tabs of one browser. Nothing leaves the computer.
function demo(){
  const K='warri-demo-db',load=()=>JSON.parse(localStorage.getItem(K)||'{}'),seen=new Set();
  const walk=(t,p)=>p.split('/').filter(Boolean).reduce((o,k)=>o==null?null:o[k]??null,t);
  const put=(t,p,v)=>{const k=p.split('/').filter(Boolean),l=k.pop();let o=t;for(const x of k)o=o[x]??={};
    if(v==null){delete o[l];if(k.length&&!Object.keys(o).length)put(t,k.join('/'),null)}else o[l]=v};
  const fix=(v,t)=>v===TS?t:v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([,x])=>x!=null).map(([k,x])=>[k,fix(x,t)])):v;
  const tell=()=>seen.forEach(w=>{const v=walk(load(),w.p),j=JSON.stringify(v);if(j!==w.j){w.j=j;w.cb(v)}});
  let user=JSON.parse(sessionStorage.getItem('warri-demo-user')||'null'),userCb=()=>{};
  const log=window.warriLog=[]; // every write, so the tests can check them against the security rules
  const write=u=>{const now=Date.now(),t=load(),f=Object.fromEntries(Object.entries(u).map(([p,v])=>[p,fix(v,now)]));log.push({uid:user?.uid,before:structuredClone(t),u:f,now});
    for(const[p,v]of Object.entries(f))put(t,p,v);localStorage.setItem(K,JSON.stringify(t));setTimeout(tell)};
  addEventListener('storage',e=>{if(e.key===K)tell()});
  const drops=new Set();addEventListener('pagehide',()=>drops.forEach(f=>f()));
  const set=u=>{user=u;u?sessionStorage.setItem('warri-demo-user',JSON.stringify(u)):sessionStorage.removeItem('warri-demo-user');userCb(u);return u?.uid};
  return{demo:true,onUser:cb=>{userCb=cb;setTimeout(()=>cb(user))},signIn:async()=>set({uid:'demo'+Math.random().toString(36).slice(2,8)}),forget:async()=>set(null),
    now:()=>Date.now()+(+localStorage.getItem('warri-demo-skew')||0),get:async p=>walk(load(),p),
    watch(p,cb){const w={p,cb,j:undefined};seen.add(w);setTimeout(tell);return()=>seen.delete(w)},
    last(p,n,cb){return this.watch(p,v=>cb(v&&Object.fromEntries(Object.entries(v).sort().slice(-n))))},
    update:async u=>write(u),
    tx:async(p,f)=>{const v=f(walk(load(),p));if(v===undefined)return false;write({[p]:v});return true},
    presence(p){write({[p]:true});const f=()=>write({[p]:Date.now()});drops.add(f);return()=>drops.delete(f)},
    dropRemove(p){const f=()=>write({[p]:null});drops.add(f);return()=>drops.delete(f)}}}
