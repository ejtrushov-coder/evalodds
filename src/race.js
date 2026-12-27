/* The race: every runner is one simulated account. WebGL2, no library. Lanes run along x, stack along z. */
function Race(cv,tags,on){
  const gl=cv.getContext('webgl2',{antialias:true,stencil:true,alpha:false,powerPreference:'low-power'});if(!gl)return null;
  const XS=-10,XG=.2,XF=9.6,X1=18,G=2.75,W=1.9,ROW=.42,COL=.35,DAYS=90,RATE=5.6,SZ=1.42,still=matchMedia('(prefers-reduced-motion:reduce)');
  const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),SKY=hex('#ffc61a');
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
  const H='#version 300 es\nprecision highp float;\n';
  const LP=prog(H+`layout(location=0)in vec3 a;layout(location=1)in vec3 n;uniform mat4 M;uniform vec4 B;out vec3 w;out vec3 N;out float lz;
void main(){w=vec3(a.x,a.y,a.z*B.y+B.x);lz=a.z*B.y;N=n;gl_Position=M*vec4(w,1.);}`,
  H+`in vec3 w;in vec3 N;in float lz;uniform vec3 C,S;uniform float P;uniform float T;out vec4 o;
float ln(float d,float h){float f=fwidth(d);return 1.-smoothstep(h-f,h+f,abs(d));}
void main(){vec3 ink=vec3(.09,.075,.055),c;
 if(N.y>.5){c=vec3(1.);c=mix(c,C,.07*step(${XG.toFixed(2)},w.x)+.10*step(${XF.toFixed(2)},w.x));
  c=mix(c,ink,.8*ln(w.x-(${XS.toFixed(2)}),.05));
  float g=w.x-(${XG.toFixed(2)});if(abs(g)<.62){float k=ln(g,.26);c=mix(c,C,k);}
  float f=w.x-(${XF.toFixed(2)})+.3;if(abs(f)<.3){vec2 q=floor(vec2((f+.3)/.2,(lz+4.)/.2));c=mix(vec3(1.),ink,mod(q.x+q.y,2.));}
  if(w.x>${XF.toFixed(2)}){vec2 q=vec2(mod(w.x-(${XF.toFixed(2)}),${ROW})-${ROW}/2.,mod(lz+${COL}*2.5,${COL})-${COL}/2.);float r=length(q),e=fwidth(r);c=mix(c,C,.34*(1.-smoothstep(.1-e,.1+e,r))*step(abs(lz),${COL}*2.5));}
 }else{float s=N.z>.5?1.:.78;c=C;if(P>.5&&P<1.5){float q=N.z>.5?w.x:w.z*2.;c=mix(c,vec3(1.),step(.5,fract(q*.9)));}if(P>1.5)c=mix(c,vec3(1.),smoothstep(-.62,-.6,-abs(w.y+.75)*1.7+.12));
  c*=s*mix(.93,1.,smoothstep(-.12,0.,w.y));}
 c=mix(c,S,smoothstep(-.4,-4.6,w.y));o=vec4(c,1.);}`);
  const FP=prog(H+`layout(location=0)in vec4 a;layout(location=1)in vec3 n;layout(location=2)in vec4 A;layout(location=3)in vec4 B;layout(location=4)in vec4 C;layout(location=5)in vec4 D;
uniform mat4 M;uniform float Z;out vec3 N,l;out vec4 c;out float y;flat out float k,d;
mat2 R(float t){float s=sin(t),q=cos(t);return mat2(q,s,-s,q);}
void main(){vec3 p=a.xyz,m=n;k=a.w;d=D.x;l=p;float ph=B.x,am=B.y,ch=B.z;
 if(k>1.5&&k<3.5){float t=sin(ph+(k>2.5?3.1416:0.))*am*.95;p.y-=.3;p.xy=R(t)*p.xy;m.xy=R(t)*m.xy;p.y+=.3;}
 if(k>3.5&&k<5.5){float t=-sin(ph+(k>4.5?3.1416:0.))*am*1.1+ch*(2.75+.35*sin(ph*1.3+k));p.y-=.6;p.xy=R(t)*p.xy;m.xy=R(t)*m.xy;p.y+=.6;}
 if(k>6.5){p*=D.y;p.y+=1.38+.05*sin(ph);}else p.y+=abs(sin(ph))*(.07*am+.13*ch);
 p.y-=.45;p.yz=R(B.w)*p.yz;m.yz=R(B.w)*m.yz;p.xy=R(B.w*.6)*p.xy;m.xy=R(B.w*.6)*m.xy;p.y+=.45;
 p.xz=R(A.w)*p.xz;m.xz=R(A.w)*m.xz;p=p*D.z+A.xyz;
 if(Z>.5){float h=max(p.y,0.);p=vec3(p.x+h*.5,.014,p.z-h*.34);if(A.y<-.01||k>6.5)p.y=-99.;}
 y=p.y;N=m;c=C;gl_Position=M*vec4(p,1.);}`,
  H+`in vec3 N,l;in vec4 c;in float y;flat in float k,d;uniform float Z;uniform vec3 S;out vec4 o;
void main(){if(Z>.5){o=vec4(.09,.05,0.,.2);return;}vec3 b=c.rgb,ink=vec3(.09,.075,.055),sk=d<1.?vec3(.96,.78,.62):d<2.?vec3(.86,.62,.44):d<3.?vec3(.62,.41,.27):vec3(.42,.27,.18);
 if(k<.5||(k>3.5&&k<5.5)){if(c.a>.5&&c.a<1.5)b=mix(b,vec3(1.),step(.5,fract(l.z*9.+.25)));if(c.a>1.5)b=mix(b,vec3(1.),step(l.y,.42));
  if(k<.5&&l.x>.07&&abs(l.z-.07)<.045&&abs(l.y-.56)<.04)b=vec3(1.,.95,.7);if(k>3.5&&l.y<.38)b=sk;}
 else if(k<1.5){b=sk;if(l.y>.93||l.x<-.05)b=d<1.5?vec3(.33,.19,.09):ink;}else if(k<3.5)b=ink*1.6;else b=vec3(.89,.09,.17);
 float q=dot(normalize(N),normalize(vec3(-.5,1.,.55)));b*=mix(.66,1.06,smoothstep(-.35,.7,q));
 o=vec4(mix(min(b,1.),S,smoothstep(-.6,-5.,y)),1.);}`);
  // ---- shapes
  const vao=()=>{const v=gl.createVertexArray();gl.bindVertexArray(v);return v},buf=(d,t)=>{const b=gl.createBuffer();gl.bindBuffer(t||gl.ARRAY_BUFFER,b);gl.bufferData(t||gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b};
  const X0=-18.4,quad=(a,b,c,d,n)=>[a,b,c,a,c,d].flatMap(p=>[...p,...n]),box=[...quad([X0,0,-.5],[X0,0,.5],[X1,0,.5],[X1,0,-.5],[0,1,0]),...quad([X0,0,.5],[X0,-5,.5],[X1,-5,.5],[X1,0,.5],[0,0,1]),...quad([X0,0,-.5],[X0,-5,-.5],[X0,-5,.5],[X0,0,.5],[-1,0,0]),...quad([X1,0,.5],[X1,-5,.5],[X1,-5,-.5],[X1,0,-.5],[1,0,0]),...quad([X1,0,-.5],[X1,-5,-.5],[X0,-5,-.5],[X0,0,-.5],[0,0,-1])];
  const lv=vao();buf(new Float32Array(box));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  const V=[],I=[];const blob=(k,cx,cy,cz,rx,ry,rz,e,sg,st)=>{const o=V.length/7;for(let i=0;i<=st;i++){const t=-Math.PI/2+Math.PI*i/st,cy2=Math.cos(t),sy=Math.sin(t),f=(v,q)=>Math.sign(v)*Math.abs(v)**q;for(let j=0;j<=sg;j++){const u=j/sg*6.28318,x=f(cy2,e)*Math.cos(u),y=f(sy,e),z=f(cy2,e)*Math.sin(u),nx=x/rx,ny=y/ry,nz=z/rz,L=Math.hypot(nx,ny,nz)||1;V.push(cx+x*rx,cy+y*ry,cz+z*rz,k,nx/L,ny/L,nz/L);if(i<st&&j<sg){const a=o+i*(sg+1)+j,b=a+sg+1;I.push(a,b,a+1,a+1,b,b+1)}}}};
  blob(0,0,.47,0,.115,.2,.165,.55,10,6);blob(1,0,.84,0,.145,.15,.14,1,10,7);blob(2,0,.15,-.075,.055,.16,.058,.6,6,4);blob(3,0,.15,.075,.055,.16,.058,.6,6,4);blob(4,0,.47,-.205,.048,.16,.048,.7,6,4);blob(5,0,.47,.205,.048,.16,.048,.7,6,4);blob(7,0,0,0,.2,.24,.2,2.2,4,4);
  const fv=vao();buf(new Float32Array(V));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);
  buf(new Uint16Array(I),gl.ELEMENT_ARRAY_BUFFER);const ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);for(let i=0;i<4;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(2+i,1)}gl.bindVertexArray(null);
  // ---- state
  let L=[],F=null,n=0,t=0,playing=false,raf=0,last=0,idle=0,seen=true,mark=-1,M=new Float32Array(16),yaw=0,tilt=0,px=0,py=0,cw=1,chh=1,wide=true,clock=0;
  function load(lanes){L=lanes.map((l,k)=>({...l,z:(k-(lanes.length-1)/2)*G,rgb:hex(l.color)}));n=L.length*100;F=new Float32Array(n*16);
    for(let k=0;k<L.length;k++){const l=L[k],paid=l.runs.map((r,i)=>[r.paid||999,i]).filter(a=>a[0]<999).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);paid.forEach(([,i],q)=>{l.runs[i].slot=q});
      l.runs.forEach((r,i)=>{const h=Math.sin(i*91.7+3)*43758.5,j=h-Math.floor(h),o=(k*100+i)*16;r.z=((i%5)-2)*COL+(j-.5)*.08;r.sx=XS-.25-(i/5|0)*ROW;r.x=r.sx;r.cz=r.z;r.h=0;r.ph=j*6.28;r.jx=(j-.5)*1.3;r.sk=[0,1,2,3,0,1,0,2][i*7%8];F.set([0,0,0,0,0,0,0,0,...l.rgb,l.pat,r.sk,0,SZ,0],o)})}
    tags.innerHTML=L.map((l,k)=>`<span class="tg" data-k="${k}">${l.tag}</span><b class="ct" data-k="${k}">0</b>`).join('')+'<i>Start</i><i>Funded</i><i>Paid</i>';t=0;fit()}
  // Where an account stands on a given day: share of the target, then share of the first payout.
  const spot=(r,d)=>{const m=r.pos,i=Math.min(d|0,m.length-1),j=Math.min(i+1,m.length-1),v=m[i]+(m[j]-m[i])*(d-(d|0));return v<=1?XS+(XG-XS)*v:XG+(XF-.7-XG)*(v-1)};
  function step(dt,snap){clock+=dt;let P=0,Bn=0;for(let k=0;k<L.length;k++){const l=L[k];let c=0;for(let i=0;i<100;i++){const r=l.runs[i],o=(k*100+i)*16;let tx,tz=r.z,y=0,tum=0,cheer=0,am=0;
      const paid=r.paid&&t>=r.paid,dead=r.dead&&t>=r.dead;if(paid){c++;const q=r.slot,row=19-(q/5|0);tx=XF+ROW*(row+.5);tz=((q%5)-2)*COL}else{if(dead)Bn++;const g=Math.min(1,t/2.2);tx=r.sx+(spot(r,dead?r.dead:t)+r.jx-r.sx)*g;tx=Math.min(tx,XF-.75)}
      const e=snap?1:1-Math.exp(-dt*8),vx=Math.max(-17*dt,Math.min(17*dt,(tx-r.x)*e)),ox=r.x;r.x+=snap?tx-r.x:vx;r.cz+=(tz-r.cz)*(snap?1:1-Math.exp(-dt*7));
      const v=dt>0&&!snap?(r.x-ox)/dt:0;am=Math.min(1,Math.abs(v)/2.6);r.am=(r.am||0)+(am-(r.am||0))*Math.min(1,dt*10+(snap?1:0));
      const wh=paid&&Math.abs(tx-r.x)<.1?(wide?-1.15:3.14):v<-.9?3.1416:0;r.h+=(wh-r.h)*(snap?1:Math.min(1,dt*9));r.ph+=dt*(3.5+r.am*13);
      let z=r.cz;if(dead){const s=(t-r.dead)/RATE,side=r.z>=0?1:-1,out=Math.min(1,s/.22);z=r.z+(side*(W/2+.22)-r.z)*out;const f=Math.max(0,s-.16);y=-15*f*f;tum=side*f*6;r.am=1;r.ph+=dt*12;if(y<-9)y=-99}
      if(paid&&Math.abs(tx-r.x)<.3)cheer=1;r.wx=r.x;r.wz=l.z+z;r.wy=y;
      F[o]=r.x;F[o+1]=y;F[o+2]=l.z+z;F[o+3]=r.h;F[o+4]=r.ph;F[o+5]=cheer?0:r.am;F[o+6]=cheer;F[o+7]=tum;F[o+13]=i===mark?1:0;F[o+14]=i===mark?SZ*1.3:SZ}
      l.n=c;P+=c}
    return[P,Bn]}
  // ---- camera, fitted so the whole track always sits inside the canvas with room for its labels
  const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o};
  function fit(){const r=cv.getBoundingClientRect();cw=r.width||1;chh=r.height||1;wide=cw>chh*1.12;const dp=Math.min(devicePixelRatio||1,2),bw=Math.round(cw*dp),bh=Math.round(chh*dp);if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh}
    tags.classList.toggle('tall',!wide);const az=(wide?-.24:-1.5708+.0)+yaw,el=Math.max(.3,Math.min(1.35,(wide?.66:.88)+tilt)),fv2=.36,f=1/Math.tan(fv2/2),as=cw/chh,hz=(L.length-1)/2*G+W/2;
    const m=wide?{l:Math.min(178,cw*.2),r:70,t:34,b:18}:{l:10,r:10,t:40,b:40};let lo=40,hi=400,best;
    const build=D=>{const e=[Math.sin(az)*Math.cos(el)*D,Math.sin(el)*D,Math.cos(az)*Math.cos(el)*D],w=[e[0]/D,e[1]/D,e[2]/D],u0=Math.hypot(w[0],w[2]),u=[w[2]/u0,0,-w[0]/u0],v=[w[1]*u[2],w[2]*u[0]-w[0]*u[2],-w[1]*u[0]],d=(a)=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]),nr=D*.4,fr=D*2;
      return mul([f/as,0,0,0,0,f,0,0,0,0,(fr+nr)/(nr-fr),-1,0,0,2*fr*nr/(nr-fr),0],[u[0],v[0],w[0],0,u[1],v[1],w[1],0,u[2],v[2],w[2],0,d(u),d(v),d(w),1])};
    const ext=Q=>{let a=9,b=-9,c=9,d=-9;for(const x of[X0,X1])for(const y of[-1.4,1.5])for(const z of[-hz,hz]){const q=Q[3]*x+Q[7]*y+Q[11]*z+Q[15],X=(Q[0]*x+Q[4]*y+Q[8]*z+Q[12])/q,Y=(Q[1]*x+Q[5]*y+Q[9]*z+Q[13])/q;a=Math.min(a,X);b=Math.max(b,X);c=Math.min(c,Y);d=Math.max(d,Y)}return[a,b,c,d]};
    const aw=2*(cw-m.l-m.r)/cw,ah=2*(chh-m.t-m.b)/chh;for(let i=0;i<22;i++){const D=(lo+hi)/2,Q=build(D),x=ext(Q);if(x[1]-x[0]<aw&&x[3]-x[2]<ah){hi=D;best=[Q,x]}else lo=D}
    if(!best){const Q=build(400);best=[Q,ext(Q)]}const[Q,x]=best,ox=(-1+2*m.l/cw)+aw/2-(x[0]+x[1])/2,oy=wide?(-1+2*m.b/chh)+ah/2-(x[2]+x[3])/2:1-2*m.t/chh-x[3];for(let i=0;i<4;i++){Q[i*4]+=ox*Q[i*4+3];Q[i*4+1]+=oy*Q[i*4+3]}M=Q;place()}
  const proj=(x,y,z)=>{const q=M[3]*x+M[7]*y+M[11]*z+M[15];return[((M[0]*x+M[4]*y+M[8]*z+M[12])/q+1)/2*cw,(1-(M[1]*x+M[5]*y+M[9]*z+M[13])/q)/2*chh]};
  function place(){const T=tags.children;for(let k=0;k<L.length;k++){const a=proj(X0-.35,0,L[k].z),b=proj(X1+(wide?.9:.5),wide?.3:1.1,L[k].z);if(wide){a[0]=proj(X0-.35,0,L[k].z+(yaw>.24?-W/2:W/2))[0]-4;b[0]=proj(X1+.8,0,L[k].z+(yaw>.24?-W/2:W/2))[0]+4}T[k*2].style.transform=`translate(${a[0]}px,${a[1]}px) ${wide?'translate(-100%,-50%)':'translate(-50%,4px)'}`;T[k*2+1].style.transform=`translate(${b[0]}px,${b[1]}px) ${wide?'translate(0,-50%)':'translate(-50%,-100%)'}`}
    const z=L.length?L[0].z-W/2-.2:0;[XS,XG,XF].forEach((x,i)=>{const e=T[L.length*2+i];if(!e)return;const a=wide?proj(x,2.1,z):proj(x,0,z);e.style.transform=wide?`translate(${a[0]}px,${a[1]}px) translate(-50%,-100%)`:`translate(${Math.max(4,a[0]-6)}px,${a[1]}px) translate(0,-100%)`})}
  function paint(){gl.viewport(0,0,cv.width,cv.height);gl.clearColor(...SKY,1);gl.stencilMask(255);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.STENCIL_TEST);gl.disable(gl.BLEND);
    gl.useProgram(LP.p);gl.uniformMatrix4fv(LP.u.M,false,M);gl.uniform3fv(LP.u.S,SKY);gl.bindVertexArray(lv);for(const l of L){gl.uniform4f(LP.u.B,l.z,W,0,0);gl.uniform3fv(LP.u.C,l.rgb);gl.uniform1f(LP.u.P,l.pat);gl.stencilFunc(gl.ALWAYS,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);gl.drawArrays(gl.TRIANGLES,0,6);gl.stencilFunc(gl.ALWAYS,0,255);gl.drawArrays(gl.TRIANGLES,6,24)}
    gl.useProgram(FP.p);gl.uniformMatrix4fv(FP.u.M,false,M);gl.uniform3fv(FP.u.S,SKY);gl.bindVertexArray(fv);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,F,gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.stencilFunc(gl.EQUAL,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);gl.uniform1f(FP.u.Z,1);gl.drawElementsInstanced(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0,n);
    gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.STENCIL_TEST);gl.uniform1f(FP.u.Z,0);gl.drawElementsInstanced(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0,n);gl.bindVertexArray(null)}
  function tell(c){const T=tags.children;for(let k=0;k<L.length;k++)if(T[k*2+1].textContent!==String(L[k].n))T[k*2+1].textContent=L[k].n;on.tick(t,c[0],c[1],playing)}
  function frame(now){raf=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;if(playing){t=Math.min(DAYS,t+dt*RATE);if(t>=DAYS){playing=false;idle=0;on.done()}}else idle+=dt;tell(step(dt));paint();if(seen&&(playing||idle<5))raf=requestAnimationFrame(frame)}
  const wake=()=>{idle=0;if(!raf&&seen){last=performance.now();raf=requestAnimationFrame(frame)}};
  const show=()=>{const c=step(0,true);tell(c);paint()};
  // ---- hands on: drag to look around, tap a runner to follow that trader
  let dn=null;cv.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY,yaw,tilt,0]});
  addEventListener('pointermove',e=>{if(!dn||!L.length)return;const dx=e.clientX-dn[0],dy=e.clientY-dn[1];if(Math.hypot(dx,dy)>6)dn[4]=1;if(dn[4]){yaw=Math.max(-.75,Math.min(.75,dn[2]-dx*.004));if(e.pointerType==='mouse')tilt=Math.max(-.35,Math.min(.6,dn[3]+dy*.004));fit();still.matches?paint():wake()}});
  addEventListener('pointerup',e=>{const d=dn;dn=null;if(!d||d[4]||e.target!==cv)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=30,hit=null;L.forEach((l,k)=>l.runs.forEach((q,i)=>{if(q.wy<-1)return;const a=proj(q.wx,.5,q.wz),s=Math.hypot(a[0]-x,a[1]-y);if(s<b){b=s;hit=[k,i]}}));if(hit)on.pick(hit[1],L[hit[0]].id)});
  addEventListener('pointercancel',()=>{dn=null});
  new ResizeObserver(()=>{if(L.length){fit();still.matches||!playing?(step(0,true),paint()):wake()}}).observe(cv);
  new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen&&playing)wake()}).observe(cv);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cv.closest('.stage').classList.add('nogl')});
  return{load,play(){if(still.matches){t=DAYS;show();on.done();return}if(t>=DAYS)t=0;if(t===0){step(0,true)}playing=true;wake()},pause(){playing=false;wake()},seek(v){playing=false;t=v;still.matches?show():wake()},mark(i){mark=i;still.matches?show():wake()},end(){playing=false;t=DAYS;show();wake()},get t(){return t},get playing(){return playing},debug(v,sn){t=v;step(0,true);for(let i=0;i<(sn||0);i++)step(.03);tell([0,0]);paint()}}}
