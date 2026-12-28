"""Gera os MP3 que faltam em som/ a partir de ferramentas/clipes.json (criado pelo compilar.py) e apaga os que sobraram.
Uso: python3 ferramentas/gerar_audio.py PASTA_DAS_VOZES [parte/total]
Vozes: vits-piper-fr_FR-siwis-medium e vits-piper-fr_FR-upmc-medium, de
https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models  (pip install piper-tts numpy; requer ffmpeg)"""
import json,sys,os,io,wave,subprocess,glob
import numpy as np
from piper import PiperVoice,SynthesisConfig
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');v=sys.argv[1];parte,tot=map(int,(sys.argv[2] if len(sys.argv)>2 else '0/1').split('/'))
C=json.load(open(R+'/ferramentas/clipes.json'));voz=lambda n:PiperVoice.load(f"{v}/vits-piper-fr_FR-{n}-medium/fr_FR-{n}-medium.onnx")
s,u=voz('siwis'),voz('upmc');V={'F':(s,None),'M':(u,1),'G':(s,None)}  # G, a segunda mulher: siwis em tom mais grave, porque a voz feminina do upmc é pouco nítida
LETRAS={"M, O, R, E, L.":"Emme, o, erre, e, elle.","G, J, A.":"Gé, ji, a.","E.":"La lettre e.","G.":"La lettre gé.","J.":"La lettre ji.","H.":"La lettre ache.","U.":"La lettre u.","W.":"La lettre double vé.","Y.":"La lettre i grec."}
if parte==0:
    for f in glob.glob(R+'/som/*/*.mp3'):
        if f[len(R)+5:-4] not in C: os.remove(f)
n=0
for i,(p,(q,t)) in enumerate(sorted(C.items())):
    if i%tot!=parte: continue
    d=f"{R}/som/{p}.mp3"
    if os.path.exists(d): continue
    os.makedirs(os.path.dirname(d),exist_ok=True);b=io.BytesIO();vo,sid=V[q]
    with wave.open(b,'wb') as w: vo.synthesize_wav(LETRAS.get(t,t),w,syn_config=SynthesisConfig(speaker_id=sid,length_scale=1.12,noise_scale=.5,noise_w_scale=.6))
    b.seek(0)
    with wave.open(b) as w: sr=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)
    ativo=x[np.abs(x)>400];rms=np.sqrt((ativo**2).mean()) if len(ativo) else 1;x=np.clip(x*min(3300/rms,31000/max(np.abs(x).max(),1)),-32000,32000)
    x=np.concatenate([np.zeros(int(sr*.05)),x,np.zeros(int(sr*.15))]).astype(np.int16)
    subprocess.run(["ffmpeg","-v","error","-y","-f","s16le","-ar",str(sr),"-ac","1","-i","-",*(["-af",f"asetrate={sr}*.87,aresample={sr},atempo={1/.87:.4f}"] if q=="G" else []),"-b:a","40k",d+'.tmp.mp3'],input=x.tobytes(),check=True);os.replace(d+'.tmp.mp3',d);n+=1
    if n%200==0: print(n,flush=True)
print('pronto',n)
