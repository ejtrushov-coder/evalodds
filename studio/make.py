"""python3 make.py 05            film episode 5
   python3 make.py 05 --look     contact sheet only (one frame per caption)"""
import sys,os,glob,importlib.util,subprocess,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import kit
OUT=os.environ.get('EO_OUT','/home/claude/film/out');os.makedirs(OUT,exist_ok=True)
def load(n):f=glob.glob(f'{os.path.dirname(os.path.abspath(__file__))}/ep/{n}*.py')[0];m=importlib.util.spec_from_file_location('ep',f);e=importlib.util.module_from_spec(m);m.loader.exec_module(e);return e.make()
n=sys.argv[1];s=load(n);b=f'{OUT}/{n}'
if '--look' in sys.argv:
    F=sorted({int(((a+min(e,s.end-.05))/2)*kit.FPS) for a,e,_,_ in s.CAP}|{int((s.drop[1]-.1)*30),int((s.drop[1]+.7)*30),int((s.end-.1)*30)});s.film(b+'_s',set(F))
    from PIL import Image;c=8;w,h=236,420;o=Image.new('RGB',(c*w,-(-len(F)//c)*h))
    for k,q in enumerate(F):o.paste(Image.open(f'{b}_s_{q}.jpg').resize((w,h),Image.LANCZOS),((k%c)*w,(k//c)*h));os.remove(f'{b}_s_{q}.jpg')
    o.save(b+'_look.jpg',quality=88);print(n,s.slug,'dur',round(s.dur,1),'frames',len(F))
else:
    # python3 make.py 05 --sound   new soundtrack on the finished picture, nothing is filmed again
    name=f'{OUT}/EvalOdds {n} - {s.slug}';ff=['ffmpeg','-v','error','-y']
    if '--sound' in sys.argv:subprocess.run(ff+['-i',name+'.mp4','-an','-c','copy',b+'_v.mp4'],check=True)
    else:s.film(b+'_v.mp4')
    s.sound(b+'.wav')
    def peak(f):r=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-vn','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;return float([l for l in r.splitlines() if 'Peak:' in l][-1].split()[1])
    for a,t in((b+'.wav',''),(b+'_nm.wav',' - voice only')):
        best=None
        for coder in('twoloop','fast'): # the encoder can overshoot on a hard hit: keep whichever is cleaner, then trim what is left
            v=0.
            for _ in range(3):
                subprocess.run(ff+['-i',a,'-af',f'volume={v}dB','-c:a','aac','-aac_coder',coder,'-b:a','256k',f'{b}_{coder}.m4a'],check=True);p=peak(f'{b}_{coder}.m4a')
                if p<=-.6:break
                v-=p+.8
            if best is None or v>best[0]:best=(v,coder,p)
        subprocess.run(ff+['-i',b+'_v.mp4','-i',f'{b}_{best[1]}.m4a','-map','0:v','-map','1:a','-c','copy','-movflags','+faststart','-shortest',name+t+'.tmp.mp4'],check=True);os.replace(name+t+'.tmp.mp4',name+t+'.mp4')
        if not t:print('sound',best,flush=True)
    for x in glob.glob(b+'_v.mp4')+glob.glob(b+'*.wav')+glob.glob(b+'_*.m4a'):os.remove(x)
    print('made',name,round(s.dur,1),'s',os.path.getsize(name+'.mp4')//10**6,'MB',flush=True)
