'use strict';
const app=document.getElementById('app'),nav=document.getElementById('nav');
const META=45*60,MINIMO=15*60;
const esc=s=>String(s).replace(/ ([?!:;])/g,'\u00a0$1').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>app.querySelector(s),$$=s=>[...app.querySelectorAll(s)];
const ic=n=>`<i class="ti ti-${n}" aria-hidden="true"></i>`;
const semAcento=s=>s.replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const limpar=s=>s.toLowerCase().replace(/[’`´]/g,"'").replace(/[.,!?;:«»"…]/g,' ').replace(/\s+/g,' ').trim();
const misturar=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
let CURSO,aba='hoje',S=null,toque=Date.now();

/* ---------- áudio ---------- */
const som=new Audio();som.preload='auto';let parar=null;
function tocar(a,vel=1){som.pause();som.src=`audio/${a}.mp3`;som.load();som.preservesPitch=som.webkitPreservesPitch=true;som.defaultPlaybackRate=som.playbackRate=vel;return som.play();}
function silenciar(){if(parar){const f=parar;parar=null;f();}som.pause();}
function ouvirUm(a,vel){silenciar();tocar(a,vel).catch(e=>{if(e.name!=='AbortError')avisar('O áudio não tocou. Confira a internet e toque de novo.');});}
async function ouvirFila(lista,vel){
  silenciar();let vivo=true,solta=()=>{};const meu=()=>{vivo=false;som.pause();solta();};parar=meu;
  for(const a of lista){if(!vivo)break;await new Promise(r=>{solta=r;som.onended=som.onerror=()=>r();tocar(a,vel).catch(r);});if(vivo)await new Promise(r=>setTimeout(r,320));}
  if(parar===meu)parar=null;
}
const avisar=t=>{const e=$('#er');if(e)e.textContent=t;};
const ouvirBts=a=>`<div class="ouvir"><button data-a="${a}">${ic('volume')}Ouvir</button><button data-a="${a}" data-v="0.7">${ic('volume')}Devagar</button></div>`;
const somBt=(a,n)=>`<button class="ib" data-a="${a}" aria-label="Ouvir ${esc(n)}">${ic('volume')}</button>`;

/* ---------- curso ---------- */
const todas=()=>CURSO.linhas.flatMap(l=>l.aulas.map(a=>({...a,l})));
const prontas=()=>todas().filter(a=>a.id);
const feitas=()=>new Set(D.d.tent.map(t=>t.aula));
const proxima=()=>{const f=feitas();return prontas().find(a=>!f.has(a.id));};
const cor=l=>`--l:${l.cor};--lt:${l.tinta}`;
function sequencia(){let n=0,d=hoje();if(D.segundos(d)<MINIMO)d=maisDias(d,-1);while(D.segundos(d)>=MINIMO){n++;d=maisDias(d,-1);}return n;}
const plural=(n,s,p)=>`${n} ${n===1?s:p}`;
const duracao=s=>{const m=Math.round(s/60);return m<60?`${m} min`:`${Math.floor(m/60)}h${m%60?String(m%60).padStart(2,'0'):''}`;};
const dm=d=>d.split('-').reverse().slice(0,2).join('/');

/* ---------- telas ---------- */
function mostrar(){
  S=null;silenciar();pararVoz();app.style.paddingBottom='';
  ({hoje:telaHoje,trilha:telaTrilha,revisao:telaRevisao,progresso:telaProgresso,conta:telaConta})[aba]();
  const v=D.vencidas().length;nav.hidden=false;
  nav.innerHTML=[['hoje','home','Hoje'],['trilha','route','Trilha'],['revisao','cards','Revisão'],['progresso','chart-bar','Progresso']].map(([k,i,n])=>`<button data-aba="${k}" ${aba===k?'aria-current="page"':''}>${ic(i)}${n}${k==='revisao'&&v?`<em aria-label="${plural(v,'item','itens')} para revisar">${v}</em>`:''}</button>`).join('');
}
function linhaConta(){
  if(!D.uid)return `<button class="painel lin" style="border:0" data-aba="conta">${ic('login')}<div><h3>Entre para salvar</h3><span class="sub">Por enquanto, seu progresso está só neste aparelho.</span></div>${ic('chevron-right')}</button>`;
  return D.estado==='erro'?`<button class="painel lin" style="border:0" data-sinc>${ic('refresh')}<div><h3>Falta enviar para a conta</h3><span class="sub">Está salvo no aparelho. Toque para tentar de novo.</span></div></button>`:'';
}
function telaHoje(){
  const s=D.segundos(hoje()),n=proxima(),v=D.vencidas().length,sq=sequencia(),dow=(new Date().getDay()+6)%7,seg=maisDias(hoje(),-dow),and=n&&ler('fr:and:'+n.id);
  app.innerHTML=`<div class="cabeca"><h1>Bonjour, Leo</h1><p class="sub" style="margin:4px 0 0">${new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})}</p>
  <div class="dia"><div><span class="n">${Math.floor(s/60)}<small> de 45 min</small></span></div><div class="seq">${ic('flame')}${sq?plural(sq,'dia seguido','dias seguidos'):'Comece hoje'}</div></div>
  <div class="medida"><b style="width:${Math.min(100,s/META*100)}%"></b></div>
  <div class="semana">${['S','T','Q','Q','S','S','D'].map((d,i)=>`<div class="${D.segundos(maisDias(seg,i))>=MINIMO?'f':''} ${i===dow?'h':''}">${d}<i></i></div>`).join('')}</div></div>
  ${linhaConta()}
  ${v?`<div class="painel"><h2>Revisão</h2><p class="sub" style="margin:4px 0 14px">${plural(v,'item vence','itens vencem')} hoje. Comece por aqui.</p><button class="go" data-rev>Revisar agora</button></div>`:''}
  ${n?`<div class="painel" style="${cor(n.l)}"><div class="prox"><span class="bol">${n.l.n}</span><div><h2 lang="fr">${esc(n.t)}</h2><span class="sub">${esc(n.g)}</span></div></div><button class="${v?'go2':'go'}" style="margin-top:0" data-aula="${n.id}">${and?'Continuar a aula':'Começar a aula'}</button></div>`
     :`<div class="painel"><h2>Você terminou as aulas prontas</h2><p class="sub" style="margin:6px 0 0">Refaça uma estação da trilha ou siga na revisão enquanto as próximas ficam prontas.</p></div>`}
  <div class="painel"><h2>Para fechar os 45 minutos</h2><p class="sub" style="margin:6px 0 0">A aula leva uns 20 minutos. Complete com a revisão, refaça a parte de fala e ouça o diálogo de novo sem ler.</p></div>`;
}
function telaTrilha(){
  const f=feitas(),p=proxima();
  app.innerHTML=`<div class="pag"><h1>Trilha</h1><p class="sub" style="margin-top:4px">Do A1 ao A2, em 6 linhas e 30 estações. ${prontas().length} já estão abertas.</p></div>`+CURSO.linhas.map(l=>`<section class="linha" style="${cor(l)}"><header><span class="bol">${l.n}</span><h2>${esc(l.nome)}</h2><span class="sub">${l.aulas.filter(a=>f.has(a.id)).length} de ${l.aulas.length}</span></header>${l.aulas.map(a=>{
      const ok=f.has(a.id),m=ok?Math.max(...D.d.tent.filter(t=>t.aula===a.id).map(t=>t.total?t.certos/t.total:0)):0;
      return `<button class="est ${ok?'f':''} ${p&&a.id===p.id?'p':''} ${a.id?'':'v'}" ${a.id?`data-aula="${a.id}"`:'aria-disabled="true"'}><i>${ok?ic('check'):''}</i><div><b lang="fr">${esc(a.t)}</b><span class="sub">${esc(a.g)}${a.id?'':'. Em preparação'}</span></div>${ok?`<span class="n">${Math.round(m*100)}%</span>`:''}</button>`;}).join('')}</section>`).join('');
}
function telaRevisao(){
  const c=Object.values(D.d.cartas),v=D.vencidas(),prox=c.map(x=>x.vence).filter(x=>x>hoje()).sort()[0],voc=c.filter(x=>x.tipo==='vocab').sort((a,b)=>a.dados.f.localeCompare(b.dados.f,'fr'));
  app.innerHTML=`<div class="pag"><h1>Revisão</h1></div>
  <div class="painel">${v.length?`<h2>${plural(v.length,'item','itens')} para hoje</h2><p class="sub" style="margin:4px 0 14px">Palavras das aulas e questões que você errou.</p><button class="go" data-rev>Revisar agora</button>`:c.length?`<h2>Nada para revisar hoje</h2><p class="sub" style="margin:4px 0 0">A próxima revisão é ${prox===maisDias(hoje(),1)?'amanhã':'em '+dm(prox)}.</p>`:`<h2>Ainda não há o que revisar</h2><p class="sub" style="margin:4px 0 0">Termine uma aula. As palavras dela e os seus erros entram aqui no dia seguinte.</p>`}</div>
  <div class="painel"><h2>Como funciona</h2><p class="sub" style="margin:6px 0 0">Acertou, o item volta cada vez mais tarde: 3, 7, 14, 30 e 60 dias. Errou, ele volta amanhã.</p></div>
  ${voc.length?`<div class="painel"><h2>Suas palavras</h2>${voc.map(x=>`<div class="lin"><div><span class="fr" lang="fr">${esc(x.dados.f)}</span><br><span class="sub">${esc(x.dados.p)}</span></div><span class="sub">${x.nivel>=3?'firme':x.nivel?'aprendendo':'nova'}</span>${somBt(x.dados.a,x.dados.f)}</div>`).join('')}</div>`:''}<div class="erro" id="er" aria-live="polite"></div>`;
}
const HAB=[['escuta','Escuta'],['gramatica','Gramática'],['vocabulario','Vocabulário'],['fala','Fala']];
const barraHab=(n,v)=>`<div class="hab"><span>${n}</span><span class="b"><b style="width:${(v||0)*100}%"></b></span><span>${v===null?'':Math.round(v*100)+'%'}</span></div>`;
function telaProgresso(){
  const T=D.d.tent,c=Object.values(D.d.cartas),tot=Object.values(D.d.min).reduce((a,b)=>a+b,0),h=tot/3600;
  const hab=HAB.map(([k,n])=>{const u=T.slice(-10).map(t=>t.habilidades[k]).filter(Boolean),a=u.reduce((s,x)=>s+x[0],0),b=u.reduce((s,x)=>s+x[1],0);return barraHab(n,b?a/b:null);}).join('');
  const dias=[...Array(14)].map((_,i)=>maisDias(hoje(),i-13)),mx=Math.max(60,...dias.map(d=>D.segundos(d)/60));
  const er=c.filter(x=>x.tipo==='item'&&x.nivel<3).sort((a,b)=>b.erros-a.erros).slice(0,6),esq=x=>Math.min(100,x/400*100);
  app.innerHTML=`<div class="pag"><h1>Progresso</h1></div>${linhaConta()}
  <div class="tres"><div><span class="n">${feitas().size}</span>${feitas().size===1?'aula feita':'aulas feitas'}</div><div><span class="n">${c.filter(x=>x.tipo==='vocab').length}</span>palavras vistas</div><div><span class="n">${sequencia()}</span>dias seguidos</div></div>
  <div class="painel niv"><h2>${h<1?duracao(tot):h.toFixed(1).replace('.',',')+' horas'} de estudo</h2><div class="b"><b style="width:${esq(h)}%"></b></div><div class="marcos"><span style="left:${esq(80)}%"><b>A1</b><br>60 a 100h</span><span style="left:${esq(180)}%"><b>A2</b><br>160 a 200h</span><span style="left:${esq(380)}%;transform:translateX(-80%)"><b>B1</b><br>360 a 400h</span></div><p class="sub" style="margin:10px 0 0">Horas de aula estimadas pela Alliance Française. Elas mostram o caminho, mas quem confirma o nível são os testes.</p></div>
  <div class="painel"><h2>Suas habilidades</h2><p class="sub" style="margin:4px 0 6px">${T.length?'Acertos na primeira tentativa, nas últimas 10 aulas':'As barras aparecem depois da primeira aula'}</p>${hab}</div>
  <div class="painel"><h2>Minutos por dia</h2><div class="graf" role="img" aria-label="Minutos por dia nos últimos 14 dias. Hoje: ${Math.round(D.segundos(hoje())/60)}. Meta: 45.">${dias.map(d=>`<div style="height:${D.segundos(d)/60/mx*100}%"></div>`).join('')}<div class="alvo" style="bottom:${45/mx*100}%"></div></div><div class="eixo"><span>${dm(dias[0])}</span><span>tracejado: meta de 45 min</span><span>hoje</span></div></div>
  ${er.length?`<div class="painel"><h2>O que mais te derruba</h2>${er.map(x=>`<div class="lin"><div><span class="fr" lang="fr">${esc(respostaCheia(x.dados.x))}</span><br><span class="sub">${esc(x.dados.x.ex)}</span></div><span class="sub">${plural(x.erros,'erro','erros')}</span></div>`).join('')}</div>`:''}
  ${T.length?`<div class="painel"><h2>Aulas feitas</h2>${T.slice().reverse().slice(0,20).map(t=>`<div class="lin"><div><span class="fr" lang="fr">${esc((todas().find(a=>a.id===t.aula)||{t:t.aula}).t)}</span><br><span class="sub">${dm(t.dia)}, ${duracao(t.segundos)}</span></div><span class="n">${t.certos}/${t.total}</span></div>`).join('')}</div>`:''}
  ${D.uid?'<button class="go2" data-aba="conta">Conta</button>':''}`;
}
function telaConta(){
  if(D.uid){
    app.innerHTML=`<div class="pag"><h1>Conta</h1></div><div class="painel"><h2>${D.estado==='erro'?'Falta enviar dados':'Progresso salvo na conta'}</h2><p class="sub" style="margin:6px 0 0">Entre com a mesma conta em outro aparelho e tudo aparece lá.</p></div><button class="go2" id="sair">Sair deste aparelho</button><div class="erro" id="er" aria-live="polite" style="margin-top:10px"></div>`;
    $('#sair').onclick=async()=>{await D.enviar();if(D.estado==='erro')return avisar('Ainda há progresso sem enviar. Conecte à internet antes de sair.');await D.sair();aba='hoje';mostrar();};return;
  }
  app.innerHTML=`<div class="pag"><h1>Entrar</h1><p class="sub" style="margin-top:4px">Use o mesmo e-mail e senha do Segundo Cérebro.</p></div><form class="painel" id="f"><label for="em" style="margin-top:0">E-mail</label><input id="em" type="email" autocomplete="username" required><label for="se">Senha</label><input id="se" type="password" autocomplete="current-password" required><div class="erro" id="er" aria-live="polite" style="margin:10px 0"></div><button class="go">Entrar</button></form>`;
  $('#f').onsubmit=async e=>{e.preventDefault();avisar('');const b=$('.go');b.textContent='Entrando...';
    try{await D.entrar($('#em').value.trim(),$('#se').value);aba='hoje';mostrar();}
    catch(x){b.textContent='Entrar';avisar(/invalid/i.test(x.message||'')?'E-mail ou senha não conferem.':'Não deu para entrar. Confira a internet e tente de novo.');}};
}

/* ---------- sessão ---------- */
const comAudio=(x,id)=>x.a&&!x.a.includes('/')?{...x,a:id+'/'+x.a}:x;
const habil=(b,x)=>b.tipo==='fala'?'fala':b.tipo==='listening'||x.t==='dit'||x.t==='esc'?'escuta':x.t==='par'?'vocabulario':'gramatica';
function respostaCheia(x){return x.t==='mc'?(x.q.includes('___')?x.q.replace('___',x.op[x.c]).replace(/' /g,"'"):x.op[x.c]):x.t==='esc'?x.op[x.c]:x.t==='txt'?x.q.replace('___',x.r[0]):x.r?x.r[0][0].toUpperCase()+x.r[0].slice(1).replace('paris','Paris'):'';}
async function abrirAula(id){
  let j;try{const r=await fetch(`aulas/${id}.json?v=2`);if(!r.ok)throw 0;j=await r.json();}catch(e){app.innerHTML='<p class="vazio">Não deu para carregar a aula. Confira a internet.</p>';return;}
  const l=todas().find(a=>a.id===id).l,P=[];
  j.blocos.forEach((b,bi)=>{const B={b:bi,nome:b.nome};
    const it=(b.itens||[]).map((x,k)=>({...B,v:b.tipo==='fala'?'fala':'item',x:comAudio(x,id),id:bi+'.'+k,h:habil(b,x),dial:b.tipo==='listening'?b:null}));
    if(b.tipo==='listening')P.push({...B,v:'dialogo',dial:b},...it,{...B,v:'texto',dial:b});
    else if(b.tipo==='licao')P.push({...B,v:'licao',bl:b},...b.vocab.map((w,i)=>({...B,v:'palavra',w:comAudio(w,id),k:i+1,de:b.vocab.length})));
    else P.push(...it);});
  const g=ler('fr:and:'+id);
  S={modo:'aula',id,titulo:j.titulo,l,P,nb:j.blocos.length,i:g?g.i:0,res:g?g.res:{},seg:g?g.seg:0,refaz:g?g.refaz:[]};
  S.refaz.forEach(porRefazer);nav.hidden=true;passo();
}
function porRefazer(id){const p=S.P.find(q=>q.id===id);if(p)S.P.push({...p,id:'r'+id,nome:'De novo, o que você errou',b:S.nb-1,refaz:1});}
function abrirRevisao(){
  const P=misturar(D.vencidas().slice(0,25)).map(k=>{const c=D.d.cartas[k];return c.tipo==='vocab'?{v:'carta',w:c.dados,k}:{v:'item',x:c.dados.x,k,nome:'Você errou esta',id:k,h:'x'};});
  if(!P.length)return mostrar();
  S={modo:'rev',P,i:0,res:{},seg:0,ok:0,l:CURSO.linhas[0]};nav.hidden=true;passo();
}
const guardarAnd=()=>{if(S&&S.modo==='aula')guardar('fr:and:'+S.id,{i:S.i,res:S.res,seg:S.seg,refaz:S.refaz});};
function seguir(){
  S.i++;
  if(S.modo==='aula'&&S.i>=S.P.length&&!S.refaz.length){S.refaz=S.P.filter(p=>p.v==='item'&&S.res[p.id]&&!S.res[p.id].ok).map(p=>p.id);S.refaz.forEach(porRefazer);}
  guardarAnd();passo();
}
function topo(p){
  const marcos=S.modo==='aula'?[...Array(S.nb)].map((_,b)=>{const k=S.P.findIndex(q=>q.b===b);return `<i class="${k<=S.i?'f':''}" style="left:${k/S.P.length*100}%"></i>`;}).join(''):'';
  return `<div class="sessao" style="${cor(S.l)}"><div class="topo"><button class="ib" data-fechar aria-label="Sair e guardar">${ic('x')}</button><div class="via" aria-hidden="true"><b style="width:${S.i/S.P.length*100}%"></b>${marcos}</div></div>${p.nome?`<p class="tipo" tabindex="-1" id="foco">${esc(p.nome)}</p>`:''}`;
}
const pe=bt=>`</div><div class="pe" id="pe"><div><div id="msg" aria-live="polite"></div><div class="erro" id="er" aria-live="polite"></div>${bt}</div></div>`;
const cont=t=>`<button class="go" data-seg>${t||'Continuar'}</button>`;
function folga(){const e=$('#pe');app.style.paddingBottom=e?e.offsetHeight+24+'px':'';}
function passo(){
  silenciar();pararVoz();
  if(S.i>=S.P.length)return S.modo==='aula'?fimAula():fimRevisao();
  const p=S.P[S.i];({dialogo:pDialogo,texto:pTexto,licao:pLicao,palavra:pPalavra,item:pItem,fala:pFala,carta:pCarta})[p.v](p);
  scrollTo(0,0);folga();const f=$('#foco');if(f)f.focus({preventScroll:true});
}
const filaBts=`<div class="ouvir"><button data-fila="1">${ic('player-play')}Ouvir</button><button data-fila="0.75">${ic('player-play')}Devagar</button></div>`;
function pDialogo(p){app.innerHTML=topo(p)+`<p class="q">${esc(p.dial.intro.split('. Ouça')[0].replace(/\.?$/,'.'))}</p>${filaBts}<p class="sub">Ouça duas vezes antes de responder. O texto só aparece no fim.</p>`+pe(cont('Responder'));}
function pTexto(p){app.innerHTML=topo(p)+`<p class="q">Agora leia enquanto ouve</p>${filaBts}<div class="painel">${p.dial.falas.map(f=>`<div class="lin"><div><span class="sub">${esc(f.q)}</span><br><span class="fr" lang="fr">${esc(f.f)}</span><br><span class="sub">${esc(f.p)}</span></div>${somBt(S.id+'/'+f.a,'a fala')}</div>`).join('')}</div>`+pe(cont());}
function pLicao(p){const b=p.bl,T=b.tabelas||[{n:'parler',l:b.tabela}];
  app.innerHTML=topo(p)+`<p class="q">${esc(b.titulo)}</p>${b.texto.map(t=>`<p>${esc(t)}</p>`).join('')}${T.map(t=>`<div class="painel"><h3>${esc(t.n)}</h3>${t.l.map(([s,v,a])=>`<div class="lin" style="padding:7px 0"><div>${esc(s)}${s.endsWith("'")?'':' '}<span class="fr" lang="fr">${esc(v)}</span></div>${somBt(S.id+'/'+a,v)}</div>`).join('')}</div>`).join('')}<p>${esc(b.nota)}</p>`+pe(cont());}
function pPalavra(p){const w=p.w;app.innerHTML=topo({nome:`Palavra ${p.k} de ${p.de}. Ouça e repita em voz alta`})+`<div class="carta"><div class="g" lang="fr">${esc(w.f)}</div><p class="sub">${esc(w.s)}</p><p style="font-size:20px">${esc(w.p)}</p><p class="fr" lang="fr" style="margin-top:12px">${esc(w.e)}</p><p class="sub" style="margin:0">${esc(w.o)}</p></div><div style="height:14px"></div>${ouvirBts(w.a)}`+pe(cont());ouvirUm(w.a);}
function pCarta(p){const w=p.w;
  app.innerHTML=topo({nome:'Como se diz em francês?'})+`<div class="carta"><div class="g">${esc(w.p)}</div><div id="ver" aria-live="polite"></div></div>`+pe('<div id="bts"><button class="go">Mostrar</button></div>');
  $('#bts .go').onclick=()=>{$('#ver').innerHTML=`<p class="g" lang="fr" style="margin-top:16px">${esc(w.f)}</p><p class="fr" lang="fr">${esc(w.e)}</p>`;ouvirUm(w.a);
    $('#bts').innerHTML='<div class="duas"><button class="go2">Errei</button><button class="go">Acertei</button></div>';
    $('#bts .go2').onclick=()=>{D.responder(p.k,false);seguir();};$('#bts .go').onclick=()=>{D.responder(p.k,true);S.ok++;seguir();};};}

function registrar(p,ok,resp,certo){
  if(S.modo==='rev'){D.responder(p.k,ok);if(ok)S.ok++;return;}
  if(p.refaz||S.res[p.id])return;
  S.res[p.id]={ok,resp,certo,q:p.x.q,h:p.h};guardarAnd();
}
function resultado(x,ok,certo,obs){
  $('#pe').className='pe '+(ok?'ok':'no');avisar('');
  $('#msg').innerHTML=`<div class="msg cab"><div><h3>${ok?'Certo':'Ainda não'}</h3>${obs?`${esc(obs)}<br>`:''}${ok||!certo?'':`<span class="fr">${esc(certo)}</span><br>`}${esc(x.ex)}</div>${x.a?somBt(x.a,'a frase'):''}</div>`;
  const v=$('#vf');v.textContent='Continuar';v.onclick=seguir;v.hidden=false;folga();
  if(x.a&&x.t!=='dit'&&x.t!=='esc')ouvirUm(x.a);
}
function pItem(p){
  const x=p.x,mult=x.t==='mc'||x.t==='esc';let sel=null,ordem=[],c='';
  if(mult)c=(x.t==='esc'?ouvirBts(x.a):'')+misturar(x.op.map((_,k)=>k)).map(k=>`<button class="op" aria-pressed="false" data-op="${k}">${esc(x.op[k])}</button>`).join('');
  else if(x.t==='ord')c='<div class="fichas" id="fa" aria-label="Sua frase"></div><div class="fichas b" id="fb"></div>';
  else if(x.t!=='par')c=(x.t==='dit'?ouvirBts(x.a):`<p class="sub">Complete com: <b>${esc(x.d)}</b></p>`)+'<input type="text" id="tx" lang="fr" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="Sua resposta" aria-describedby="er">';
  app.innerHTML=topo(p)+(p.dial?filaBts:'')+`<p class="q">${esc(x.q)}</p>${x.t==='ord'?'<p class="sub">Monte a frase em francês.</p>':''}<div id="corpo">${c}</div>`+pe('<button class="go" id="vf">Conferir</button>');
  if(x.t==='par')return pares(p);
  if(x.t==='dit'||x.t==='esc')ouvirUm(x.a);
  $$('.op').forEach(o=>o.onclick=()=>{sel=+o.dataset.op;avisar('');$$('.op').forEach(q=>q.setAttribute('aria-pressed',q===o));});
  if(x.t==='ord'){const des=()=>{const f=k=>`<button class="ficha" lang="fr" data-k="${k}">${esc(x.w[k])}</button>`;$('#fa').innerHTML=ordem.map(f).join('');$('#fb').innerHTML=x.w.map((_,k)=>ordem.includes(k)?'':f(k)).join('');$$('.ficha').forEach(q=>q.onclick=()=>{const k=+q.dataset.k;ordem=ordem.includes(k)?ordem.filter(z=>z!==k):[...ordem,k];avisar('');des();});};des();}
  const tx=$('#tx');if(tx){tx.oninput=()=>avisar('');tx.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#vf').click();}};}
  $('#vf').onclick=()=>{
    let ok,resp,obs='';
    if(mult){if(sel===null)return avisar('Escolha uma opção.');ok=sel===x.c;resp=x.op[sel];$$('.op').forEach(o=>{o.disabled=true;const k=+o.dataset.op;if(k===x.c)o.classList.add('c');else if(k===sel)o.classList.add('e');});}
    else if(x.t==='ord'){if(ordem.length<x.w.length)return avisar('Use todas as palavras.');resp=ordem.map(k=>x.w[k]).join(' ');ok=x.r.some(r=>limpar(r)===limpar(resp));$$('.ficha').forEach(q=>{q.disabled=true;});}
    else{resp=tx.value.trim();if(!resp)return avisar('Escreva uma resposta.');const l=limpar(resp);ok=x.r.some(r=>limpar(r)===l);if(!ok&&x.r.some(r=>semAcento(limpar(r))===semAcento(l))){ok=true;obs='Atenção ao acento: '+x.r[0]+'.';}tx.disabled=true;}
    const certo=respostaCheia(x);registrar(p,ok,resp,certo);resultado(x,ok,certo,obs);
  };
}
function pares(p){
  const x=p.x,E=x.p.map((_,i)=>i),dir=misturar(E);let a=null,erros=0,n=0;
  $('#vf').hidden=true;
  $('#corpo').innerHTML=`<div class="pares">${misturar(E).map((k,i)=>`<button class="op" lang="fr" aria-pressed="false" data-lado="f" data-k="${k}">${esc(x.p[k][0])}</button><button class="op" aria-pressed="false" data-lado="p" data-k="${dir[i]}">${esc(x.p[dir[i]][1])}</button>`).join('')}</div>`;
  $$('.op').forEach(o=>o.onclick=()=>{
    $$('.op.e').forEach(q=>q.classList.remove('e'));avisar('');
    if(!a||a.dataset.lado===o.dataset.lado){if(a)a.setAttribute('aria-pressed',false);a=a===o?null:o;if(a)a.setAttribute('aria-pressed',true);return;}
    const b=a;a=null;b.setAttribute('aria-pressed',false);
    if(b.dataset.k!==o.dataset.k){erros++;[b,o].forEach(q=>q.classList.add('e'));return avisar('Não combinam. Tente outro par.');}
    [b,o].forEach(q=>{q.disabled=true;q.classList.add('c','some');});
    if(++n===E.length){const ok=erros<=1,t=erros?plural(erros,'troca','trocas')+' no caminho.':'Todas de primeira.';registrar(p,ok,t,'');resultado({ex:t},ok,'');}
  });
}

/* ---------- fala ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,grav=null,fluxo=null,semSR=false;
/* Chave sonora simples: parle, parles e parlent contam como a mesma palavra; allé e aller também. */
const chave=w=>{if(w.length>3)w=w.replace(/(er|ez|ée?s?)$/,'3');w=semAcento(w);if(w.length>4)w=w.replace(/ent$/,'');if(w.length>3)w=w.replace(/es$|e$|s$|t$|x$/,'');return w;};
const NUM={1:'un',2:'deux',3:'trois',4:'quatre',5:'cinq',6:'six',7:'sept',8:'huit',9:'neuf',10:'dix',11:'onze',12:'douze',15:'quinze',20:'vingt',30:'trente'};
const palavras=s=>limpar(s).replace(/(\d+)\s*h\s*30\b/g,'$1 heures et demie').replace(/(\d+)\s*h\s*15\b/g,'$1 heures et quart').replace(/(\d+)\s*h\b/g,'$1 heures').replace(/\d+/g,n=>NUM[n]||n).replace(/['-]/g,' ').split(' ').filter(Boolean);
function comparar(alvo,dito){
  const A=palavras(alvo),W=palavras(dito).map(chave),n=A.length,m=W.length,T=[...Array(n+1)].map(()=>Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)T[i][j]=chave(A[i])===W[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
  const ok=Array(n).fill(false);let i=0,j=0;while(i<n&&j<m){if(chave(A[i])===W[j]){ok[i++]=true;j++;}else if(T[i+1][j]>=T[i][j+1])i++;else j++;}
  return A.map((w,k)=>[w,ok[k]]);
}
function pararVoz(){if(rec){const r=rec;rec=null;try{r.abort();}catch(e){}}if(grav&&grav.state==='recording')try{grav.stop();}catch(e){}grav=null;if(fluxo){fluxo.getTracks().forEach(t=>t.stop());fluxo=null;}}
function pFala(p){
  const x=p.x;
  app.innerHTML=topo(p)+`<p class="q" lang="fr" style="margin-bottom:6px">${esc(x.f)}</p><p class="sub">${esc(x.p)}</p>${x.t==='resp'?`<p>Responda começando com <span class="fr" lang="fr">${esc(x.m)}</span></p>`:''}${ouvirBts(x.a)}<div class="mic"><button id="mic" aria-label="Falar">${ic('microphone')}</button><span class="sub" id="ms" aria-live="polite">Toque e fale</span></div><div id="fbk"></div>`+pe('<button class="go2" style="margin:0" id="vf" data-seg>Pular</button>');
  $('#mic').onclick=()=>SR&&!semSR?ouvirVoz(p):gravar(p);
}
const liberar=()=>{const v=$('#vf');v.className='go';v.textContent='Continuar';folga();};
function ouvirVoz(p){
  if(rec){try{rec.stop();}catch(e){}return;}
  silenciar();const r=rec=new SR();r.lang='fr-FR';r.interimResults=true;r.maxAlternatives=1;r.continuous=false;
  let txt='',erro='';const vivo=()=>rec===r,lim=setTimeout(()=>{try{r.stop();}catch(e){}},12000);
  r.onstart=()=>{if(vivo()){$('#mic').classList.add('on');$('#ms').textContent='Ouvindo. Toque para parar';avisar('');}};
  r.onresult=e=>{txt=[...e.results].map(q=>q[0].transcript).join(' ');if(vivo())$('#ms').textContent=txt;};
  r.onerror=e=>{erro=e.error;};
  r.onend=()=>{clearTimeout(lim);if(!vivo())return;rec=null;$('#mic').classList.remove('on');$('#ms').textContent='Toque para tentar de novo';
    if(txt)return avaliar(p,txt);
    if(['not-allowed','service-not-allowed','language-not-supported','audio-capture'].includes(erro)){semSR=true;avisar('O reconhecimento de fala não está liberado aqui. Toque de novo para gravar e comparar com o modelo.');}
    else avisar(erro==='network'?'Sem conexão para reconhecer a fala. Tente de novo.':'Não ouvi nada. Fale mais perto do microfone.');
    folga();};
  try{r.start();}catch(e){clearTimeout(lim);rec=null;avisar('O microfone não abriu. Tente de novo.');}
}
function avaliar(p,txt){
  const x=p.x;let ok,n,t,h='';
  if(x.t==='rep'){const c=comparar(x.f,txt);n=c.filter(q=>q[1]).length;t=c.length;ok=n/t>=.8;
    h=`<p class="pal" lang="fr">${c.map(([w,o])=>`<span class="${o?'s':'x'}">${esc(w)}</span>`).join(' ')}</p>`;
    $('#msg').innerHTML=`<div class="msg"><h3>${n} de ${t} palavras reconhecidas</h3>${ok?'Deu para entender bem.':'Ouça devagar e repita, com atenção às palavras sublinhadas.'}</div>`;
  }else{ok=semAcento(limpar(txt)).includes(semAcento(x.re));n=ok?1:0;t=1;
    $('#msg').innerHTML=`<div class="msg"><h3>${ok?'A estrutura está certa':'Faltou a estrutura pedida'}</h3>${ok?'Você usou o começo pedido.':'Comece com '+esc(x.m)}</div>`;}
  $('#fbk').innerHTML=h+`<p class="sub">O site ouviu: <span lang="fr">${esc(txt)}</span></p>`;
  $('#pe').className='pe '+(ok?'ok':'no');avisar('');
  if(!S.res[p.id])S.res[p.id]={ok,resp:txt,certo:x.f,q:x.f,h:'fala',n,t};guardarAnd();liberar();
}
async function gravar(p){
  if(grav&&grav.state==='recording'){grav.stop();return;}
  if(!navigator.mediaDevices||!window.MediaRecorder)return avisar('Este navegador não dá acesso ao microfone. Abra no Safari.');
  silenciar();const aqui=S,i=S.i,vale=()=>S===aqui&&S.i===i;let s;
  try{s=await navigator.mediaDevices.getUserMedia({audio:true});}catch(e){if(vale())avisar('O microfone está bloqueado. Libere nas permissões deste site.');return;}
  if(!vale()){s.getTracks().forEach(t=>t.stop());return;}
  fluxo=s;const g=grav=new MediaRecorder(s),ps=[];g.ondataavailable=e=>ps.push(e.data);
  g.onstop=()=>{s.getTracks().forEach(t=>t.stop());if(!vale())return;fluxo=null;$('#mic').classList.remove('on');$('#ms').textContent='Toque para gravar de novo';
    $('#fbk').innerHTML='<p>Compare sua gravação com o modelo.</p><audio controls style="width:100%"></audio>';$('#fbk audio').src=URL.createObjectURL(new Blob(ps,{type:g.mimeType}));liberar();};
  g.start();avisar('');$('#mic').classList.add('on');$('#ms').textContent='Gravando. Toque para parar';
  setTimeout(()=>{if(g.state==='recording')g.stop();},12000);
}

/* ---------- fim ---------- */
function concluir(id,titulo,res,seg,P){
  const R=Object.entries(res).map(([k,v])=>({id:k,...v})),ex=R.filter(r=>r.h!=='fala'),hab={};
  R.forEach(r=>{const h=hab[r.h]=hab[r.h]||[0,0];if(r.h==='fala'){h[0]+=r.n;h[1]+=r.t;}else{h[0]+=r.ok?1:0;h[1]++;}});
  P.forEach(p=>{if(p.v==='palavra')D.carta(id+'/v'+p.k,'vocab',p.w);
    if(p.v==='item'&&!p.refaz&&!p.dial&&p.x.t!=='par'&&res[p.id]&&!res[p.id].ok)D.carta(id+'/'+p.id,'item',{x:p.x},true);});
  const t={id:novoId(),aula:id,titulo,dia:hoje(),segundos:Math.round(seg),certos:ex.filter(r=>r.ok).length,total:ex.length,habilidades:hab,respostas:R,created_at:new Date().toISOString()};
  D.tentativa(t);return t;
}
function fimAula(){
  const s=S,t=concluir(s.id,s.titulo,s.res,s.seg,s.P);try{localStorage.removeItem('fr:and:'+s.id);}catch(e){}
  const er=t.respostas.filter(r=>r.h!=='fala'&&!r.ok),v=s.P.filter(p=>p.v==='palavra').length;S=null;app.style.paddingBottom='40px';
  app.innerHTML=`<div class="cabeca"><h1>Aula concluída</h1><p class="sub" lang="fr" style="margin:4px 0 0">${esc(s.titulo)}</p><div class="dia"><span class="n">${t.certos}<small> de ${t.total} certas</small></span><span class="seq">${ic('clock')}${duracao(t.segundos)}</span></div></div>
  <div class="painel"><h2>Por habilidade</h2>${HAB.filter(([k])=>t.habilidades[k]).map(([k,n])=>{const [a,b]=t.habilidades[k];return barraHab(n,b?a/b:0);}).join('')}</div>
  ${er.length?`<div class="painel"><h2>Para reforçar</h2>${er.map(r=>`<div class="lin"><div>${esc(r.q)}<br><span class="sub">Você: ${esc(r.resp)}</span>${r.certo?`<br><span class="fr">${esc(r.certo)}</span>`:''}</div></div>`).join('')}</div>`:''}
  <div class="painel"><h2>Amanhã na revisão</h2><p class="sub" style="margin:4px 0 0">${plural(v,'palavra','palavras')} desta aula${er.length?' e as questões que você errou':''}.</p></div>
  <p class="sub" id="onde" aria-live="polite">${D.uid?'Salvando na conta...':'Salvo só neste aparelho. Entre na conta para não perder.'}</p><button class="go" data-aba="hoje">Concluir</button>${D.uid?'':'<button class="go2" data-aba="conta">Entrar na conta</button>'}`;
  scrollTo(0,0);
  if(D.uid){let n=0;const z=setInterval(()=>{const o=$('#onde');if(!o||n++>40)return clearInterval(z);if(D.enviando)return;clearInterval(z);o.textContent=D.estado==='salvo'?'Salvo na conta. O francês de hoje foi marcado no Segundo Cérebro.':'Salvo no aparelho. Vai para a conta quando a internet voltar.';},500);}
}
function fimRevisao(){
  const s=S;S=null;D.enviar();app.style.paddingBottom='40px';const r=D.vencidas().length;
  app.innerHTML=`<div class="cabeca"><h1>Revisão feita</h1><div class="dia"><span class="n">${s.ok}<small> de ${s.P.length} certas</small></span><span class="seq">${ic('clock')}${duracao(s.seg)}</span></div></div><p>O que você errou volta amanhã. O resto volta mais espaçado.</p>${r?`<button class="go" data-rev>Revisar mais ${r}</button><button class="go2" data-aba="hoje">Concluir</button>`:'<button class="go" data-aba="hoje">Concluir</button>'}`;
  scrollTo(0,0);
}

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{
  toque=Date.now();const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('a' in d)ouvirUm(d.a,+(d.v||1));
  else if('fila' in d)ouvirFila(S.P[S.i].dial.falas.map(f=>S.id+'/'+f.a),+d.fila);
  else if('seg' in d)seguir();
  else if('aba' in d){aba=d.aba;mostrar();scrollTo(0,0);}
  else if('aula' in d)abrirAula(d.aula);
  else if('rev' in d)abrirRevisao();
  else if('sinc' in d)D.sincronizar();
  else if('fechar' in d){guardarAnd();D.enviar();mostrar();scrollTo(0,0);}
});
document.addEventListener('keydown',()=>{toque=Date.now();});
setInterval(()=>{if(S&&!document.hidden&&(Date.now()-toque<90000||!som.paused)){S.seg++;if(S.seg%5===0){D.somar(5);guardarAnd();}if(S.seg%60===0)D.enviar();}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)D.enviar();});
addEventListener('online',()=>D.enviar());

/* Quem terminou a aula-piloto na primeira versão não perde o resultado. */
async function importarPiloto(){
  const v=ler('frances:piloto');if(!v||!v.res||Object.values(v.res).filter(r=>!r.fala).length<18)return;
  try{const j=await(await fetch('aulas/piloto.json?v=2')).json(),res={},P=[];
    j.blocos.forEach((b,bi)=>{(b.vocab||[]).forEach((w,i)=>P.push({v:'palavra',k:i+1,w:comAudio(w,'piloto')}));
      (b.itens||[]).forEach((x,k)=>{const id=bi+'.'+k,r=v.res[id];if(!r||r.grav)return;res[id]={ok:r.ok,resp:r.resp,certo:r.certo||x.f,q:r.q,h:habil(b,x),n:r.n,t:r.t};if(b.tipo!=='fala')P.push({v:'item',id,x:comAudio(x,'piloto'),dial:b.tipo==='listening'?b:null});});});
    concluir('piloto',j.titulo,res,v.seg||0,P);if(v.seg)D.somar(Math.round(v.seg));localStorage.removeItem('frances:piloto');}catch(e){}
}
(async()=>{
  try{CURSO=await(await fetch('curso.json?v=2')).json();}catch(e){app.innerHTML='<p class="vazio">Não deu para carregar. Confira a internet e abra de novo.</p>';return;}
  D.aoMudar=()=>{if(!S&&!$('#em')&&!$('#onde'))mostrar();};
  await importarPiloto();mostrar();D.iniciar().catch(()=>{});
})();
