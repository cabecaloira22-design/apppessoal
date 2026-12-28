"""Prepara img/ID.webp das palavras com imagem. Uso: python3 ferramentas/imagens.py PASTA_DOS_PNG
A pasta tem ID.png. Até 19999, o ID é o número do arquivo em https://github.com/InteraactionGroup/olpapi-arasaac
(ARASAAC, CC BY-NC-SA); 20001 a 20007 vêm do Mulberry (CC BY-SA 4.0); 30001 em diante são desenhos deste projeto.
Redimensiona para 300 px e muda o formato. Em cerca de 35 imagens, o selo de plural ou o texto em espanhol foi apagado antes. Apaga imagens de palavras que saíram da lista."""
import sys,os,glob
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');os.makedirs(R+'/img',exist_ok=True)
I={l.split('|')[0] for l in open(R+'/roteiros/palavras.txt',encoding='utf8') if l.strip()}
for f in glob.glob(R+'/img/*.webp'):
    if os.path.basename(f)[:-5] not in I: os.remove(f)
for i in I:
    d=f'{R}/img/{i}.webp'
    if not os.path.exists(d): Image.open(f'{sys.argv[1]}/{i}.png').convert('RGB').resize((300,300),Image.LANCZOS).save(d,quality=80,method=6)
print(len(I),'imagens',round(sum(os.path.getsize(f) for f in glob.glob(R+'/img/*.webp'))/1e6,1),'MB')
