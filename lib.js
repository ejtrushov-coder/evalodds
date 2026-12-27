/* EvalOdds core: the simulator and the plain-English rules. Used by the page, the worker and the build. */
const money=v=>(v<0?'\u2212':'')+'$'+Math.abs(Math.round(v)).toLocaleString('en-US');
const pct=v=>v>0&&v<.01?'<1%':Math.round(v*100)+'%';
/* Turns a plan from data.json plus a trader into simulator input. Risk is a share of the plan's max loss, so sizes compare fairly. */
function toCfg(p,t){return{...p.eval,lock:p.eval.lock===null?1e9:p.eval.lock,fee:p.price.fee,act:p.price.activation||0,monthly:p.price.monthly?1:0,
  f:{...p.funded,cap:p.funded.cap===null?1e9:p.funded.cap},p:t.win/100,rr:t.rr,riskE:p.eval.dd*t.riskE/100,riskF:p.eval.dd*t.riskF/100,tpd:t.tpd,stopL:t.stop,tilt:t.tilt/100,n:t.sample||0,cost:t.fees,wait:0}}
const TRADERS={none:{name:'No edge',note:'50% wins at 1 to 1',win:50,rr:1,riskE:12.5,riskF:10,tpd:2,stop:2,tilt:10,sample:0,fees:4},
  small:{name:'Small edge',note:'52% wins at 1.25 to 1',win:52,rr:1.25,riskE:12.5,riskF:10,tpd:2,stop:2,tilt:10,sample:0,fees:4},
  strong:{name:'Strong edge',note:'55% wins at 1.5 to 1',win:55,rr:1.5,riskE:12.5,riskF:10,tpd:2,stop:2,tilt:10,sample:0,fees:4}};
function rows(p){const e=p.eval,f=p.funded;return[
  ['Profit target',money(e.T)],['Max loss',money(e.dd)],['Eval drawdown trails',e.intra?'Live, with open profit':'At the close'],['Funded drawdown trails',f.intra?'Live, with open profit':'At the close'],
  ['Daily loss limit',e.dll?money(e.dll)+(e.hard?', ends the account':', locks you out for the day'):'None'],['Eval best-day rule',e.cons?Math.round(e.cons*100)+'% of profit':'None'],['Minimum eval days',String(e.minDays)],
  ['Winning days per payout',f.days?f.days+' of '+money(f.dayMin)+' or more':f.goal?'None, '+money(f.goal)+' profit per cycle':'None'],['Funded best-day rule',f.cons?Math.round(f.cons*100)+'% of profit':'None'],['Buffer you must keep',f.buffer?money(f.buffer):'None'],
  ['Payout cap',f.cap===null?'None listed':money(f.cap)+(f.share<1?', up to half your profit':'')],['Your split',Math.round(f.split*100)+'%'],['Price',priceText(p)]]}
function priceText(p){const q=p.price;return money(q.fee)+(q.monthly?' a month':'')+(q.activation?' + '+money(q.activation)+' activation':'')+(q.kind==='sale'?' on sale':'')}
function engineSource(self){
  const D=90;
  // Small fast generator, seeded per account so any one of them can be replayed exactly.
  function rng(i,seed){
    let a=Math.imul(i+1,0x9E3779B1)|0,b=seed|0,c=Math.imul(i^0x5bd1e995,0x85ebca6b)|0,d=1;
    const f=()=>{const t=(a+b|0)+d|0;d=d+1|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;c=c+t|0;return(t>>>0)/4294967296};
    for(let k=0;k<12;k++)f();return f}
  function gauss(r){let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*r())}
  function gamma(k,r){const d=k-1/3,c=1/Math.sqrt(9*d);for(;;){const x=gauss(r),v=(1+c*x)**3;if(v<=0)continue;const u=r();if(Math.log(u)<.5*x*x+d-d*v+d*Math.log(v))return d*v}}
  const out={end:0,pass:0,paidDay:0,paid:0,n:0,res:0,w:0,cost:0};
  // One account, start to finish. Y receives the daily close, ev the deaths and payouts, log the full tape.
  function run(c,i,seed,Y,o,ev,log){
    const r=rng(i,seed);let w=c.p;
    if(c.n>0){const x=gamma(c.p*c.n,r),y=gamma((1-c.p)*c.n,r);w=x/(x+y)}
    let stage=0,bal=0,floor=-c.dd,peak=0,best=0,days=0,wd=0,base=0,pass=0,paid=0,paidDay=0,np=0,dead=0,d=0,evalDays=0;
    const up=c.T+c.dd;if(Y)Y[o]=0;
    for(d=1;d<=D&&!dead;d++){
      const f=stage?c.f:c,risk0=stage?c.riskF:c.riskE,cons=f.cons||9,lock=f.lock,intra=f.intra;
      let pnl=0,losses=0,taken=0,extra=0,hot=false,start=bal,dayLog=log?{d,stage,t:[],floor,bal}:null;
      const need=()=>Math.max(c.T,Math.max(best,pnl)/cons);
      let idle=!stage&&bal>=Math.max(c.T,best/cons);
      while(!idle){
        if(!hot){if(taken>=c.tpd||(c.stopL&&losses>=c.stopL))break}
        else if(taken>=c.tpd||(c.stopL&&losses>=c.stopL)){if(extra>=3)break;extra++}
        const risk=hot?risk0*2:risk0,win=r()<w,u=r(),q=c.rr;
        const heat=win?risk*q*(1-u)/(q+u):risk+c.cost;
        if(intra&&!win){peak=Math.max(peak,bal+risk*q*(1-u)/(1+u*q));floor=Math.max(floor,Math.min(lock,peak-c.dd))}
        const room=bal-floor,dr=f.dll?f.dll+pnl:1e9;
        taken++;
        if(heat>=Math.min(room,dr)){
          const hit=Math.min(room,dr);bal-=hit;pnl-=hit;
          if(dayLog)dayLog.t.push([-hit,hot,1]);
          if(room<=dr||f.hard)dead=1;
          break}
        const g=win?risk*q-c.cost:-risk-c.cost;bal+=g;pnl+=g;if(dayLog)dayLog.t.push([g,hot,0]);
        if(intra){peak=Math.max(peak,bal);floor=Math.max(floor,Math.min(lock,peak-c.dd))}
        if(win)hot=false;else{losses++;hot=c.tilt>0&&r()<c.tilt}
        if(!stage&&(bal>=need()||(f.cons&&pnl>=f.cons*c.T)))break;
      }
      days++;best=Math.max(best,pnl);
      if(!dead&&!intra)floor=Math.max(floor,Math.min(lock,bal-c.dd));
      if(Y)Y[o+d]=(stage?up+bal:bal)/c.dd;
      if(dayLog){dayLog.bal=bal;dayLog.floor=floor;dayLog.dead=dead;log.push(dayLog)}
      if(dead){if(ev)ev.push(d,Y[o+d],i,stage);break}
      if(!stage){
        evalDays=d;
        if(days>=c.minDays&&bal>=Math.max(c.T,best/cons)){pass=d;stage=1;bal=0;floor=-c.dd;peak=0;best=0;days=0;if(dayLog)dayLog.passed=1}
      }else{
        if(pnl>=f.dayMin)wd++;
        const cyc=bal-base,av=Math.min(f.cap,f.share<1?bal*f.share:bal-f.buffer),ask=c.wait?f.cap:Math.max(f.min,Math.min(500,f.cap));
        if(wd>=f.days&&cyc>0&&cyc>=f.goal&&best<=cons*cyc+1e-9&&av>=ask-1e-9){
          bal-=av;paid+=av*f.split;np++;if(!paidDay)paidDay=d;
          floor=Math.max(floor,lock<1e8?lock:floor);base=bal;best=0;wd=0;
          if(dayLog){dayLog.pay=av*f.split;dayLog.bal=bal;dayLog.floor=floor}
          if(ev)ev.push(d,Y[o+d],i,2);
          if(np>=5||bal<=floor){d++;break}
        }}
    }
    const e=Math.min(D,dead?d:d-1);
    out.end=e;out.pass=pass;out.paidDay=paidDay;out.paid=paid;out.n=np;out.w=w;out.dead=dead;
    out.res=paidDay?4:dead?(pass?1:0):pass?3:2;
    out.cost=(c.monthly?c.fee*Math.ceil(evalDays/21):c.fee)+(pass?c.act:0);
    if(Y)for(let k=e+1;k<=D;k++)Y[o+k]=Y[o+e];
    return out}
  function quick(c,N,seed){let k=0,ps=0,net=0;for(let i=0;i<N;i++){const x=run(c,i,seed);if(x.paidDay)k++;if(x.pass)ps++;net+=x.paid-x.cost}return{paid:k/N,pass:ps/N,ev:net/N}}
  function stats(c,N,seed){let k=0,ps=0,paid=0,cost=0;const fd=[];for(let i=0;i<N;i++){const x=run(c,i,seed);if(x.paidDay){k++;fd.push(x.paidDay)}if(x.pass)ps++;paid+=x.paid;cost+=x.cost}
    fd.sort((a,b)=>a-b);return{pass:ps/N,paid:k/N,days:fd.length?fd[fd.length>>1]:0,avg:k?paid/k:0,cost:cost/N,net:(paid-cost)/N,per:k?cost/k:0}}
  function full(c,N,seed){
    const W=D+1,Y=new Float32Array(Math.ceil(N*W/2048)*2048),P=new Float32Array(Math.ceil(N/2048)*2048*4),ev=[],ws=new Float32Array(N),cnt=[0,0,0,0,0];
    const cB=new Float32Array(D+1),cP=new Float32Array(D+1),cY=new Float32Array(D+1),fd=[];let net=0,cost=0,rec=0,np=0;const bucket=new Uint8Array(N);
    for(let i=0;i<N;i++){const x=run(c,i,seed,Y,i*W,ev);ws[i]=x.w;P[i*4+1]=x.end;P[i*4+2]=x.pass||999;P[i*4+3]=x.dead;cnt[x.res]++;bucket[i]=x.res;
      if(x.dead&&!x.paidDay)cB[x.end]++;if(x.pass)cP[x.pass]++;if(x.paidDay){cY[x.paidDay]++;fd.push(x.paidDay)}net+=x.paid-x.cost;cost+=x.cost;rec+=x.paid;np+=x.n}
    for(let d=1;d<=D;d++){cB[d]+=cB[d-1];cP[d]+=cP[d-1];cY[d]+=cY[d-1]}
    // Lane across the field: accounts ordered by the true win rate each one drew.
    const id=[...Array(N).keys()];if(c.n>0)id.sort((a,b)=>ws[a]-ws[b]);else{const r=rng(7,99);for(let i=N-1;i>0;i--){const j=r()*(i+1)|0;[id[i],id[j]]=[id[j],id[i]]}}
    const lane=new Float32Array(N);id.forEach((p,k)=>{lane[p]=(k+.5)/N*2-1;P[p*4]=lane[p]});
    const E=new Float32Array(ev.length);for(let k=0;k<ev.length;k+=4){E[k]=ev[k];E[k+1]=ev[k+1];E[k+2]=lane[ev[k+2]];E[k+3]=ev[k+3]}
    const bins=[];if(c.n>0)for(let b=0;b<5;b++){let s=0,k=0,m=0;for(let j=b*N/5|0;j<((b+1)*N/5|0);j++){s+=ws[id[j]];m++;if(bucket[id[j]]===4)k++}bins.push([s/m,k/m])}
    fd.sort((a,b)=>a-b);
    return{Y,P,E,cB,cP,cY,cnt,N,med:fd.length?fd[fd.length>>1]:0,net:net/N,cost:cost/N,bins,lo:ws[id[N*.02|0]],hi:ws[id[N*.98|0]],avgPay:fd.length?rec/fd.length:0,bucket}}
  const api={run,quick,stats,full,D};
  if(self&&self.postMessage&&!self.document){let job=0;self.onmessage=e=>{const m=e.data,id=job=m.id;let q=0;
    const step=()=>{if(job!==id)return;if(q>=m.plans.length){self.postMessage({id,done:1});return}const p=m.plans[q++];self.postMessage({id,key:p.id,v:stats(toCfg(p,m.t),m.N,20261226)});setTimeout(step,0)};step()}}
  return api}
/* ---- Shared page pieces, so the built HTML and the live page never drift apart. */
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const full=p=>p.plan+' '+p.size,name=p=>p.firm+' '+full(p);
/* Pit traders wore loud jackets and big letter badges so they could be spotted across the floor. Each account gets both. Pattern: 0 plain, 1 striped, 2 white hem. */
const LOOK={'lucidflex-50k':['LFX','#1846e0',0],'lucidpro-50k':['LP50','#1846e0',1],'lucidpro-25k':['LP25','#1846e0',2],'p1-elite-50k':['P1E','#7a1fb8',0],'topstep-50k':['TOP','#e3182d',0],'tradeify-select-flex-50k':['TFY','#00857a',0],'mffu-rapid-50k':['MFU','#e82a80',0],'alpha-zero-50k':['ALF','#17130e',0],'apex-intraday-50k':['APX','#e85400',0]};
const SPARE=['#0077b6','#8a4b08','#3d5a00','#a3003f','#4b4b4b'];
function look(p){const l=LOOK[p.id];if(l)return{code:l[0],color:l[1],pat:l[2]};let h=0;for(const c of p.id)h=h*31+c.charCodeAt(0)>>>0;return{code:(p.firm[0]+p.plan.slice(0,2)).toUpperCase(),color:SPARE[h%SPARE.length],pat:h%3}}
const badge=p=>{const l=look(p);return`<span class="bdg p${l.pat}" style="--j:${l.color}" aria-hidden="true">${esc(l.code)}</span>`};
/* One hundred little people, the paid ones in the account's jacket. */
function crowd(p,share){const n=Math.round(share*100),l=look(p);let o='';for(let i=0;i<100;i++){const x=(i/5|0)*15+7.5,y=(i%5)*25+3,on=i<n;o+=`<g transform="translate(${x} ${y})"${on?'':' class="out"'}><circle cy="4" r="3.6"/><path d="M-5 19V12.5a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4V19z"/></g>`}
  return`<svg class="crowd" viewBox="0 0 300 125" role="img" aria-label="${n} of 100 traders get paid" style="--j:${l.color}">${o}</svg>`}
const NUM=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'];
/* Order for each way of ranking. Odds within two points are a tie, and the cheaper one goes first. */
function order(plans,R,by){const s=[...plans].sort((a,b)=>R[b.id].paid-R[a.id].paid),top=R[s[0].id].paid,tie=new Set(s.filter(p=>top-R[p.id].paid<.02).map(p=>p.id));
  if(by==='cost')s.sort((a,b)=>(R[a.id].per||1e9)-(R[b.id].per||1e9));else if(by==='speed')s.sort((a,b)=>(R[a.id].days||999)-(R[b.id].days||999)||R[b.id].paid-R[a.id].paid);
  else s.sort((a,b)=>(tie.has(b.id)-tie.has(a.id))||(tie.has(a.id)?R[a.id].per-R[b.id].per:R[b.id].paid-R[a.id].paid));
  return{s,tie,top}}
function finding(plans,R,who){const{s,tie,top}=order(plans,R),a=s[0],n=tie.size,x=Math.round(top*100);if(!R[a.id].per)return`${who}, nobody gets paid at any of these firms.`;
  if(n<2)return`${who}, ${full(a)} comes out on top: about ${x} in 100 get paid, at ${money(R[a.id].per)} in fees per payout.`;
  const d=s.filter(p=>tie.has(p.id)).pop();return`${who}, ${NUM[n]?NUM[n].toLowerCase():n} accounts tie at about ${x} in 100. ${full(a)} is the cheapest of them at ${money(R[a.id].per)} in fees per payout, failed tries included. ${full(d)} runs ${money(R[d.id].per)}.`}
const goTo=(p,cls)=>`<a class="go${cls||''}" href="${esc(p.affiliate||p.url)}" rel="${p.affiliate?'sponsored ':''}nofollow noopener" target="_blank">Go to ${esc(p.firm)}</a>`;
function boardRow(p,r,mx,o){const l=look(p),when=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  return`<li data-id="${p.id}" style="--j:${l.color}"><div class="who">${badge(p)}<span class="nm">${esc(full(p))}<small>${esc(p.firm)}</small></span></div>
<div class="odd"><span class="track p${l.pat}"><i style="width:${(r.paid/mx*100).toFixed(1)}%"></i></span><b>${pct(r.paid)}</b></div>
<dl><div><dt>Fees per payout</dt><dd>${r.per?money(r.per):'None'}</dd></div><div><dt>Days to first payout</dt><dd>${r.days||'None'}</dd></div><div><dt>Pass the eval</dt><dd>${pct(r.pass)}</dd></div></dl>
${goTo(p,' sm')}<details${o&&o.open?' open':''}><summary>Rules</summary><div class="more"><table>${rows(p).map(([a,b])=>`<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table><div><p>${p.code?`Code ${esc(p.code)}. `:''}Checked ${when(p.checked)}. Sources: ${p.sources.map(s=>`<a href="${esc(s)}" rel="nofollow noopener" target="_blank">${esc(new URL(s).hostname.replace('www.',''))}</a>`).join(', ')}.</p>${p.assumed.length?`<p>Not published by the firm: ${p.assumed.map(esc).join(' ')}</p>`:''}${o&&o.pages?`<p><a href="plans/${p.id}.html">Full page for ${esc(full(p))}</a></p>`:''}</div></div></details></li>`}
if(typeof module!=='undefined')module.exports={engineSource,toCfg,TRADERS,rows,priceText,money,pct,esc,full,name,look,badge,crowd,order,finding,goTo,boardRow};
