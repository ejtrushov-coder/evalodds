"""The sound of the desk: same drums, bass and cowbell every time, plus marker, paper and stamps timed to the picture."""
import numpy as np, soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly,lfilter
from scipy.ndimage import minimum_filter1d,uniform_filter1d
SR=48000;rs=np.random.RandomState(7)
def T(d):return np.arange(int(d*SR))/SR
def _f(x,fr,k,o=2):return sosfilt(butter(o,fr,k,fs=SR,output='sos'),x)
bp=lambda x,a,b:_f(x,[a,b],'band');lp=lambda x,f:_f(x,f,'low');hp=lambda x,f:_f(x,f,'high')
noise=lambda d:rs.randn(int(d*SR));sweep=lambda f:np.sin(2*np.pi*np.cumsum(f)/SR);n2=lambda m:440*2**((m-69)/12)
def saw(f):p=np.cumsum(f)/SR;return 2*(p%1)-1
def svf(x,fc,q=.9):
    y=np.zeros_like(x);B=256;zi=np.zeros((1,2))
    for i in range(0,len(x),B):f=float(np.clip(fc[min(i,len(fc)-1)],25,SR*.45));w=2*np.pi*f/SR;al=np.sin(w)/(2*q);c=np.cos(w);b=np.array([(1-c)/2,1-c,(1-c)/2]);a=np.array([1+al,-2*c,1-al]);y[i:i+B],zi=sosfilt(np.concatenate([b/a[0],a/a[0]])[None],x[i:i+B],zi=zi)
    return y
def verb(x,dec,pre=.01,lo=200,hi=6000,seed=1):
    r=np.random.RandomState(seed);n=int(dec*2.2*SR);t=np.arange(n)/SR;ir=np.stack([r.randn(n),r.randn(n)],1)*np.exp(-t/dec*2.3)[:,None];ir=np.stack([bp(ir[:,k],lo,hi) for k in(0,1)],1);ir/=np.sqrt((ir**2).sum(0)).max()
    if x.ndim==1:x=np.stack([x,x],1)
    return np.concatenate([np.zeros((int(pre*SR),2)),np.stack([fftconvolve(x[:,k],ir[:,k]) for k in(0,1)],1)])
def boom(d=2.4,f0=150,f1=29):t=T(d);x=np.tanh(2.6*sweep(f1+(f0-f1)*np.exp(-t*9))*np.exp(-t*1.9));return x+lp(noise(d),900)*np.exp(-t*7)*.8+hp(noise(d),1500)*np.exp(-t*30)*.6
def whoosh(d,lo,hi,pk=.6):t=T(d)/d;f=lo*(hi/lo)**np.minimum(1,t/pk);e=np.where(t<pk,(t/pk)**2.2,np.exp(-(t-pk)*9));n=noise(d);return (svf(n,f*1.5)-svf(n,f*.6))*e*1.6
def riser(d):t=T(d)/d;f=90*(14.**t);x=sum(saw(f*k) for k in(1,1.007,.993,2.01))*.22;x=svf(x,300+7000*t**2)+hp(noise(d),2500)*.35;return x*t**1.6*(.55+.45*np.sign(np.sin(2*np.pi*np.cumsum(2.5*(8**t))/SR)))
def kick(tail=.27,drv=5.5):t=T(.385);x=sweep(43.65+330*np.exp(-t*62)+70*np.exp(-t*16))*np.exp(-t/tail*.75);x=np.tanh(drv*x)+.35*np.tanh(9*bp(x,120,2600))+hp(noise(.385),2500)*np.exp(-t*260)*.9;return x*np.minimum(1,(.385-t)/.03)*.8
def clap():t=T(.3);return np.tanh(bp(noise(.3),900,7000)*sum(np.where(t>o,np.exp(-(t-o)*k),0) for o,k in((0,190),(.011,190),(.022,16)))*1.6)
def hat(d=.05):t=T(max(d*3,.06));return hp(noise(max(d*3,.06)),8000)[:len(t)]*np.exp(-t/d)
def bell(m,d=.22):t=T(d);f=n2(m);x=bp(np.sign(np.sin(2*np.pi*f*t))+.85*np.sign(np.sin(2*np.pi*f*1.483*t+.3)),f*.9,min(9000,f*5.5));return np.tanh(3.2*x*np.minimum(1,t/.001)*(.75*np.exp(-t*26)+.35*np.exp(-t*7)))*np.minimum(1,(d-t)/.01)
def sub(m,d):t=T(d);return lp(np.tanh(3.4*sweep(n2(m)*(1+1.2*np.exp(-t*45)))),1400)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.03)*np.exp(-t*1.2)
def chord(ms,d,g,bright=3200,a=.01):
    t=T(d);L=[sum(saw(np.full(len(t),n2(m)*(1+dt*(1 if ch else -1)))) for m in ms for dt in(0,.0035,-.005)) for ch in(0,1)];e=np.minimum(1,t/a)*np.exp(-t*1.1)*np.minimum(1,(d-t)/.2);return np.stack([svf(x,bright*(.25+.75*np.exp(-t*1.6)))*e for x in L],1)*g/len(ms)*.6
# things on the desk
def squeak(d=.075,p=1.):t=T(d);u=t/d;e=np.minimum(1,t/.006)*np.minimum(1,(d-t)/.018)*(.55+.45*np.abs(np.sin(np.pi*2*u)));n=noise(d);x=bp(n,1500*p,5200*p)+bp(n,380,900)*.7;return (x+.16*sweep((1750+500*np.sin(np.pi*2*u))*p)*bp(noise(d),40,400)*2.2)*e
def slap(b=1.):t=T(.22);return bp(noise(.22),700,6500)*np.exp(-t*75)*1.3+lp(noise(.22),420)*np.exp(-t*34)*1.5*b+np.sin(2*np.pi*120*t*np.exp(-t*3))*np.exp(-t*38)*.8*b
def thud():t=T(.6);return np.tanh(2.6*sweep(52+110*np.exp(-t*40))*np.exp(-t*11))+lp(noise(.6),900)*np.exp(-t*38)*1.2+bp(noise(.6),1800,5000)*np.exp(-t*120)*.8
def swish(d=.09):t=T(d);return bp(noise(d),900,3800)*np.sin(np.pi*t/d)**.7
def tick():t=T(.05);return bp(noise(.05),1800,4200)*(np.exp(-t*150)+.7*np.exp(-((t-.022)/.004)**2))*1.4
def flick():t=T(.06);return bp(noise(.06),1200,7000)*np.exp(-t*90)
RIFFS=[[65,0,65,68,0,65,0,63,65,0,60,0,61,0,60,63,65,0,65,68,0,65,0,72,70,0,68,0,65,0,63,60],[65,0,0,65,72,0,70,0,68,0,65,0,63,0,65,0,65,0,0,65,72,0,73,0,72,0,70,68,65,0,63,0],
 [72,0,70,72,0,68,0,65,72,0,70,72,0,75,0,73,72,0,70,72,0,68,0,65,63,0,65,0,68,0,70,0],[65,65,0,63,0,60,0,65,65,0,68,0,63,0,60,0,65,65,0,63,0,60,0,65,72,0,70,0,68,0,63,0],
 [60,0,65,0,68,65,0,72,0,70,0,68,0,65,63,0,60,0,65,0,68,65,0,73,0,72,0,68,0,65,60,0],[77,0,75,0,72,0,75,72,0,70,0,68,72,0,65,0,77,0,75,0,72,0,75,80,0,77,0,75,72,0,68,0]]
def deess(x):s=bp(x,5200,9500);e=np.sqrt(np.maximum(lfilter([.004],[1,-.996],s*s),1e-9));return x-s*np.clip(1-.05/np.maximum(e,1e-6),0,.55)
def comp(x,th=.10,r=2.6):e=np.sqrt(np.maximum(lfilter([.0012],[1,-.9988],x*x),1e-9));return x*np.where(e>th,(e/th)**(1/r-1),1)
def master(x):
    x=np.stack([hp(x[:,k],24) for k in(0,1)],1);x=x/np.sqrt((x**2).mean())*.24;p4=resample_poly(x,4,1,axis=0);pk=np.abs(p4).max(1).reshape(-1,4).max(1);need=np.minimum(1,.86/np.maximum(pk,1e-6));w=int(.004*SR);return x*uniform_filter1d(minimum_filter1d(need,2*w+1),w)[:,None]
def mix(dur,voices,fx,score,seed,out):
    """voices: (time,file). fx: (name,time,gain,pan,*args). score: dict(drop,breaks,hits,end)."""
    rs.seed(seed*31+7);N=int(SR*dur);mus=np.zeros((N,2));sfx=np.zeros((N,2));vo=np.zeros((N,2));riff=RIFFS[seed%len(RIFFS)]
    def put(b,x,t,g=1,pan=0):
        i=int(t*SR)
        if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4)*1.2,x*np.sin((pan+1)*np.pi/4)*1.2],1)
        if i<0:x=x[-i:];i=0
        n=min(len(x),N-i)
        if n>0:b[i:i+n]+=x[:n]*g
    def drone(a,b,g,cut):
        d=b-a
        if d<.6:return
        t=T(d);x=sum(saw(np.full(len(t),43.65*k*(1+dt))) for k in(1,2) for dt in(-.004,0,.0045))*.16;x=svf(x,cut*(1+.5*np.sin(2*np.pi*.13*t)),1.1)+.55*np.sin(2*np.pi*43.65*t);e=np.minimum(1,t/.25)*np.minimum(1,(d-t)/.25);put(mus,np.stack([x*e,np.roll(x,400)*e],1),a,g)
    K=kick(.3,6.5);K2=lp(kick(.28,2.4),190);CL=clap();CR=verb(clap(),.5,.01,600,7000,6)[:int(.6*SR)];BL={}
    def bl(m,cut=None):
        if (m,cut) not in BL:x=bell(m);BL[m,cut]=lp(x,cut) if cut else x
        return BL[m,cut]
    SB={(m,d):sub(m,d) for m in(27,29,32) for d in(.36,.24)}
    def groove(a,b,kg,bg,sg,cl,cut):
        for s in range(int(round((b-a)/.125))):
            t=a+s*.125;q=s%32;p=q%8
            if p in(0,3,6):put(mus,K,t,kg*(1 if p==0 else .8));put(mus,SB[[29,29,29,29,32,29,27,29][q//4],.36 if p<6 else .24],t,.62*sg)
            if p==4:put(mus,CL,t,.62*cl);put(mus,CR,t,.16*cl)
            if s%2:put(mus,hat(.02),t,.22*cl,.25)
            if q%16>13:put(mus,hat(.012),t+.0625,.16*cl,-.25)
            m=riff[q]
            if m and bg:
                put(mus,bl(m,cut),t,.36*bg,-.3);put(mus,bl(m if cut else m+.08,cut),t+.011,.30*bg,.3)
                if not cut:put(mus,bl(m+12),t,.10*bg)
    D0,D1=score['drop'];end=score['end']
    # before the drop: heartbeat, then hats, then a muffled hint of the hook
    drone(0,D0-.25,.50,430)
    for b in range(int(round(D0/.5))):
        t=b*.5
        if t>D0-.3:break
        put(mus,K2,t,.72 if b>1 else .4)
        if t>=2.5:put(mus,hat(.018),t+.25,.18,.2)
        if t>=4 and b%2:put(mus,CL,t,.18)
        if t>=5:[put(mus,hat(.012),t+q,.10,-.2) for q in(.125,.375)]
    for s in range(16,int((D0-.3)/.125)):
        m=riff[s%32]
        if m:put(mus,bl(m-12,900 if s<48 else 1500),s*.125,.15+.10*min(1,s/80),.25*np.sin(s))
    if D0>3:
        put(mus,riser(2.),D0-2.22,.48)
        for i in range(14):put(mus,CL,D0-1.75+1.45*(1-(1-i/14)**1.7),.06+.02*i)
    a,b=int((D0-.2)*SR),int(D0*SR);mus[a:b]=0
    put(sfx,boom(3.,190,28),D0,1.05);put(sfx,hp(noise(1.4),500)*np.exp(-T(1.4)*3.3),D0,.28);groove(D0,D1,1,1,1,1,None);a,b=int((D1-.14)*SR),int(D1*SR);mus[a:b]*=np.linspace(1,0,b-a)[:,None]
    # after it: the same groove held back under the voice, silence where the line lands
    cur=D1;put(sfx,boom(2.2,150,27),D1,1.0);put(mus,chord([41,53,56,60],1.4,1.7,1700),D1)
    for a,b in list(score['breaks'])+[(end,end)]:
        a0=np.ceil((cur+1.0)*2)/2
        if a-a0>1:groove(a0,a0+np.floor((a-a0)*8)/8,.8,.52,.9,.8,1400);i=int(a*SR);mus[i:]*=0
        if b>a:
            drone(a,b,.42,300);put(mus,chord([53,60,63,68],min(4,b-a),.45,900,.5),a)
            for t in np.arange(a,b-.2,.5):put(mus,lp(kick(.3,2),120),t,.55)
        cur=b-.9
    for t in score['hits']:put(sfx,boom(2.2,150,30),t,.85);put(mus,chord([53,60,65,68,72],1.3,1.8,5000),t)
    G=dict(squeak=squeak,slap=slap,thud=thud,swish=swish,tick=tick,flick=flick,boom=boom,whoosh=whoosh)
    for n,t,g,pan,*ar in fx:
        x=G[n](*ar);put(sfx,x,t,g,pan)
        if n in('slap','thud','swish') or (n=='squeak' and g>.5):put(sfx,verb(x,.35,.006,250,6500,8),t,g*.18)
    for t,f in voices:
        a,sr=sf.read(f);a=resample_poly(a,160,147) if sr==44100 else a;a=a/np.abs(a).max();a=hp(a,75);a=a+.30*lp(hp(a,90),190)-.22*bp(a,260,480)+.28*bp(a,2600,5200)+.10*hp(a,9000);a=comp(deess(a));a/=np.sqrt((a[np.abs(a)>.03]**2).mean());a=np.tanh(a*.36);a[-900:]*=np.linspace(1,0,900);put(vo,a,t,.86);put(vo,verb(a,.28,.008,300,7000,11),t,.055)
    e=np.abs(vo).max(1);e=lfilter([.0006],[1,-.9994],e);e=np.maximum(e,np.concatenate([e[int(.03*SR):],np.zeros(int(.03*SR))]));dv=np.clip(e/.12,0,1);gm=(1-.62*dv)[:,None];gs=(1-.45*dv)[:,None]
    for f,x in((out,vo*1.30+mus*.58*gm+sfx*.62*gs),(out.replace('.wav','_nm.wav'),vo*1.30+sfx*.66*gs)):x=master(x);k=int(.03*SR);x[-k:]*=np.linspace(1,0,k)[:,None];sf.write(f,x,SR,subtype='PCM_16')
