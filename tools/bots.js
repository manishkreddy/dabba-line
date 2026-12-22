/* Bots play the real rules. careful = follows the open lane; human = late, sloppy, forgets to dive. */
const M=require('../site/sim.js'),A=require('assert');
function run(kind,seed,opt={},cap=10000){const S=M.create({seed,...opt}),r=M.rng(seed*7+3);let to=0,think=0,blind=0;const dt=1/120;let air=0;
 while(!S.over&&S.p.d<cap){const p=S.p;if((think-=dt)<=0){think=kind==='human'?.12+r()*.2:.04;const look=kind==='human'?p.v*(.75+r()*.35):p.v*.5;
   if(kind==='human'&&r()<.012)blind=.7+r();
   if(blind>0)blind-=.2;else{const n=S.rows.find(w=>w.d>p.d-(kind==='careful'?5:1)&&w.d<p.d+look+40)||S.rows.find(w=>w.d>p.d);if(n)to=M.LANES[n.lane]+(kind==='human'?(r()-.5)*1.7:0)}
   if(kind==='human'&&p.air&&p.airT>.15&&r()<.12)S.act();if(!p.air&&p.meter>=1&&r()<.3)S.act()}
  S.step(dt,{to,steer:0,dive:kind==='careful'&&p.air&&!p.kite});S.events.length=0;A(Number.isFinite(p.y+p.x+p.v+p.vy));A(Math.abs(p.x)<=M.HALF+1e-9);A(p.kite>0||p.y>=M.ground(p.d)-.6,'under road');if(p.air)air+=dt}
 return{d:S.p.d,c:S.stats.coins,t:S.t,s:S.stats,air:air/S.t}}
const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
const show=(n,R)=>console.log(n.padEnd(22),'median',Math.round(med(R.map(r=>r.d)))+'m','time',Math.round(med(R.map(r=>r.t)))+'s','coins',med(R.map(r=>r.c)),'flips',med(R.map(r=>r.s.flips)),'near',med(R.map(r=>r.s.near)),'smash',med(R.map(r=>r.s.smash)),'air',med(R.map(r=>r.air)).toFixed(2),'max',Math.round(Math.max(...R.map(r=>r.d))));
const N=[...Array(40)].map((_,i)=>i+1);
show('careful',N.map(s=>run('careful',s)));const h=N.map(s=>run('human',s));show('human, new',h);
show('human, all upgrades',N.map(s=>run('human',s,{up:{armour:3,boost:6,wings:6,magnet:6,luck:6},ride:'elephant'})));
let idle=N.map(s=>{const S=M.create({seed:s});while(!S.over&&S.p.d<9000)S.step(1/120,{to:null,steer:0});return S.p.d});console.log('hands off: median',Math.round(med(idle)),'m, max',Math.round(Math.max(...idle)));
