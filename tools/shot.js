const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../site'),out=process.argv[2],T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,q.url.split(/[?#]/)[0]==='/'?'index.html':q.url.split(/[?#]/)[0]);fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(d||'')})}).listen(4599);
const b=await chromium.launch();const errs=[];
for(const [n,w,h] of [['d',1280,800],['m',390,780],['s',720,700]]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto('http://localhost:4599/');await p.evaluate(()=>localStorage.setItem('dabba-line-1',JSON.stringify({v:1,best:Object.fromEntries([...Array(110)].map((_,i)=>[i,[9,1+i%3]])),daily:{},rush:0})));await p.reload();await p.waitForTimeout(700);await p.screenshot({path:`${out}/${n}-home.png`});
 await p.goto('http://localhost:4599/#daily');await p.waitForTimeout(500);await p.screenshot({path:`${out}/${n}-daily.png`});
 await p.goto('http://localhost:4599/#play');await p.waitForTimeout(500);await p.keyboard.press('1');await p.waitForTimeout(250);await p.screenshot({path:`${out}/${n}-play.png`});
 if(n!=='s'){await p.goto('http://localhost:4599/#stops');await p.waitForTimeout(400);await p.screenshot({path:`${out}/${n}-stops.png`})}
 console.log(n,await p.evaluate(()=>document.documentElement.scrollWidth+'/'+innerWidth));await p.close()}
console.log(errs);await b.close();srv.close()})()
