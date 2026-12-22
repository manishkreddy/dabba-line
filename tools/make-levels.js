const E=require('../site/engine.js'),fs=require('fs');
const L=(n,spare,ordered,wrap)=>({n,spare,ordered,wrap});
const ch=[
 i=>L([2,3,3,4,4,4,5,5,5,5,6,6][i],i?[4,4]:[4],false,0),
 i=>L([3,4,4,5,5,5,5,6,6,6,6,6][i],[4,4],true,0),
 i=>L([5,6,6,6,6,7,7,7,7,7,7,7][i],[4,4],true,0),
 i=>L([4,5,5,5,6,6,6,6,7,7,7,7][i],[4,4],false,[.35,.4,.45][i%3]),
 i=>L(i<4?6:7,[4,4],true,.3),
 i=>L([4,4,5,5,5,6,6,6,6,7,7,7][i],[4,2],false,0),
 i=>L(i<3?7:8,[4,4],true,.1),
 i=>L([5,5,6,6,6,6,7,7,7,7,7,7][i],[4,2,2],true,0),
 i=>L(i<5?8:9,[4,4],false,.4),
 i=>L(i<4?8:9,i%3==2?[4,4,2]:[4,4,2],true,.35)];
const out=[];const t0=Date.now();
ch.forEach((f,c)=>{const g=[];for(let i=0;i<12;i++){const sp=f(i);let r=E.generate({...sp,limit:40000},1000003*(c*12+i+1));if(!r)throw Error('no level '+c+' '+i);
  let par=r.par;for(const w of [1.2,1]){const s=E.solve(r.state,{weight:w,limit:60000});if(s.status==='solved')par=Math.min(par,s.path.length)}
  g.push({t:E.encode(r.state,par),par,n:sp.n})}
 if(c)g.sort((a,b)=>a.n-b.n||a.par-b.par);else g.sort((a,b)=>a.n-b.n);
 console.log(c,g.map(x=>x.par).join(' '),(Date.now()-t0)/1000);out.push(...g.map(x=>x.t))});
fs.writeFileSync(__dirname+'/../site/levels.js','/* 120 boards, each finished by the solver. Rebuild: node tools/make-levels.js */\nwindow.LEVELS = [\n'+out.map(x=>"  '"+x+"'").join(',\n')+'\n];\n');
