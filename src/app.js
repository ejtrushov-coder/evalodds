{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const full=p=>p.plan+' '+p.size,name=p=>p.firm+' '+full(p),when=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const stat=document.documentElement.dataset.pages==='1'; // full page links exist only on the built site
let O=null,D=null,edge='small',own={...TRADERS.small,name:'My numbers'},res={},id=0,W=null,open=new Set();
const sl=[['win','Win rate',30,75,1,v=>v+'%'],['rr','Reward per $1 risked',.5,4,.05,v=>(+v).toFixed(2)],['riskE','Eval risk, % of max loss',2.5,50,2.5,v=>v+'%'],['riskF','Funded risk, % of max loss',2.5,50,2.5,v=>v+'%'],['tpd','Trades a day',1,6,1,v=>v]];
const trader=()=>edge==='own'?own:TRADERS[edge];
const link=p=>p.affiliate||p.url;
function details(p){return`<div class="more"><table>${rows(p).map(([a,b])=>`<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>
 ${p.assumed.length?`<p class="fine">Not published by the firm: ${p.assumed.map(esc).join(' ')}</p>`:''}
 <a class="go" href="${esc(link(p))}" rel="${p.affiliate?'sponsored ':''}nofollow noopener" target="_blank">Go to ${esc(p.firm)}</a>
 <p class="fine">${p.code?`Code ${esc(p.code)}. `:''}Checked ${when(p.checked)}. Sources: ${p.sources.map((s,i)=>`<a href="${esc(s)}" rel="nofollow noopener" target="_blank">${esc(new URL(s).hostname.replace('www.',''))}</a>`).join(', ')}${stat?`. <a href="plans/${p.id}.html">Full page</a>`:''}</p></div>`}
function draw(){const got=D.plans.filter(p=>res[p.id]);if(got.length<D.plans.length)return;
  const s=[...D.plans].sort((a,b)=>res[b.id].paid-res[a.id].paid),top=res[s[0].id].paid,tie=s.filter(p=>top-res[p.id].paid<.02),cheap=[...tie].sort((a,b)=>res[a.id].per-res[b.id].per)[0],dear=[...tie].sort((a,b)=>res[b.id].per-res[a.id].per)[0];
  const lead=new Set(tie.map(p=>p.id));
  s.sort((a,b)=>(lead.has(b.id)-lead.has(a.id))||(lead.has(a.id)?res[a.id].per-res[b.id].per:res[b.id].paid-res[a.id].paid));
  $('h').textContent=tie.length>1?`${['','','Two','Three','Four','Five','Six','Seven','Eight','Nine'][tie.length]||tie.length} accounts tie for the best odds. ${full(cheap)} costs least per payout`:`${full(cheap)} gives this trader the best odds`;
  $('sub').textContent=tie.length>1&&res[dear.id].per>1.25*res[cheap.id].per?`At about ${pct(top)}, the odds don't separate them, but the fees do. Counting failed accounts, one payout costs ${money(res[cheap.id].per)} at ${name(cheap)} and ${money(res[dear.id].per)} at ${name(dear)}.`:`Same trader, same trades, different rules. That is all that moves these numbers.`;
  const mx=Math.max(.2,top);
  $('list').innerHTML=s.map(p=>{const r=res[p.id];return`<li class="${lead.has(p.id)?'lead':''}"><details data-id="${p.id}"${open.has(p.id)?' open':''}><summary><span class="nm">${esc(full(p))}<small>${esc(p.firm)}</small></span><span class="pc">${pct(r.paid)}</span><span class="track"><i style="width:${r.paid/mx*100}%"></i></span><span class="mt"><b>${r.per?money(r.per):'No'}</b> fees per payout, <b>${r.days||'no'}</b> trading days to the first one, <b>${pct(r.pass)}</b> pass the eval</span></summary>${details(p)}</details></li>`}).join('');
  compare()}
$('list').addEventListener('toggle',e=>{const i=e.target.dataset?.id;if(i)e.target.open?open.add(i):open.delete(i)},true);
function compare(){const p=D.plans.find(x=>x.id===$('a').value),q=D.plans.find(x=>x.id===$('b').value);if(!p||!q||!res[p.id]||!res[q.id])return;const a=res[p.id],b=res[q.id],d=a.paid-b.paid;
  $('vs').textContent=p===q?'Pick two different accounts.':Math.abs(d)<.02?`Odds are a tie at about ${pct(a.paid)}. ${full(a.per<b.per?p:q)} is cheaper per payout, ${money(Math.min(a.per,b.per))} against ${money(Math.max(a.per,b.per))}.`:`${full(d>0?p:q)} pays out more often, ${pct(Math.max(a.paid,b.paid))} against ${pct(Math.min(a.paid,b.paid))}.`;
  const R=rows(p),S=rows(q),t=[['Payout odds',pct(a.paid),pct(b.paid)],['Fees per payout',money(a.per),money(b.per)],['Days to first payout',a.days,b.days],...R.map((r,i)=>[r[0],r[1],S[i][1]])];
  $('cmp').innerHTML=`<table><tr><th></th><th>${esc(full(p))}</th><th>${esc(full(q))}</th></tr>${t.map(([k,x,y])=>`<tr class="${x!==y?'diff':''}"><td>${esc(k)}</td><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join('')}</table>`}
let deb;function run(now){clearTimeout(deb);deb=setTimeout(()=>{const t=trader(),k=++id;res={};$('who').textContent=edge==='own'?'Your trader. Everything re-ranks as you move the sliders.':`This trader: ${t.note}, ${t.riskE}% of the max loss risked per eval trade.`;
  if(O&&O[edge]){res={...O[edge]};draw();return}const N=6000;if(W)W.postMessage({id:k,plans:D.plans,t,N});else{const g=engineSource(null);for(const p of D.plans)res[p.id]=g.stats(toCfg(p,t),1500,20261226);draw()}},now?0:160)}
function sliders(){$('sl').hidden=edge!=='own';if(!$('sl').children.length)$('sl').innerHTML=sl.map(([k,l,a,b,s])=>`<div><label for="s-${k}"><span>${l}</span><b id="v-${k}"></b></label><input type="range" id="s-${k}" min="${a}" max="${b}" step="${s}"></div>`).join('');for(const[k,,,,,f]of sl){$('s-'+k).value=own[k];$('v-'+k).textContent=f(own[k])}}
const save=()=>{try{localStorage.setItem('evalodds',JSON.stringify({edge,own}))}catch{}};
$('edge').onclick=e=>{const b=e.target.closest('button');if(!b)return;edge=b.dataset.e;mark();run(1);save()};
$('sl').addEventListener('input',e=>{const k=e.target.id.slice(2);own[k]=+e.target.value;sliders();run();save()});
const mark=()=>{document.querySelectorAll('#edge button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.e===edge));sliders()};
$('a').onchange=$('b').onchange=compare;
async function start(){
  try{const s=JSON.parse(localStorage.getItem('evalodds'));if(s&&(TRADERS[s.edge]||s.edge==='own')){edge=s.edge;for(const[k,,a,b]of sl)if(typeof s.own?.[k]==='number')own[k]=Math.max(a,Math.min(b,s.own[k]))}}catch{}
  D=await(await fetch('data.json')).json();try{const o=await(await fetch('odds.json')).json();if(o.updated===D.updated)O=o}catch{}mark();
  for(const s of['a','b'])$(s).innerHTML=D.plans.map(p=>`<option value="${p.id}">${esc(name(p))}</option>`).join('');$('b').selectedIndex=4;
  $('log').innerHTML=[...D.changes].sort((x,y)=>y.date.localeCompare(x.date)).map(c=>{const p=D.plans.find(x=>x.id===c.plan);return`<li><time datetime="${esc(c.date)}">${when(c.date)}</time><div><b>${esc(p?name(p):c.plan)}</b>${esc(c.what)} <a href="${esc(c.source)}" rel="nofollow noopener" target="_blank">Source</a></div></li>`}).join('');
  $('upd').textContent=when(D.updated);
  $('disc').textContent=(D.plans.some(p=>p.affiliate)?'We earn a commission on some links here. ':'No link here pays us right now. ')+'Rankings use simulated odds and fees only, never commission.';
  try{const src=[money,pct].map((f,i)=>`const ${['money','pct'][i]}=${f};`).join('')+toCfg+';('+engineSource+')(self)';W=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));W.onmessage=e=>{const m=e.data;if(m.id!==id)return;if(m.done)draw();else res[m.key]=m.v}}catch{}
  run(1)}
start().catch(e=>{$('sub').textContent='The live numbers did not load. Refresh to try again.';console.error(e)});
}
