"""Mix the shipped music and the actual game cue timeline over the in-engine film.
Prerequisites: Python 3.9+, NumPy, ffmpeg and ffprobe on PATH.
"""
import ast, json, re, subprocess, sys
from pathlib import Path
import numpy as np

root=Path(__file__).resolve().parents[1]
folder=root/'work/film'
preview='--sketch' in sys.argv
name='plan' if preview else 'timeline'
data=json.loads((folder/(name+'.json')).read_text())
sr=48000
samples=round(data['frames']*sr/data['fps'])
duration=samples/sr
game=(root/'src/base.js').read_text()
table=re.search(r'const cueData=\{(.*?)\};',game,re.S)[1]
cues={n:ast.literal_eval(z) for n,z in re.findall(r'(\w+):(\[[^\]]+\])',table)}
offsets=ast.literal_eval(re.search(r'const offsets=(\[.*?\]);',game)[1])

def load(n):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(root/'assets/sound'/(n+'.mp3')),'-f','f32le','-ac','2','-ar',str(sr),'-'])
    return np.frombuffer(raw,dtype='<f4').reshape(-1,2)

def fade(track,attack,release):
    a=min(len(track),round(attack*sr));r=min(len(track),round(release*sr))
    if a:track[:a]*=np.linspace(0,1,a)[:,None]
    if r:track[-r:]*=np.linspace(1,0,r)[:,None]

def add(dst,sample,when,level,pan=0):
    a=round(when*sr);n=min(len(sample),len(dst)-a)
    if n<=0:return
    dst[a:a+n]+=sample[:n]*(level*np.sqrt(np.array([1-pan,1+pan])))

def cut(track,start,sec,ratio=1):
    window=track[round(start*sr):round((start+sec)*sr)]
    if ratio==1:return window.copy()
    ix=np.arange(0,len(window)-1,ratio)
    j=ix.astype(np.int32);k=(ix-j)[:,None]
    return (window[j]*(1-k)+window[j+1]*k).astype(np.float32)

# Re-use only existing recordings. No generated notes or synthesized sounds.
music,eff,spirit=load('siege'),load('cues'),load('spirits')
assert len(music)>samples+sr//2
track=music[sr//4:sr//4+samples].copy()
fade(track,.4,2.3)
levels=np.ones(samples,dtype=np.float32)*.59
fx=np.zeros_like(track)
for event in data['sound']:
    time=event['frame']/data['fps'];k=event['kind']
    if k=='invoke':
        hand=cut(spirit,offsets[event['id']],3.54)
        fade(hand,.05,.43)
        add(fx,hand,time,.803)
        a=round(time*sr);d=min(samples-a,round(4.94*sr))
        # Short music duck around the creature call and its impact.
        dip=np.ones(d,dtype=np.float32);fade(dip[:,None],.14,.61)
        levels[a:a+d]-=dip*.31
    elif k=='invokeEnd':
        continue
    else:
        offset,duration_in_file,vol,pitch=cues[k]
        sound=cut(eff,offset,duration_in_file,pitch*event['mod'])
        fade(sound,.005,.041)
        x=event.get('x') or 800
        factor=.75 if k in ('clang','hurt','bow') else 1.08 if k in ('impact','ram','win') else 1
        add(fx,sound,time,vol*factor*event['vol'],np.clip((x-800)/1650,-.57,.57))
mix=track*levels[:,None]+fx*.91
fade(mix,.06,.73)
assert np.isfinite(mix).all()
# A single program gain and lookahead limiter preserve the relative levels in each shot.
rms=float(np.mean(mix**2)**.5);gain=min(2.3,.111/rms)
print('Source',len(cues),'cues, mix duration %.3fs, gain %.2f' % (duration,gain))
dest=folder/(name+'.wav')
subprocess.run(['ffmpeg','-hide_banner','-v','error','-y','-f','f32le','-ac','2','-ar',str(sr),'-i','-','-af','alimiter=limit=0.84:attack=5:release=110:level=false:latency=1','-c:a','pcm_s24le',str(dest)],input=(mix*gain).astype('<f4').tobytes(),check=True)
if not preview:
    source=folder/'silent.mp4'
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames,width,height,duration','-of','json',str(source)]))['streams'][0]
    assert int(probe['nb_frames'])==data['frames'] and abs(float(probe['duration'])-duration)<.01
    assert probe['width']==1920 and probe['height']==1080
    output=root/'dist/云阙战歌-实机演示.mp4'
    cmd=['ffmpeg','-y','-loglevel','error','-i',str(source),'-i',str(dest),'-map','0:v','-map','1:a','-c:v','libx264','-crf','20','-threads','6','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','224k','-ar','48000','-movflags','+faststart','-metadata','title=云阙战歌 · 迷你军团攻城大战 | 实机演示','-metadata','comment=攻守双线 · 六位上神召唤演示',str(output)]
    subprocess.run(cmd,check=True)
    print(output,round(output.stat().st_size/1048576,2),'MiB')

