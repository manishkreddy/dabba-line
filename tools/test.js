const E=require('../site/engine.js'),fs=require('fs'),A=require('assert');global.window={};eval(fs.readFileSync(__dirname+'/../site/levels.js','utf8'));
const L=window.LEVELS;A.equal(L.length,120);A.equal(new Set(L).size,120);
const check=(s0,path)=>{let s=s0;const total=s0.carts.flat().length;for(const [i,j] of path){const r=E.move(s,i,j);A(r);s=r.state;A.equal(s.carts.flat().length+s.sent.length*4,total);s.carts.forEach((c,k)=>A(c.length<=s.caps[k]))}A(E.solved(s));if(s.order)A.deepEqual(s.sent,s.order)};
let worst=0;
L.forEach((x,i)=>{const {state,par}=E.decode(x);A.equal(E.encode(state,par),x);const cnt={};state.carts.flat().forEach(t=>cnt[E.col(t)]=(cnt[E.col(t)]||0)+1);A(Object.values(cnt).every(v=>v===4));
 let t=Date.now(),r=E.solve(state,{weight:1.6,limit:60000});worst=Math.max(worst,Date.now()-t);A.equal(r.status,'solved','level '+(i+1));check(state,r.path);A(r.path.length>=par-0)});
console.log('120 levels solved and replayed; slowest solve ms',worst);
let w=0,sum=0,d=new Date(Date.UTC(2026,11,1)),seen=new Set;for(let i=0;i<1200;i++,d.setUTCDate(d.getUTCDate()+1)){const t=Date.now(),g=E.daily(d.toISOString().slice(0,10));A(g,'daily '+d);check(g.state,g.path);seen.add(E.encode(g.state,0));const e=Date.now()-t;w=Math.max(w,e);sum+=e}
A.equal(seen.size,1200);console.log('1200 dailies solved, all distinct; mean/slowest ms',Math.round(sum/1200),w);
w=0;for(let s=0;s<60;s++)for(let r=0;r<12;r++){const t=Date.now(),g=E.rush(r,s*99991);A(g);check(g.state,g.path);w=Math.max(w,Date.now()-t)}console.log('720 rush boards ok; slowest ms',w);
// random play never corrupts a board, and hints from random positions either finish or prove it dead
let st={solved:0,dead:0,limit:0},hw=0;for(let k=0;k<400;k++){let s=E.decode(L[k%120]).state;for(let m=0;m<12;m++){const lm=E.legalMoves(s);if(!lm.length)break;s=E.move(s,...lm[(k*31+m*17)%lm.length]).state}const t=Date.now(),r=E.solve(s,{weight:2,limit:40000});hw=Math.max(hw,Date.now()-t);st[r.status]++;if(r.path)check2(s,r.path)}
function check2(s,p){for(const m of p)s=E.move(s,...m).state;A(E.solved(s))}
console.log('hint from 400 random positions',st,'slowest ms',hw);
