/* One hundred threads of light, one per trader. Threads that peel away are accounts that fail. Those that reach the end get paid. */
function Flow(cv){
  const g=cv.getContext('2d'),N=100,still=matchMedia('(prefers-reduced-motion:reduce)').matches,rnd=i=>{const x=Math.sin(i*127.1+11)*43758.5;return x-Math.floor(x)},ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  let W=1,H=1,tall=false,pass=100,paid=100,tp=67,td=56,t=0,last=0,raf=0,seen=true;
  const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width||1;H=r.height||1;tall=W<700;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);draw()};
  // Where thread i sits at point u along the flow. Returns the offset across the flow.
  function across(i,u,e,f){const k=i/(N-1),pa=Math.max(1,pass),pd=Math.max(1,paid);let v=k-.5;const v1=(i/Math.max(1,pa-1)-.5)*Math.max(.12,pa/N),v2=(i/Math.max(1,pd-1)-.5)*Math.max(.07,pd/N);
    v=mix(v,v1,ss(.2,.52,u));v=mix(v,v2,ss(.56,.84,u));v*=.8+.2*Math.sin(u*5.2+t*.22+.6);v*=1+(tall?.12:.5)*(1-ss(-.05,.16,u))+.55*ss(.84,1.08,u);
    if(u>e)v+=.8*((u-e)/.3)**2;else if(u>f)v+=.8*((u-f)/.3)**2;
    return v+.022*Math.sin(u*6.5+t*.5+k*2.4)+.012*Math.sin(u*12-t*.36+k*4)}
  const pt=(u,v)=>tall?[W*.31-v*W*.42,u*H]:[u*W,H*.54+v*H*.52];
  const grad=()=>tall?g.createLinearGradient(0,0,0,H):g.createLinearGradient(0,0,W,0);
  function draw(){g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';g.lineCap='round';const live=grad();live.addColorStop(0,'rgba(150,222,214,0)');live.addColorStop(.09,'rgba(150,222,214,.5)');live.addColorStop(.46,'rgba(190,222,190,.5)');live.addColorStop(.72,'rgba(255,200,120,.58)');live.addColorStop(.94,'rgba(255,205,125,.72)');live.addColorStop(1,tall?'rgba(255,205,125,0)':'rgba(255,205,125,.72)');
    const lw=tall?1:1.25;for(let i=0;i<N;i++){const r=rnd(i),a=i>=pass-.5,b=!a&&i>=paid-.5,e=a?.42-.25*(i-pass)/Math.max(1,N-pass)+(r-.5)*.03:9,f=b?.75-.16*(i-paid)/Math.max(1,pass-paid)+(r-.5)*.02:9,x=Math.min(e,f),end=Math.min(1.03,x+.26);let c=live;
      if(x<2){c=grad();const h=q=>Math.max(0,Math.min(1,q));c.addColorStop(0,'rgba(150,222,214,0)');c.addColorStop(.09,'rgba(150,222,214,.5)');c.addColorStop(h(x),b?'rgba(230,210,160,.5)':'rgba(170,222,205,.5)');c.addColorStop(h(x+.11),'rgba(255,128,112,.5)');c.addColorStop(h(x+.25),'rgba(255,110,100,0)')}
      g.strokeStyle=c;g.lineWidth=lw;g.beginPath();const n=x<2?28:34;let o=null;for(let j=0;j<=n;j++){const u=-.02+(end+.02)*j/n,q=pt(u,across(i,u,e,f));if(!o)g.moveTo(q[0],q[1]);else if(j<n)g.quadraticCurveTo(o[0],o[1],(o[0]+q[0])/2,(o[1]+q[1])/2);else g.quadraticCurveTo(o[0],o[1],q[0],q[1]);o=q}g.stroke();
      // the trader: a short bright streak riding the thread
      const u=((t*.055+rnd(i+500))%1)*1.12-.04;if(u<end-.03){const z=x<2?1-ss(x+.08,x+.23,u):1,lost=u>x+.05;g.strokeStyle=lost?`rgba(255,150,132,${.95*z})`:u>.66?`rgba(255,232,180,${.95*z})`:`rgba(226,255,248,${.9*z})`;g.lineWidth=lw*2.1;g.beginPath();for(let j=0;j<=4;j++){const w=u+j*.0045,q=pt(w,across(i,w,e,f));j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}g.stroke()}}
    g.globalCompositeOperation='source-over'}
  function frame(now){raf=0;const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;const k=1-Math.exp(-dt*3.2);pass+=(tp-pass)*k;paid+=(td-paid)*k;draw();if(seen)raf=requestAnimationFrame(frame)}
  const wake=()=>{if(!still&&!raf&&seen){last=performance.now();raf=requestAnimationFrame(frame)}};
  new ResizeObserver(size).observe(cv);new IntersectionObserver(e=>{seen=e[0].isIntersecting;wake()}).observe(cv);
  return{set(a,b,now){tp=a*N;td=b*N;if(now||still){pass=tp;paid=td;draw()}wake()},at(v){t=v;draw()}}}
for(const c of document.querySelectorAll('canvas[data-pass]'))Flow(c).set(+c.dataset.pass,+c.dataset.paid,true);
