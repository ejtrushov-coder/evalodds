{
const $=i=>document.getElementById(i),ver=document.documentElement.dataset.v?'?v='+document.documentElement.dataset.v:'',pages=document.documentElement.dataset.pages==='1',still=matchMedia('(prefers-reduced-motion:reduce)').matches,flow=Flow($('flow'));
let O=null,D=null,edge='small',own={...TRADERS.small,name:'My stats'},by='odds',res={},id=0,W=null,open=new Set(),at='',chosen=false,first=true;
const sl=[['win','Win rate',30,75,1,v=>v+'%'],['rr','Made per $1 risked',.5,4,.05,v=>'$'+(+v).toFixed(2)],['riskE','Eval risk, % of max loss',2.5,50,2.5,v=>v+'%'],['riskF','Funded risk, % of max loss',2.5,50,2.5,v=>v+'%'],['tpd','Trades a day',1,6,1,v=>v]];
const trader=()=>edge==='own'?own:TRADERS[edge],plan=i=>D.plans.find(p=>p.id===i);
// ---- the picture and the words around it
function show(){const{s,tie}=order(D.plans,res);if(!chosen||!plan(at))at=s[0].id;const p=plan(at),r=res[at],i=s.indexOf(p),n=tie.size;$('acc').value=at;
  $('rank').textContent=i===0?'Best pick for this trader':`Ranked ${i+1} of ${s.length} for this trader`;$('why').textContent=i===0?finding(D.plans,res):tie.has(at)?`Same odds as the best pick, but ${full(s[0])} costs less per payout.`:`${full(s[0])} pays more often, ${in100(res[s[0].id].paid)} in 100.`;
  $('per').textContent=r.per?money(r.per):'None';$('cta').innerHTML=goTo(p);$('tell').innerHTML=steps(r);flow.set(r.pass,r.paid,first);first=false}
$('acc').onchange=e=>{at=e.target.value;chosen=true;show()};
// ---- ranking
function board(){const{s}=order(D.plans,res,by),L=$('list'),was=new Map([...L.children].map(e=>[e.dataset.id,e.getBoundingClientRect().top]));L.innerHTML=s.map((p,i)=>boardRow(p,res[p.id],i,{open:open.has(p.id),pages})).join('');
  if(!still)for(const e of L.children){const d=(was.get(e.dataset.id)??0)-e.getBoundingClientRect().top;if(was.has(e.dataset.id)&&Math.abs(d)>2)e.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:450,easing:'cubic-bezier(.2,.8,.2,1)'})}}
$('list').addEventListener('toggle',e=>{const i=e.target.closest('li')?.dataset.id;if(i)e.target.open?open.add(i):open.delete(i)},true);
document.querySelector('.cols').onclick=e=>{const b=e.target.closest('button');if(!b)return;by=b.dataset.b;for(const x of document.querySelectorAll('.cols button'))x.setAttribute('aria-pressed',x===b);board()};
// ---- two accounts, only what differs
function compare(){const p=plan($('a').value),q=plan($('b').value);if(!p||!q||!res[p.id]||!res[q.id])return;const a=res[p.id],b=res[q.id],d=a.paid-b.paid,ch=a.per<b.per?p:q;
  $('vs').textContent=p===q?'Pick two different accounts.':Math.abs(d)<.02?`Same odds, about ${in100(a.paid)} in 100. Go with ${full(ch)}, it costs ${money(Math.min(a.per,b.per))} per payout against ${money(Math.max(a.per,b.per))}.`:`${full(d>0?p:q)} pays more often, ${in100(Math.max(a.paid,b.paid))} in 100 against ${in100(Math.min(a.paid,b.paid))}${ch===(d>0?p:q)?', and costs less per payout':`. ${full(ch)} costs less per payout`}.`;
  const R=rows(p),S=rows(q),t=[['Get paid',in100(a.paid)+' in 100',in100(b.paid)+' in 100'],['Fees per payout',a.per?money(a.per):'None',b.per?money(b.per):'None'],['Days to first payout',a.days||'None',b.days||'None'],...R.map((r,i)=>[r[0],r[1],S[i][1]])].filter((r,i)=>i<2||r[1]!==r[2]);
  $('cmp').innerHTML=p===q?'':`<table><tr><th></th><th>${esc(full(p))}</th><th>${esc(full(q))}</th></tr>${t.map(([k,x,y])=>`<tr><td>${esc(k)}</td><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join('')}</table><p class="fine" style="margin-top:14px">Every other rule we track is the same on both.</p>`}
$('a').onchange=$('b').onchange=compare;
function draw(){if(D.plans.some(p=>!res[p.id]))return;show();board();compare()}
let deb;function run(now){clearTimeout(deb);deb=setTimeout(()=>{const t=trader(),k=++id;res={};$('who').textContent=edge==='own'?'Set your real numbers. Everything updates as you move them.':t.note;$('share').hidden=edge!=='own';
  if(O&&O[edge]){res={...O[edge]};draw();return}
  if(W)W.postMessage({id:k,plans:D.plans,t,N:6000});else{const G=engineSource(null);for(const p of D.plans)res[p.id]=G.stats(toCfg(p,t),1500,20261226);draw()}},now?0:160)}
function sliders(){$('sl').hidden=edge!=='own';if(!$('sl').children.length)$('sl').innerHTML=sl.map(([k,l,a,b,s])=>`<div><label for="s-${k}"><span>${l}</span><b id="v-${k}"></b></label><input type="range" id="s-${k}" min="${a}" max="${b}" step="${s}"></div>`).join('');for(const[k,,,,,f]of sl){$('s-'+k).value=own[k];$('v-'+k).textContent=f(own[k])}}
const save=()=>{try{localStorage.setItem('evalodds',JSON.stringify({edge,own}))}catch{}},take=(o,n)=>{for(const[k,,a,b]of sl){const v=n(o,k);if(Number.isFinite(v))own[k]=Math.max(a,Math.min(b,v))}};
const mark=()=>{document.querySelectorAll('#edge button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.e===edge));sliders()};
$('edge').onclick=e=>{const b=e.target.closest('button');if(!b)return;edge=b.dataset.e;chosen=false;mark();run(1);save()};
$('sl').addEventListener('input',e=>{const k=e.target.id.slice(2);own[k]=+e.target.value;sliders();run();save()});
$('share').onclick=async()=>{const u=location.href.split(/[?#]/)[0]+'?'+sl.map(([k])=>k+'='+own[k]).join('&'),b=$('share');try{await navigator.clipboard.writeText(u);b.textContent='Link copied'}catch{prompt('Copy this link',u)}setTimeout(()=>b.textContent='Copy a link to my stats',2200)};
async function start(){
  try{const s=JSON.parse(localStorage.getItem('evalodds'));if(s&&(TRADERS[s.edge]||s.edge==='own')){edge=s.edge;take(s.own||{},(o,k)=>typeof o[k]==='number'?o[k]:NaN)}}catch{}
  const q=new URLSearchParams(location.search);if(q.has('win')){edge='own';take(q,(o,k)=>o.has(k)?+o.get(k):NaN)}
  D=await(await fetch('data.json'+ver)).json();try{const o=await(await fetch('odds.json'+ver)).json();if(o.updated===D.updated)O=o}catch{}mark();
  for(const s of['a','b'])$(s).innerHTML=D.plans.map(p=>`<option value="${p.id}">${esc(name(p))}</option>`).join('');$('b').selectedIndex=4;
  $('acc').innerHTML=D.plans.map(p=>`<option value="${p.id}">${esc(full(p))}</option>`).join('');
  try{const src=[money,pct].map((f,i)=>`const ${['money','pct'][i]}=${f};`).join('')+toCfg+';('+engineSource+')(self)';W=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));W.onmessage=e=>{const m=e.data;if(m.id!==id)return;if(m.done)draw();else res[m.key]=m.v}}catch{}
  window.__flow=flow;run(1)}
start().catch(e=>{flow.set(.67,.56,true);console.error(e)});
}
