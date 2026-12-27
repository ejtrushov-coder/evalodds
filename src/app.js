{
const $=i=>document.getElementById(i),pages=document.documentElement.dataset.pages==='1',G=engineSource(null);
let O=null,D=null,edge='small',own={...TRADERS.small,name:'Me'},by='odds',res={},id=0,W=null,open=new Set(),seed=1,who=0,shown='',race=null;
const sl=[['win','Win rate',30,75,1,v=>v+'%'],['rr','Reward per $1 risked',.5,4,.05,v=>(+v).toFixed(2)],['riskE','Eval risk, % of max loss',2.5,50,2.5,v=>v+'%'],['riskF','Funded risk, % of max loss',2.5,50,2.5,v=>v+'%'],['tpd','Trades a day',1,6,1,v=>v]];
const trader=()=>edge==='own'?own:TRADERS[edge],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const LEAD={none:'With no edge',small:'With a small edge',strong:'With a strong edge',own:'With your numbers'};
// ---- one simulated account, as positions for the race
function track(p,i){const c=toCfg(p,trader()),log=[],x=G.run(c,i,seed,null,0,null,log),f=c.f,need=Math.max(f.goal||0,f.share<1?Math.max(f.min,1)/f.share:f.buffer+f.min),pos=[0];let wd=0;
  for(const d of log){const pnl=d.t.reduce((s,q)=>s+q[0],0);if(!d.stage)pos.push(d.passed?1:Math.max(-.6,Math.min(.97,d.bal/c.T)));else{if(pnl>=f.dayMin)wd++;const b=Math.max(-.5,Math.min(1,d.bal/need));pos.push(1.02+(f.days?.5*Math.min(1,wd/f.days)+.5*b:b)*.96)}if(d.pay)break}
  return{pos,paid:x.paidDay,dead:x.dead&&!x.paidDay?x.end:0,log}}
function newRace(auto){const s=order(D.plans,res).s,lanes=s.map(p=>{const l=look(p);return{id:p.id,color:l.color,pat:l.pat,tag:badge(p)+`<small>${esc(full(p))}</small>`,runs:Array.from({length:100},(_,i)=>track(p,i))}});
  // Open on a trader the rules really split: paid at some firms, gone at others.
  let b=99;for(let i=0;i<100;i++){const n=lanes.filter(l=>l.runs[i].paid).length,k=lanes.filter(l=>l.runs[i].dead).length,v=Math.abs(n-Math.ceil(lanes.length/2))+(k<2?3:0);if(v<b){b=v;who=i}}
  shown='';nine();if(race){race.load(lanes);race.mark(who);auto?race.play():race.end()}}
// ---- the same trader at every firm
function mini(p,i){const c=toCfg(p,trader()),log=[],x=G.run(c,i,seed,null,0,null,log),pay=log.findIndex(d=>d.pay),L=pay<0?log:log.slice(0,pay+1),n=L.length,X=v=>(v/Math.max(n,1)*300).toFixed(1);let hi=c.T*1.06,lo=-c.dd*1.08;for(const d of L)hi=Math.max(hi,(d.bal+(d.pay?d.pay/c.f.split:0))*1.08);
  const Y=v=>(112-(Math.max(lo,v)-lo)/(hi-lo)*112).toFixed(1),seg=[[],[]],fl=[[],[]];let pd=0;seg[0].push([0,0]);fl[0].push([0,-c.dd]);
  L.forEach((d,k)=>{const s=d.stage;if(s&&!pd){pd=k;seg[1].push([k,0]);fl[1].push([k,-c.dd])}const paid=d.pay?d.pay/c.f.split:0;seg[s].push([k+1,d.bal+paid]);fl[s].push([k+1,d.pay?fl[s].at(-1)[1]:d.floor])});
  const line=a=>a.length>1?'M'+a.map(q=>X(q[0])+' '+Y(q[1])).join('L'):'',stair=a=>{let o='';a.forEach((q,k)=>{o+=k?`H${X(q[0])}V${Y(q[1])}`:`M${X(q[0])} ${Y(q[1])}`});return o},area=a=>a.length>1?stair(a)+`V112H${X(a[0][0])}Z`:'',l=look(p),end=seg[pd?1:0].at(-1),passed=L.some(d=>d.passed);
  const out=x.paidDay?`Paid ${money(L.at(-1).pay)}, day ${x.paidDay}`:x.dead?`Blown, day ${x.end}`:passed?'Funded, no payout yet':'Still in the eval';
  return{paid:!!x.paidDay,html:`<figure data-id="${p.id}"><figcaption>${badge(p)}<span>${esc(full(p))}</span><span class="${x.dead&&!x.paidDay?'lost':''}">${out}</span></figcaption><svg viewBox="0 0 300 112" preserveAspectRatio="none" role="img" aria-label="${esc(full(p))}: ${out}"><g fill="#d3122a1f">${fl.map(a=>`<path d="${area(a)}"/>`).join('')}</g><g fill="none" vector-effect="non-scaling-stroke"><path d="M0 ${Y(0)}H300" stroke="#17130e26" vector-effect="non-scaling-stroke"/>${fl.map(a=>`<path d="${stair(a)}" stroke="#d3122a" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join('')}${pd?`<path d="M${X(pd)} 0V112" stroke="#17130e" stroke-width="2" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`:''}${seg.map(a=>`<path d="${line(a)}" stroke="${l.color}" stroke-width="3.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`).join('')}<path d="M${X(end[0])} ${Y(end[1])}h.01" stroke="${x.dead&&!x.paidDay?'#d3122a':l.color}" stroke-width="13" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g></svg></figure>`}}
function nine(at){if(!D)return;const k=[edge,seed,who,JSON.stringify(trader())].join();if(k!==shown){shown=k;const m=order(D.plans,res).s.map(p=>mini(p,who)),n=m.filter(q=>q.paid).length;$('nine').innerHTML=m.map(q=>q.html).join('');$('tale').textContent=`Trader ${who+1} had the same wins and losses in the same order at every firm. Only the rules changed. Paid at ${n} of ${m.length}.${race?' Tap any runner in the race to follow a different one.':''}`}
  document.querySelectorAll('#nine figure').forEach(f=>f.classList.toggle('on',f.dataset.id===at))}
// ---- ranking
const HEAD={odds:'Ranked by odds of getting paid',cost:'Ranked by fees per payout',speed:'Ranked by days to first payout'};
function board(){const{s,top}=order(D.plans,res,by),mx=Math.max(.2,top),L=$('list'),was=new Map([...L.children].map(e=>[e.dataset.id,e.getBoundingClientRect().top]));
  L.innerHTML=s.map(p=>boardRow(p,res[p.id],mx,{open:open.has(p.id),pages})).join('');$('bh').textContent=HEAD[by];
  if(!still)for(const e of L.children){const d=(was.get(e.dataset.id)??0)-e.getBoundingClientRect().top;if(was.has(e.dataset.id)&&Math.abs(d)>2)e.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'})}}
$('list').addEventListener('toggle',e=>{const i=e.target.closest('li')?.dataset.id;if(i)e.target.open?open.add(i):open.delete(i)},true);
$('by').onclick=e=>{const b=e.target.closest('button');if(!b)return;by=b.dataset.b;for(const x of $('by').children)x.setAttribute('aria-pressed',x===b);board()};
function compare(){const p=D.plans.find(x=>x.id===$('a').value),q=D.plans.find(x=>x.id===$('b').value);if(!p||!q||!res[p.id]||!res[q.id])return;const a=res[p.id],b=res[q.id],d=a.paid-b.paid;$('ca').innerHTML=crowd(p,a.paid);$('cb').innerHTML=crowd(q,b.paid);
  $('vs').textContent=p===q?'Pick two different accounts.':Math.abs(d)<.02?`Odds are a tie at about ${pct(a.paid)}. ${full(a.per<b.per?p:q)} is cheaper per payout, ${money(Math.min(a.per,b.per))} against ${money(Math.max(a.per,b.per))}.`:`${full(d>0?p:q)} pays out more often, ${pct(Math.max(a.paid,b.paid))} against ${pct(Math.min(a.paid,b.paid))}.`;
  const R=rows(p),S=rows(q),t=[['Payout odds',pct(a.paid),pct(b.paid)],['Fees per payout',a.per?money(a.per):'None',b.per?money(b.per):'None'],['Days to first payout',a.days||'None',b.days||'None'],...R.map((r,i)=>[r[0],r[1],S[i][1]])];
  $('cmp').innerHTML=`<table><tr><th></th><th>${esc(full(p))}</th><th>${esc(full(q))}</th></tr>${t.map(([k,x,y])=>`<tr class="${x!==y?'diff':''}"><td>${esc(k)}</td><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join('')}</table>`}
function draw(auto){if(D.plans.some(p=>!res[p.id]))return;$('find').textContent=finding(D.plans,res,LEAD[edge]);board();compare();newRace(auto)}
let deb;function run(now){clearTimeout(deb);deb=setTimeout(()=>{const t=trader(),k=++id;res={};$('who').textContent=`${edge==='own'?'You win':'They win'} ${t.win}% of trades at ${t.rr} to 1.`;$('share').hidden=edge!=='own';
  seed=O&&O.race&&O.race[edge]||20261226;if(O&&O[edge]){res={...O[edge]};draw(true);return}
  if(W)W.postMessage({id:k,plans:D.plans,t,N:6000});else{for(const p of D.plans)res[p.id]=G.stats(toCfg(p,t),1500,20261226);draw(true)}},now?0:260)}
function sliders(){$('sl').hidden=edge!=='own';if(!$('sl').children.length)$('sl').innerHTML=sl.map(([k,l,a,b,s])=>`<div><label for="s-${k}"><span>${l}</span><b id="v-${k}"></b></label><input type="range" id="s-${k}" min="${a}" max="${b}" step="${s}"></div>`).join('');for(const[k,,,,,f]of sl){$('s-'+k).value=own[k];$('v-'+k).textContent=f(own[k])}}
const save=()=>{try{localStorage.setItem('evalodds',JSON.stringify({edge,own}))}catch{}},take=(o,num)=>{for(const[k,,a,b]of sl){const v=num(o,k);if(Number.isFinite(v))own[k]=Math.max(a,Math.min(b,v))}};
const mark=()=>{document.querySelectorAll('#edge button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.e===edge));sliders()};
$('edge').onclick=e=>{const b=e.target.closest('button');if(!b)return;edge=b.dataset.e;mark();run(1);save()};
$('sl').addEventListener('input',e=>{const k=e.target.id.slice(2);own[k]=+e.target.value;sliders();run();save()});
$('a').onchange=$('b').onchange=compare;
$('share').onclick=async()=>{const u=location.href.split(/[?#]/)[0]+'?'+sl.map(([k])=>k+'='+own[k]).join('&'),b=$('share');try{await navigator.clipboard.writeText(u);b.textContent='Link copied'}catch{prompt('Copy this link',u)}setTimeout(()=>b.textContent='Copy a link to my numbers',2200)};
// ---- race controls
const next=()=>{who=(who+1)%100;nine();race?.mark(who)};$('next').onclick=next;
$('play').onclick=()=>race.playing?race.pause():race.play();$('again').onclick=()=>{seed=Math.random()*1e9|0;newRace(true)};$('t').oninput=e=>race.seek(+e.target.value);
async function start(){
  try{const s=JSON.parse(localStorage.getItem('evalodds'));if(s&&(TRADERS[s.edge]||s.edge==='own')){edge=s.edge;take(s.own||{},(o,k)=>typeof o[k]==='number'?o[k]:NaN)}}catch{}
  const q=new URLSearchParams(location.search);if(q.has('win')){edge='own';take(q,(o,k)=>o.has(k)?+o.get(k):NaN)}
  D=await(await fetch('data.json')).json();try{const o=await(await fetch('odds.json')).json();if(o.updated===D.updated)O=o}catch{}mark();
  for(const s of['a','b'])$(s).innerHTML=D.plans.map(p=>`<option value="${p.id}">${esc(name(p))}</option>`).join('');$('b').selectedIndex=4;
  try{race=Race($('race'),$('tags'),{tick(t,p,b,on){$('day').textContent=`Day ${Math.floor(t)} of 90`;if(document.activeElement!==$('t')||on)$('t').value=t;$('np').textContent=p;$('nb').textContent=b;$('play').textContent=on?'Pause':t>=90?'Run it again':'Play'},done(){},pick(i,at){who=i;race.mark(i);nine(at);$('same').scrollIntoView()}})}catch(e){console.error(e)}
  if(!race)document.querySelector('.stage').classList.add('nogl');
  try{const src=[money,pct].map((f,i)=>`const ${['money','pct'][i]}=${f};`).join('')+toCfg+';('+engineSource+')(self)';W=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));W.onmessage=e=>{const m=e.data;if(m.id!==id)return;if(m.done)draw(true);else res[m.key]=m.v}}catch{}
  window.__race=race;run(1)}
start().catch(e=>{document.querySelector('.stage').classList.add('nogl');console.error(e)});
}
