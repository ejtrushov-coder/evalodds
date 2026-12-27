"""Voice A, always the same: Supertonic 3, speaker 6, normal speed, no pitch tricks. Each line is checked by speech recognition."""
import os,sys,re,hashlib,numpy as np,soundfile as sf
M=os.environ.get('EO_MODELS','/home/claude/film');CACHE=os.environ.get('EO_CACHE','/home/claude/film/vc');os.makedirs(CACHE,exist_ok=True);_t=_r=None
def tts():
    global _t
    if _t is None:
        import sherpa_onnx as so;d=f'{M}/tts/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
        _t=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=d+'duration_predictor.int8.onnx',text_encoder=d+'text_encoder.int8.onnx',vector_estimator=d+'vector_estimator.int8.onnx',vocoder=d+'vocoder.int8.onnx',tts_json=d+'tts.json',unicode_indexer=d+'unicode_indexer.bin',voice_style=d+'voice.bin'),num_threads=2,provider='cpu')))
    return _t
def hear(x,sr):
    global _r
    import sherpa_onnx as so
    if _r is None:d=f'{M}/asr/sherpa-onnx-whisper-base.en/';_r=so.OfflineRecognizer.from_whisper(encoder=d+'base.en-encoder.int8.onnx',decoder=d+'base.en-decoder.int8.onnx',tokens=d+'base.en-tokens.txt')
    s=_r.create_stream();s.accept_waveform(sr,x.astype('f4'));_r.decode_stream(s);return s.result.text
W1='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();W10='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def words(n):
    n=int(n)
    if n<20:return W1[n]
    if n<100:return W10[n//10]+(' '+W1[n%10] if n%10 else '')
    if n<1000:return W1[n//100]+' hundred'+(' '+words(n%100) if n%100 else '')
    return words(n//1000)+' thousand'+(' '+words(n%1000) if n%1000 else '')
def norm(s):
    s=s.lower().replace('$','').replace('%',' percent').replace('-',' ').replace("i'm",'im');s=re.sub(r'(\d),(\d)',r'\1\2',s);s=re.sub(r'(\d+)k\b',r'\1 k',s);s=re.sub(r'\d+',lambda m:' '+words(m[0])+' ',s);s=re.sub(r"[^a-z ]",'',s);s=re.sub(r'\b(a|an|the|and|of|dollars?|one hundred|hundred|im)\b','',s);return s.split()
def wer(a,b):
    a,b=norm(a),norm(b);d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1):p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]/max(1,len(a))
def say(text,speed=1.08):
    f=f'{CACHE}/{hashlib.md5((text+str(speed)).encode()).hexdigest()[:12]}.wav'
    if not os.path.exists(f):
        import sherpa_onnx as so;best=None
        for k in range(5):
            g=so.GenerationConfig();g.sid=6;g.num_steps=24;g.speed=speed;g.extra={'lang':'en'};a=tts().generate(text,g);x=np.array(a.samples,'f4');q=np.where(np.abs(x)>.03*np.abs(x).max())[0];x=x[max(0,q[0]-600):q[-1]+2400];h=hear(x,a.sample_rate);e=wer(text,h)
            if best is None or e<best[0]:best=(e,x,a.sample_rate,h)
            if e<=.001:break
        if best[0]>.12:print('  CHECK VOICE',round(best[0],2),'|',text,'|',best[3],file=sys.stderr)
        sf.write(f,best[1],best[2])
    return f
