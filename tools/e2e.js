const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),A=require('assert');
const root=path.join(__dirname,'../site'),out=process.argv[2],PART=process.argv[3],PORT=4600+(+process.argv[4]||0),E=require('../site/engine.js');const LV=[...fs.readFileSync(root+'/levels.js','utf8').matchAll(/'([^']+)'/g)].map(m=>m[1]);
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
(async()=>{const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=path.join(root,u==='/'?'index.html':u);fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(d||'')})}).listen(PORT);
const b=await chromium.launch(),errs=[];const U=`http://localhost:${PORT}/`;
const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true});await ctx.grantPermissions(['clipboard-read','clipboard-write']);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.stack));
const racks=()=>p.locator('.rack'),txt=s=>p.locator(s).textContent(),sv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dabba-line-1')));
const run=async(path,tapit)=>{for(const [i,j] of path){for(const k of [i,j])tapit?await racks().nth(k).tap():await p.keyboard.press('1234567890-='[k])}};
const step=(n)=>console.log('ok',n);
const seed=async()=>{await p.goto(U);await p.evaluate(()=>{const o={v:1,best:{},daily:{},rush:0,muted:true};for(let i=0;i<120;i++)o.best[i]=[99,1];localStorage['dabba-line-1']=JSON.stringify(o)});await p.reload()};
if(PART==='basics'){
await p.goto(U);await p.locator('#b-play').tap();
await p.waitForSelector('.rack.pulse');await p.waitForTimeout(200);A.equal(await p.locator('.rack.pulse').count(),2);await run(E.solve(E.decode(LV[0]).state,{weight:1}).path,true);
await p.waitForSelector('#d-win[open]');await p.waitForTimeout(700);await p.screenshot({path:out+'/win.png'});A.equal(await p.locator('#win-stars svg:not(.none)').count(),3);
await p.locator('#win-share').tap();await p.waitForTimeout(100);A.match(await p.evaluate(()=>navigator.clipboard.readText()),/stop 1\n★★★ in 6/);
await p.locator('#win-next').tap();A.equal(await txt('#g-title'),'Stop 2');step('level 1 by touch, win, copy, next');
// undo, illegal, resume after reload
const P=E.solve(E.decode(LV[1]).state).path;await run(P.slice(0,3));A.match(await txt('#g-count'),/^3 moves/);await p.locator('#t-undo').tap();A.match(await txt('#g-count'),/^2 moves/);
await p.reload();A.equal(await txt('#g-title'),'Stop 2');A.match(await txt('#g-count'),/^2 moves/);await run(P.slice(2));await p.waitForSelector('#d-win[open]');step('undo and resume after reload');
await p.keyboard.press('Escape');await p.waitForTimeout(200);A.equal(await txt('#g-title'),'Stop 3');
}
if(PART.startsWith('levels')){const [lo,hi]=PART.slice(6).split('-').map(Number);await p.emulateMedia({reducedMotion:'reduce'});await seed();
for(let i=lo;i<hi;i++){await p.evaluate(()=>location.hash='stops');await p.waitForFunction(()=>!document.getElementById('stops').hidden);await p.evaluate(i=>document.querySelector(`[data-level="${i}"]`).click(),i);await p.waitForFunction(n=>document.getElementById('g-title').textContent==='Stop '+n&&document.querySelector('.rack'),i+1);await run(E.solve(E.decode(LV[i]).state,{weight:1.2}).path);await p.waitForSelector('#d-win[open]',{timeout:4000})}
const b1=(await sv()).best;for(let i=lo;i<hi;i++)A(b1[i][0]<99&&b1[i][1]>=2,'level '+(i+1));step(`levels ${lo+1} to ${hi} finished through the UI`)}
if(PART==='daily'){await seed();
// daily: half done survives playing a level; first result stands
await p.goto(U+'#daily');const day=await p.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});const g=E.daily(day);
await run(g.path.slice(0,5));await p.goto(U+'#play');await run([E.legalMoves(E.decode(LV[119]).state)[0]]);await p.goto(U+'#daily');A.match(await txt('#g-count'),/^5 moves/);
for(let k=5;k<g.path.length;k++){await run([g.path[k]]);if(k===12)await p.waitForTimeout(100),await p.screenshot({path:out+'/mid.png'})}
await p.waitForSelector('#d-win[open]');const r1=(await sv()).daily[day];A.equal(r1[0],g.path.length);await p.locator('#win-again').click();
await p.locator('#t-hint').click();A(await p.locator('.rack.pulse').count()===2);await run(g.path);await p.waitForSelector('#d-win[open]');A.equal(await p.locator('#win-stars svg:not(.none)').count(),2);A.deepEqual((await sv()).daily[day],r1);step('daily resume, hint caps stars, first result kept');
await p.locator('#win-next').click();await p.waitForSelector('#home:not([hidden])');A.match(await txt('#daily-note'),/Delivered/);
}
if(PART==='dead'){await seed();
// dead end: random play until hint reports it, rewind makes it solvable
await p.goto(U+'#stops');let dead=0;for(let i=30;i<60&&!dead;i++){let s=E.decode(LV[i]).state,pa=[];for(let m=0;m<14;m++){const l=E.legalMoves(s);if(!l.length)break;const c=l[(i*7+m*5)%l.length];s=E.move(s,...c).state;pa.push(c)}
 if(E.solve(s,{weight:2}).status!=='dead'||E.legalMoves(s).every(m=>E.pointless(s,...m)))continue;dead=1;await p.evaluate(i=>document.querySelector(`[data-level="${i}"]`).click(),i);await p.waitForTimeout(200);await run(pa);await p.waitForTimeout(700);await p.locator('#t-hint').click();await p.waitForSelector('#d-ask[open]');await p.screenshot({path:out+'/dead.png'});await p.locator('#ask-yes').click();await p.waitForTimeout(200);await p.locator('#t-hint').click();A.equal(await p.locator('.rack.pulse').count(),2)}A(dead);step('dead end found, rewound, solvable again');
}
if(PART==='rush'){await seed();
// rush
await p.goto(U+'#rush');await p.waitForTimeout(300);const read=()=>p.evaluate(()=>{const D=['Dadar','Churchgate','Andheri','Bandra','Borivali','Kurla','Thane','Byculla','Vashi'];return [...document.querySelectorAll('.rack')].map(r=>{const l=r.getAttribute('aria-label').split(': ')[1];return l?l.split(', ').map(n=>D.indexOf(n)).reverse():[]})});
for(let r=0;r<4;r++){const c=await read();const s={carts:c,caps:c.map(()=>4),order:null,sent:[]};await run(E.solve(s,{weight:2}).path);await p.waitForTimeout(2600)}
const cnt=await txt('#g-count');A.match(cnt,/14 sent/);const sec=parseInt(cnt);A(sec>60);await p.waitForTimeout(1500);A(parseInt(await txt('#g-count'))<sec);A(await p.locator('#t-undo').isDisabled());
await p.screenshot({path:out+'/rush.png'});for(let i=0;i<20;i++)await p.keyboard.press('r');await p.waitForSelector('#d-win[open]',{timeout:20000});A.equal((await sv()).rush,14);step('rush: 4 boards, clock keeps running, swaps cost time, ends');await p.keyboard.press('Escape');await p.waitForTimeout(200);A.match(await txt('#g-count'),/^60s|^59s/);
}
if(PART==='saves'){await seed();await p.evaluate(()=>{const o=JSON.parse(localStorage['dabba-line-1']);o.rush=14;localStorage['dabba-line-1']=JSON.stringify(o)});await p.reload();
// codes
await p.goto(U+'#home');await p.locator('#b-settings').click();await p.locator('#s-copy').click();await p.waitForTimeout(100);const code=await p.evaluate(()=>navigator.clipboard.readText());
await p.locator('#s-reset').click();await p.locator('#ask-yes').click();A.equal(Object.keys((await sv()).best).length,0);
await p.locator('#b-settings').click();for(const bad of ['zzz',Buffer.from('{"v":1,"best":{"3":["<b>",9],"999":[1,1]},"daily":{"x":[1,1]},"rush":-4}').toString('base64')]){await p.fill('#s-code',bad);await p.locator('#s-load').click()}
A.deepEqual((await sv()).best,{});await p.fill('#s-code',code);await p.locator('#s-load').click();await p.screenshot({path:out+'/set.png'});A.equal(Object.keys((await sv()).best).length,120);A.equal((await sv()).rush,14);step('backup code round trip, junk rejected');
// corrupted storage, blocked storage
await p.evaluate(()=>localStorage.setItem('dabba-line-1','{"cur":{"level":2,"path":[[9,9],"x"]},"best":7}'));await p.goto(U+'#play');await p.reload();A.equal(await txt('#g-title'),'Stop 3');A.match(await txt('#g-count'),/^0/);
const c2=await b.newContext({viewport:{width:320,height:568}});const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.stack));await q.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}}));await q.goto(U);await q.locator('#b-play').click();A.equal(await q.evaluate(()=>document.documentElement.scrollWidth),320);step('corrupt and blocked storage');
}
if(PART==='views'){await seed();const c2=await b.newContext({viewport:{width:320,height:568}});const q=await c2.newPage();await q.goto(U);await q.screenshot({path:out+'/tiny.png'});await q.goto(U+'#play');await q.waitForTimeout(200);await q.locator('#g-back').click();await q.evaluate(()=>location.hash='daily');await q.waitForTimeout(300);await q.screenshot({path:out+'/tinyd.png'});
const c3=await b.newContext({viewport:{width:844,height:390}});const l=await c3.newPage();await l.goto(U+'#daily');await l.waitForTimeout(300);await l.screenshot({path:out+'/land.png'});await l.goto(U+'#home');await l.waitForTimeout(200);await l.screenshot({path:out+'/landh.png'});
const c4=await b.newContext({viewport:{width:1920,height:1000}});const w=await c4.newPage();await w.goto(U+'#daily');await w.waitForTimeout(300);await w.screenshot({path:out+'/wide.png'});
await p.goto(U+'#home');await p.locator('#b-how').click();await p.waitForTimeout(300);await p.screenshot({path:out+'/how.png'});
}
A.deepEqual(errs,[]);console.log('PASSED '+PART);await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)})
