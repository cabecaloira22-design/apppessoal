"""Transforma os roteiros em pacotes por nível e confere tudo.
Uso: python3 ferramentas/compilar.py            compila e grava pacotes/ e clipes.json
     python3 ferramentas/compilar.py ARQ.txt    só confere um roteiro (não grava nada)"""
import re,sys,json,os,glob,hashlib,unicodedata,collections
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
HOMENS={"Paul","Marc","Hugo","Luc","Thomas","Karim","Antoine","Julien","Serveur","Agent","Professeur","Docteur"}
MULHERES={"Léa","Inès","Claire","Sophie","Annonce","Article","Narratrice","Vendeuse","Emma","Nadia","Chloé","Journaliste","Directrice","Guide","Élise"}
VOZ2={"Emma","Nadia","Chloé","Journaliste","Directrice"}
ANTIGAS={"Cliente":"F","Recepção":"F","Accueil":"F","Dame":"F","Amiga":"F","Collègue":"F"}
erros=[];avisos=[]
ORDENS=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ordens.json')))  # outra ordem que também é francês correto
outras=lambda f:[f]+([ORDENS[f.strip()]] if f.strip() in ORDENS else [])
def er(o,m): erros.append(f"{o}: {m}")
def sem(s): return unicodedata.normalize('NFD',s.replace('œ','oe').replace('Œ','oe')).encode('ascii','ignore').decode()
def limpar(s):
    s=unicodedata.normalize('NFC',s.lower());s=re.sub("[’`´ʼ]","'",s);s=re.sub(r'[.,!?;:«»"“”…()]',' ',s)
    s=re.sub(r'(\d+)\s*h\s*(\d{2})?(?![a-z])',lambda m:m[1]+'h'+(m[2] or '')+' ',s);s=re.sub(r"\s*'\s*","'",s);return re.sub(r'\s+',' ',s).strip()
def voz(q): return 'M' if q in HOMENS else 'G' if q in VOZ2 else 'F'
clipes={}
def som(t,v='F'):
    t=re.sub(r'\s+',' ',t).strip()
    if not re.search(r'[.!?…]$',t): t+='.'
    h=hashlib.sha1((v+t).encode()).hexdigest()[:12];p=h[:2]+'/'+h[2:];clipes[p]=[v,t[0].upper()+t[1:]];return p
def partes(o,s,n,op=0):
    p=[x.strip() for x in re.split(r' = |(?<= )=(?= )|^= | =$',s)]
    while len(p)<n-op: p.append('');er(o,f"faltam campos (esperava {n}): {s[:90]}")
    p+=['']*(n-len(p))
    if len(p)>n: er(o,f"campos demais (há {len(p)}, esperava {n}). Não use ' = ' dentro do texto: {s[:90]}")
    return p[:n]
def alts(o,s,mn=3):
    a=[x.strip() for x in s.split(' / ')]
    if not mn<=len(a)<=4: er(o,f"precisa de {mn} a 4 alternativas: {s[:80]}")
    if len(set(map(limpar,a)))!=len(a): er(o,f"alternativas iguais depois de normalizar: {s[:80]}")
    return a
def mist(ws,sem_):
    k=sorted(range(len(ws)),key=lambda i:hashlib.md5(f"{sem_}{i}".encode()).hexdigest())
    return [ws[i] for i in k] if k!=list(range(len(ws))) else ws[::-1]
def itens(o,tag,s,n,dial=False):
    if tag in('Q','Q2'):
        q,a,ex=partes(o,s,3);a=alts(o,a);return{"t":"mc","q":q,"op":a,"c":0,"ex":ex}
    if tag=='M':
        q,a,ex=partes(o,s,3);a=alts(o,a)
        if '___' not in q and '?' not in q: er(o,f"M sem ___ : {q}")
        x={"t":"mc","q":q,"op":a,"c":0,"ex":ex}
        if '___' in q:
            f=re.sub(r"' ","'",q.replace('___',a[0]));f=re.sub(r'\s*\([^)]*\)','',f)
            x['a']=som(re.sub(r"\s+\.",".",f))
        return x
    if tag=='X':
        q,d,ex=partes(o,s,3);m=re.findall(r'\[([^\]]+)\]',q)
        if len(m)!=1: er(o,f"X precisa de uma resposta entre colchetes: {q}");return None
        return{"t":"txt","q":q.replace('['+m[0]+']','___'),"d":d,"r":[y.strip() for y in m[0].split('|')],"ex":ex,"a":som(q.replace('['+m[0]+']',m[0].split('|')[0].strip()))}
    if tag=='O':
        pt,f,ex=partes(o,s,3);w=re.sub(r'[,;!?.]','',f).split()
        if not 3<=len(w)<=11: er(o,f"O deve ter de 3 a 11 palavras: {f}")
        return{"t":"ord","q":pt,"w":mist(w,pt),"r":outras(re.sub(r'[,;!?.]','',f)),"ex":ex,"a":som(f)}
    if tag=='S':
        a,ex=partes(o,s,2);a=alts(o,a);return{"t":"esc","q":"Qual frase você ouviu?","op":a,"c":0,"ex":ex,"a":som(a[0])}
    if tag=='C':
        f,ex=partes(o,s,2);return{"t":"dit","q":"Ouça e escreva a frase.","r":[re.sub(r'[.!?]$','',f)],"ex":ex,"a":som(f)}
    if tag=='P':
        q,m,c,pi=partes(o,s,4);cr=[]
        for y in c.split(' ; '):
            if ':' not in y: er(o,f"critério sem ':' : {y}");continue
            nm,rx=y.split(':',1)
            try:
                if not re.search(rx,sem(limpar(m))): er(o,f"o próprio modelo não cumpre o critério '{nm.strip()}' ({rx}). Modelo normalizado: {sem(limpar(m))}")
                if re.search(r'[àâçéèêëîïôùûüœA-Z]',re.sub(r'\\[A-Z]','',rx)): er(o,f"critério com acento ou maiúscula, que nunca casa: {rx}")
            except re.error as e: er(o,f"expressão inválida {rx}: {e}")
            cr.append({"n":nm.strip(),"re":[rx.strip()]})
        if not pi: er(o,"P sem pista")
        return{"t":"aberta","q":q,"m":m,"crit":cr,"pista":pi}
    if tag=='L':
        f,p=partes(o,s,2);return{"t":"rep","f":f,"p":p,"a":som(f)}
def falas(o,ls):
    r=[]
    for s in ls:
        m=re.match(r'([^:]{2,20}): (.+)',s)
        if not m: er(o,f"fala sem 'Nome: ': {s[:60]}");continue
        q=m[1].strip()
        if q not in HOMENS|MULHERES: er(o,f"personagem fora do elenco: {q}")
        f,p=partes(o,m[2],2);r.append({"q":q,"f":f,"p":p,"a":som(f,voz(q))})
    return r
def ler(arq):
    L=[];cur=None
    for i,l in enumerate(open(arq,encoding='utf-8'),1):
        l=l.rstrip()
        if not l.strip() or l.startswith('#'): continue
        if l[0] in '@+':
            c=[x.strip() for x in l[1:].split('|')];cur={"id":c[0],"cab":c,"mais":l[0]=='+',"l":[],"arq":os.path.basename(arq)};L.append(cur);continue
        m=re.match(r'([A-Z]2?): ?(.*)',l)
        if not m or m[1] not in 'I D Q G T R N V M X S O C P L I2 D2 Q2'.split(): er(f"{os.path.basename(arq)}:{i}",f"linha não reconhecida: {l[:70]}");continue
        if cur is None: er(arq,"linha antes da primeira aula");continue
        if re.search('[\U0001F300-\U0001FAFF]',l): er(cur['id'],'emoji')
        cur['l'].append((m[1],m[2].strip()))
    return L
def montar(a,extra):
    o=a['id'];g=collections.defaultdict(list)
    for t,s in a['l']+(extra['l'] if extra else []): g[t].append(s)
    c=a['cab']+['']*5;fl=[x.strip() for x in c[4].split(',')]
    if not re.fullmatch(r'[\w.-]+',o): er(o,'id inválido')
    for i,n in((1,'título'),(2,'subtítulo'),(3,'objetivo')):
        if not c[i]: er(o,'sem '+n)
    B=[];bn=[0]
    def bl(b,its=[]):
        b['itens']=[x for x in its if x];B.append(b)
    def intro(k):
        s=g[k][0] if g[k] else ''
        return (s[4:].strip(),True) if s.startswith('LER ') else (s,False)
    i1,l1=intro('I');l1=l1 or 'ler' in fl
    if not i1: er(o,'sem I:')
    bl({"tipo":"listening","nome":"Leitura" if l1 else "Escuta","intro":i1,"ler":l1,"falas":falas(o,g['D'])},[itens(o,'Q',s,0) for s in g['Q']])
    T=[]
    for s in g['R']:
        p=[x.strip() for x in s.split('|')]
        if len(p)<2 or any(':' not in x for x in p[1:]): er(o,f"R deve ser Nome|rótulo:forma|rótulo:forma : {s[:70]}");continue
        ls=[]
        for x in p[1:]:
            k,v=x.split(':',1);v=v.strip();k=k.strip();suj=k in("je","tu","nous","vous","j'") or k.startswith(('il,','ils,'))
            fala=(k.split(',')[0]+' '+v).replace("' ","'") if suj else v
            if suj and k=='je' and re.match(r'[aeiouhéèêà]',v): k="j'";fala="j'"+v
            ls.append([k if suj else k+':',v,som(fala)])
        T.append({"n":p[0],"l":ls})
    V=[]
    for s in g['V']:
        f,p,pr,e,ob=partes(o,s,5)
        V.append({"f":f,"p":p,"s":pr,"e":e,"o":ob,"a":som(f"{f}. {e}")})
        if not e or not p: er(o,f"V sem tradução ou exemplo: {f}")
    bl({"tipo":"licao","nome":"Descoberta","titulo":(g['G'] or [''])[0],"texto":g['T'],"tabelas":T,"nota":' '.join(g['N']),"vocab":V})
    if not g['G'] or not g['T']: er(o,'sem G ou T')
    ex=[]
    for k in range(0,len(V),6):
        s=[v for v in V[k:k+6]]
        if len(s)>=4: ex.append({"t":"par","q":"Ligue cada palavra ao significado.","p":[[v['f'],v['p']] for v in s],"ex":""});
        ps=[limpar(v['p']) for v in s]
        if len(set(ps))!=len(ps): er(o,'dois V seguidos com a mesma tradução')
    res=[[itens(o,t,s,0) for s in g[t]] for t in 'MXSOC'];mx=max([len(r) for r in res]+[0])
    mis=[r[i] for i in range(mx) for r in res if i<len(r)]
    bl({"tipo":"exercicios","nome":"Prática"},ex[:1]+mis[:len(mis)//2]+ex[1:]+mis[len(mis)//2:])
    if g['D2']:
        i2,l2=intro('I2')
        if not i2: er(o,'sem I2:')
        bl({"tipo":"listening","nome":"Leitura" if l2 else "Outra escuta","intro":i2,"ler":l2,"n":2,"falas":falas(o,g['D2'])},[itens(o,'Q2',s,0) for s in g['Q2']])
    bl({"tipo":"producao","nome":"Sua vez"},[itens(o,'P',s,0) for s in g['P']])
    bl({"tipo":"fala","nome":"Fala"},[itens(o,'L',s,0) for s in g['L']])
    ti={'listening':'q','licao':'v','exercicios':'e','producao':'p','fala':'l'}
    for b in B:
        k=ti[b['tipo']]+('2' if b.get('n')==2 else '')
        for i,x in enumerate(b['itens'],1): x['id']=f"{o}/{k}{i}"
        for i,x in enumerate(b.get('vocab',[]),1): x['id']=f"{o}/v{i}"
    mn=dict(D=5,Q=3,D2=4,Q2=2,V=10,T=2,R=1,N=1,M=4,X=4,S=1 if a['arq'][:2] in('a1','a2') else 0,O=2,C=1,P=1,L=2)
    falta=[f"{k} (tem {len(g[k])}, mínimo {v})" for k,v in mn.items() if len(g[k])<v]
    if falta: (er if '--rigor' in sys.argv or len(sys.argv)>1 else lambda a,b:avisos.append(a+': '+b))(o,'abaixo do mínimo: '+', '.join(falta))
    return{"id":o,"versao":1,"titulo":c[1],"subtitulo":c[2],"objetivo":c[3],"missao":'missao' in fl,"prova":'prova' in fl,"blocos":B}
def base(j,extra):
    """As 12 primeiras aulas já publicadas: mantêm ids e ganham o complemento do roteiro."""
    o=j['id'];vz=lambda q:voz(q) if q in HOMENS|MULHERES else ANTIGAS.get(q,'F')
    def ex(b):
        for x in b.get('falas',[]): x['a']=som(x['f'],vz(x['q']))
        for t in b.get('tabelas',[])+([{'l':b['tabela']}] if 'tabela' in b else []):
            for l in t['l']: l[2]=som(l[1] if l[0][-1]==':' else (l[0].split(',')[0]+' '+l[1]).replace("' ","'"))
        for v in b.get('vocab',[]): v['a']=som(f"{v['f']}. {v['e']}")
        for x in b.get('itens',[]):
            t=x['t']
            if t in('mc','txt') and '___' in x['q'] and 'a' in x:
                q=re.split(r'(?<=[?.!]) (?=À Lyon|Du pain|Rien|= )',re.sub(r'\s*\([^)]*\)','',x['q']))[0];x['a']=som(re.sub(r"' ","'",q.replace('___',x['op'][x['c']] if t=='mc' else x['r'][0])))
            elif t=='esc': x['a']=som(x['op'][x['c']])
            elif t in('ord','dit'): x['a']=som(x.get('fala') or x['r'][0].replace('paris','Paris'))
            elif t in('rep','resp'): x['a']=som(x['f'])
            elif t=='mc': x.pop('a',None)
    for b in j['blocos']+([j['transferencia']] if 'transferencia' in j else []): ex(b)
    if extra:
        fake={"id":o,"cab":[o,'t','s','o'],"l":extra['l'],"arq":extra['arq']};n=len(erros);g=collections.defaultdict(list)
        for t,s in extra['l']: g[t].append(s)
        novo=montar({**fake,"l":[('I','x'),('G','x'),('T','x')]+extra['l']},None);del erros[n:]
        # repete a conferência só do que veio no complemento
        for t in 'QMXSOCPL': [itens(o,t,s,0) for s in g[t]]
        falas(o,g['D2']);[itens(o,'Q2',s,0) for s in g['Q2']]
        P={b['tipo']+str(b.get('n','')):b for b in novo['blocos']}
        def ren(xs,k):
            for i,x in enumerate(xs,1): x['id']=f"{o}/+{k}{i}"
            return xs
        lic=next((b for b in j['blocos'] if b['tipo']=='licao'),None);v=ren(P['licao'].get('vocab',[]),'v')
        if v:
            if lic: lic['vocab']+=v;
            else: j['blocos'].insert(1,{"tipo":"licao","nome":"Descoberta","titulo":g['G'][0] if g['G'] else 'Expressões da aula',"texto":g['T'],"tabelas":P['licao']['tabelas'],"nota":' '.join(g['N']),"vocab":v,"itens":[]})
        i=max(k for k,b in enumerate(j['blocos']) if b['tipo'] in('exercicios','licao','listening'));add=ren(P['exercicios']['itens'],'e')
        if add: j['blocos'].insert(i+1,{"tipo":"exercicios","nome":"Mais prática","itens":add});i+=1
        if 'listening2' in P: b=P['listening2'];ren(b['itens'],'q2');j['blocos'].insert(i+1,b)
        for t,k in(('producao','p'),('fala','l')):
            xs=ren(P[t]['itens'],k);d=[b for b in j['blocos'] if b['tipo']==t]
            if xs: d[-1]['itens']+=xs
    return j
def main():
    so=[x for x in sys.argv[1:] if x.endswith('.txt')]
    arqs=so or sorted(f for f in glob.glob(R+'/roteiros/*.txt') if not f.endswith('palavras.txt'));A=[x for f in arqs for x in ler(f)]
    if so:  # para conferir um complemento, traz também a aula que ele completa
        falta={x['id'] for x in A if x['mais']}
        for f in glob.glob(R+'/roteiros/*.txt'):
            if f.endswith('palavras.txt'): continue
            if f not in so and falta: n=len(erros);A+=[x for x in ler(f) if not x['mais'] and x['id'] in falta];del erros[n:]
    mais={}
    for x in A:
        if x['mais']:
            if x['id'] in mais: er(x['id'],'dois complementos')
            mais[x['id']]=x
    novas=[x for x in A if not x['mais']];ids=[x['id'] for x in novas]
    for i in {i for i in ids if ids.count(i)>1}: er(i,'id repetido')
    J={x['id']:montar(x,mais.get(x['id'])) for x in novas}
    for f in glob.glob(R+'/roteiros/base/*.json'):
        j=json.load(open(f))
        if not so or j['id'] in mais: J[j['id']]=base(j,mais.get(j['id']))
    for m in mais:
        if m not in J: er(m,'complemento de aula que não existe')
    if so:
        print('\n'.join(erros) or 'SEM ERROS');print(f"{len(ids)} aulas novas, {len(mais)} complementos, {sum(len(b.get('vocab',[])) for j in J.values() for b in j['blocos'])} expressões");sys.exit(bool(erros))
    C=json.load(open(R+'/curso.json'));vistas=set();os.makedirs(R+'/pacotes',exist_ok=True)
    for nv in C['niveis']:
        p=[]
        for b in nv['blocos']:
            for i in b['aulas']:
                vistas.add(i)
                if i in J: p.append(J[i])
                else: er(i,'está no curso.json e não tem roteiro')
        json.dump(p,open(f"{R}/pacotes/{nv['id']}.json",'w'),ensure_ascii=False,separators=(',',':'))
    for i in J:
        if i not in vistas: er(i,'tem roteiro e não está no curso.json')
    vb=json.load(open(R+'/verbos.json'));
    P=[]
    for l in open(R+'/roteiros/palavras.txt',encoding='utf8'):   # palavras com imagem: id|francês|português|tema|nível|nota
        if l.strip(): i,f,p,t,n,o=l.rstrip('\n').split('|');P.append([int(i),f,p,t,n,o,som(f[0].upper()+f[1:]+'.')])
    json.dump(P,open(R+'/palavras.json','w'),ensure_ascii=False,separators=(',',':'))
    json.dump(clipes,open(R+'/ferramentas/clipes.json','w'),ensure_ascii=False,indent=0)
    print('\n'.join(erros[:80]));print(len(erros),'erros,',len(avisos),'avisos,',len(J),'aulas,',len(P),'palavras,',len(clipes),'clipes')
    if '-v' in sys.argv: print('\n'.join(avisos))
if __name__=='__main__': main()
