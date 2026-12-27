"""EvalOdds paper-desk videos. One look for every episode: taped paper on a teal desk, blinds light, marker, stamps, torn-strip captions.
An episode only says what happens. This file decides how it looks. See README.md."""
import numpy as np, cv2, cairocffi as cairo, os, sys, subprocess, soundfile as sf
import voice, sound
cv2.setNumThreads(1);FPS=30
INK=(27,27,31);RED=(212,46,36);GOLD=(255,200,54);TEAL=(12,82,88);WHITE=(247,246,242);DARK=(31,31,36);BILL=(196,214,184)
HEAD,SMALL,HAND,MONO='PP League','PP FrankM','PP Grace','PP Courier'
SW,SH=1900,2560
def noise(h,w,s,seed):r=np.random.RandomState(seed);return cv2.resize(r.rand(max(2,int(h/s)+2),max(2,int(w/s)+2)).astype('f4'),(w,h),interpolation=cv2.INTER_CUBIC)
GR=noise(2048,2048,1.6,1);BL=noise(2048,2048,9,2)
cl=lambda x,a=0.,b=1.:min(b,max(a,x));ease=lambda u:u*u*u*(u*(u*6-15)+10)
def text(t,font,size,sp=0):
    q=cairo.Context(cairo.ImageSurface(cairo.FORMAT_A8,8,8));q.select_font_face(font);q.set_font_size(size);e=q.text_extents(t);w=int(max(e[4],e[2]+e[0])+24+sp*len(t));w+=-w%4;h=int(size*1.3);f=cairo.ImageSurface(cairo.FORMAT_A8,w,h);c=cairo.Context(f);c.select_font_face(font);c.set_font_size(size);x=12-min(0,e[0])
    if sp:
        for ch in t:c.move_to(x,size*.98);c.show_text(ch);x+=c.text_extents(ch)[4]+sp
    else:c.move_to(x,size*.98);c.show_text(t)
    return np.frombuffer(f.get_data(),np.uint8).reshape(h,-1)[:,:w].copy()
def twidth(t,font,size):return text(t,font,size).shape[1]-24
def rot(m,a,s=1.):h,w=m.shape[:2];d=int(np.hypot(w,h)*s)+4;M=cv2.getRotationMatrix2D((w/2,h/2),a,s);M[0,2]+=d/2-w/2;M[1,2]+=d/2-h/2;return cv2.warpAffine(m,M,(d,d))
def stroke(P,w,seed=0,taper=.35,rough=1.):
    P=np.asarray(P,'f4');r=np.random.RandomState(seed);pad=int(w+8);x0,y0=np.floor(P.min(0)).astype(int)-pad;x1,y1=np.ceil(P.max(0)).astype(int)+pad;m=np.zeros((y1-y0,x1-x0),'u1');n=len(P);W=w*(1+.10*rough*np.sin(np.linspace(0,9,n)+r.rand()*6)+.05*rough*r.randn(n))
    if taper:W=W*(1-taper*np.clip(np.linspace(0,1,n)-.8,0,1)*3)
    for i in range(n-1):a=((P[i]-(x0,y0))*16).astype(int);b=((P[i+1]-(x0,y0))*16).astype(int);cv2.line(m,tuple(map(int,a)),tuple(map(int,b)),255,max(1,int(round(W[i]))),cv2.LINE_AA,4)
    return m,x0,y0
def bez(p0,p1,p2,p3,n=9):t=np.linspace(0,1,n)[:,None];p0,p1,p2,p3=[np.array(p,'f4') for p in(p0,p1,p2,p3)];return p0*(1-t)**3+3*p1*t*(1-t)**2+3*p2*t*t*(1-t)+p3*t**3
def paper(w,h,seed,folds,vf,plain=False):
    r=np.random.RandomState(seed);a=np.full((h,w),243.,'f4');a+=(noise(h,w,2.2,seed)-.5)*7+(noise(h,w,60,seed+1)-.5)*5+(noise(h,w,500,seed+2)-.5)*9;X=np.arange(w)[None];Y=np.arange(h)[:,None]
    if not plain:
        fb=np.zeros((h,w),'u1')
        for _ in range(int(w*h/2600)):x,y=r.randint(0,w),r.randint(0,h);t=r.rand()*6.28;l=8+22*r.rand();cv2.line(fb,(x,y),(int(x+l*np.cos(t)),int(y+l*np.sin(t))),255,1,cv2.LINE_AA)
        a-=cv2.GaussianBlur(fb,(0,0),.8)*.022
    for f in folds:c=f*h+6*np.sin(X/w*5+seed);d=Y-c;a+=np.where(d<0,-15*np.exp(np.minimum(d,0)/90.),9*np.exp(-np.maximum(d,0)/130.))-26*np.exp(-(d/2.6)**2)+9*np.exp(-((d-5)/3)**2)
    for f in vf:c=f*w+5*np.sin(Y/h*4+seed);d=X-c;a+=np.where(d<0,8*np.exp(np.minimum(d,0)/110.),-13*np.exp(-np.maximum(d,0)/100.))-22*np.exp(-(d/2.4)**2)+8*np.exp(-((d+5)/3)**2)
    e=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y)).astype('f4')
    if plain:tooth=14*np.abs(((X/34.)%1)*2-1);e=np.minimum(np.minimum(X,w-1-X)*1.,np.minimum(Y-tooth,h-1-Y-tooth)).astype('f4');a+=6*np.sin(Y/h*9+seed)
    a-=10*np.exp(-np.maximum(e,0)/14)+5*np.exp(-np.maximum(e,0)/70);al=np.clip((e-1.2-(0 if plain else 2.2)*noise(h,w,26,seed+5))/1.6,0,1);return np.clip(np.stack([a,a*.997,a*.982],2),0,255),al.astype('f4')
def guy(c,x,y,h,i,upto=999,mood=None):
    """One hand-drawn trader. Same i, same person in every video."""
    r=np.random.RandomState(900+i);u=h/138.;j=lambda a:(r.rand()-.5)*2*a;k_=[0]
    def pen(P,w=5.2,fill=False):
        P=[(x+(px+j(1.3))*u,y+(py+j(1.3))*u) for px,py in P];c.set_line_width(w*u*(.9+.25*r.rand()));k_[0]+=1
        if k_[0]>upto:return
        c.move_to(*P[0])
        for k in range(1,len(P)-1):mx,my=(P[k][0]+P[k+1][0])/2,(P[k][1]+P[k+1][1])/2;q=P[k];p0=c.get_current_point();c.curve_to(p0[0]+(q[0]-p0[0])*.66,p0[1]+(q[1]-p0[1])*.66,mx+(q[0]-mx)*.66,my+(q[1]-my)*.66,mx,my)
        c.line_to(*P[-1]);c.stroke()
    def dot(px,py,rad):
        k_[0]+=1
        if k_[0]<=upto:c.arc(x+px*u,y+py*u,rad*u,0,6.3);c.fill()
    def solid(f):
        k_[0]+=1
        if k_[0]<=upto:f();c.close_path();c.fill()
    c.set_line_cap(1);c.set_line_join(1);c.set_source_rgba(0,0,0,1);R=15+j(2);hx=j(3);A=np.linspace(-1.7+j(.4),4.9,15);pen([(hx+R*np.cos(a)*(1+.05*np.sin(3*a)),18+R*1.06*np.sin(a)) for a in A])
    for s in(-1,1):dot(hx+s*5.2+j(1),16+j(1.5),2.1)
    m=r.randint(4);m={None:m,'happy':0,'flat':1,'sad':2}[mood];pen([(hx-5,26),(hx,26+[3.4,0,-3.4,1][m]),(hx+5,26+[-1,0,1,-2][m])],3.4);k=r.randint(6)
    if k==0:pen([(hx-14,11),(hx-8,1),(hx-3,7),(hx+2,0),(hx+7,7),(hx+13,10)],4.6)
    elif k==1:solid(lambda:(c.move_to(x+(hx-17)*u,y+11*u),c.curve_to(x+(hx-15)*u,y-6*u,x+(hx+15)*u,y-6*u,x+(hx+16)*u,y+10*u)));pen([(hx+10,10),(hx+27,12)],5.5)
    elif k==2:pen([(hx-16,16),(hx-13,-1),(hx,-3),(hx+14,0),(hx+16,16)],4.4);pen([(hx-17,14),(hx-18,24)],7)
    elif k==3:pen([(hx-13,9),(hx-4,4),(hx+13,10)],6.5);pen([(hx-12,6),(hx+2,1),(hx+13,7)],6)
    elif k==4:
        for q in range(5):pen([(hx-11+5.5*q,4),(hx-14+7*q,-6-3*r.rand())],3.6)
    w=19+j(3);b=90+j(3);v=r.randint(5);T=[(-6,37),(-w,43),(-w+4,b),(w-4,b),(w,43),(6,37)]
    if v==0:solid(lambda:(c.move_to(x+T[0][0]*u,y+T[0][1]*u),[c.line_to(x+p[0]*u,y+p[1]*u) for p in T[1:]]))
    else:
        pen(T,5.2)
        if v==1:pen([(0,38),(3,52),(0,68),(-3,52),(0,38)],5)
        if v==2:[pen([(-w+4,yy),(w-4,yy+j(2))],4.2) for yy in(54,66,78)]
        if v==3:pen([(-8,38),(0,50),(8,38)],4);pen([(-9,72),(9,72),(9,84),(-9,84),(-9,72)],3.6)
    for s in(-1,1):
        q=r.randint(4);S=(s*w,45);pen([[S,(s*(w+9),62),(s*(w+6),84)],[S,(s*(w+15),58),(s*(w+13),38)],[S,(s*(w+14),64),(s*(w-3),76)],[S,(s*(w+8),66),(s*(w+15),80)]][q],5.2);pen([(s*8,b),(s*(10+j(3)),110),(s*(9+j(4)),128),(s*(19+j(2)),130)],5.4)
    return k_[0]
class World:
    def __init__(s,a):s.m=[a];s.h,s.w=a.shape[:2];s.m.append(cv2.resize(a,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA));s.m.append(cv2.resize(s.m[1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
    def dirty(s,x0,y0,x1,y1):
        x0=max(0,int(x0)//4*4);y0=max(0,int(y0)//4*4);x1=min(s.w,(int(x1)+4)//4*4);y1=min(s.h,(int(y1)+4)//4*4)
        if x1<=x0 or y1<=y0:return
        a=cv2.resize(s.m[0][y0:y1,x0:x1],((x1-x0)//2,(y1-y0)//2),interpolation=cv2.INTER_AREA);s.m[1][y0//2:y1//2,x0//2:x1//2]=a;s.m[2][y0//4:y1//4,x0//4:x1//4]=cv2.resize(a,((x1-x0)//4,(y1-y0)//4),interpolation=cv2.INTER_AREA)
    def mul(s,mask,x,y,col,k=.95,tex=.2):
        x,y=int(x),int(y);h,w=mask.shape;X0,Y0=max(0,x),max(0,y);X1,Y1=min(s.w,x+w),min(s.h,y+h)
        if X1<=X0 or Y1<=Y0:return
        m=mask[Y0-y:Y1-y,X0-x:X1-x].astype('f4')/255*k
        if tex:g=GR[(np.arange(Y0,Y1)%2048)[:,None],np.arange(X0,X1)%2048];m=m*(1-tex*np.clip((g-.45)*2.2,0,1))
        r=s.m[0][Y0:Y1,X0:X1];f=r.astype('f4')*(1-m[...,None]*(1-np.array(col,'f4')/255));r[:]=f.astype('u1');s.dirty(X0,Y0,X1,Y1)
    def drop(s,im,al,x,y,sh=1.): # a piece of paper lands, with its shadow
        h,w=al.shape;x,y=int(x),int(y);p=50;A=np.zeros((h+2*p,w+2*p),'f4');A[p:-p,p:-p]=al;s1=np.roll(cv2.GaussianBlur(A,(0,0),16),(16,12),(0,1));s2=np.roll(cv2.GaussianBlur(A,(0,0),4),(3,3),(0,1));X0,Y0=max(0,x-p),max(0,y-p);X1,Y1=min(s.w,x-p+A.shape[1]),min(s.h,y-p+A.shape[0]);q=np.s_[Y0-y+p:Y1-y+p,X0-x+p:X1-x+p]
        I=np.zeros(A.shape+(3,),'f4');I[p:-p,p:-p]=im;R=s.m[0][Y0:Y1,X0:X1].astype('f4');R*=(1-.42*sh*s1[q])[...,None]*(1-.30*sh*s2[q])[...,None];R=R*(1-A[q][...,None])+I[q]*A[q][...,None];s.m[0][Y0:Y1,X0:X1]=np.clip(R,0,255).astype('u1');s.dirty(X0,Y0,X1,Y1)
def slipimg(lines,w,h,col,tc,sizes,ang,seed,font=HEAD,border=False):
    r=np.random.RandomState(seed);g=GR[r.randint(max(1,2040-h)):,r.randint(max(1,2040-w)):][:h,:w,None];p=np.array(col,'f4')*(1-.05*g);k=np.zeros((h,w),'f4');y=(h-sum(z*1.02 for z in sizes))/2
    for t,z in zip(lines,sizes):
        m=text(t,font,z)
        if m.shape[1]>w-24:m=cv2.resize(m,(w-24,m.shape[0]),interpolation=cv2.INTER_AREA)
        yy=int(y-z*.10);x=(w-m.shape[1])//2;a0=max(0,-yy);b=min(h-max(0,yy),m.shape[0]-a0)
        if b>0:k[max(0,yy):max(0,yy)+b,x:x+m.shape[1]]=np.maximum(k[max(0,yy):max(0,yy)+b,x:x+m.shape[1]],m[a0:a0+b]/255.)
        y+=z*1.02
    if border:u=(k*0).astype('u1');cv2.rectangle(u,(10,10),(w-11,h-11),255,4);k=np.maximum(k,u/255.*.7)
    k=(k*.95)[...,None]*(1-.2*np.clip((g-.45)*2.2,0,1));p=p*(1-k)+np.array(tc,'f4')*k;al=np.ones((h,w),'f4')
    if ang:d=int(np.hypot(w,h))+6;M=cv2.getRotationMatrix2D((w/2,h/2),ang,1);M[:,2]+=((d-w)/2,(d-h)/2);al=cv2.warpAffine(al,M,(d,d));p=cv2.warpAffine(p.astype('f4'),M,(d,d),borderMode=cv2.BORDER_REPLICATE)
    return p,al
CW,CH,GX,GY=172,148,90,714
class Line:
    def __init__(s,t0,t1,st):s.t0,s.t1,s.st=t0,t1,st
    def at(s,k):return s.st[k]
class Page:
    def __init__(s,show,n,kind,seed):
        s.s=show;s.n=n;s.kind=kind;s.w=1240 if kind=='receipt' else SW;s.h=SH;s.seed=seed;s.alive=list(range(100));s.un=None;s.x=s.y=0
    # -- ink
    def ev(s,t,f):s.s.EV.append((t,len(s.s.EV),f,s.n))
    def fx(s,n,t,g=.5,pan=0,*a):
        if t>=0:s.s.FX.append((n,t,g,pan)+a)
    def draw(s,P,w,t,d,col=RED,k=.93,seed=0,tex=.30,rough=1.,taper=.35,snd=True):
        P=np.asarray(P,'f4')+(0,0);n=max(1,int(round(d*FPS)));L=len(P)
        for i in range(n):
            a=int(i*(L-1)/n);b=int((i+1)*(L-1)/n)
            if b>a:s.ev(t+i/FPS,lambda W,a=a,b=b,l=i==n-1:(lambda m,x,y:W.mul(m,x+s.x,y+s.y,col,k,tex))(*stroke(P[a:b+1],w,seed+a,taper if l else 0,rough)))
        if snd and d>0:s.fx('squeak',t,.5 if d<.2 else .28,float(np.clip((P[:,0].mean()-950)/1300,-.7,.7)),max(.04,d),.8+.45*((seed*37)%10)/10)
    def print(s,t_,x,y,size,t=-1,col=INK,font=HEAD,snd='slap',sp=0,right=False):
        if right:x=x-twidth(t_,font,size)
        s.ev(t,lambda W:W.mul(text(t_,font,size,sp),s.x+x-12,s.y+y,col,.95,.22 if font==HEAD else .15))
        if snd:s.fx(snd,t,.45)
    def small(s,lines,x=100,y=552,t=-1,size=42):
        for k,q in enumerate(lines):s.print(q,x,y+50*k,size,t,font=SMALL,snd=None)
    def title(s,a,b=None,t=-1,size=262,col=INK):
        for k,q in enumerate([a,b]):
            if q:z=min(size,size*930/max(930,twidth(q,HEAD,size)));s.print(q,98,18+216*k+(size-z)*.7,z,t,col,snd='slap' if t>=0 and k==0 else None)
    def hand(s,q,x,y,size,t,col=INK,ang=0):
        def f(W):m=text(q,HAND,size);h,w=m.shape;m=rot(m,-ang) if ang else m;W.mul(m,s.x+x+w/2-m.shape[1]/2,s.y+y+h/2-m.shape[0]/2,col,.95,.2)
        s.ev(t,f);s.fx('squeak',t,.3,0,.18,1.2)
    def mark(s,x,y,w,h,t,d=.2): # highlighter swipe
        n=max(1,int(d*FPS));s.fx('swish',t,.6,0,max(.09,d))
        for k in range(n):s.ev(t+k/FPS,lambda W,k=k:W.mul(np.full((int(h),int(w/n)+(10 if k<n-1 else 0)),240,'u1'),s.x+x+w*k/n,s.y+y,GOLD,.96,.10))
    # -- people
    def grid(s,t=-1,n=100):
        def f(W):
            q=cairo.ImageSurface(cairo.FORMAT_A8,SW,SH);c=cairo.Context(q)
            for i in range(n):x,y=s.cell(i);r=np.random.RandomState(i+7);guy(c,x+r.randint(-7,8),y-58+r.randint(-4,5),132,i)
            W.mul(np.frombuffer(q.get_data(),np.uint8).reshape(SH,-1)[:,:SW],s.x,s.y,INK,.95,.16)
        s.ev(t,f)
    def cell(s,i):return GX+CW*(i%10)+CW//2,GY+CH*(i//10)+CH//2
    def cross(s,i,t,hard=False,xy=None,z=1.,col=RED):
        r=np.random.RandomState(i+int(t*10));x,y=xy or s.cell(i);y+=6;j=lambda a:(r.rand()-.5)*2*a*z;q=(1.1 if hard else 1.)*z;w=(20 if hard else 17)*z**.6
        s.draw(bez((x-52*q+j(9),y-60*q+j(9)),(x-10*z+j(12),y-20*z+j(9)),(x+12*z+j(12),y+22*z),(x+50*q+j(9),y+60*q+j(9))),w,t,.067,col,seed=i);s.draw(bez((x+50*q+j(9),y-58*q+j(9)),(x+12*z+j(12),y-16*z),(x-10*z+j(12),y+20*z+j(9)),(x-50*q+j(9),y+58*q+j(9))),w,t+.067,.067,col,seed=i+50)
    def hi(s,i,t,xy=None,col=GOLD):
        x,y=xy or s.cell(i);y+=8
        def f(W):
            r=np.random.RandomState(i+3);m=np.zeros((180,190),'u1');cv2.fillPoly(m,[np.array([(18,30+r.randint(8)),(172,24+r.randint(8)),(176,146+r.randint(8)),(14,152+r.randint(8))])],255,cv2.LINE_AA);g=np.abs(np.sin(np.arange(180)[:,None]*.19+.02*np.arange(190)[None]))*.10;W.mul((m*(.93-g)).astype('u1'),s.x+x-95,s.y+y-90,col,1.,.10)
        s.ev(t,f)
    def ring(s,i,t,xy=None,z=1.,col=RED,d=.10):
        r=np.random.RandomState(i);x,y=xy or s.cell(i);y+=8;s.draw([(x+(80+5*r.rand())*z*np.cos(a)*(1+.05*a/5),y+(80+4*r.rand())*z*np.sin(a)*(1+.04*a/5)) for a in np.linspace(-1.9,4.9+.5*r.rand(),26)],15*z**.5,t,d,col,.95,i,.25)
    def run(s,keep,t0,t1,beat=False,card=True,shuffle=1):
        """Cross out traders until `keep` are left, dropping the number card each time."""
        n=len(s.alive)-keep;o=[i for i in s.s.order if i in s.alive][:n];np.random.RandomState(s.s.seed+shuffle).shuffle(o)
        if beat:G=np.arange(t0,t1-.12,.125);T=np.sort(np.concatenate([G]*(n//len(G)+1))[:n] if n<=len(G) else np.sort(np.tile(G,n//len(G)+1)[:n]))+np.tile(np.arange(7)*.007,n//7+1)[:n]
        else:T=t0+(t1-t0-.15)*np.linspace(0,1,n)**.85
        c=len(s.alive)
        for i,t in zip(o,T):
            s.cross(i,t,beat);c-=1
            if card:s.card(c,t+.03)
        s.alive=[i for i in s.alive if i not in o];return T
    def paid(s,t,stamp='PAID',col=GOLD,num=True,d=.6):
        a=sorted(s.alive);k=min(8,max(1,len(a)//5))
        for q,i in enumerate(a):s.hi(i,t+.02+d*q/max(1,len(a)))
        for q in range(k):s.fx('swish',t+.02+d*q/k,.42,(-1)**q*.4)
        if num:s.card(len(a),t,col,snd=False);s.fx('thud',t,.8)
        if stamp:s.stamp(stamp,1640,592,t+.62,TEAL,170,-9)
    # -- paper on paper
    def card(s,n,t,col=None,x=1040,y=20,w=690,h=500,snd=True):
        n=str(n);key=(x,y)
        def f(W):
            X,Y=s.x+x,s.y+y;s.un=s.un or {}
            if key not in s.un:s.un[key]=W.m[0][Y:Y+h+140,X:X+w+150].copy()
            W.m[0][Y:Y+h+140,X:X+w+150]=s.un[key];q=sum(map(ord,n))*7+s.seed;r=np.random.RandomState(q);z=h*1.0 if len(n)<4 else h*.80
            im,al=slipimg([n],w,h,DARK if col is None else col,WHITE if col is None else INK,[z],(r.rand()-.5)*7,q);W.drop(im,al,X+75+w/2-al.shape[1]/2+r.randint(-9,10),Y+70+h/2-al.shape[0]/2+r.randint(-9,10));W.dirty(X,Y,X+w+150,Y+h+140)
        s.ev(t,f)
        if snd:s.fx('slap',t,.34,.2,.6)
    def roll(s,a,b,t0,t1,fmt=lambda v:f'{v:,.0f}',steps=22,**k):
        for q in range(steps+1):u=q/steps;s.card(fmt(a+(b-a)*(1-(1-u)**2.2)),t0+(t1-t0)*u**1.25,**k)
    def slip(s,lines,x,y,w,h,t,col=WHITE,tc=INK,sizes=None,ang=0,seed=1,font=HEAD,border=False,g=.5):
        sizes=sizes or [h*.8/len(lines)]*len(lines);s.ev(t,lambda W:(lambda im,al:W.drop(im,al,s.x+x+w/2-al.shape[1]/2,s.y+y+h/2-al.shape[0]/2))(*slipimg(lines,w,h,col,tc,sizes,ang,seed,font,border)));s.fx('slap',t,g,(x-900)/1500,.8)
    def stamp(s,q,x,y,t,col=TEAL,size=300,ang=-8,seed=1):
        def f(W):
            a=text(q,HEAD,size,10);h,w=a.shape;p=46;m=np.zeros((int(size*1.02)+2*p-20,w+2*p),'u1');o=p-24;m[o:o+min(h,m.shape[0]-o),p:p+w]=a[:m.shape[0]-o];cv2.rectangle(m,(9,9),(m.shape[1]-10,m.shape[0]-10),255,14);cv2.rectangle(m,(32,32),(m.shape[1]-33,m.shape[0]-33),255,4);b=BL[seed*50:seed*50+m.shape[0],:m.shape[1]];m=rot((m*np.clip(1.25-.9*np.clip(b-.35,0,1),0,1)).astype('u1'),-ang);W.mul(m,s.x+x-m.shape[1]//2,s.y+y-m.shape[0]//2,col,.90,.55)
        s.ev(t,f);s.fx('thud',t,.85);s.s.shake.append((t,.9))
    def bar(s,x,base,w,h,t,d,col=TEAL,val=None,name=None,vs=150,ns=70):
        """A bar filled in by hand with a fat marker."""
        r=np.random.RandomState(int(x));st=30;P=[(x+12,base-6)]
        for k,y in enumerate(np.arange(base-14,base-h+8,-st)):P.append((x+(w-14 if k%2==0 else 14)+r.randint(-7,8),y+r.randint(-4,5)))
        D=[]
        for a,b in zip(P[:-1],P[1:]):D+=list(np.linspace(a,b,5)[:-1])
        if h>30:s.draw(D+[P[-1]],35,t,d,col,.88,int(x)%97,.34,1.,0)
        if val is not None:s.ev(t+d,lambda W:(lambda m:W.mul(m,s.x+x+w/2-m.shape[1]/2,s.y+base-h-vs*1.18,INK,.95,.2))(text(str(val),HEAD,vs)))
        if name:s.ev(-1,lambda W:(lambda m:W.mul(m,s.x+x+w/2-m.shape[1]/2,s.y+base+14,INK,.95,.2))(text(name,HEAD,ns)))
    def rule(s,x0,y0,x1,y1,t=-1,w=9,col=INK):P=np.linspace((x0,y0),(x1,y1),20)+np.random.RandomState(int(x0+y1)).randn(20,2)*1.5;s.ev(t,lambda W:(lambda m,a,b:W.mul(m,a+s.x,b+s.y,col,.85,.25))(*stroke(P,w,8,0,.8)))
    def token(s,ch,x,y,t,r=70,col=INK,g=.4):
        def f(W):
            m=np.zeros((2*r+20,2*r+20),'u1');cv2.circle(m,(r+10,r+10),r,255,-1,cv2.LINE_AA);k=text(ch,HEAD,int(r*1.5));yy=int(r+10-r*.80);xx=r+10-k.shape[1]//2;hh=min(k.shape[0],m.shape[0]-yy);m[yy:yy+hh,xx:xx+k.shape[1]]=np.minimum(m[yy:yy+hh,xx:xx+k.shape[1]],255-k[:hh]);W.mul(rot(m,(ord(ch[0])*x)%13-6),s.x+x-(int(np.hypot(*m.shape))+4)/2,s.y+y-(int(np.hypot(*m.shape))+4)/2,col,.93,.3)
        s.ev(t,f);s.fx('flick',t,g)
    def big(s,i,x,y,h,t,d,mood=None): # draw one trader large, stroke by stroke
        w=int(h*.9);tot=guy(cairo.Context(cairo.ImageSurface(cairo.FORMAT_A8,8,8)),0,0,h,i,0,mood);n=max(1,int(d*FPS)) if d else 1;st={'p':None}
        for k in range(n):
            def f(W,k=k):q=cairo.ImageSurface(cairo.FORMAT_A8,w+w%4*0+(-w)%4,int(h*1.15));c=cairo.Context(q);guy(c,w/2,h*.09,h,i,int(np.ceil(tot*(k+1)/n)),mood);m=np.frombuffer(q.get_data(),np.uint8).reshape(q.get_height(),-1).copy();D=m if st['p'] is None else np.clip(m.astype('i2')-st['p'],0,255).astype('u1');st['p']=m;W.mul(D,s.x+x-w/2,s.y+y-h*.09,INK,.95,.16)
            s.ev(t+k/FPS,f)
        if d:s.fx('squeak',t,.34,0,d,1.05)
    def cal(s,x,y,n,cols,bw,bh,t=-1,size=None):
        s.C=(x,y,cols,bw,bh);size=size or bh*.62
        def f(W):
            for d in range(n):
                bx,by=x+bw*(d%cols),y+bh*(d//cols);q=[(bx,by),(bx+bw,by),(bx+bw,by+bh),(bx,by+bh),(bx,by)]
                for a,b in zip(q[:-1],q[1:]):m,X,Y=stroke(np.linspace(a,b,7)+np.random.RandomState(d).randn(7,2)*.8,5,d,0,.5);W.mul(m,X+s.x,Y+s.y,INK,.55,.3)
                W.mul(text(str(d+1),HEAD,size),s.x+bx+14,s.y+by+2,INK,.85,.2)
        s.ev(t,f)
    def day(s,d):x,y,c,w,h=s.C;return x+w*(d%c)+w/2,y+h*(d//c)+h/2
    def xday(s,d,t):x,y=s.day(d);_,_,_,w,h=s.C;s.draw([(x-w*.36,y-h*.33),(x,y),(x+w*.36,y+h*.33)],15,t,.034,seed=d);s.draw([(x+w*.36,y-h*.33),(x,y),(x-w*.36,y+h*.33)],15,t+.034,.034,seed=d+40)
    def hday(s,d,t,col=GOLD):x,y,c,w,h=s.C;s.ev(t,lambda W:W.mul(np.full((int(h-14),int(w-14)),238,'u1'),s.x+x+w*(d%c)+7,s.y+y+h*(d//c)+7,col,.95,.1));s.fx('swish',t,.35)
    def row(s,a,b,y,t,size=74,col=INK,dash=False): # one line of a till receipt
        for k in range(4 if t>=0 else 0):s.fx('tick',t+k*.035,.38)
        s.print(a,90,y,size,t,col,MONO,None)
        if b:s.print(b,s.w-80,y,size,t,col,MONO,None,right=True)
    # -- set pieces
    def pile(s,label,x,y,w,h,n,t0,t1,col,up=26,sizes=None,seed=0,**k): # slips landing on top of each other
        r=np.random.RandomState(seed+int(x))
        for q in range(n):s.slip([label],x+r.randint(-22,23),y-q*up,w,h,t0+(t1-t0)*(q/max(1,n-1))**.8 if t0>=0 else -1,col,WHITE if col in(RED,DARK,TEAL) else INK,sizes,(r.rand()-.5)*7,seed+q+3,g=.32 if q%2 else .5,**k)
    def tick(s,x,y,t,z=1.,col=TEAL):s.draw(list(np.linspace((x-55*z,y),(x-12*z,y+48*z),7))+list(np.linspace((x-12*z,y+48*z),(x+70*z,y-62*z),9))[1:],24*z**.6,t,.14,col,.93,int(x)%50,.25)
    def arrow(s,x0,y0,x1,y1,t,col=RED,w=18,bend=.18):
        a,b=np.array((x0,y0),'f4'),np.array((x1,y1),'f4');v=b-a;n=np.array((-v[1],v[0]))*bend;P=bez(a,a+v*.3+n,a+v*.7+n,b,16);s.draw(P,w,t,.22,col,.93,3,.3);u=P[-1]-P[-4];u/=np.hypot(*u);m=np.array((-u[1],u[0]));q=max(50,np.hypot(*v)*.12)
        s.draw([b-u*q+m*q*.7,b-u*q*.4+m*q*.3,b,b-u*q*.4-m*q*.3,b-u*q-m*q*.7],w,t+.2,.1,col,.93,4,.3,1.,0,snd=False)
    def doodle(s,name,x,y,h,t,d,col=INK,w=24):
        c=lambda cx,cy,rx,ry,a=-1.6,b=4.9,n=64:[(cx+rx*np.cos(q),cy+ry*np.sin(q)) for q in np.linspace(a,b,n)];ln=lambda *p:sum([list(np.linspace(a,b,6)) for a,b in zip(p[:-1],p[1:])],[])
        D=dict(clock=[c(0,.5,.48,.48),ln((0,.5),(0,.17)),ln((0,.5),(.24,.62)),ln((0,.06),(0,.11)),ln((0,.89),(0,.94)),ln((-.44,.5),(-.39,.5)),ln((.39,.5),(.44,.5))],
            bomb=[c(-.04,.60,.38,.38),ln((.12,.22),(.24,.10),(.32,.18)),c(.42,.02,.18,.10,3.0,5.6,9),ln((.60,-.03),(.68,-.10)),ln((.62,.03),(.72,.04)),ln((.56,-.08),(.57,-.17)),c(-.14,.5,.16,.16,3.3,4.6,7)],
            lock=[ln((-.36,.42),(.36,.42),(.36,.98),(-.36,.98),(-.36,.42)),c(0,.40,.24,.34,3.14,6.28,14),c(0,.65,.06,.06,0,6.3,8),ln((0,.70),(0,.83))],
            trophy=[ln((-.30,.05),(.30,.05)),c(0,.05,.30,.52,0,3.14,14),c(-.33,.20,.17,.15,-1.5,-4.8,10),c(.33,.20,.17,.15,-1.6,1.7,10),ln((0,.57),(0,.80)),ln((-.24,.82),(.24,.82)),ln((-.30,.95),(.30,.95),(.24,.82))],
            skull=[c(0,.38,.40,.37,2.35,7.1,20),ln((-.28,.62),(-.24,.92),(.24,.92),(.28,.62)),c(-.16,.40,.09,.10,0,6.3,10),c(.16,.40,.09,.10,0,6.3,10),ln((0,.52),(-.05,.62),(.05,.62),(0,.52)),ln((-.09,.78),(-.09,.92)),ln((.09,.78),(.09,.92))],
            die=[ln((-.42,.08),(.42,.08),(.42,.92),(-.42,.92),(-.42,.08))]+[c(a,b,.05,.05,0,6.3,8) for a,b in((-.22,.28),(.22,.28),(0,.5),(-.22,.72),(.22,.72))])[name];L=[sum(np.hypot(*(np.array(b)-a)) for a,b in zip(q[:-1],q[1:])) for q in D];q=0
        for k,(P,l) in enumerate(zip(D,L)):s.draw([(x+a*h,y+b*h) for a,b in P],w,t+q if t>=0 else -1,d*l/sum(L),col,.94,k,.2,1.,.1,snd=k==0 and t>=0);q+=d*l/sum(L)
    # -- the closing page
    def quote(s,lines,hl=None):
        """lines: (text,time). hl: (line index, word, time)."""
        z=min(405,1640/max(twidth(q,HEAD,100) for q,_ in lines)*100,1950/len(lines)/.86);y=60
        for k,(q,t) in enumerate(lines):
            s.print(q,130,y,z,t);s.s.shake.append((t,.35))
            if hl and hl[0]==k:a=twidth(q[:q.index(hl[1])],HEAD,z);b=twidth(q[:q.index(hl[1])+len(hl[1])],HEAD,z);s.mark(118+a-8,y+z*.24,b-a+26,z*.80,hl[2],.2)
            y+=z*.86
    def logo(s,t,y=2090):
        s.print('EvalOdds',130,y,300,t,TEAL,snd=None);s.fx('thud',t,.7);s.s.shake.append((t,.5))
        def f(W):
            q=cairo.ImageSurface(cairo.FORMAT_A8,900,320);c=cairo.Context(q);[guy(c,120+190*k,20,250,i) for k,i in enumerate((12,43,31,58))];W.mul(np.frombuffer(q.get_data(),np.uint8).reshape(320,-1)[:,:900],s.x+1010,s.y+y+20,INK,.95,.16)
        s.ev(t,f);s.ev(t+.22,lambda W:W.mul(np.full((290,210),240,'u1'),s.x+1010+205,s.y+y+30,GOLD,.95,.1));s.fx('swish',t+.22,.4)
def E(no,slug,pages,kinds=()):s=Show(no,slug);return (s,)+tuple(s.page(kinds[k] if k<len(kinds) else 'sheet') for k in range(pages))
ROUTE=[(0,0),(0,1),(1,1),(1,0),(2,0),(2,1),(3,1),(3,0)]
class Show:
    def __init__(s,no,slug,seed=None):
        s.no,s.slug=no,slug;s.seed=no if seed is None else seed;s.P=[];s.EV=[];s.FX=[];s.V=[];s.CAP=[];s.SHOT=[];s.CY=[];s.shake=[];s.t=.12;s.drop=None;s.breaks=[];s.hits=[];s.end=None;s.order=list(np.random.RandomState(5).permutation(100));s.meta={}
    def page(s,kind='sheet'):p=Page(s,len(s.P),kind,40+7*len(s.P)+s.seed);s.P.append(p);return p
    def wait(s,d):s.t+=d;return s.t
    def beat(s,g=.5):s.t=float(np.ceil(round(s.t/g,3))*g);return s.t
    def say(s,segs,gap=.22,cap=True):
        """segs: (spoken words, caption or None for the same words, strip colour w g r k). Empty caption hides it."""
        segs=[(q,None,'w') if isinstance(q,str) else (q+(None,'w')[len(q)-1:] if len(q)<3 else q) for q in segs];f=voice.say(' '.join(q[0] for q in segs));a,sr=sf.read(f);e=np.convolve(np.abs(a),np.ones(882)/882,'same');c=np.cumsum((e>.02).astype(float));c/=c[-1];L=[len(voice.re.sub(r'[^a-z0-9]','',q[0].lower())) for q in segs];acc=0;st=[]
        for l in L:st.append(s.t+np.searchsorted(c,acc/sum(L)+2e-4)/sr);acc+=l
        t1=s.t+len(a)/sr;s.V.append((s.t,f))
        if s.CAP:s.CAP[-1][1]=min(s.CAP[-1][1],max(s.CAP[-1][0]+.2,st[0]-.05)) # one strip at a time
        for k,(sp,cp,kd) in enumerate(segs):
            cp=sp.strip(' .,?!') if cp is None else cp
            if cap and cp:s.CAP.append([st[k]-.05,(st[k+1] if k+1<len(st) else t1+.28)-.05,cp,kd])
        ln=Line(s.t,t1,st);s.t=t1+gap;return ln
    def shot(s,t,p,w=1990,fx=.5,fy=.52,push=.955,move=.55,roll=None):s.SHOT.append((t,p,w,fx,fy,push,move,roll))
    def open(s,p):s.shot(0,p,w=1600,fx=.44,fy=.42,push=1);s.shot(.45,p,move=1.1)
    def close(s,Q,segs,lines,hl,ask,gap=.35):
        """The last page: a line worth sharing, the logo, a question for the comments. lines: (text, spoken part, seconds after it starts)."""
        a=s.t;L=s.say([(q,'','w') for q in segs],gap=gap);s.shot(L.t0-.2,Q);T=[L.at(k)+d for _,k,d in lines];Q.quote([(q[0],t) for q,t in zip(lines,T)],(hl[0],hl[1],T[hl[0]]+.15));s.breaks.append((a,s.t));Q.logo(s.t);s.t+=.3;s.shot(s.t-.3,Q,w=1960,fy=.62);s.say(ask);s.finish();return s
    def capy(s,a,b,y):s.CY.append((a,b,y))
    def finish(s,hold=.55):s.end=s.t+hold;s.dur=round((s.end+.38)*FPS)/FPS
    # ---- build and film
    def build(s):
        cols=max(ROUTE[k][0] for k in range(len(s.P)))+1;rows=max(ROUTE[k][1] for k in range(len(s.P)))+1;WW=(300+2300*cols+160)//4*4;WH=(300+2760*rows+100)//4*4;sd=11
        a=(noise(WH,WW,3,sd)-.5)*.10+(noise(WH,WW,14,sd+1)-.5)*.12+(noise(WH,WW,420,sd+2)-.5)*.35+(noise(WH,WW,1500,sd+3)-.5)*.3;W=np.empty((WH,WW,3),'u1')
        for c,b in enumerate((22,74,78)):W[...,c]=np.clip(b*(1+a),0,255)
        r=np.random.RandomState(s.seed);q=np.zeros((WH,WW),'u1')
        for _ in range(160):x,y=r.randint(0,WW),r.randint(0,WH);t=r.rand()*.7-.2;l=60+500*r.rand();cv2.line(q,(x,y),(int(x+l*np.cos(t)),int(y+l*np.sin(t))),int(60+120*r.rand()),1,cv2.LINE_AA)
        W[:]=np.clip(W+cv2.GaussianBlur(q,(0,0),1.)[...,None]*.10,0,255).astype('u1')
        for p in s.P:
            c,o=ROUTE[p.n];p.x=300+2300*c+r.randint(-50,90)+(SW-p.w)//2;p.y=270+2760*o+r.randint(-40,50);im,al=paper(p.w,p.h,p.seed,() if p.kind=='receipt' else ((1/3,2/3),(.5,))[p.n%2],() if p.kind=='receipt' else (.5,),p.kind=='receipt');h,w=al.shape;pd=150;A=np.zeros((h+2*pd,w+2*pd),'f4');A[pd:-pd,pd:-pd]=al
            for S,dx,dy,k in((cv2.GaussianBlur(A,(0,0),46),30,40,.36),(cv2.GaussianBlur(A,(0,0),9),7,9,.45)):X0,Y0=p.x-pd+dx,p.y-pd+dy;x0,y0,x1,y1=max(0,X0),max(0,Y0),min(WW,X0+A.shape[1]),min(WH,Y0+A.shape[0]);R=W[y0:y1,x0:x1];R[:]=(R*(1-k*S[y0-Y0:y1-Y0,x0-X0:x1-X0,None])).astype('u1')
            R=W[p.y:p.y+h,p.x:p.x+w];R[:]=(R*(1-al[...,None])+im*al[...,None]).astype('u1')
            if p.kind!='receipt':
                for cx,cy,an in(((SW//2,6,r.randint(-3,4)),) if p.n%3!=2 else ((20,30,42),(SW-20,30,-40))):
                    tw,th=330,96;n=int(np.hypot(tw,th))+40;z=np.zeros((n,n),'f4');x0=(n-tw)//2;y0=(n-th)//2;z[y0:y0+th,x0:x0+tw]=1
                    for y in range(y0,y0+th):z[y,x0:x0+int(5+4*r.rand()+4*(y//7%2))]=0;z[y,x0+tw-int(5+4*r.rand()+4*(y//6%2)):x0+tw]=0
                    z=cv2.warpAffine(z,cv2.getRotationMatrix2D((n/2,n/2),an,1),(n,n));t=np.stack([v-18*noise(n,n,5,p.seed) for v in(226,207,160)],2);X,Y=p.x+cx-n//2,p.y+cy-n//2;R=W[Y+5:Y+5+n,X+4:X+4+n];R[:]=(R*(1-.30*cv2.GaussianBlur(z,(0,0),6)[...,None])).astype('u1');R=W[Y:Y+n,X:X+n];k=z[...,None]*.80;R[:]=(R*(1-k)+t*k).astype('u1')
        s.W=World(W);s.WW,s.WH=WW,WH
        # keys for the camera
        K=[];pose=lambda q,f:(q[1].x+q[1].w*q[3],q[1].y+q[1].h*q[4],q[2]*f)
        for k,q in enumerate(s.SHOT):
            r0=(q[7] if q[7] is not None else [.014,-.012,.018,-.016][k%4]);t=q[0]
            if k:K.append((t,)+pose(s.SHOT[k-1],s.SHOT[k-1][5])+(r0_*-.6,));K.append((t+q[6],)+pose(q,1)+(r0,))
            else:K.append((t,)+pose(q,1)+(r0,))
            r0_=r0
        K.append((s.end,)+pose(s.SHOT[-1],s.SHOT[-1][5])+(r0_*-.6,));K.append((s.dur,)+K[0][1:]);s.K=K
        x0,y0=s.P[0].x-70,s.P[0].y-70;s.pristine=None
        def fresh(W):
            W.m[0][y0:y0+SH+240,x0:x0+SW+240]=s.pristine;W.dirty(x0,y0,x0+SW+240,y0+SH+240);s.P[0].un=None
            for e in s.EV:
                if e[0]<0 and e[3]==0:e[2](W)
        s.pristine=s.W.m[0][y0:y0+SH+240,x0:x0+SW+240].copy()
        if s.SHOT[-1][1].n not in(0,):s.EV.append((s.end+.05,10**6,fresh,0))
        s.EV.sort(key=lambda e:(e[0],e[1]))
    def cam(s,t):
        K=s.K
        for a,b in zip(K[:-1],K[1:]):
            if t<=b[0]:break
        u=cl((t-a[0])/max(1e-6,b[0]-a[0]));mv=b[0]-a[0]<2.2 and (abs(b[1]-a[1])+abs(b[2]-a[2])>260 or abs(b[3]/a[3]-1)>.2);u=ease(u) if mv else u*u*(3-2*u);x,y,_,r=[p+(q-p)*u for p,q in zip(a[1:],b[1:])];w=a[3]*(b[3]/a[3])**u;k=w/1960;x+=k*(5*np.sin(t*1.7)+3*np.sin(t*4.1+1)+1.2*np.sin(t*9.3));y+=k*(5*np.sin(t*1.3+2)+3*np.sin(t*3.7)+1.2*np.sin(t*8.1+3));r+=.0022*np.sin(t*1.9)+.0012*np.sin(t*5.3)
        for h,z in s.shake:
            if h<=t<h+.7:e=np.exp(-(t-h)/.09);x+=k*z*26*e*np.sin(t*95);y+=k*z*30*e*np.cos(t*83);w*=1-.022*z*e
        if s.drop and s.drop[0]<=t<s.drop[1]:w*=1-.030*np.exp(-((t-s.drop[0])%.5)/.09)
        return x,y,w,r
    def homo(s,t):
        x,y,w,r=s.cam(t);f=2500.;d=w*f/1080;c,q=np.cos(r),np.sin(r);ct,st=np.cos(.105),np.sin(.105);R=np.array([[1,0,0],[0,ct,-st],[0,st,ct]])@np.array([[c,-q,0],[q,c,0],[0,0,1]]);M=np.stack([R[:,0],R[:,1],-(R[:,0]*x+R[:,1]*y)+np.array([0,0,d])],1);return np.array([[f,0,540],[0,f,960],[0,0,1]])@M,1080/w
    def film(s,out,stills=None):
        assert s.end and s.SHOT and s.drop,'episode needs shots, a drop and finish()';s.build();W=s.W
        LH,LW=s.WH//16+80,s.WW//16+80;yy,xx=np.mgrid[0:LH,0:LW].astype('f4');q=(yy*.94+xx*.34)%50;b=np.clip((q-7)/7,0,1)*np.clip((43-q)/7,0,1);LM=cv2.GaussianBlur(np.stack([.80+.30*b,.82+.265*b,.85+.215*b],2).astype('f4'),(0,0),2.2);V=np.mgrid[0:480,0:270].astype('f4');VG=(1.03-.34*np.clip(np.hypot((V[1]-135)/190,(V[0]-225)/330)-.45,0,1.2)**1.5)[...,None];DF=np.clip((np.abs(np.mgrid[0:1920,0:1080][0].astype('f4')-800)-620)/520,0,1);NS=[np.repeat(np.clip(np.random.RandomState(k).randn(1920,1080,1)*4.6+128,0,255).astype('u1'),3,2) for k in range(6)]
        CT=[(a,e,strip(c,k,j+3),((j*37)%7-3)*.75) for j,(a,e,c,k) in enumerate(s.CAP)]
        if CT:CT[0]=(-1,)+CT[0][1:]
        ei=0;NF=int(round(s.dur*FPS));P=None
        if not stills:P=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','21','-maxrate','15M','-bufsize','24M','-threads','1','-g','60','-vf','scale=out_color_matrix=bt709','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',out],stdin=subprocess.PIPE)
        for n in range(NF if not stills else min(NF,max(stills)+1)):
            t=n/FPS
            while ei<len(s.EV) and s.EV[ei][0]<=t+1e-6:s.EV[ei][2](W);ei+=1
            if stills and n not in stills:continue
            H,z=s.homo(t);H2,_=s.homo(t+.6/FPS);c=np.array([[540,960,1],[100,300,1.],[980,1500,1]]).T;w=np.linalg.inv(H)@c;w/=w[2];v=H2@w;v/=v[2];m=int(np.clip(np.ceil(np.abs(v[:2]-c[:2]).max()/14),1,9));lv=0 if z>.80 else 1 if z>.40 else 2;acc=None
            for k in range(m):
                f=cv2.warpPerspective(W.m[lv],(s.homo(t+.6/FPS*(k/m))[0] if m>1 else H)@np.diag([2**lv,2**lv,1.]),(1080,1920),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
                if m>1:acc=f.astype('u2') if acc is None else cv2.add(acc,f,dtype=cv2.CV_16U)
            if m>1:f=(acc/m).astype('u1')
            g=cv2.resize(cv2.GaussianBlur(cv2.resize(f,(540,960),interpolation=cv2.INTER_AREA),(0,0),2.6),(1080,1920));f=cv2.blendLinear(f,g,1-DF,DF);l=cv2.warpPerspective(LM,np.diag([.25,.25,1.])@H@np.array([[16,0,-640+t*9],[0,16,-640+t*14],[0,0,1.]]),(270,480),borderMode=cv2.BORDER_REPLICATE)*VG;f=cv2.multiply(f,cv2.resize(np.clip(l*110,0,255).astype('u1'),(1080,1920)),scale=1/106.)
            if t<s.end:
                for a,e,S,an in CT:
                    if a<=t<e:u=t-a;y=next((y for p,q,y in s.CY if p<=t<q),1520);sc=min(1.10 if u<.034 else 1.03 if u<.067 else 1.,1000/(S[1].shape[1]-90));comp(f,S,540,y,an+(.35 if int(t*8)%2 else -.35),sc)
            f=cv2.addWeighted(f,1.0,NS[n%6],.62,-79.4)
            if stills:cv2.imwrite(f'{out}_{n}.jpg',f[...,::-1],[1,90])
            else:P.stdin.write(f.tobytes())
        if P:P.stdin.close();P.wait();assert P.returncode==0
    def sound(s,out):sound.mix(s.dur,s.V,[('boom',0,.45,0,1.6,120,34),('slap',0,.7,0,1.3)]+s.FX+[('whoosh',max(0,q[0]-.05),.45,0,.5,250,3200,.7) for q in s.SHOT[1:]]+[('swish',q[0],.6,0,.4) for q in s.SHOT[1:]]+[('whoosh',s.end-.05,.6,0,.42,300,6500,.95)],dict(drop=s.drop,breaks=s.breaks,hits=s.hits,end=s.end),s.seed,out)
def strip(txt,kind,seed,size=150):
    m=text(txt,HEAD,size);r=np.random.RandomState(seed);w,h=m.shape[1]+64,int(size*1.18)+18;e=8;j=lambda a,b:r.randint(a,b);P=[(e+j(-3,4),e+j(-3,4))]+[(int(x),e+j(-3,4)) for x in np.linspace(60,w-60,7)]+[(w-e+j(-3,4),e+j(-3,4))]+[(w-e+j(-8,5),int(y)) for y in np.linspace(24,h-24,6)]+[(w-e+j(-3,4),h-e)]+[(int(x),h-e+j(-3,4)) for x in np.linspace(w-60,60,7)]+[(e+j(-3,4),h-e)]+[(e+j(-5,8),int(y)) for y in np.linspace(h-24,24,6)]
    a=np.zeros((h+90,w+90),'u1');cv2.fillPoly(a,[np.array(P)+45],255,cv2.LINE_AA);col=dict(w=WHITE,g=GOLD,r=RED,k=DARK)[kind];tc=WHITE if kind in 'rk' else INK;g=GR[:h+90,:w+90,None] if w+90<=2048 else np.zeros((h+90,w+90,1),'f4');im=np.array(col,'f4')*(1-.07*g);y0=45+int(h/2-size*.60);k=np.zeros(a.shape,'f4');k[y0:y0+m.shape[0],77:77+m.shape[1]]=m[:a.shape[0]-y0]/255.;k=(k*.97)[...,None]*(1-.16*np.clip((g-.45)*2.2,0,1));return im*(1-k)+np.array(tc,'f4')*k,a.astype('f4')/255
def comp(fr,S,cx,cy,ang,sc):
    im,al=S;h,w=al.shape;M=cv2.getRotationMatrix2D((w/2,h/2),ang,sc);W2,H2=int(w*max(1,sc)+60),int(h*max(1,sc)+60);M[:,2]+=(W2/2-w/2,H2/2-h/2);a=cv2.warpAffine(al,M,(W2,H2));i=cv2.warpAffine(im.astype('f4'),M,(W2,H2),borderMode=cv2.BORDER_REPLICATE);s=np.roll(cv2.GaussianBlur(a,(0,0),13),(15,8),(0,1))*.55;x,y=int(cx-W2/2),int(cy-H2/2);X0,Y0=max(0,x),max(0,y);X1,Y1=min(1080,x+W2),min(1920,y+H2);q=np.s_[Y0-y:Y1-y,X0-x:X1-x];R=fr[Y0:Y1,X0:X1];A=a[q][...,None];R[:]=(R*(1-s[q][...,None])*(1-A)+i[q]*A).astype('u1')
