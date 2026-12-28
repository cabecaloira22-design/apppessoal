"""Fluxos no navegador, com servidor falso. Nunca toca na conta real. Uso: python3 testes/fluxos.py [chromium|webkit] [pasta das capturas]"""
import asyncio,json,re,sys,os,base64,threading,http.server,functools
from playwright.async_api import async_playwright
RAIZ=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'));MOTOR=sys.argv[1] if len(sys.argv)>1 else 'chromium';FOTOS=sys.argv[2] if len(sys.argv)>2 else None
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=os.path.dirname(RAIZ)));threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://localhost:{srv.server_port}/{os.path.basename(RAIZ)}/frances/'
MOCK="""HTMLMediaElement.prototype.play=function(){if(window.__semAudio)return Promise.reject(new DOMException('x','NotSupportedError'));const t=this;setTimeout(()=>t.onended&&t.onended(),5);return Promise.resolve()};
window.SpeechRecognition=undefined;window.webkitSpeechRecognition=class{start(){setTimeout(()=>{this.onstart();const x=S.p.x;this.onresult({results:[[{transcript:x.t==='resp'?x.m+' x':x.f}]]});this.onend()},10)}stop(){}abort(){}};"""
EV={};DOC={};ck=[];relog=[0];envios=[0]
b64=lambda o:base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
TOK=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':'u1','exp':9999999999,'role':'authenticated'})+'.x'
def ts(): relog[0]+=1; return f'2026-01-01T{relog[0]//3600:02d}:{relog[0]//60%60:02d}:{relog[0]%60:02d}+00:00'
async def servidor(route):
    r=route.request;H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'}
    f=lambda j,s=200:route.fulfill(status=s,headers=H,json=j)
    if r.method=='OPTIONS': return await route.fulfill(status=200,headers=H)
    U={'id':'u1','aud':'authenticated','email':'t@t.t'}
    if '/auth/v1/token' in r.url: return await f({'access_token':TOK,'refresh_token':'r','expires_in':3600,'expires_at':9999999999,'token_type':'bearer','user':U})
    if '/auth/v1/user' in r.url: return await f(U)
    if '/rpc/ademain_salvar_doc' in r.url:
        p=r.post_data_json;k=p['p_chave'];a=DOC.get(k)
        if a is None or a['versao']==p['p_base']: DOC[k]={'chave':k,'curso':'fr-FR','dados':p['p_dados'],'versao':(a['versao'] if a else p['p_base'])+1,'apagado':p['p_apagado'],'atualizado_em':ts()};return await f([{**DOC[k],'gravou':True}])
        return await f([{**a,'gravou':False}])
    t=re.search(r'/rest/v1/(\w+)',r.url)
    if t and t[1]=='ademain_eventos' and r.method=='POST':
        envios[0]+=1
        for e in r.post_data_json: EV.setdefault(e['id'],{**e,'recebido_em':ts()})
        return await route.fulfill(status=201,headers=H,body='')
    if t and t[1]=='checkins': ck.extend(r.post_data_json if isinstance(r.post_data_json,list) else [r.post_data_json]);return await route.fulfill(status=201,headers=H,body='')
    if t and r.method=='GET':
        o=int((re.search(r'offset=(\d+)',r.url) or [0,0])[1]);L={'ademain_eventos':sorted(EV.values(),key=lambda e:e['recebido_em']),'ademain_docs':sorted(DOC.values(),key=lambda e:e['atualizado_em'])}.get(t[1],[]);return await f(L[o:o+500])
    await f({})
R=[]
def ok(n,c,x=''): R.append(bool(c));print('passou' if c else 'FALHOU',n,x if not c else '')
async def main():
  async with async_playwright() as p:
    b=await getattr(p,MOTOR).launch();erros=[]
    async def nova(w=390,h=844,dark=False):
        c=await b.new_context(viewport={'width':w,'height':h},color_scheme='dark' if dark else 'light',timezone_id='America/Sao_Paulo',locale='pt-BR',accept_downloads=True);await c.add_init_script(MOCK);await c.route('**/*supabase.co/**',servidor);g=await c.new_page();g.on('pageerror',lambda e:erros.append(str(e)));return c,g
    async def foto(g,n,cheia=False):
        if FOTOS: await g.wait_for_timeout(120);await g.screenshot(path=f'{FOTOS}/{n}.png',full_page=cheia)
    async def entrar(g):
        await g.goto(BASE);await g.fill('#em','t@t.t');await g.fill('#se','x');await g.click('.go')
    async def sinc(g): await g.evaluate('D.sincronizar()');await g.wait_for_function("D.estado==='salvo'")
    async def reabrir(g): await g.reload();await g.wait_for_selector('nav button')
    async def certo(g,certa=True):
        """Responde a etapa atual e avança."""
        st=await g.evaluate("({v:S.p.v,x:S.p.x,i:S.i,n:S.ordem.length,d:!!S.p.dial})");v,x=st['v'],st['x']
        if v=='dialogo': await g.click('[data-dial="1"]');await g.wait_for_timeout(700 if st['i']<3 else 400);await g.wait_for_function('parar===null');await g.click('[data-seg]')
        elif v=='palavra' and await g.query_selector('#js'): await g.click('#vf')
        elif v in('texto','licao','palavra'): await g.click('[data-seg]')
        elif v=='carta': await g.click('#mo');await g.click('[data-n=sim]')
        elif v=='aberta': await g.fill('#tx',x['m'] if certa else 'bla');await g.click('#vf');await g.click('[data-n=certo]')
        elif v=='fala': await g.click('#mic');await g.wait_for_selector('#pe.ok,#pe.no');await g.click('#vf')
        else:
            t=x['t']
            if st['d'] and await g.evaluate("!S.p.dial.ler&&!S.lido[kd(S.p)]&&!S.play[kd(S.p)]"): await g.click('[data-dial="1"]');await g.wait_for_function('!!S.play[kd(S.p)]')
            if t in('mc','esc'): await g.click(f"[data-op='{x['c'] if certa else (x['c']+1)%len(x['op'])}']")
            elif t=='ord':
                L=lambda s:re.sub(r'\s+',' ',s.lower())
                def solve(r,left):
                    if not r: return [] if not left else None
                    for k in left:
                        w=L(x['w'][k])
                        if r==w or r.startswith(w+' '):
                            s=solve(r[len(w)+1:],[z for z in left if z!=k])
                            if s is not None: return [k]+s
                for k in solve(L(x['r'][0]),list(range(len(x['w'])))): await g.click(f"#fb [data-k='{k}']")
            elif t=='par':
                for k in range(len(x['p'])): await g.click(f"[data-lado=f][data-k='{k}']");await g.click(f"[data-lado=p][data-k='{k}']")
            else: await g.fill('#tx',x['r'][0] if certa else 'zzz')
            if t!='par': await g.click('#vf')
            try: await g.wait_for_selector('#pe.ok,#pe.no',timeout=5000)
            except Exception: print('PAROU EM',st,await g.inner_text('#pe'));raise
            await g.click('#vf:has-text("Continuar")')
        await g.wait_for_function(f"!S||S.i!={st['i']}||document.querySelector('[data-cont]')")
        if await g.query_selector('[data-cont]'): await g.click('[data-cont]')
    async def ate_fim(g):
        while await g.evaluate('!!S&&S.i<S.ordem.length'): await certo(g)
        await g.wait_for_selector('.resumo');await g.wait_for_function("!document.querySelector('.go')?.disabled")
    async def ir_aula(g,i): await g.evaluate("i=>{sub=null;aba='curso';nvSel=CT.nivel[i];mostrar()}",i);await g.click(f'[data-aula="{i}"]');await g.wait_for_selector('.topo')

    # 1. primeiro acesso
    c,g=await nova();await g.goto(BASE);await g.wait_for_selector('#em');await foto(g,'01-entrar');ok('sem sessão não mostra dados',await g.is_hidden('#nav'))
    await entrar(g);await g.wait_for_selector('#no');await foto(g,'02-inicio',True);await g.fill('#no','Léo');await g.click('.go');await g.wait_for_selector('.foco');await foto(g,'03-hoje');ok('primeiro dia sem histórico inventado','sem estudo' in await g.inner_text('#app') and not EV)
    await g.click('[data-plano]');ok('um toque até a primeira atividade',await g.is_visible('.topo'));ok('começa na primeira aula',await g.evaluate("S.aula")=='p1-bonjour');await foto(g,'04-dialogo')
    # 2. aula do horário com erro, pista, retomada
    await ir_aula(g,'p2-horario');await certo(g);await certo(g)
    ok('resposta não aparece antes','14h45' not in await g.inner_text('.topo') and await g.query_selector('.falas') is None)
    ordem=await g.evaluate("[...document.querySelectorAll('.op')].map(o=>o.textContent).join()");await g.click("[data-op='0']");await g.click('#vf');await g.wait_for_selector('#pe.no');await foto(g,'05-erro-1515')
    ok('explica o erro 15h15','horário combinado antes' in await g.inner_text('#msg'));n=await g.evaluate("D.eventos.length")
    await reabrir(g);ok('recarregar a correção não cria tentativa',await g.evaluate("D.eventos.length")==n)
    ok('hoje oferece continuar','Você parou aqui' in await g.inner_text('.foco'));await foto(g,'06-continuar');await g.click('[data-plano]');await g.wait_for_selector('.q')
    ok('retoma na questão seguinte',await g.evaluate("S.p.x.id")=='p2-horario/antigo' and len(await g.evaluate("Object.keys(S.res)"))==2)
    await certo(g);ok('horário antigo vira prática guiada',await g.evaluate("D.eventos.filter(e=>e.d.item==='p2-horario/antigo').pop().d.ajuda"))
    await certo(g);ok('repetição volta depois de outras atividades',await g.evaluate("S.p.id")=='r~p2-horario/novo');await g.click('#pis');await certo(g)
    while await g.evaluate("S.p.v")!='licao': await certo(g)
    await g.click('[data-r="1"]');await foto(g,'07-relogio');await certo(g)
    while await g.evaluate("S.p.v")!='aberta': await certo(g)
    await g.fill('#tx','Oui, ça me va. À vendredi !');await g.click('#vf');await foto(g,'08-aberta',True);t=await g.inner_text('#ap');ok('resposta aberta aponta o que faltou','Confirmou o local: não encontrei' in t);await g.click('#rf');await certo(g)
    await ate_fim(g);await foto(g,'09-fim',True)
    K='fr/moins-le-quart/escuta';q=await g.evaluate(f"(()=>{{const C=Motor.cartas(D.eventos)['{K}'];return [C.erros,C.nivel,Motor.entre(D.hoje(),C.vence),Object.values(Motor.cartas(D.eventos)).filter(c=>c.k==='{K}').length]}})()");ok('um erro, uma revisão de escuta para amanhã',q==[1,0,1,1],q)
    await sinc(g);ok('tudo na nuvem sem duplicar',len(EV)==await g.evaluate('D.eventos.length'));ok('marcou o Segundo Cérebro',any(x['item']=='frances' for x in ck))
    # 3. dia seguinte
    await g.evaluate("window.__relogio=864e5");await g.evaluate("aba='revisar';sub=null;mostrar()");await foto(g,'10-revisar',True);await g.click('#rv');await g.wait_for_selector('.topo');ids=await g.evaluate('S.ordem');ok('amanhã vem o recado do trem','v~p2-horario/t1' in ids and 'v~p2-horario/novo' not in ids,ids)
    await ate_fim(g);q=await g.evaluate(f"(()=>{{const C=Motor.cartas(D.eventos)['{K}'];return [C.nivel,Motor.entre(D.hoje(),C.vence)]}})()");ok('acerto independente agenda 3 dias',q==[1,3],q)
    await sinc(g)
    # 4. aparelho novo
    c2,g2=await nova();await entrar(g2);await g2.wait_for_selector('.foco');ok('aparelho limpo recupera tudo',await g2.evaluate("[D.eventos.length,D.perfil.nome]")==[len(EV),'Léo'])
    # 5. sem rede
    if MOTOR=='chromium':
        await g2.evaluate("navigator.serviceWorker.ready.then(()=>1)");await g2.reload();await g2.wait_for_selector('.foco')
        await ir_aula(g2,'a1-02');await g2.wait_for_timeout(300);await sinc(g2);a=len(EV);await c2.set_offline(True)
        await certo(g2);await certo(g2,False);await g2.wait_for_timeout(1700);ok('avisa envio pendente',await g2.evaluate("estadoN()")=='Salvo neste aparelho, envio pendente' and len(EV)==a)
        await g2.reload();await g2.wait_for_selector('.foco');ok('abre em modo avião com as respostas',await g2.evaluate("D.eventos.length")>a and await g2.evaluate("Object.keys(D.docs['and:a1-02'].dados.res).length")==2);await foto(g2,'11-sem-rede')
        await c2.set_offline(False);await sinc(g2);x=len(EV)
        await g2.evaluate("D.gravar(['fila'],s=>D.eventos.forEach(e=>s('fila').put({k:'e:'+e.id})))");await sinc(g2);ok('reenviar não duplica',len(EV)==x and x==await g2.evaluate('D.eventos.length'))
    # 6. conflito entre aparelhos
    await sinc(g);await sinc(g2)
    for q,t in((g,'versão um'),(g2,'versão dois')): await q.evaluate("t=>D.doc('diario:x',{txt:t,dia:D.hoje(),criado:1,tema:''})",t)
    await sinc(g);await sinc(g2);await sinc(g);ok('conflito de texto guarda as duas versões',sorted(await g.evaluate("D.lista('diario:').map(d=>d.dados.txt)"))==['versão dois','versão um'])
    s1=await g.evaluate("D.segundos(D.hoje())");await g.evaluate("D.somar(60)");await g2.evaluate("window.__relogio=864e5");await g2.evaluate("D.somar(60)");await sinc(g);await sinc(g2);await sinc(g);ok('tempo de dois aparelhos soma',await g.evaluate("D.segundos(D.hoje())")==s1+120)
    # 7. cópia
    j=await g.evaluate('JSON.stringify(D.exportar())');ok('cópia sem credenciais','access_token' not in j and 't@t.t' not in j);ok('importar a mesma cópia não muda nada',await g.evaluate("t=>{const r=D.conferirCopia(JSON.parse(t));return r.eventos.length+r.docs.length}",j)==0)
    ok('cópia danificada é recusada',await g.evaluate("(()=>{try{D.conferirCopia({formato:'ademain',versao:1,curso:'fr-FR',eventos:[{id:'x'}],docs:[]});return false}catch(e){return true}})()"))
    # 8. sem som e sem falar
    await g.evaluate("D.doc('perfil',{...D.perfil,modos:{semSom:true,semFala:true}})");await ir_aula(g,'p1-repeter');vs=set();hs=set()
    while await g.evaluate('!!S&&S.i<S.ordem.length'): vs.add(await g.evaluate('S.p.v'));await certo(g)
    await g.wait_for_selector('.resumo')
    hs=await g.evaluate("[...new Set(D.eventos.filter(e=>e.d.aula==='p1-repeter'&&e.tipo==='resp').map(e=>e.d.h))]");ok('sem som e sem fala não credita escuta nem fala','escuta' not in hs and 'fala' not in hs and 'fala' not in vs,hs)
    await g.evaluate("D.doc('perfil',{...D.perfil,modos:{}})");await g.evaluate("sub=null;aba='hoje';mostrar()");ok('escuta fica guardada','Escuta guardada' in await g.inner_text('#app'));await foto(g,'12-hoje-cheio',True)
    # 9. áudio falha
    await ir_aula(g,'p2-jours');await certo(g);await g.evaluate('window.__semAudio=true');await g.click('[data-dial="1"]');await g.wait_for_selector('#ler:visible');await g.click('#ler');await g.evaluate('window.__semAudio=false');await g.click('[data-seg]');await certo(g);ok('áudio quebrado conta como leitura',await g.evaluate("D.eventos[D.eventos.length-1].d.h")=='leitura')
    # 10. todas as aulas até o fim
    T=await g.evaluate('CT.ordem');alvo=T if '--todas' in sys.argv else [i for k,i in enumerate(T) if k%17==0 or k%48==47]
    for i in alvo: await ir_aula(g,i);await ate_fim(g);print('  aula',i,flush=True)
    ok(f'{len(alvo)} aulas vão até o fim',await g.evaluate('a=>a.every(i=>feitas().has(i))',alvo))
    await g.evaluate("sub=['teste'];mostrar()")
    for k in range(200):
        await g.wait_for_timeout(60)
        if not await g.query_selector('#ns'): break
        n=await g.evaluate("document.querySelector('.pag .sub')?.textContent||''")
        if not n: break
        if n.startswith(('A1','A2')):
            await g.evaluate("()=>{const t=document.querySelector('.q').textContent.replace(/\\u00a0/g,' '),o=[...document.querySelectorAll('.op')].map(b=>b.textContent.replace(/\\u00a0/g,' '));const c=Object.values(CT.itens).find(c=>c.x.op&&c.x.q===t&&c.x.op.length===o.length&&c.x.op.every(z=>o.includes(z)));document.querySelector(`[data-op='${c.x.c}']`).click()}");await g.click('#ok')
        else: await g.click('#ns')
    await g.wait_for_selector('.resumo');t=await g.inner_text('.resumo');ok('teste sobe de nível com acertos e para nos erros','B1' in t,t);await foto(g,'24-teste')
    await g.click('#ac');await g.wait_for_timeout(400);ok('ponto de partida passa a valer',await g.evaluate("ordemMinha().every(a=>['B1','B2','C1'].includes(CT.nivel[a]))"),await g.evaluate("[D.perfil.inicio,ordemMinha().slice(0,3).join()]"))
    await g.evaluate("D.doc('perfil',{...D.perfil,inicio:'zero'})")
    await foto(g,'13-curso') if not await g.evaluate("sub=null;aba='curso';mostrar()") else None
    # 11. treino e simulado
    await g.evaluate("sub=['treino'];cfg={n:5,h:'escuta',de:'mistas',modo:'aprender',nv:'A1'};aba='praticar';mostrar()");await foto(g,'14-treino');await g.click('#ir');await ate_fim(g)
    await g.evaluate("sub=['treino'];cfg={n:5,h:'gramatica',de:'mistas',modo:'simulado',nv:'todos'};mostrar()");await g.click('#ir')
    for i in range(5):
        x=await g.evaluate('S.p.x')
        if x['t'] in('mc','esc'): await g.click(f"[data-op='{x['c']}']")
        else: await g.fill('#tx',x['r'][0])
        if i==1: await g.click('#ant');await g.wait_for_timeout(50);await g.click('#vf');await g.wait_for_timeout(50)
        await g.click('#vf')
    await g.wait_for_selector('.resumo');ok('simulado corrige no fim','5 de 5' in await g.inner_text('.resumo'),await g.inner_text('.resumo'))
    # 12. outras práticas
    await g.evaluate("sub=['escuta','p1-epeler'];mostrar()");await g.click('#tt');await g.click('#pr');await g.click('[data-nota="0"]');await foto(g,'15-escuta')
    await g.evaluate("sub=['verbos'];mostrar()");await g.fill('#bv','etre');await g.click('[data-v="1"]');ok('busca sem acento e passado composto','ai été' in await g.inner_text('#rv') and await g.get_attribute('[data-c=vt][data-v="1"]','aria-pressed')=='true');await foto(g,'16-verbos')
    await g.evaluate("sub=['cena'];mostrar()")
    for i in range(4):
        await g.fill('#tx',await g.evaluate(f'CT.cenas[0].turnos[{i}].m'));await g.click('#re')
        if i==1: await foto(g,'17-conversa')
    ok('conversa vai até o desfecho','4 de 4' in await g.inner_text('#app'))
    await g.evaluate("sub=['caderno'];mostrar()");await g.fill('#np','Onde fica a estação');ok('caderno sugere frase do acervo','gare' in await g.inner_text('#ach'));await g.click('.go2');await g.wait_for_selector('#li .selo');await g.fill('#bu','estacao');ok('busca do caderno ignora acento','estação' in await g.inner_text('#li'));await foto(g,'18-caderno')
    await g.evaluate("sub=['diario'];mostrar()");await g.click('#nv');await g.wait_for_selector('#tx');await g.type('#tx','Je suis ici');await g.click('[data-l="à"]');await g.wait_for_function("document.querySelector('#st').textContent==='Salvo'");await reabrir(g);ok('diário salva sozinho',await g.evaluate("D.lista('diario:').some(d=>d.dados.txt==='Je suis icià')"))
    await g.evaluate("sub=null;aba='evolucao';mostrar()");await foto(g,'19-evolucao',True);await g.click('.hab:not([disabled])');ok('gráfico abre exemplos','Você:' in await g.inner_text('#app'));await foto(g,'20-exemplos')
    await g.evaluate("sub=['ajustes'];mostrar()");await foto(g,'21-ajustes',True)
    async with g.expect_download() as d: await g.click('#ics')
    ics=open(await (await d.value).path()).read();ok('lembrete repete nos dias escolhidos','RRULE:FREQ=WEEKLY;BYDAY=SU' in ics)
    await sinc(g);await g.click('#sa');await g.wait_for_selector('#em');ok('sair limpa o aparelho',await g.evaluate("D.eventos.length")==0 and 'Léo' not in await g.inner_text('body'))
    # 13. palavras com imagem
    c5,g5=await nova();await entrar(g5);await g5.wait_for_selector('.foco');await g5.click('[data-sub="palavras"]');await g5.wait_for_selector('#ap1');await foto(g5,'25-palavras',True)
    ok('todas as palavras têm imagem e áudio no pacote',await g5.evaluate("FIG.lista.length>2900&&FIG.lista.every(w=>w.img&&w.a&&TEMAS_FIG.some(t=>t[0]===w.tema))"))
    ruim=await g5.evaluate("FIG.lista.flatMap(w=>['m','e'].map(t=>itemFig(w,t))).filter(x=>x.op.length!==4||new Set(x.op).size!==4).map(x=>x.id)");ok('toda questão tem quatro alternativas diferentes',not ruim,ruim[:5])
    await g5.fill('#bf','maca');await foto(g5,'26-busca');ok('busca sem acento nas duas línguas','la pomme' in await g5.inner_text('#gr'));await g5.fill('#bf','')
    n0=await g5.evaluate("D.eventos.length");await g5.click('[data-c=fn][data-v="5"]');await g5.click('#ap1');await g5.wait_for_selector('.verbete .fig');await foto(g5,'27-palavra-nova')
    k=await g5.evaluate('S.p.w.id');n=await g5.evaluate('S.ordem.length');await g5.click('#js');await g5.wait_for_function('S.i===1');ok('já sei pula os exercícios e volta em 30 dias',n-await g5.evaluate('S.ordem.length')==3 and await g5.evaluate("k=>Motor.entre(D.hoje(),Motor.cartas(D.eventos)[k].vence)",k)==30)
    for q in range(4): await certo(g5)
    await foto(g5,'28-qual-palavra');await certo(g5,False)
    while await g5.evaluate("S.p.x&&S.p.x.t")!='esc': await certo(g5)
    await foto(g5,'29-qual-imagem');await g5.click("[data-op='0']");await g5.click('#vf');await g5.wait_for_selector('#pe.ok');await foto(g5,'30-imagem-certa');await g5.click('#vf')
    await reabrir(g5);await g5.evaluate("aba='praticar';sub=['palavras'];mostrar()");await g5.click('#cn');ok('retoma o treino de palavras',await g5.evaluate("S.chave")=='palavras')
    while await g5.evaluate("S.p.x.t!=='txt'||!S.p.x.sem"): await certo(g5)
    await foto(g5,'31-escrever');await g5.fill('#tx',await g5.evaluate('S.p.x.sem'));await g5.click('#vf');ok('sem artigo é quase',await g5.inner_text('#msg h3')=='Quase');await g5.click('#vf');await ate_fim(g5)
    ok('as cinco palavras entram na revisão',await g5.evaluate("estadoFig().vistas.size")==5)
    await g5.evaluate("window.__relogio=864e5;aba='revisar';sub=null;mostrar()");o=await g5.evaluate("passosRevisao(Motor.fila(Motor.cartas(D.eventos),D.hoje()).map(c=>c.k).filter(k=>k.startsWith('fig/')),Motor.cartas(D.eventos),{})");ok('amanhã voltam quatro, com imagem',len(o)==4 and all(i.endswith('/m') for i in o),o)
    await g5.evaluate("aba='praticar';sub=['palavras','fruits'];mostrar()");await foto(g5,'32-tema');await g5.click('#co');ok('esconder as palavras',await g5.evaluate("document.querySelectorAll('.cf.cb').length")>10);await g5.click('#te');await ate_fim(g5)
    ok('palavras das aulas ganham imagem',await g5.evaluate("Object.values(CT.vocab).filter(w=>w.img&&!FIG.por[w.id]).length")>300)
    await g5.evaluate("sub=null;aba='evolucao';mostrar()");await g5.evaluate("sub=['exemplos','vocabulario'];mostrar()");ok('evolução mostra respostas de palavras','Qual é a palavra' in await g5.inner_text('#app'))
    # 14. larguras, letra grande, escuro
    c3,g3=await nova(320,568);await entrar(g3);await g3.wait_for_selector('.foco');L=[]
    for z in(100,150):
        await g3.add_style_tag(content=f'html{{font-size:{z}%}}')
        for a in["aba='hoje';sub=null","aba='curso';sub=null","aba='praticar';sub=null","aba='revisar';sub=null","aba='evolucao';sub=null","sub=['ajustes']","sub=['verbos']","sub=['treino']","sub=['palavras']","sub=['palavras','maison']"]:
            w=await g3.evaluate(f"({a},mostrar(),document.documentElement.scrollWidth)".replace(";sub",",sub"));L.append((z,a,w)) if w>320 else None
    ok('sem rolagem lateral em 320 px, letra a 100% e 150%',not L,L);await foto(g3,'22-320-grande')
    c4,g4=await nova(dark=True);await entrar(g4);await g4.wait_for_selector('.foco');await foto(g4,'23-escuro')
    ok('nenhum erro de JavaScript',not erros,erros[:4]);await b.close()
  print(f'{sum(R)} de {len(R)} passaram em {MOTOR}');sys.exit(0 if all(R) else 1)
asyncio.run(main())
