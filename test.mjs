// Blocks a bad update from going live. Usage: node test.mjs [old-data.json]
import {createRequire} from 'module';import fs from 'fs';
const L=createRequire(import.meta.url)('./lib.js'),D=JSON.parse(fs.readFileSync('data.json','utf8')),bad=[],ok=(c,m)=>c||bad.push(m);
const day=/^\d{4}-\d{2}-\d{2}$/,num=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b,https=u=>{try{return new URL(u).protocol==='https:'}catch{return false}},tomorrow=new Date(Date.now()+864e5).toISOString().slice(0,10);
ok(day.test(D.updated)&&D.updated<=tomorrow,'updated date is wrong');ok(https(D.site.url),'site url');
const ids=new Set();
for(const p of D.plans){const e=p.eval,f=p.funded,t=p.id;ok(/^[a-z0-9-]+$/.test(t)&&!ids.has(t),t+': id');ids.add(t);
  ok(p.firm&&p.plan&&p.size,t+': names');ok(num(p.price.fee,5,2000),t+': price');ok(e.limitDays===undefined||num(e.limitDays,5,365),t+': time limit');ok(['sale','list'].includes(p.price.kind),t+': price kind');
  ok(num(e.T,200,30000)&&num(e.dd,200,15000)&&e.T/e.dd>=.8&&e.T/e.dd<=4,t+': target and max loss');ok(num(e.cons,0,1)&&num(f.cons,0,1),t+': best-day rule is a fraction');
  ok(num(f.split,.5,1),t+': split');ok(f.share===1||f.share===.5,t+': share');ok(f.cap===null||num(f.cap,100,50000),t+': cap');ok(num(f.days,0,30)&&num(f.min,0,2000)&&num(f.buffer,0,15000),t+': payout rules');
  ok(e.lock===null||num(e.lock,0,500),t+': lock');ok(p.sources.length&&p.sources.every(https),t+': needs a source');ok(https(p.url)&&(p.affiliate===null||https(p.affiliate)),t+': links');ok(day.test(p.checked)&&p.checked<=tomorrow,t+': checked date')}
for(const c of D.changes)ok(day.test(c.date)&&ids.has(c.plan)&&c.what.length>15&&https(c.source),'change log entry '+c.date);
// A changed rule must be written up in the log on the day it changes, and links may only be set by the owner.
const old=process.argv.slice(2).find(a=>!a.startsWith('--'));if(old){const O=JSON.parse(fs.readFileSync(old,'utf8'));for(const o of O.plans){const p=D.plans.find(x=>x.id===o.id);if(!p){bad.push(o.id+': plan was removed');continue}
  const same=JSON.stringify([o.eval,o.funded])===JSON.stringify([p.eval,p.funded]);if(!same)ok(D.changes.some(c=>c.plan===p.id&&c.date===D.updated&&!O.changes.some(q=>JSON.stringify(q)===JSON.stringify(c))),p.id+': rules changed with no new log entry dated '+D.updated);
  ok(o.affiliate===p.affiliate&&o.code===p.code,p.id+': affiliate link changed')}ok(O.changes.every(c=>D.changes.some(d=>JSON.stringify(d)===JSON.stringify(c))),'old log entries were edited')}
// The simulator must match the exact gambler's ruin formula.
const g=L.engineSource(null),F={days:5,dayMin:150,cons:0,buffer:0,share:.5,cap:2000,split:.9,lock:100,min:500,goal:0,dll:0,hard:0,intra:0};
for(const[w,r]of[[.55,500],[.45,500],[.6,250]]){const q=(1-w)/w,a=2000/r,b=3000/r,th=(1-q**a)/(1-q**(a+b)),s=g.stats({T:3000,dd:2000,intra:0,lock:-2000,dll:0,hard:0,cons:0,minDays:1,fee:1,act:0,monthly:0,f:F,p:w,rr:1,riskE:r,riskF:200,tpd:6,stopL:0,tilt:0,n:0,cost:0,wait:0},30000,5).pass;ok(Math.abs(s-th)<.012,`simulator off: ${s} against ${th}`)}
if(fs.existsSync('dist')&&process.argv.includes('--site')){const all=[];const walk=d=>fs.readdirSync(d,{withFileTypes:true}).forEach(x=>x.isDirectory()?walk(d+'/'+x.name):x.name.endsWith('.html')&&all.push(d+'/'+x.name));walk('dist');
  for(const f of all){const h=fs.readFileSync(f,'utf8'),dir=f.slice(0,f.lastIndexOf('/'));ok(/never commission/.test(h),f+': disclosure missing');ok(!/undefined|NaN|\[object/.test(h),f+': broken value');for(const m of h.matchAll(/href="([^"#:]+?)(#[^"]*)?"/g))if(!m[1].startsWith('/'))ok(fs.existsSync(dir+'/'+m[1].split('?')[0]),f+': dead link '+m[1]);for(const m of h.matchAll(/<script src="([^"]+)"/g))ok(fs.existsSync(dir+'/'+m[1].split('?')[0])&&/\?v=[0-9a-f]{10}$/.test(m[1]),f+': script missing or unversioned '+m[1])}console.log(all.length+' pages checked')}
if(bad.length){console.error('FAILED\n- '+bad.join('\n- '));process.exit(1)}console.log(`passed: ${D.plans.length} plans, ${D.changes.length} log entries`);
