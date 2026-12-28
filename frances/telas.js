'use strict';
let aba='hoje',sub=null,periodo=30;
const ABAS=[['hoje','home','Hoje'],['curso','route','Curso'],['praticar','ear','Praticar'],['revisar','cards','Revisar'],['evolucao','chart-bar','Evolução']];
const HN={escuta:'Escuta',leitura:'Leitura',gramatica:'Gramática',vocabulario:'Vocabulário',escrita:'Escrita',fala:'Fala'};
const dm=d=>d.split('-').reverse().slice(0,2).join('/');
const pct=t=>t.d?`${Math.round(t.v*100)}%`:'sem dados';
const dur=s=>{const m=Math.round(s/60);return m<60?`${m} min`:`${Math.floor(m/60)}h${m%60?String(m%60).padStart(2,'0'):''}`;};
const feitas=()=>new Set(D.eventos.filter(e=>e.tipo==='aula').map(e=>e.d.aula));
const andamentos=()=>Object.values(D.docs).filter(d=>d.chave.startsWith('and:')&&!d.apagado&&d.dados.ordem&&d.dados.i<d.dados.ordem.length).sort((a,b)=>b.mexeu-a.mexeu);
const estadoN=()=>D.falha?'Não foi possível salvar':D.semSessao?'Salvo neste aparelho. Entre de novo para enviar':D.estado==='salvo'?'Salvo na nuvem':D.estado==='sincronizando'?'Sincronizando':'Salvo neste aparelho, envio pendente';
function estadoTxt(){document.querySelectorAll('[data-estado]').forEach(e=>{e.textContent=estadoN();});}
const modos=()=>D.perfil&&D.perfil.modos||{};

function mostrar(){
  S=null;silenciar();pararVoz();app.style.paddingBottom='';document.body.dataset.tema='';
  if(!D.uid)return telaEntrar();if(!D.perfil)return telaInicio();
  if(sub)({ajustes:telaAjustes,caderno:telaCaderno,diario:telaDiario,treino:telaTreino,escuta:telaEscuta,verbos:telaVerbos,cena:telaCena,exemplos:telaExemplos,teste:telaTeste,palavras:telaPalavras})[sub[0]](...sub.slice(1));
  else({hoje:telaHoje,curso:telaCurso,praticar:telaPraticar,revisar:telaRevisar,evolucao:telaEvolucao})[aba]();
  const n=Motor.fila(Motor.cartas(D.eventos),D.hoje()).length;nav.hidden=false;
  nav.innerHTML=ABAS.map(([k,i,t])=>`<button data-aba="${k}" ${aba===k?'aria-current="page"':''}>${ic(i)}${t}${k==='revisar'&&n?`<em aria-label="${plural(n,'item','itens')} para hoje">${n}</em>`:''}</button>`).join('');estadoTxt();
}
const cab=(t,s='')=>`<div class="pag"><div><h1>${t}</h1>${s?`<p class="sub">${s}</p>`:''}</div><button class="ib" data-sub="ajustes" aria-label="Ajustes">${ic('settings')}</button></div>`;
const volta=(t,s='')=>`<div class="pag v"><button class="ib" data-volta aria-label="Voltar">${ic('arrow-left')}</button><div><h1>${t}</h1>${s?`<p class="sub">${s}</p>`:''}</div></div>`;
const linha=(at,t,s,d='')=>`<button class="lin" ${at}><div><b>${t}</b>${s?`<br><span class="sub">${s}</span>`:''}</div>${d}${ic('chevron-right')}</button>`;

/* ---------- entrada ---------- */
function telaEntrar(){
  nav.hidden=true;app.innerHTML=`<div class="capa"><p class="marca" lang="fr">${esc(CONFIG.nome)}</p><p>Seu francês de todo dia, com áudio, conversa e revisão.</p></div><form id="f"><h2>Entrar</h2><p class="sub">Use o e-mail e a senha do Segundo Cérebro. Este app tem uma conta só, e não aceita cadastros.</p><label for="em">E-mail</label><input id="em" type="email" autocomplete="username" required><label for="se">Senha</label><input id="se" type="password" autocomplete="current-password" required><div class="erro" id="er" aria-live="polite"></div><button class="go">Entrar</button></form>`;
  $('#f').onsubmit=async e=>{e.preventDefault();const b=$('.go');b.disabled=true;b.textContent='Buscando seu histórico...';avisar('');
    try{await D.entrar($('#em').value.trim(),$('#se').value);aba='hoje';sub=null;mostrar();}
    catch(x){b.disabled=false;b.textContent='Entrar';if(/hist/.test(x.message)){D.uid=null;local.set('uid',null);}avisar(/invalid/i.test(x.message||'')?'E-mail ou senha não conferem.':'Não deu para entrar e buscar seu histórico. Confira a internet e tente de novo.');}};
}
const PARTIDA=[['zero','Do zero'],['basico','Já sei me apresentar'],['A2','A2'],['B1','B1'],['B2','B2'],['C1','C1']];
const OBJ=['Conversar com naturalidade','Falar em viagens','Entender séries e áudios','Ler','Escrever','Estudar em francês'],DIAS=['dom','seg','ter','qua','qui','sex','sáb'];
const escolha=(n,ops,sel,multi)=>`<div class="chips" role="group">${ops.map(([v,t])=>`<button type="button" class="chip" data-c="${n}" data-v="${v}" ${multi?'data-m':''} aria-pressed="${multi?sel.includes(v):sel===v}">${t}</button>`).join('')}</div>`;
const lerEsc=n=>$$(`[data-c="${n}"][aria-pressed="true"]`).map(b=>b.dataset.v);
function telaInicio(){
  nav.hidden=true;app.innerHTML=`<div class="pag"><div><h1>Vamos montar seu plano</h1><p class="sub">Dá para mudar tudo depois, em Ajustes.</p></div></div><form id="f">
  <label for="no">Como quer ser chamado?</label><input id="no" autocomplete="given-name" required maxlength="40">
  <p class="lb">O que você quer conseguir?</p>${escolha('obj',OBJ.map(o=>[o,o]),['Conversar com naturalidade'],true)}
  <p class="lb">Quanto tempo por dia?</p>${escolha('min',[5,15,20,30,45,60].map(m=>[String(m),m+' min']),String(CONFIG.minutosPadrao))}
  <p class="lb">Em quais dias?</p>${escolha('dias',DIAS.map((d,i)=>[String(i),d]),DIAS.map((_,i)=>String(i)),true)}
  <p class="lb">De onde você parte?</p>${escolha('de',PARTIDA,'zero')}
  <p class="sub">No teste que fizemos no chat, sua leitura estava perto do A2 e a gramática, no A1. Por isso, sugiro “Já sei me apresentar”. O teste de nível do app fica em Ajustes.</p>
  <div class="erro" id="er" aria-live="polite"></div><button class="go">Ver meu plano</button></form>`;
  $('#f').onsubmit=async e=>{e.preventDefault();const dias=lerEsc('dias').map(Number);if(!dias.length)return avisar('Escolha pelo menos um dia.');
    await D.doc('perfil',{nome:$('#no').value.trim(),obj:lerEsc('obj'),min:+lerEsc('min')[0],dias,inicio:lerEsc('de')[0],fuso:CONFIG.fusoPadrao,modos:{}});aba='hoje';mostrar();scrollTo(0,0);};
}

/* ---------- hoje ---------- */
function ordemMinha(){const i=D.perfil.inicio,N=CT.curso.niveis.map(n=>n.id),k=N.indexOf(i);return k>0?CT.ordem.filter(a=>N.indexOf(CT.nivel[a])>=k):i==='basico'?CT.ordem.slice(1):CT.ordem;}
function planoHoje(minutos=D.perfil.min){
  const a=andamentos().find(x=>x.dados.aula),ord=ordemMinha();
  return Motor.plano({eventos:D.eventos,hoje:D.hoje(),minutos,aulas:ord.map(id=>({id})),feitas:feitas(),andamento:a?{id:a.dados.aula}:null});
}
function comecarPlano(min,curto){
  const p=planoHoje(min),C=Motor.cartas(D.eventos),m=modos(),rev=passosRevisao(curto?p.rev.slice(0,4):p.rev,C,m),alvo=min*60;
  if(curto){const f=CT.aulas[p.aula?p.aula.id:CT.ordem[0]];const ordem=rev.length>=4?rev:[...rev,...(p.aula?passosAula(p.aula.id,m).slice(0,4):[])];
    const o=f.blocos.find(b=>b.tipo==='producao').itens[0].id;return comecar({chave:'curto',titulo:'Treino de 5 minutos',ordem:[...ordem,...(ordem.includes(o)?[]:['t~'+o])],alvo:0,...m});}
  if(!p.aula)return rev.length?comecar({chave:'treino',titulo:'Revisão do dia',ordem:rev,alvo,...m}):(aba='praticar',mostrar());
  const an=D.docs['and:'+p.aula.id];
  if(an&&!an.apagado){retomar(p.aula.id);S.avisou=false;S.alvo=S.seg+alvo;const novos=rev.filter(i=>!S.ordem.includes(i));S.ordem.splice(S.i,0,...novos);S.semSom=!!m.semSom||S.semSom;S.semFala=!!m.semFala;salvarAnd();return passo();}
  comecar({aula:p.aula.id,titulo:CT.aulas[p.aula.id].titulo,ordem:[...rev,...passosAula(p.aula.id,m)],alvo,...m});
}
function telaHoje(){
  const P=D.perfil,h=D.hoje(),s=D.segundos(h),p=planoHoje(),a=andamentos()[0],A=p.aula&&CT.aulas[p.aula.id],m=modos(),dow=new Date(h+'T12:00:00Z').getUTCDay(),estudei=D.diasEstudados();
  const ult=estudei.filter(d=>d<h).sort().pop(),pausa=ult?Motor.entre(ult,h):0,feito=s>=P.min*60;
  const nl=A?A.blocos.filter(b=>b.falas&&!b.ler).length:0,partes=[p.rev.length?plural(p.rev.length,'revisão','revisões'):'',nl&&!m.semSom?plural(nl,'áudio','áudios'):'',A?'1 resposta sua':''].filter(Boolean);
  const sem=[...Array(7)].map((_,i)=>Motor.maisDias(h,i-(dow+6)%7)),res=D.lista('nota:').filter(n=>n.dados.pend).length;
  const reservadas=[...new Set(D.eventos.filter(e=>e.tipo==='aula'&&e.d.semSom).map(e=>e.d.aula))].filter(id=>!D.eventos.some(e=>e.tipo==='aula'&&e.d.aula===id&&!e.d.semSom));
  let cx;
  if(a&&a.dados.aula){const d=a.dados,q=resolver(d.ordem[d.i]);cx=`<p class="sub">Você parou aqui</p><h2>${esc(d.titulo)}</h2><p>Etapa ${d.i+1} de ${d.ordem.length}: ${esc((q?q.nome:'').toLowerCase())}.${p.rev.length?` Antes, ${plural(p.rev.length,'revisão','revisões')}.`:''}</p><button class="go" data-plano="${P.min}">Continuar</button>`;}
  else if(A)cx=`<h2>${esc(A.objetivo?A.objetivo[0].toUpperCase()+A.objetivo.slice(1):A.titulo)}</h2><p>Aula ${fr(A.titulo)}</p><p class="sub">${partes.join(', ')}</p><button class="go" data-plano="${P.min}">Começar treino</button>`;
  else if(p.rev.length)cx=`<h2>Revisar ${plural(p.rev.length,'item','itens')}</h2><p class="sub">Você já fez todas as aulas da sua trilha.</p><button class="go" data-plano="${P.min}">Começar treino</button>`;
  else cx=`<h2>Treino livre</h2><p class="sub">Nada vence hoje, e sua trilha acabou. Escolha uma prática.</p><button class="go" data-aba="praticar">Escolher prática</button>`;
  app.innerHTML=cab(`${new Date(agora()).getHours()<18?'Bonjour':'Bonsoir'}, ${esc(P.nome)}`,feito?`Plano de hoje completo: ${dur(s)}.`:s>=60?`${dur(s)} de ${P.min} min hoje`:`Hoje, ${P.min} min`)+
  `<div class="medida" aria-hidden="true"><b style="width:${Math.min(100,s/P.min/.6)}%"></b></div>
  ${pausa>7?`<p class="dica">Você ficou ${pausa} dias sem estudar. A revisão foi dividida em vários dias, e o histórico está todo aqui.</p>`:''}
  <section class="foco">${cx}</section>
  <div class="ajudas"><button class="lk" data-curto>Só tenho 5 min</button><button class="lk" id="mais">Outra duração</button><button class="lk" id="pq">Por que esse treino?</button></div><div id="ap"></div>
  <section class="tab">${linha('data-sub="palavras"','Palavras com imagem',`${estadoFig().vistas.size} de ${FIG.lista.length} estudadas`)}</section>
  <section class="tab"><h3>Agora eu</h3><div class="chips"><button class="chip" data-modo="semFala" aria-pressed="${!!m.semFala}">não posso falar</button><button class="chip" data-modo="semSom" aria-pressed="${!!m.semSom}">estou sem som</button></div>${m.semSom?'<p class="sub">A conversa vira leitura e a escuta fica guardada para depois.</p>':''}</section>
  ${reservadas.length&&!m.semSom?`<section class="tab"><h3>Escuta guardada</h3>${reservadas.map(id=>linha(`data-lab="${id}"`,fr(CT.aulas[id].titulo),'Você leu esta conversa. Falta ouvir.')).join('')}</section>`:''}
  <section class="tab"><h3>Esta semana</h3><div class="semana">${sem.map((d,i)=>`<div class="${estudei.includes(d)?'f':''} ${d===h?'h':''}">${['S','T','Q','Q','S','S','D'][i]}<i></i><span class="vh">${dm(d)}: ${estudei.includes(d)?'estudou':'sem estudo'}</span></div>`).join('')}</div><p class="sub">${plural(sem.filter(d=>estudei.includes(d)).length,'dia','dias')} de ${P.dias.length} planejados.${res?` ${plural(res,'dúvida pendente','dúvidas pendentes')} no caderno.`:''}</p></section>
  <p class="sub" data-estado></p>`;
  $('#pq').onclick=()=>{$('#ap').innerHTML=`<div class="dica">${(p.porque.length?p.porque:['Ainda não há dados seus. Esta é a primeira aula da trilha.']).map(t=>`<p>${esc(t)}</p>`).join('')}</div>`;};
  $('#mais').onclick=()=>{$('#ap').innerHTML=`<div class="chips">${[10,15,20,30,45,60].map(n=>`<button class="chip" data-plano="${n}">${n} min</button>`).join('')}</div>`;};
}

/* ---------- curso ---------- */
const NIVEIS=()=>CT.curso.niveis;let nvSel=null;
const meuNivel=()=>{const p=planoHoje().aula;return p?CT.nivel[p.id]:NIVEIS().at(-1).id;};
const chipsNivel=()=>escolha('nv',NIVEIS().map(n=>[n.id,n.id]),nvSel);
const ligarNivel=f=>$$('[data-c="nv"]').forEach(b=>b.onclick=()=>{nvSel=b.dataset.v;f();});
function telaCurso(){
  nvSel=nvSel||meuNivel();const f=feitas(),p=planoHoje().aula,n=NIVEIS().find(x=>x.id===nvSel),tot=n.blocos.flatMap(b=>b.aulas),k=tot.filter(a=>f.has(a)).length;
  app.innerHTML=cab('Curso',`${CT.ordem.length} aulas, do A1 ao C1. Todas ficam abertas.`)+chipsNivel()+`<p class="sub">${esc(n.nome)}: ${k} de ${tot.length} aulas feitas</p><div class="medida" aria-hidden="true"><b style="width:${k/tot.length*100}%"></b></div>`+n.blocos.map(b=>`<section class="bloco"><header><h2>${esc(b.nome)}</h2><span class="sub">${b.aulas.filter(a=>f.has(a)).length} de ${b.aulas.length}</span></header>${b.aulas.map(id=>{const a=CT.aulas[id],an=D.docs['and:'+id],em=an&&!an.apagado;
    return `<button class="lin" data-aula="${id}"><i class="bola ${f.has(id)?'f':''}">${f.has(id)?ic('check'):''}</i><div><b lang="fr">${esc(a.titulo)}</b>${a.prova?' <span class="selo">prova</span>':a.missao?' <span class="selo">missão</span>':''}<br><span class="sub">${esc(a.subtitulo)}${em?`. Parou na etapa ${an.dados.i+1}`:p&&p.id===id?'. Próxima':''}</span></div>${ic('chevron-right')}</button>`;}).join('')}</section>`).join('')+'<p class="sub">Aulas escritas por IA e revisadas por IA, com vozes sintéticas. Se algo soar estranho, use “Minha resposta também faz sentido” ou pergunte no chat.</p>';
  ligarNivel(telaCurso);
}

/* ---------- teste de nível ---------- */
/* Oito questões por nível. Com seis certas, sobe; com menos, para. Mede só escuta curta e gramática. */
function telaTeste(){
  const T={nv:0,i:0,r:[],l:[]},pac=nv=>{const its=Object.entries(CT.itens).filter(([i,c])=>CT.nivel[c.aula]===nv&&!c.dial&&!c.ehT&&(c.x.t==='mc'&&c.h==='gramatica'||c.x.t==='esc'&&!modos().semSom)),m=h=>Motor.embaralhar(its.filter(([,c])=>h?c.x.t==='esc':c.x.t==='mc'),novoId()).map(x=>x[0]),e=m(true).slice(0,3);return[...m(false).slice(0,8-e.length),...e];};
  const fim=async()=>{T.fim=true;const N=NIVEIS(),ok=T.r.filter(x=>x.ok>=6).length,alvo=N[Math.min(ok,N.length-1)].id;await D.doc('teste:'+novoId(),{dia:D.hoje(),r:T.r,alvo,criado:agora()});
    app.innerHTML=volta('Resultado do teste')+`<p class="resumo">Sugestão: começar pelo ${alvo}.</p><section class="tab">${T.r.map(x=>`<p><b>${x.nv}</b>: ${x.ok} de ${x.n} certas</p>`).join('')}</section><p>O teste vê gramática e escuta de frases curtas. Fala, escrita e textos longos não foram avaliados. Se as primeiras aulas ficarem fáceis ou difíceis demais, mude em Ajustes.</p><button class="go" id="ac">Começar pelo ${alvo}</button><button class="go2" data-volta>Manter como está</button>`;
    $('#ac').onclick=async()=>{await D.doc('perfil',{...D.perfil,inicio:alvo==='A1'?'zero':alvo});nvSel=null;sub=null;aba='hoje';mostrar();scrollTo(0,0);};};
  const des=()=>{const N=NIVEIS()[T.nv];if(!T.l.length)T.l=pac(N.id);
    if(T.i>=T.l.length){const ok=T.r.at(-1).ok;T.nv++;T.i=0;T.l=[];return ok>=6&&T.nv<NIVEIS().length?des():fim();}
    if(!T.i)T.r.push({nv:N.id,ok:0,n:T.l.length});const x=CT.itens[T.l[T.i]].x;let sel=null;
    app.innerHTML=volta('Teste de nível',`${N.id}, questão ${T.i+1} de ${T.l.length}`)+(x.t==='esc'?ouvirBts(x.a):'')+`<p class="q" lang="${x.t==='esc'?'pt-BR':'fr'}">${esc(x.q)}</p>${Motor.embaralhar(x.op.map((_,k)=>k),T.l[T.i]).map(k=>`<button class="op" lang="fr" aria-pressed="false" data-op="${k}">${esc(x.op[k])}</button>`).join('')}<div class="erro" id="er" aria-live="polite"></div><button class="go" id="ok">Próxima</button><button class="go2" id="ns">Não sei</button>`;
    if(x.t==='esc')ouvirUm(x.a);$$('.op').forEach(o=>o.onclick=()=>{sel=+o.dataset.op;avisar('');$$('.op').forEach(q=>q.setAttribute('aria-pressed',q===o));});
    const vai=c=>{if(T.fim)return;if(c)T.r.at(-1).ok++;T.i++;des();scrollTo(0,0);};$('#ok').onclick=()=>sel===null?avisar('Escolha uma opção ou toque em Não sei.'):vai(sel===x.c);$('#ns').onclick=()=>vai(false);};des();
}

/* ---------- praticar ---------- */
function telaPraticar(){
  app.innerHTML=cab('Praticar','Treino livre. Conta no seu tempo e nas suas estatísticas.')+`<section class="tab">
  ${linha('data-sub="palavras"','Palavras com imagem',`${FIG.lista.length} palavras em ${TEMAS_FIG.length} temas, com áudio`)}
  ${linha('data-sub="teste"','Teste de nível','De 8 a 40 questões. Para quando fica difícil')}
  ${linha('data-sub="treino"','Questões e simulado','Escolha habilidade, quantidade e correção')}
  ${linha('data-sub="escuta"','Laboratório de escuta','Frase por frase, com pausa para imitar')}
  ${linha('data-sub="cena"','Conversa na padaria','Só resta um croissant. Resolva em francês')}
  ${linha('data-sub="diario"','Meu dia em francês','Escrita livre, com rascunho salvo sozinho')}
  ${linha('data-sub="verbos"','Verbos',`${CT.verbos.length} verbos em cinco tempos`)}
  ${linha('data-sub="caderno"','Meu caderno','Frases guardadas e “como eu diria isso?”')}</section>`;
}
let cfg={n:10,h:'todas',de:'mistas',modo:'aprender',nv:null};
function bancoItens(){
  const f=feitas(),E=D.eventos.filter(e=>e.tipo==='resp'),vistos=new Set(E.map(e=>e.d.item)),er=new Set(E.filter(e=>['errado','naosei','parcial'].includes(e.d.res)&&e.d.aval==='auto').map(e=>e.d.item));
  return Object.entries(CT.itens).filter(([id,c])=>c.x.t!=='aberta'&&c.h!=='fala'&&!c.ehT&&!c.x.guiadaSe&&(cfg.nv==='todos'||CT.nivel[c.aula]===cfg.nv)&&(cfg.h==='todas'||c.h===cfg.h)&&(cfg.de==='ineditas'?!vistos.has(id):cfg.de==='erradas'?er.has(id):cfg.de==='estudadas'?f.has(c.aula):true)&&!(modos().semSom&&c.h==='escuta')&&!(cfg.modo==='simulado'&&['par','ord'].includes(c.x.t))).map(([id])=>id);
}
function telaTreino(){
  const g=(n,t,o)=>`<p class="lb">${t}</p>${escolha(n,o,String(cfg[n]))}`,b=(cfg.nv=cfg.nv||meuNivel(),bancoItens()),n=Math.min(cfg.n,b.length);
  app.innerHTML=volta('Questões')+g('nv','Nível',[...NIVEIS().map(x=>[x.id,x.id]),['todos','Todos']])+g('h','Habilidade',[['todas','Todas'],['escuta','Escuta'],['gramatica','Gramática'],['vocabulario','Vocabulário'],['leitura','Leitura']])+g('n','Quantas',[5,10,15,20,30].map(x=>[String(x),String(x)]))+g('de','Quais',[['mistas','Misturadas'],['ineditas','Inéditas'],['erradas','As que errei'],['estudadas','Das aulas feitas']])+g('modo','Correção',[['aprender','Na hora'],['simulado','Só no fim']])+
  `<p class="${b.length<cfg.n?'dica':'sub'}">${b.length?b.length<cfg.n?`Há ${plural(b.length,'questão única','questões únicas')} com esses filtros. O treino terá ${b.length}.`:`${b.length} questões disponíveis com esses filtros.`:'Nenhuma questão com esses filtros. Tente outra combinação.'}</p>${n?`<button class="go" id="ir">Começar com ${plural(n,'questão','questões')}</button>`:''}`;
  $$('[data-c]').forEach(x=>x.addEventListener('click',()=>{cfg[x.dataset.c]=x.dataset.c==='n'?+x.dataset.v:x.dataset.v;telaTreino();}));
  if($('#ir'))$('#ir').onclick=()=>{const sim=cfg.modo==='simulado',l=Motor.embaralhar(b,novoId()).slice(0,n);comecar({chave:sim?'simulado':'treino',titulo:sim?'Simulado':'Treino de questões',ordem:l.map(i=>(sim?'s~':'t~')+i),sim,semSom:!!modos().semSom});};
}
function telaEscuta(id){
  if(!id){nvSel=nvSel||meuNivel();app.innerHTML=volta('Laboratório de escuta')+chipsNivel()+'<section class="tab">'+CT.ordem.filter(i=>CT.nivel[i]===nvSel).flatMap(i=>[['',CT.aulas[i].dial],['*',CT.aulas[i].dial2],['+',feitas().has(i)&&CT.aulas[i].tdial]].filter(x=>x[1]).map(([t,d])=>linha(`data-lab="${i}${t}"`,fr(CT.aulas[i].titulo)+(t?`, ${t==='*'?2:3}`:''),`${plural(d.falas.length,'frase','frases')}. ${esc(d.intro||'')}`))).join('')+'</section><p class="sub">As vozes são sintéticas, em francês da França.</p>';ligarNivel(()=>telaEscuta());return;}
  const A=CT.aulas[id.replace(/[+*]$/,'')],d=id.endsWith('+')?A.tdial:id.endsWith('*')?A.dial2:A.dial;let vel=1,imitar=false,i=0,txt=false;
  const des=()=>{app.innerHTML=volta(fr(A.titulo),d.intro?esc(d.intro):'')+`<div class="ouvir"><button id="tudo">${ic('player-play')}Tudo</button><button id="pa">${ic('player-pause')}Parar</button></div><div class="ouvir tri"><button id="an" aria-label="Frase anterior">${ic('player-skip-back')}</button><button id="es">${ic('repeat')}Frase ${i+1}</button><button id="pr" aria-label="Próxima frase">${ic('player-skip-forward')}</button></div>
    <p class="lb">Velocidade</p>${escolha('vel',[['0.7','0,7'],['0.85','0,85'],['1','Normal']],String(vel))}<div class="chips"><button class="chip" id="im" aria-pressed="${imitar}">pausa para imitar</button><button class="chip" id="tt" aria-pressed="${txt}">mostrar o francês</button></div><div class="erro" id="er" aria-live="polite"></div>
    <div class="falas">${d.falas.map((f,k)=>`<div class="lin ${k===i?'at':''}" data-f="${k}"><div><span class="sub">${k+1}. ${esc(f.q)}</span>${txt?`<br>${fr(f.f)}<details><summary>Tradução</summary>${esc(f.p)}</details>`:''}</div>${txt?`<button class="ib" data-nota="${k}" aria-label="Guardar no caderno">${ic('bookmark')}</button>`:''}</div>`).join('')}</div>`;
    const marca=k=>{i=k;$$('[data-f]').forEach(x=>x.classList.toggle('at',+x.dataset.f===k));if($('#es'))$('#es').innerHTML=ic('repeat')+'Frase '+(k+1);},uma=k=>{marca(k);ouvirUm(d.falas[k].a,vel);};
    $('#tudo').onclick=()=>ouvirFila(d.falas.map(f=>f.a),vel,{pausa:imitar?1:0,cada:marca});$('#pa').onclick=silenciar;$('#es').onclick=()=>uma(i);$('#an').onclick=()=>uma((i+d.falas.length-1)%d.falas.length);$('#pr').onclick=()=>uma((i+1)%d.falas.length);
    $('#im').onclick=()=>{imitar=!imitar;silenciar();des();};$('#tt').onclick=()=>{txt=!txt;silenciar();des();};$$('[data-c="vel"]').forEach(b=>b.addEventListener('click',()=>{vel=+b.dataset.v;silenciar();}));
    $$('[data-nota]').forEach(b=>b.onclick=()=>{const f=d.falas[+b.dataset.nota];guardarNota({fr:f.f,pt:f.p,a:f.a,fonte:A.titulo});b.innerHTML=ic('check');b.disabled=true;});};des();
}
const TEMPOS=['Presente','Passé composé','Imparfait','Futur','Conditionnel'];let vb={q:'',t:0,v:null};
function formas(v,t){
  const [inf,,aux,pp,pres,imp,fut]=v,P=['je','tu','il, elle, on','nous','vous','ils, elles'],vog=f=>/^[aeéèêiouh]/.test(f);
  const A={avoir:['ai','as','a','avons','avez','ont'],être:['suis','es','est','sommes','êtes','sont']}[aux];
  const F=t===0?pres:t===1?A.map((a,i)=>`${a} ${pp}${aux==='être'&&i>2?(i===4?'(s)':'s'):''}`):t===2?imp:t===3?fut:fut.map((f,i)=>fut[0].slice(0,-2)+['ais','ais','ait','ions','iez','aient'][i]);
  return F.map((f,i)=>[i===0&&vog(f)?"j'":P[i],f]);
}
function telaVerbos(){
  app.innerHTML=volta('Verbos')+`<label for="bv">Buscar verbo ou tradução</label><input id="bv" type="search" autocapitalize="off" autocorrect="off" value="${esc(vb.q)}"><div class="erro" id="er" aria-live="polite"></div><div id="rv"></div>`;
  const lista=()=>{const q=Motor.semAcento(vb.q.toLowerCase()),l=CT.verbos.filter(v=>!q||Motor.semAcento(v[0]+' '+v[1]).toLowerCase().includes(q)),v=l.find(x=>x[0]===vb.v)||(l.length===1?l[0]:null);
    $('#rv').innerHTML=v?`<h2>${fr(v[0])}</h2><p class="sub">${esc(v[1])}. Passado com ${esc(v[2])}. Exemplo: ${fr(v[7])}</p>${escolha('vt',TEMPOS.map((t,i)=>[String(i),t]),String(vb.t))}<section class="tab">${formas(v,vb.t).map(([p,f],i)=>`<div class="lin"><div>${fr(p,'leve')}${p.endsWith("'")?'':' '}${fr(f)}</div>${vb.t===0?somBt(`verbos/${Motor.semAcento(v[0])}-${i}`,f):''}</div>`).join('')}</section>${vb.t===1&&v[2]==='être'?'<p class="sub">Com être, o particípio concorda: elle est '+esc(v[3])+'e, elles sont '+esc(v[3])+'es.</p>':''}<button class="go2" id="tv">Ver outros verbos</button>`
      :l.length?`<section class="tab">${l.map(x=>linha(`data-vb="${x[0]}"`,fr(x[0]),esc(x[1]))).join('')}</section>`:`<p>Nenhum verbo com “${esc(vb.q)}”. Por enquanto há ${CT.verbos.length}.</p>`;
    $$('[data-vb]').forEach(b=>b.onclick=()=>{vb.v=b.dataset.vb;lista();});$$('[data-c="vt"]').forEach(b=>b.onclick=()=>{vb.t=+b.dataset.v;lista();});if($('#tv'))$('#tv').onclick=()=>{vb.v=null;vb.q='';telaVerbos();};};
  $('#bv').oninput=e=>{vb.q=e.target.value;vb.v=null;lista();};lista();
}
function telaCena(){
  const c=CT.cenas[0];let i=0;const falas=[],ok=[];
  const des=(aj='')=>{const t=c.turnos[i];
    if(!t){silenciar();const n=ok.filter(Boolean).length;app.innerHTML=volta('Conversa concluída')+`<p class="resumo">O app reconheceu o que era preciso em ${n} de ${c.turnos.length} turnos.</p><section class="tab">${falas.map((f,k)=>`<p><span class="sub">${esc(c.turnos[k].f)}</span><br>${fr(f)}${ok[k]?'':`<br><span class="sub">Um modelo: ${esc(c.turnos[k].m)}</span>`}</p>`).join('')}</section><button class="go2" id="rc">Refazer</button>`;$('#rc').onclick=()=>telaCena();if(n===c.turnos.length)D.evento('conquista',{t:'Fiz um pedido na padaria e resolvi quando o croissant acabou',cena:c.id}).catch(()=>{});return;}
    app.innerHTML=volta(esc(c.titulo),esc(c.objetivo))+`<div class="conversa">${falas.map((f,k)=>`<p class="ela" lang="fr">${esc(c.turnos[k].f)}</p><p class="eu" lang="fr">${esc(f)}</p>`).join('')}<div class="ela"><button class="lk" data-a="${c.id}/${t.a}">${ic('volume')} ${esc(c.voz)} falou</button><div id="ft"></div></div></div>
    <p><b>Sua vez:</b> ${esc(t.i)}</p><textarea id="tx" lang="fr" rows="3" autocorrect="off" spellcheck="false" aria-label="Sua resposta em francês"></textarea>${acentos}<div class="ajudas"><button class="lk" id="rp" lang="fr">Vous pouvez répéter ?</button><button class="lk" id="vt">Ver o que falou</button><button class="lk" id="vm">Ver um modelo</button></div><div id="ap">${aj}</div><div class="erro" id="er" aria-live="polite"></div><button class="go" id="re">Responder</button>`;
    ligarAcentos();ouvirUm(`${c.id}/${t.a}`);$('#rp').onclick=()=>ouvirUm(`${c.id}/${t.a}`,.75);$('#vt').onclick=()=>{$('#ft').innerHTML=`${fr(t.f)}<br><span class="sub">${esc(t.p)}</span>`;};$('#vm').onclick=()=>{$('#ap').innerHTML=`<p class="dica">${fr(t.m)}</p>`;};
    let tent=0;$('#re').onclick=()=>{const r=$('#tx').value.trim();if(!r)return avisar('Escreva uma resposta.');const q=Motor.verCriterios(t.crit,r),falta=q.filter(x=>!x.ok);
      if(falta.length&&!tent++){$('#ap').innerHTML=`<p class="dica">Não reconheci: ${falta.map(x=>esc(x.n.toLowerCase())).join(' e ')}. Ajuste a frase, ou toque em Responder para seguir assim.</p>`;return;}
      falas.push(r);ok.push(!falta.length);i++;des();scrollTo(0,document.body.scrollHeight);};};des();
}

/* ---------- caderno e diário ---------- */
function guardarNota(n){const ig=D.lista('nota:').find(x=>x.dados.fr&&Motor.limpar(x.dados.fr)===Motor.limpar(n.fr||'')&&(x.dados.pt||'')===(n.pt||''));if(ig)return;return D.doc('nota:'+novoId(),{fr:'',pt:'',obs:'',fonte:'',criado:agora(),...n}).catch(()=>{});}
let bc='';
function telaCaderno(id){
  if(id){const x=D.docs[id],n=x.dados;app.innerHTML=volta('Anotação')+`<form id="f"><label for="nf">Em francês</label><textarea id="nf" lang="fr" rows="2">${esc(n.fr)}</textarea><label for="np">Em português</label><textarea id="np" rows="2">${esc(n.pt)}</textarea><label for="no">Observação</label><textarea id="no" rows="3">${esc(n.obs)}</textarea>${n.fonte?`<p class="sub">Veio de: ${esc(n.fonte)}</p>`:''}${n.conflito?'<p class="dica">Esta é a versão de outro aparelho. Compare com a original e apague a que não quiser.</p>':''}<div class="erro" id="er"></div><button class="go">Salvar</button><button type="button" class="go2" id="ap">Apagar</button></form>`;
    $('#f').onsubmit=async e=>{e.preventDefault();const f=$('#nf').value.trim();await D.doc(id,{...n,fr:f,pt:$('#np').value.trim(),obs:$('#no').value.trim(),pend:!f});sub=['caderno'];mostrar();};
    let c=0;$('#ap').onclick=async()=>{if(!c++){$('#ap').textContent='Toque de novo para apagar';return;}await D.doc(id,{},true);sub=['caderno'];mostrar();};return;}
  app.innerHTML=volta('Meu caderno')+`<form id="f"><h2>Como eu diria isso?</h2><label for="np">O que você quis dizer, em português</label><input id="np" required maxlength="300"><label for="nf">Sua tentativa em francês, se quiser</label><input id="nf" lang="fr" maxlength="300" autocapitalize="off" autocorrect="off"><div id="ach"></div><button class="go2">Guardar</button></form><label for="bu">Buscar no caderno</label><input id="bu" type="search" value="${esc(bc)}"><div id="li"></div><div class="erro" id="er"></div>`;
  const nz=s=>Motor.semAcento(String(s||'').toLowerCase());
  const lista=()=>{const l=D.lista('nota:').filter(d=>nz([d.dados.fr,d.dados.pt,d.dados.obs].join(' ')).includes(nz(bc)));$('#li').innerHTML=l.length?`<section class="tab">${l.map(d=>`<div class="lin"><button class="cheio" data-sub="caderno" data-id="${esc(d.chave)}">${d.dados.fr?fr(d.dados.fr):'<span class="selo">sem francês ainda</span>'}<br><span class="sub">${esc(d.dados.pt||d.dados.obs)}</span></button>${d.dados.a?somBt(d.dados.a,d.dados.fr):''}</div>`).join('')}</section>`:`<p class="sub">${bc?'Nada encontrado.':'Nada guardado ainda. Use “Guardar no caderno” na correção de qualquer questão.'}</p>`;};
  $('#bu').oninput=e=>{bc=e.target.value;lista();};
  $('#np').oninput=e=>{const q=nz(e.target.value).split(/\W+/).filter(w=>w.length>3),m=q.length?[...Object.values(CT.aulas).flatMap(a=>[...(a.dial?a.dial.falas:[]),...(a.dial2?a.dial2.falas:[]),...a.blocos.filter(b=>b.tipo==='fala').flatMap(b=>b.itens)]),...Object.values(CT.vocab)].map(f=>[q.filter(w=>nz(f.p).includes(w)).length,f]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0,2):[];$('#ach').innerHTML=m.length?`<div class="dica"><p class="sub">Parecidas nas aulas</p>${m.map(([,f])=>`<p>${fr(f.f)}<br><span class="sub">${esc(f.p)}</span></p>`).join('')}</div>`:'';};
  $('#f').onsubmit=async e=>{e.preventDefault();const f=$('#nf').value.trim();await guardarNota({pt:$('#np').value.trim(),fr:f,pend:!f,fonte:'Como eu diria isso?'});telaCaderno();};lista();
}
const TEMAS=['Diga onde você está e o que está fazendo.','Conte o que você come de manhã.','Diga três coisas que você faz toda semana.','Conte o que você fez ontem.','Descreva alguém da sua família.','Diga aonde você quer ir e por quê.'];
function telaDiario(id){
  if(!id){app.innerHTML=volta('Meu dia em francês')+`<p>${esc(TEMAS[Math.floor(agora()/864e5)%TEMAS.length])}</p><button class="go" id="nv">Escrever</button><section class="tab">${D.lista('diario:').map(d=>linha(`data-sub="diario" data-id="${esc(d.chave)}"`,`${dm(d.dados.dia)}${d.dados.conflito?' (outra versão)':''}`,esc(d.dados.txt.slice(0,80))||'Vazio')).join('')||'<p class="sub">Nenhum texto ainda.</p>'}</section>`;
    $('#nv').onclick=async()=>{const k='diario:'+novoId();await D.doc(k,{txt:'',dia:D.hoje(),tema:TEMAS[Math.floor(agora()/864e5)%TEMAS.length],criado:agora()});sub=['diario',k];mostrar();};return;}
  const d=D.docs[id].dados;app.innerHTML=volta('Texto de '+dm(d.dia),esc(d.tema))+`<textarea id="tx" lang="fr" rows="9" spellcheck="false" autocorrect="off" aria-label="Seu texto em francês">${esc(d.txt)}</textarea>${acentos}<p class="sub" id="st" aria-live="polite">Salva sozinho</p><button class="go2" id="cp">Copiar para corrigir no chat</button><button class="lk" id="ax">Apagar texto</button><div class="erro" id="er"></div>`;
  ligarAcentos();let z;$('#tx').oninput=()=>{clearTimeout(z);$('#st').textContent='Salvando...';z=setTimeout(()=>D.doc(id,{...D.docs[id].dados,txt:$('#tx')?$('#tx').value:d.txt}).then(()=>{if($('#st'))$('#st').textContent='Salvo';}).catch(()=>{if($('#st'))$('#st').textContent='Não foi possível salvar';}),500);};
  $('#cp').onclick=async()=>{const t='Corrija meu texto em francês:\n\n'+$('#tx').value;try{await navigator.clipboard.writeText(t);$('#cp').textContent='Copiado';}catch(e){$('#tx').select();avisar('Copie o texto selecionado.');}};
  let c=0;$('#ax').onclick=async()=>{if(!c++){$('#ax').textContent='Toque de novo para apagar';return;}clearTimeout(z);await D.doc(id,{},true);sub=['diario'];mostrar();};
}

/* ---------- revisar ---------- */
const nomeCarta=c=>{if(c.k.startsWith('fig/')){const w=FIG.por[c.k];return w?[w.f,w.p,w.a]:null;}if(c.tipo==='vocab'){const w=CT.vocab[c.item];return w?[w.f,w.p,w.a]:null;}const q=CT.itens[c.ultimo||c.item];return q?[respostaCheia(q.x)||q.x.m||q.x.q,q.x.q,q.x.a]:null;};
function telaRevisar(){
  const C=Motor.cartas(D.eventos),h=D.hoje(),f=Motor.fila(C,h),T=Object.values(C),cota=Motor.cotaRevisao(f.length,D.perfil.min),pr=T.filter(c=>!c.suspensa&&c.vence>h).sort((a,b)=>a.vence<b.vence?-1:1),er=T.filter(c=>c.erros>0&&!c.resolvida).sort((a,b)=>b.erros-a.erros),rs=T.filter(c=>c.resolvida);
  const it=(c,d)=>{const n=nomeCarta(c);return n?`<div class="lin"><button class="cheio" data-carta="${esc(c.k)}">${fr(n[0])}<br><span class="sub">${esc(n[1])}<br>${d}</span></button>${n[2]?somBt(n[2],n[0]):''}</div>`:'';};
  app.innerHTML=cab('Revisar')+`<section class="foco">${f.length?`<h2>${plural(f.length,'item','itens')} para hoje</h2><p class="sub">${f.some(c=>c.vence<h)?plural(f.filter(c=>c.vence<h).length,'atrasado','atrasados')+'. ':''}Cerca de ${Math.max(1,Math.round(cota*25/60))} min para ${cota===f.length?'todos':'os '+cota+' mais importantes'}.</p><button class="go" id="rv">Revisar agora</button>`:`<h2>Nada para hoje</h2><p class="sub">${pr.length?`A próxima revisão vence em ${dm(pr[0].vence)}.`:'Termine uma aula, e as palavras dela entram aqui no dia seguinte.'}</p>`}</section><div id="ap"></div><div class="erro" id="er"></div>
  ${er.length?`<section class="tab"><h3>Caderno de erros</h3>${er.slice(0,30).map(c=>it(c,`${HN[c.h]||''}, ${plural(c.erros,'erro','erros')}, volta ${c.vence<=h?'hoje':dm(c.vence)}`)).join('')}</section>`:''}
  ${pr.length?`<section class="tab"><h3>Próximos</h3>${pr.slice(0,20).map(c=>it(c,`Em ${dm(c.vence)}`)).join('')}${pr.length>20?`<p class="sub">E mais ${pr.length-20}.</p>`:''}</section>`:''}
  ${rs.length?`<details class="tab"><summary>Resolvidos (${rs.length})</summary>${rs.map(c=>it(c,`Volta em ${dm(c.vence)}`)).join('')}</details>`:''}
  <p class="sub">Acertou sozinho, volta em 3, 7, 14, 30, 60 e 120 dias. Errou ou usou ajuda, volta no dia seguinte.</p>`;
  if($('#rv'))$('#rv').onclick=()=>{const o=passosRevisao(f.slice(0,cota).map(c=>c.k),C,modos());if(!o.length){$('#ap').innerHTML='<p class="dica">Os itens de hoje pedem áudio. Desligue “estou sem som” na tela Hoje para revisar.</p>';return;}comecar({chave:'revisao',titulo:'Revisão do dia',ordem:o,...modos()});};
  $$('[data-carta]').forEach(b=>b.onclick=()=>{const c=C[b.dataset.carta],s=c.suspensa;$('#ap').innerHTML=`<div class="dica"><p><b>${esc(nomeCarta(c)[0])}</b></p><p class="sub">${c.hist.length?c.hist.slice(-6).map(([d,r])=>`${dm(d)}: ${{certo:'acertou',errado:'errou',naosei:'não sabia',parcial:'quase'}[r]}`).join('. '):'Ainda não revisado'}.</p><div class="ajudas"><button class="lk" id="ad">Adiar 3 dias</button><button class="lk" id="su">${s?'Reativar':'Suspender'}</button></div></div>`;scrollTo(0,0);
    $('#ad').onclick=async()=>{await D.evento('adia',{k:c.k,ate:Motor.maisDias(h,3)});mostrar();};$('#su').onclick=async()=>{await D.evento('adia',{k:c.k,suspensa:!s});mostrar();};});
}

/* ---------- evolução ---------- */
function telaEvolucao(){
  const h=D.hoje(),de=periodo?Motor.maisDias(h,-periodo+1):'0000',E=D.eventos.filter(e=>e.dia>=de),ant=periodo?D.eventos.filter(e=>e.dia<de&&e.dia>=Motor.maisDias(de,-periodo)):[];
  const I=Motor.independente(E),I0=Motor.independente(ant),L=Motor.primeiraEscuta(E),R=Motor.retencao(E),H=Motor.porHabilidade(E),dias=D.diasEstudados().filter(d=>d>=de),seg=dias.reduce((s,d)=>s+D.segundos(d),0),fa=D.eventos.filter(e=>e.tipo==='resp'&&e.dia>=de&&e.d.aval==='transcricao'&&e.d.t>1),fn=fa.reduce((s,e)=>s+e.d.n,0),fd=fa.reduce((s,e)=>s+e.d.t,0),au=E.filter(e=>e.tipo==='resp'&&e.d.aval==='autoav'&&e.d.h==='escrita'&&e.d.res!=='pulado');
  const bar=(n,t,k)=>`<button class="hab" ${t.d?`data-sub="exemplos" data-id="${k}"`:'disabled'}><span>${n}</span><span class="b"><b style="width:${(t.v||0)*100}%"></b></span><span>${t.d?`${t.n} de ${t.d}`:'sem dados'}</span></button>`;
  const cons=D.eventos.filter(e=>e.tipo==='conquista'),aul=Motor.ordenar(D.eventos).filter(e=>e.tipo==='aula').reverse();
  const sem=E.length?resumoSemana():null,g=[...Array(14)].map((_,i)=>Motor.maisDias(h,i-13)),mx=Math.max(D.perfil.min*1.3,...g.map(d=>D.segundos(d)/60));
  app.innerHTML=cab('Evolução')+escolha('per',[['7','7 dias'],['30','30 dias'],['90','90 dias'],['0','Tudo']],String(periodo))+
  (!E.length&&!seg?'<section class="foco"><h2>Ainda não há o que medir</h2><p class="sub">Faça a primeira aula. Tudo aqui sai das suas respostas.</p><button class="go" data-aba="hoje">Ir para hoje</button></section>':`
  ${sem?`<section class="foco"><h2>Sua semana</h2>${sem.map(t=>`<p>${t}</p>`).join('')}</section>`:''}
  <section class="tab"><h3>Acerto de primeira, sem ajuda</h3><p class="grande">${pct(I)}${I.d?` <span class="sub">${I.n} de ${I.d}</span>`:''}</p>${I.d>=10&&I0.d>=10?`<p class="sub">No período anterior: ${pct(I0)}. Diferença de ${Math.round((I.v-I0.v)*100)} pontos percentuais.</p>`:''}${['escuta','leitura','gramatica','vocabulario'].map(k=>bar(HN[k],H[k]||{n:0,d:0,v:null},k)).join('')}<p class="sub">Toque numa barra para ver suas respostas.</p></section>
  <section class="tab"><h3>Escuta</h3><p>Na primeira vez que ouviu: <b>${L.primeira.d?`${L.primeira.n} de ${L.primeira.d}`:'sem dados'}</b><br>Somando as que ouviu de novo: <b>${L.total.d?`${L.total.n} de ${L.total.d}`:'sem dados'}</b></p></section>
  <section class="tab"><h3>Memória</h3><p>Questões revistas em outro dia: <b>${R.auto.d?`${R.auto.n} de ${R.auto.d}`:'sem dados'}</b><br>Palavras que você disse ter lembrado: <b>${R.autoav.d?`${R.autoav.n} de ${R.autoav.d}`:'sem dados'}</b></p></section>
  <section class="tab"><h3>Fala e escrita</h3><p>${fd?`O reconhecedor entendeu ${fn} de ${fd} palavras.`:'Fala ainda não avaliada.'}<br>${au.length?`Você avaliou ${au.length} textos seus, ${au.filter(e=>e.d.res==='certo'&&!e.d.ajuda).length} como feitos sozinho.`:'Nenhum texto seu ainda.'}</p></section>
  <section class="tab"><h3>Tempo</h3><p>${dur(seg)} em ${plural(dias.length,'dia','dias')}</p><div class="graf" role="img" aria-label="Minutos nos últimos 14 dias. Hoje: ${Math.round(D.segundos(h)/60)}. Meta: ${D.perfil.min}.">${g.map(d=>`<div style="height:${D.segundos(d)/60/mx*100}%"></div>`).join('')}<div class="alvo" style="bottom:${D.perfil.min/mx*100}%"></div></div><div class="eixo"><span>${dm(g[0])}</span><span>tracejado: sua meta</span><span>hoje</span></div></section>
  ${cons.length?`<section class="tab"><h3>Conseguiu fazer</h3>${cons.map(e=>`<p>${esc(e.d.t)}. <span class="sub">${dm(e.dia)}</span></p>`).join('')}</section>`:''}
  ${aul.length?`<section class="tab"><h3>Aulas feitas</h3>${aul.slice(0,20).map(e=>`<p>${fr((CT.aulas[e.d.aula]||{titulo:e.d.aula}).titulo)} <span class="sub">${dm(e.dia)}, ${e.d.certos} de ${e.d.total}, ${dur(e.d.seg)}</span></p>`).join('')}</section>`:''}`)+'<p class="sub">Estes números descrevem seu treino aqui. Não são certificado de nível.</p>';
  $$('[data-c="per"]').forEach(b=>b.addEventListener('click',()=>{periodo=+b.dataset.v;mostrar();}));
}
const itemDe=i=>CT.itens[i]||(String(i).startsWith('fig/')?resolverFig(i,{}):null);
/* Só afirma o que as respostas dos últimos 7 dias sustentam. */
function resumoSemana(){
  const de=Motor.maisDias(D.hoje(),-6),V=Motor.validas(D.eventos).filter(e=>e.dia>=de),o=[];if(!V.length)return null;
  const err={},ok=[];for(const e of V){if(e.d.res==='certo'&&!e.d.ajuda)ok.push(e);else (err[e.d.k]=err[e.d.k]||[]).push(e);}
  const virou=Object.keys(err).map(k=>[err[k][0],ok.find(e=>e.d.k===k&&e.dia>err[k][0].dia)]).find(x=>x[1]);
  if(virou)o.push(`Em ${dm(virou[0].dia)} você respondeu “${esc(virou[0].d.resp||'não sei')}”. Em ${dm(virou[1].dia)}, acertou o mesmo ponto sozinho.`);
  else{const u=ok.filter(e=>e.d.h==='escuta').pop()||ok.pop();if(u&&itemDe(u.d.item))o.push(`Você acertou sozinho: ${esc(itemDe(u.d.item).x.q)} ${esc(u.d.resp||'')}`);}
  const pior=Object.values(err).sort((a,b)=>b.length-a.length)[0];if(pior&&itemDe(pior[0].d.item)){const x=itemDe(pior[0].d.item).x;o.push(`Vale treinar: ${esc(x.ex)}`);}
  return o;
}
function telaExemplos(h){
  const l=Motor.validas(D.eventos).filter(e=>e.d.h===h).reverse().slice(0,40);
  app.innerHTML=volta(HN[h])+`<button class="go" id="tr">Treinar ${HN[h].toLowerCase()}</button><section class="tab">${l.map(e=>{const q=itemDe(e.d.item);return q?`<div class="lin"><div><span class="sub">${dm(e.dia)}, ${{certo:e.d.ajuda?'certo com ajuda':'certo',errado:'errou',naosei:'não sabia',parcial:'quase'}[e.d.res]}</span><br>${esc(q.x.q)}<br>Você: ${esc(e.d.resp||'não sei')}${e.d.res==='certo'?'':`<br>${fr(e.d.certo)}<br><span class="sub">${esc(q.x.ex)}</span>`}</div></div>`:'';}).join('')}</section>`;
  $('#tr').onclick=()=>{cfg={...cfg,h,de:'mistas'};sub=['treino'];mostrar();};
}

/* ---------- ajustes ---------- */
const baixar=(nome,txt,tipo)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:tipo}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);};
function telaAjustes(){
  const P=D.perfil,arq=D.hoje();
  app.innerHTML=volta('Ajustes')+`<form id="f"><label for="no">Nome</label><input id="no" value="${esc(P.nome)}" maxlength="40" required><p class="lb">Minutos por dia</p>${escolha('min',[5,10,15,20,30,45,60].map(m=>[String(m),String(m)]),String(P.min))}<p class="lb">Dias</p>${escolha('dias',DIAS.map((d,i)=>[String(i),d]),P.dias.map(String),true)}<p class="lb">Objetivos</p>${escolha('obj',OBJ.map(o=>[o,o]),P.obj,true)}<p class="lb">Ponto de partida</p>${escolha('de',PARTIDA,P.inicio)}<button type="button" class="lk" data-sub="teste">Fazer o teste de nível</button><label for="fu">Fuso horário</label><select id="fu">${[...new Set([P.fuso,'America/Sao_Paulo','Europe/Paris','Europe/Lisbon','America/Montreal','America/New_York'])].map(z=>`<option ${z===P.fuso?'selected':''}>${z}</option>`).join('')}</select><button class="go">Salvar ajustes</button></form><div class="erro" id="er" aria-live="polite"></div>
  <section class="tab"><h3>Sincronização</h3><p><span data-estado></span><br><span class="sub">${D.ultima?'Última confirmação: '+new Date(D.ultima).toLocaleString('pt-BR',{timeZone:D.fuso()}):'Ainda não confirmou nada na nuvem'}. ${D.fila?plural(D.fila,'item pendente','itens pendentes'):'Nada pendente'}.</span></p><button class="go2" id="si">${D.semSessao?'Entrar de novo':'Sincronizar agora'}</button></section>
  <section class="tab"><h3>Estudar sem internet</h3><p class="sub" id="of">As lições já ficam no aparelho. Baixe também os áudios e as imagens.</p>${escolha('off',NIVEIS().map(n=>[n.id,n.id]),meuNivel())}<button class="go2" id="ba">Baixar este nível</button><button class="lk" id="rb">Remover downloads</button></section>
  <section class="tab"><h3>Lembrete</h3><p class="sub">Cria um evento que se repete no seu calendário, nos dias escolhidos.</p><label for="ho">Horário</label><input id="ho" type="time" value="08:00"><button class="go2" id="ics">Criar lembrete</button></section>
  <section class="tab"><h3>Cópia de segurança</h3><p class="sub">Histórico, caderno e diário. Gravações de voz não são guardadas.</p><button class="go2" id="ex">Exportar tudo</button><button class="go2" id="cv">Exportar caderno em planilha</button><button class="go2" id="im">Restaurar uma cópia</button><input id="fi" type="file" accept=".json,application/json" hidden><div id="pv"></div></section>
  <section class="tab"><h3>Conta</h3><button class="go2" id="sa">Sair deste aparelho</button><button class="lk no" id="ze">Excluir meu histórico</button><div id="zx"></div></section><p class="sub">${esc(CONFIG.nome)}, versão ${CONFIG.versao}</p>`;
  $('#f').onsubmit=async e=>{e.preventDefault();const dias=lerEsc('dias').map(Number);if(!dias.length)return avisar('Escolha pelo menos um dia.');await D.doc('perfil',{...P,nome:$('#no').value.trim(),min:+lerEsc('min')[0],dias,obj:lerEsc('obj'),inicio:lerEsc('de')[0],fuso:$('#fu').value});sub=null;aba='hoje';mostrar();scrollTo(0,0);};
  $('#si').onclick=async()=>{if(D.semSessao)return telaReentrar();await D.sincronizar();telaAjustes();estadoTxt();};
  $('#ba').onclick=async()=>{const b=$('#ba'),nv=lerEsc('off')[0],u=[...new Set(JSON.stringify(Object.values(CT.aulas).filter(a=>CT.nivel[a.id]===nv).map(a=>[a.blocos,a.transferencia])).match(/"[0-9a-f]{2}\/[0-9a-f]{10}"/g).map(x=>`som/${x.slice(1,-1)}.mp3`).concat(FIG.lista.filter(w=>w.nivel===nv).flatMap(w=>[`som/${w.a}.mp3`,`img/${w.img}.webp`])))];b.disabled=true;let n=0,f=0;
    for(let i=0;i<u.length;i+=8){await Promise.all(u.slice(i,i+8).map(a=>fetch(a).then(r=>{r.ok?n++:f++;}).catch(()=>{f++;})));if(!$('#of'))return;$('#of').textContent=`${n} de ${u.length} arquivos`;}
    b.disabled=false;$('#of').textContent=f?`${n} arquivos baixados. ${f} falharam, tente de novo com internet melhor.`:`Pronto: ${n} arquivos no aparelho.`;};
  $('#rb').onclick=async()=>{if(window.caches)await caches.delete('ademain-midia-1');$('#of').textContent='Downloads removidos. Seu histórico não foi tocado.';};
  $('#ics').onclick=()=>{const [hh,mm]=$('#ho').value.split(':'),dd=['SU','MO','TU','WE','TH','FR','SA'],d0=arq.replace(/-/g,'');baixar('lembrete-frances.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//A demain//PT','BEGIN:VEVENT','UID:'+novoId(),'DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),`DTSTART;TZID=${D.fuso()}:${d0}T${hh}${mm}00`,'DURATION:PT'+P.min+'M',`RRULE:FREQ=WEEKLY;BYDAY=${P.dias.map(x=>dd[x]).join(',')}`,'SUMMARY:Francês','URL:'+location.href.split('#')[0],'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Francês','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'),'text/calendar');};
  $('#ex').onclick=()=>baixar(`a-demain-${arq}.json`,JSON.stringify(D.exportar()),'application/json');
  $('#cv').onclick=()=>{const q=s=>`"${String(s||'').replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')}"`;baixar(`caderno-${arq}.csv`,'\ufeff'+[['francês','português','observação','fonte'],...Object.values(Motor.cartas(D.eventos)).filter(c=>c.tipo==='vocab'&&CT.vocab[c.item]).map(c=>{const w=CT.vocab[c.item];return[w.f,w.p,w.o,CT.aulas[w.aula]?.titulo||w.aula];}),...D.lista('nota:').map(d=>[d.dados.fr,d.dados.pt,d.dados.obs,d.dados.fonte])].map(l=>l.map(q).join(';')).join('\r\n'),'text/csv');};
  $('#im').onclick=()=>$('#fi').click();$('#fi').onchange=async e=>{const a=e.target.files[0];if(!a)return;try{const r=D.conferirCopia(JSON.parse(await a.text()));$('#pv').innerHTML=r.eventos.length+r.docs.length?`<p class="dica">A cópia tem ${plural(r.eventos.length,'registro novo','registros novos')} e ${plural(r.docs.length,'anotação ou ajuste novo','anotações ou ajustes novos')}. O que você já tem não muda.</p><button class="go" id="ok">Restaurar</button>`:'<p class="dica">Tudo o que está nesta cópia já está no app.</p>';if($('#ok'))$('#ok').onclick=async()=>{await D.restaurar(r);$('#pv').innerHTML='<p class="dica">Restaurado.</p>';};}catch(x){$('#pv').innerHTML=`<p class="erro">${esc(x instanceof SyntaxError?'Este arquivo não é uma cópia do app.':x.message)}</p>`;}e.target.value='';};
  $('#sa').onclick=async()=>{await D.sincronizar();if(D.fila){$('#zx').innerHTML=`<div class="dica"><p>${plural(D.fila,'item ainda não foi','itens ainda não foram')} para a nuvem. Se sair agora, eles se perdem. Exporte uma cópia ou tente com internet.</p><button class="lk no" id="fs">Sair e perder esses itens</button></div>`;$('#fs').onclick=sairJa;return;}sairJa();};
  const sairJa=async()=>{await D.sair();sub=null;aba='hoje';mostrar();scrollTo(0,0);};
  $('#ze').onclick=()=>{$('#zx').innerHTML='<div class="dica"><p>Isso apaga da nuvem e deste aparelho todas as respostas, revisões, notas e textos. Não tem volta. Exporte uma cópia antes.</p><label for="cf">Digite EXCLUIR para confirmar</label><input id="cf" autocapitalize="characters" autocomplete="off"><button class="go2 no" id="zz">Excluir tudo</button></div>';$('#zz').onclick=async()=>{if($('#cf').value.trim()!=='EXCLUIR')return;try{await D.apagarTudo();sub=null;aba='hoje';mostrar();}catch(e){avisar('Não deu para excluir. Confira a internet.');}};};
}
function telaReentrar(){app.innerHTML=volta('Entrar de novo','Seu acesso venceu. O que está neste aparelho continua guardado.')+`<form id="f"><label for="em">E-mail</label><input id="em" type="email" autocomplete="username" required><label for="se">Senha</label><input id="se" type="password" autocomplete="current-password" required><div class="erro" id="er" aria-live="polite"></div><button class="go">Entrar</button></form>`;
  $('#f').onsubmit=async e=>{e.preventDefault();const {data,error}=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#se').value});if(error)return avisar('Não deu para entrar. Confira os dados e a internet.');if(data.user.id!==D.uid)return avisar('Esta é outra conta.');await D.sincronizar();sub=null;aba='hoje';mostrar();};}

/* ---------- eventos gerais ---------- */
document.addEventListener('click',async e=>{
  toque=Date.now();const b=e.target.closest('button');if(!b||!b.isConnected)return;const d=b.dataset;
  if('c' in d){if('m' in d)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');else $$(`[data-c="${d.c}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));return;}
  if('a' in d)return void ouvirUm(d.a,+(d.v||1));
  if('dial' in d){const v=+d.dial,s=S;if(await tocarDialogo(v)&&S===s)contarPlay(v);return;}
  if('seg' in d)return seguir();if('cont' in d)return passo();
  if('sair' in d){await salvarAnd();sub=null;aba='hoje';mostrar();scrollTo(0,0);return;}
  if('caderno' in d){await salvarAnd();aba='praticar';sub=['caderno'];mostrar();scrollTo(0,0);return;}
  if('plano' in d)return comecarPlano(+d.plano);if('curto' in d)return comecarPlano(5,true);
  if('aula' in d)return abrirAula(d.aula,modos());
  if('modo' in d){await D.doc('perfil',{...D.perfil,modos:{...modos(),[d.modo]:!modos()[d.modo]}});return mostrar();}
  if('lab' in d){aba='praticar';sub=['escuta',d.lab];mostrar();scrollTo(0,0);return;}
  if('aba' in d){aba=d.aba;sub=null;mostrar();scrollTo(0,0);return;}
  if('sub' in d){sub=[d.sub,...(d.id?[d.id]:[])];mostrar();scrollTo(0,0);return;}
  if('volta' in d){sub=sub&&sub.length>1&&['caderno','diario','escuta','palavras'].includes(sub[0])?[sub[0]]:null;mostrar();scrollTo(0,0);}
});
document.addEventListener('keydown',()=>{toque=Date.now();});
const estudando=()=>S||(sub&&['escuta','cena','diario','verbos','teste','palavras'].includes(sub[0]));let cont15=0;
setInterval(()=>{if(!D.db||document.hidden||!estudando()||(Date.now()-toque>90000&&som.paused&&!(grav&&grav.state==='recording')))return;if(S)S.seg++;if(++cont15>=15){cont15=0;D.somar(15).catch(()=>{});}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(S)salvarAnd();if(!(grav&&grav.state==='recording'))silenciar();}else D.sincronizar();});
addEventListener('online',()=>D.sincronizar());

/* ---------- atualização ---------- */
async function ligarSW(){
  if(!('serviceWorker' in navigator))return;
  try{const r=await navigator.serviceWorker.register('sw.js',{scope:'./'});
    const oferecer=()=>{if(!r.waiting||!navigator.serviceWorker.controller)return;const b=document.getElementById('nova');b.hidden=false;b.querySelector('button').onclick=async()=>{if(S)await salvarAnd();r.waiting.postMessage('atualizar');};};
    oferecer();r.addEventListener('updatefound',()=>{const n=r.installing;n.addEventListener('statechange',()=>{if(n.state==='installed')oferecer();});});
    let tinha=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tinha)location.reload();tinha=true;});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{});});
  }catch(e){}
}
(async()=>{
  document.title=CONFIG.nome;ligarSW();
  try{await carregarConteudo();}catch(e){app.innerHTML='<p class="vazio">Não deu para carregar as aulas. Confira a internet e abra de novo.</p>';return;}
  D.aoMudar=()=>{estadoTxt();};
  let ok=false;try{ok=await D.iniciar();}catch(e){app.innerHTML='<p class="vazio">Este navegador não deixou abrir o armazenamento. Saia da navegação privada e tente de novo.</p>';return;}
  /* Aparelho novo: espera a nuvem antes de decidir que não há perfil. */
  if(ok&&!D.perfil){app.innerHTML='<p class="vazio">Buscando seu histórico...</p>';await D.sincronizar();if(!D.perfil&&!D.ultima){app.innerHTML='<p class="vazio">Não deu para buscar seu histórico. Confira a internet e abra de novo.</p>';return;}}
  mostrar();if(ok){const n=D.eventos.length,p=D.perfil&&D.docs.perfil.base;await D.sincronizar();if(!S&&!sub&&(D.eventos.length!==n||(D.docs.perfil&&D.docs.perfil.base!==p)))mostrar();}
})();
