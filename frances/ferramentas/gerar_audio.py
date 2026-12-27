"""Gera os MP3 de uma aula. Uso: python3 gerar_audio.py aulas/piloto.json audio/piloto PASTA_DAS_VOZES [PASTA_WHISPER]
Com a pasta do sherpa-onnx-whisper-base, grava até 6 versões de cada frase e fica com a que o reconhecedor melhor entende.
Vozes: vits-piper-fr_FR-siwis-medium e vits-piper-fr_FR-upmc-medium, em
https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models  (pip install piper-tts; requer ffmpeg)"""
import json,sys,os,subprocess,wave
from piper import PiperVoice,SynthesisConfig
aula,saida,vozes=sys.argv[1:4]
def voz(n): return PiperVoice.load(f"{vozes}/vits-piper-fr_FR-{n}-medium/fr_FR-{n}-medium.onnx")
F,M=(voz("siwis"),None),(voz("upmc"),1)
HOMENS={"Thomas","Marc","Hugo","Paul","Luc"}  # os outros nomes usam a voz feminina
def textos(j):
    for b in j["blocos"]+([j["transferencia"]] if "transferencia" in j else []):
        for x in b.get("falas",[]): yield x["a"],x["f"],x["q"]
        for t in b.get("tabelas",[])+([{"l":b["tabela"]}] if "tabela" in b else []):
            for p,v,a in t["l"]: yield a,(v if p[-1]==":" else f"{p.split(',')[0]} {v}".replace("' ","'")).capitalize().rstrip("? ")+(" ?" if "?" in v else "."),"Camille"
        for x in b.get("vocab",[]): yield x["a"],f"{x['f'].capitalize()}. {x['e']}","Camille"
        for x in b.get("itens",[]):
            if x["t"] in("par","aberta") or "a" not in x: continue
            if "fala" in x: yield x["a"],x["fala"],"Camille"; continue
            if x["t"]=="esc": t=x["op"][x["c"]]
            elif x["t"]=="mc": t=x["q"].replace("___",x["op"][x["c"]])
            elif x["t"]=="txt": t=x["q"].replace("___",x["r"][0])
            elif x["t"] in("ord","dit"): t=x["r"][0][0].upper()+x["r"][0][1:]+"."
            else: t=x["f"]
            yield x["a"],t.replace("' ","'").replace("paris","Paris").replace(" À Lyon.","").replace(" Du pain.","").replace(" Rien.","").replace(" (9h30)","").replace(" (formal)","").replace(" (toda segunda)","").replace("Depois de mardi vem ","").replace("Escreva em palavras: 22 é ",""),"Camille"
os.makedirs(saida,exist_ok=True)
asr=None
if len(sys.argv)>4:
    import sherpa_onnx,soundfile as sf,difflib,re,unicodedata
    d=sys.argv[4]+"/base-"
    asr=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+"encoder.int8.onnx",decoder=d+"decoder.int8.onnx",tokens=d+"tokens.txt",language="fr",num_threads=2)
from num2words import num2words
VOZ={"M, O, R, E, L.":"Emme, o, erre, e, elle.","G, J, A.":"Gé, ji, a.","E.":"La lettre e.","G.":"La lettre gé.","J.":"La lettre ji.","H.":"La lettre ache.","U.":"La lettre u.","W.":"La lettre double vé.","Y.":"La lettre i grec."}  # letras por extenso
def limpa(x):
    x=re.sub(r"\d+",lambda m:" "+num2words(int(m[0]),lang="fr")+" ",x)
    return re.sub(r"[^a-z]+"," ",unicodedata.normalize("NFD",x.lower().replace("ç","c")).encode("ascii","ignore").decode()).strip()
def nota(t):
    if not asr: return 1,""
    subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/x.wav","-ar","16000","/tmp/y.wav"],check=True)
    x,sr=sf.read("/tmp/y.wav",dtype="float32");s=asr.create_stream();s.accept_waveform(sr,x);asr.decode_stream(s)
    return difflib.SequenceMatcher(None,limpa(t),limpa(s.result.text)).ratio(),s.result.text
for a,t,q in textos(json.load(open(aula))):
    if os.path.exists(f"{saida}/{a}.mp3"): continue
    v,sid=M if q in HOMENS else F;melhor=(-1,"");t=VOZ.get(t,t)
    for k in range(10 if asr else 1):
        with wave.open("/tmp/x.wav","wb") as w: v.synthesize_wav(t,w,syn_config=SynthesisConfig(speaker_id=sid,length_scale=1.15+.03*k))
        n=nota(t)
        if n[0]>melhor[0]:
            melhor=n
            subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/x.wav","-af","loudnorm=I=-16:TP=-1.5,apad=pad_dur=0.15","-ar","44100","-ac","1","-b:a","64k",f"{saida}/{a}.mp3"],check=True)
        if melhor[0]>.97: break
    print(f"{melhor[0]:.2f}",a,"|",t,"|",melhor[1])
