# EvalOdds video studio

One look for every video. An episode only says what happens; `kit.py`, `sound.py` and `voice.py` decide how it looks and sounds. ET approved this look and voice on Dec 26, 2026. Don't change them without him asking.

## The locked style

| Part | Setting |
|---|---|
| Picture | Taped white paper on a teal desk, blinds light, marker, stamps, torn-strip captions. 1080x1920, 30 fps |
| Colours | Desk teal, white paper, ink, gold for wins, red for losses, teal for "good" |
| Fonts | `fonts/` (League Gothic style headline, Franklin small print, Grace hand notes, Courier receipts) |
| Voice | Supertonic 3, speaker 6, speed 1.08, 24 steps, no pitch or slowing |
| Sound | 120 BPM phonk drums and cowbell held under the voice, one drop per video |
| Shape | Hook in the first second, one idea, one drop, a closing line worth sharing, one question. 13 to 25 seconds. It loops |

## Make a video

    python3 make.py 05            # film it (about 2 minutes)
    python3 make.py 05 --look     # one picture per caption, to check before filming
    python3 make.py 05 --sound    # new soundtrack on a finished picture

Voice models are not in the repo. `voice.py` reads `EO_MODELS` (sherpa_onnx Supertonic 3 and whisper base) and caches lines in `EO_CACHE`. Finished files go to `EO_OUT`.

An episode is `ep/NN.py` with one `make()` that returns a `Show`. `ep/02.py` and `ep/08.py` are here as patterns. This repo is public, so scripts for videos that haven't been posted stay out of it (see `.gitignore`); ET has the full set as a zip.

    s,A,B,Q=E(8,'title',3)              # show number, file title, pages (third argument can make a page a 'receipt')
    A.title('two','lines'); A.small([...])                 # headline, small print
    A.big(i,x,y,h,-1,0,'sad'); A.grid(); A.run(keep,t0,t1,True); A.paid(t)   # one trader, a crowd, crossing people out
    A.slip([...],x,y,w,h,t,col); A.pile(...); A.card(n,t,col); A.roll(a,b,t0,t1)   # paper, stacks, number cards
    A.bar(x,2050,w,h,t,d,col,value,name); A.cal(...); A.token('W',x,y,t); A.arrow(...); A.tick(...); A.doodle('clock',...)
    A.row(left,right,y,t)                                   # one line on a receipt
    s.open(A); s.shot(t,B); L=s.say([(spoken,caption,'w|g|r|k')]); L.at(1)     # camera, voice, when each part starts
    s.drop=(d,d+4)                                          # where the beat lands. Always set it on a beat: d=s.beat()
    return s.close(Q,[spoken...],[(line,part,delay)...],(line number,'word to mark',),[(question,caption,'g')])

A page is 1900 wide and 2560 tall. Captions cover y 2230 to 2490, so keep content above 2200. A time of -1 means it is there from the start.

## Rules

1. Every number comes from the simulator in `../lib.js` or is exact math, and the setup is printed small on the page.
2. No profit promises, no "buy this eval", no discount codes, no firm links.
3. Firm names only for facts from `../data.json`, with the check date on screen.
4. Say what the caption says. A viewer with the sound off must get the whole story.
5. Look at the contact sheet before filming and at the finished file after.
6. Nothing is posted from here. ET posts.


## Where the parts come from

Voice and speech check: the `tts-models` and `asr-models` releases of `k2-fsa/sherpa-onnx` on GitHub (`sherpa-onnx-supertonic-3-tts-int8-2026-05-11`, `sherpa-onnx-whisper-base.en`). Fonts are renamed copies of League Gothic, Libre Franklin, Covered By Your Grace and Courier Prime, all under the SIL Open Font License. Music and sound effects are made in `sound.py`, no samples.
