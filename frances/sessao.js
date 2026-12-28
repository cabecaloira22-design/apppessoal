'use strict';
const app=document.getElementById('app'),nav=document.getElementById('nav');
const esc=s=>String(s??'').replace(/ ([?!:;])/g,'\u00a0$1').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>app.querySelector(s),$$=s=>[...app.querySelectorAll(s)];
const ic=n=>`<i class="ti ti-${n}" aria-hidden="true"></i>`;
const plural=(n,s,p)=>`${n} ${n===1?s:p}`;
const fr=(t,c='')=>`<span lang="fr" class="fr ${c}">${esc(t)}</span>`;
let S=null,toque=Date.now();

/* ---------- conteúdo ---------- */
const CT={curso:null,aulas:{},ordem:[],itens:{},porK:{},vocab:{},verbos:[],cenas:[],nivel:{}};
async function carregarConteudo(){
  const j=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json();});
  let figs;[CT.curso,CT.verbos,CT.cenas,figs]=await Promise.all([j('curso.json'),j('verbos.json'),j('cenas.json'),j('palavras.json')]);
  CT.ordem=CT.curso.niveis.flatMap(n=>n.blocos.flatMap(b=>b.aulas));
  CT.curso.niveis.forEach(n=>n.blocos.forEach(b=>b.aulas.forEach(a=>{CT.nivel[a]=n.id;})));
  for(const pac of await Promise.all(CT.curso.niveis.map(n=>j(`pacotes/${n.id}.json`))))for(const a of pac){
    CT.aulas[a.id]=a;
    const reg=(x,h,dial,ehT)=>{CT.itens[x.id]={x,h,aula:a.id,dial,ehT};const k=x.k||x.id;(CT.porK[k]=CT.porK[k]||[]).push(x.id);};
    const dial=(b,ch)=>({chave:a.id+ch,nome:b.nome,intro:b.intro,ler:!!b.ler,falas:b.falas});
    a.blocos.forEach(b=>{let d=null;if(b.falas){d=dial(b,b.n===2?'/2':'');a[b.n===2?'dial2':'dial']=d;}
      (b.itens||[]).forEach(x=>reg(x,b.tipo==='fala'?'fala':b.tipo==='producao'?'escrita':b.ler?'leitura':b.tipo==='listening'||x.t==='dit'||x.t==='esc'?'escuta':x.t==='par'?'vocabulario':/leitura$/.test(x.k||'')?'leitura':'gramatica',d));
      (b.vocab||[]).forEach(w=>{CT.vocab[w.id]={...w,aula:a.id};});});
    if(a.transferencia){const d=dial(a.transferencia,'/t');a.tdial=d;a.transferencia.itens.forEach(x=>reg(x,x.t==='aberta'?'escrita':'escuta',d,true));}
  }
  carregarFig(figs);
}

/* ---------- áudio ---------- */
const som=new Audio();som.preload='auto';let parar=null;
function tocar(a,vel=1){som.pause();som.src=`${/^(verbos|padaria)\//.test(a)?'audio':'som'}/${a}.mp3`;som.load();som.preservesPitch=som.webkitPreservesPitch=true;som.defaultPlaybackRate=som.playbackRate=vel;return som.play();}
function silenciar(){if(parar){const f=parar;parar=null;f();}som.pause();}
const avisar=t=>{const e=$('#er');if(e)e.textContent=t;};
const falhou=e=>{if(e&&e.name==='AbortError')return;if(S&&S.p&&S.p.dial)S.semAudio=true;avisar('O áudio não tocou. Confira a internet e toque de novo.');const b=$('#ler');if(b)b.hidden=false;};
function ouvirUm(a,vel){silenciar();return tocar(a,vel).then(()=>true).catch(e=>{falhou(e);return false;});}
async function ouvirFila(lista,vel=1,{pausa=0,cada}={}){
  silenciar();let vivo=true,solta=()=>{},tocou=false;const meu=()=>{vivo=false;som.pause();solta();};parar=meu;
  for(let i=0;i<lista.length&&vivo;i++){if(cada)cada(i);
    const ok=await new Promise(r=>{solta=()=>r(tocou);som.onended=()=>r(true);som.onerror=()=>r(false);tocar(lista[i],vel).then(()=>{tocou=true;}).catch(e=>{falhou(e);r(false);});});
    if(!ok)break;if(vivo)await new Promise(r=>setTimeout(r,pausa?som.duration*1000/vel*pausa+400:320));}
  if(parar===meu)parar=null;return tocou;
}
const ouvirBts=a=>`<div class="ouvir"><button data-a="${a}">${ic('volume')}Ouvir</button><button data-a="${a}" data-v="0.7">${ic('volume')}Devagar</button></div>`;
const somBt=(a,n)=>`<button class="ib" data-a="${a}" aria-label="Ouvir ${esc(n)}">${ic('volume')}</button>`;

/* ---------- montagem da sessão ---------- */
/* Prefixos: r~ refazer, v~ revisão, t~ treino, s~ simulado. Sem prefixo, é aula. */
function resolver(id){
  const m=/^([rvts])~(.+)$/.exec(id),modo=m?{r:'refaz',v:'rev',t:'treino',s:'sim'}[m[1]]:'aula',b=m?m[2]:id,p={id,modo};
  if(b.startsWith('fig/'))return resolverFig(b,p);
  const h=b.indexOf('#');
  if(h>=0){const a=b.slice(0,h),q=b.slice(h+1);
    if(q==='carta'||q==='pal')return{...p,v:q==='carta'?'carta':'palavra',w:CT.vocab[a],aula:CT.vocab[a].aula,nome:q==='carta'?'Revisão':'Palavras'};
    const A=CT.aulas[a];if(q==='licao')return{...p,v:'licao',aula:a,bl:A.blocos.find(x=>x.tipo==='licao'),nome:'Descoberta'};
    const d=q==='tdial'?A.tdial:q.endsWith('2')?A.dial2:A.dial;return{...p,v:q.startsWith('txt')?'texto':'dialogo',aula:a,dial:d,nome:d.nome};}
  const c=CT.itens[b];if(!c)return null;
  const nomes={escuta:'Escuta',gramatica:'Prática',vocabulario:'Vocabulário',escrita:'Sua vez',fala:'Fala',leitura:'Leitura'};
  return{...p,v:c.x.t==='aberta'?'aberta':c.h==='fala'?'fala':'item',x:c.x,h:c.h,aula:c.aula,dial:c.dial,nome:modo==='refaz'?'De novo, com o que você viu':modo==='rev'?'Revisão':nomes[c.h]};
}
function passosAula(id,{semSom}={}){
  const o=[];for(const b of CT.aulas[id].blocos){
    const its=(b.itens||[]).filter(x=>!(semSom&&['dit','esc'].includes(x.t))).map(x=>x.id);
    if(b.tipo==='listening'){const n=b.n===2?'2':'';semSom||b.ler?o.push(id+'#txt'+n,...its):o.push(id+'#dial'+n,...its,id+'#txt'+n);}
    else if(b.tipo==='licao')o.push(id+'#licao',...b.vocab.map(w=>w.id+'#pal'));
    else o.push(...its);}
  return o;
}
function passosRevisao(ks,C,{semSom}={}){
  const o=[];for(const k of ks){const c=C[k];
    if(k.startsWith('fig/')){if(FIG.por[k])o.push(revisaoFig(c,semSom));continue;}
    if(c.tipo==='vocab'){if(CT.vocab[c.item])o.push(`v~${c.item}#carta`);continue;}
    const vs=(CT.porK[k]||[]).filter(i=>i!==c.ultimo),i=vs.find(q=>CT.itens[q].ehT)||vs[0]||c.ultimo||c.item,q=CT.itens[i];if(!q)continue;
    if(semSom&&q.h==='escuta')continue;
    if(q.ehT)o.push(`v~${q.aula}#tdial`,...CT.aulas[q.aula].transferencia.itens.map(x=>'v~'+x.id));else o.push('v~'+i);}
  return[...new Set(o)];
}
const chaveAnd=()=>'and:'+S.chave;
const salvarAnd=pos=>{if(!S)return Promise.resolve();const{chave,titulo,aula,ordem,i,res,seg,alvo,avisou,semSom,semFala,sim,esc:e,play,lento,viu,lido,rasc,semente,inicio,contou}=S;return D.doc(chaveAnd(),{chave,titulo,aula,ordem,i:pos??(S.dado&&S.dado===S.i+1?S.dado:i),res,seg,alvo,avisou,semSom,semFala,sim,esc:e,play,lento,viu,lido,rasc,semente,inicio,contou}).catch(()=>{});};
function comecar(o){
  S=Object.assign({chave:o.aula||'treino',titulo:'',aula:null,ordem:[],i:0,res:{},seg:0,alvo:0,avisou:false,semSom:false,semFala:false,sim:false,esc:{},play:{},lento:{},viu:{},lido:{},rasc:{},semente:novoId(),inicio:new Date(agora()).toISOString(),contou:0},o);
  nav.hidden=true;salvarAnd();passo();
}
function retomar(chave){const d=D.docs['and:'+chave];if(!d)return;S=structuredClone(d.dados);S.ordem=S.ordem.filter(id=>resolver(id));nav.hidden=true;passo();}
function abrirAula(id,o={}){const a=D.docs['and:'+id];if(a&&!a.apagado&&!o.novo)return retomar(id);comecar({aula:id,titulo:CT.aulas[id].titulo,ordem:passosAula(id,o),...o});}

/* ---------- navegação da sessão ---------- */
const base=id=>id.replace(/^[rvts]~/,'');
function seguir(){
  if(S.i<S.ordem.length)S.i++;S.semAudio=false;
  if(S.alvo&&!S.avisou&&S.seg>=S.alvo&&S.i<S.ordem.length){S.avisou=true;salvarAnd();return telaPausa();}
  salvarAnd();passo();
}
function passo(){
  silenciar();pararVoz();if(S.i>=S.ordem.length)return fim();
  const p=S.p=resolver(S.ordem[S.i]);S.t0=agora();S.pista=false;
  ({dialogo:pDialogo,texto:pTexto,licao:pLicao,palavra:pPalavra,item:pItem,aberta:pAberta,fala:pFala,carta:pCarta})[p.v](p);
  scrollTo(0,0);folga();const f=$('#foco');if(f)f.focus({preventScroll:true});
}
const topo=(p,extra='')=>`<div class="topo"><button class="ib" data-sair aria-label="Sair e guardar o ponto">${ic('x')}</button><div class="via" role="progressbar" aria-label="Andamento" aria-valuemin="0" aria-valuemax="${S.ordem.length}" aria-valuenow="${S.i}"><b style="width:${S.i/S.ordem.length*100}%"></b></div><button class="ib" data-caderno aria-label="Abrir o caderno">${ic('notebook')}</button></div><p class="tipo" tabindex="-1" id="foco">${esc(p.nome)}${S.sim?`, questão ${S.i+1} de ${S.ordem.length}`:''}</p>${extra}`;
const pe=bt=>`<div class="pe" id="pe"><div><div id="msg" aria-live="polite"></div><div class="erro" id="er" aria-live="polite"></div>${bt}</div></div>`;
const cont=t=>`<button class="go" data-seg>${t||'Continuar'}</button>`;
function folga(){const e=$('#pe');app.style.paddingBottom=e?e.offsetHeight+28+'px':'';}
function telaPausa(){
  const f=S.ordem.length-S.i;app.innerHTML=topo({nome:'Plano do dia'})+`<h1>Seu tempo de hoje está completo</h1><p>Você pode parar aqui. ${f===1?'Falta 1 etapa':`Faltam ${f} etapas`}, e o app guarda o ponto exato.</p>`+pe('<button class="go" data-sair>Parar por hoje</button><button class="go2" data-cont>Continuar mais um pouco</button>');folga();
}

/* ---------- etapas de entrada ---------- */
const player=p=>`<div class="ouvir"><button data-dial="1">${ic('player-play')}Ouvir</button><button data-dial="0.75">${ic('player-play')}Devagar</button></div>`;
const kd=p=>p.dial.chave;
async function tocarDialogo(vel){const p=S.p,k=kd(p),s=S;avisar('');const ok=await ouvirFila(p.dial.falas.map(f=>f.a),vel);return ok&&S===s;}
function contarPlay(vel){const k=kd(S.p);S.play[k]=(S.play[k]||0)+1;if(vel<1)S.lento[k]=true;salvarAnd();}
const falasHtml=(d,aberto)=>`<div class="falas">${d.falas.map(f=>`<div class="lin"><div><span class="sub">${esc(f.q)}</span><br>${fr(f.f)}<details ${aberto?'open':''}><summary>Tradução</summary>${esc(f.p)}</details></div>${somBt(f.a,'a fala')}</div>`).join('')}</div>`;
function pDialogo(p){app.innerHTML=topo(p)+`<h1>${esc(p.dial.intro||'Ouça a situação')}</h1>${player(p)}<p class="sub">Ouça sem ler. O texto fica disponível depois das perguntas.</p><button class="lk" id="ler" hidden>O áudio não toca. Ler em vez de ouvir</button>`+pe(cont('Responder'));
  const l=$('#ler');l.onclick=()=>{S.lido[kd(p)]=true;const t=p.id.replace(/#dial(2?)$/,'#txt$1');S.ordem=S.ordem.filter(i=>i!==t);mostrarTexto(p);};}
function mostrarTexto(p){app.innerHTML=topo(p)+(p.dial.ler?`<h1>${esc(p.dial.intro)}</h1><p class="sub">Leia uma vez sem abrir as traduções.</p>`:'<h1>Leia a conversa</h1><p class="sub">Esta parte vai contar como leitura, não como escuta.</p>')+falasHtml(p.dial)+pe(cont('Responder'));folga();}
function pTexto(p){if(S.semSom||p.dial.ler){S.lido[kd(p)]=true;return mostrarTexto(p);}
  app.innerHTML=topo(p)+`<h1>Agora leia enquanto ouve</h1>${player(p)}${falasHtml(p.dial)}`+pe(cont());}
function pLicao(p){const b=p.bl,T=b.tabelas||[{n:'parler',l:b.tabela}];
  app.innerHTML=topo(p)+`<h1>${esc(b.titulo)}</h1>${b.texto.map(t=>`<p>${esc(t)}</p>`).join('')}${b.relogio?'<div class="relogio" id="rel"></div>':''}${T.map(t=>`<section class="tab"><h3>${esc(t.n)}</h3>${t.l.map(([s,v,a])=>`<div class="lin"><div>${s.endsWith(':')?`<span class="sub">${esc(s.slice(0,-1))}</span><br>`:fr(s,'leve')+(s.endsWith("'")?'':' ')}${fr(v)}</div>${somBt(a,v)}</div>`).join('')}</section>`).join('')}<p>${esc(b.nota)}</p>`+pe(cont());
  if(b.relogio)relogio(p,T[0].l);}
/* Relógio acessível: 14h45 e 15h15 lado a lado com a expressão. */
function relogio(p,l){let i=0;const des=()=>{const q=i?[3,15]:[2,45],m=q[1]*6,h=(q[0]+q[1]/60)*30,pt=(g,r)=>`${50+r*Math.sin(g*Math.PI/180)},${50-r*Math.cos(g*Math.PI/180)}`;
  $('#rel').innerHTML=`<svg viewBox="0 0 100 100" role="img" aria-label="Relógio marcando ${i?'15h15':'14h45'}"><circle cx="50" cy="50" r="46" class="mostrador"/>${[...Array(12)].map((_,k)=>`<line x1="${pt(k*30,46).split(',')[0]}" y1="${pt(k*30,46).split(',')[1]}" x2="${pt(k*30,40).split(',')[0]}" y2="${pt(k*30,40).split(',')[1]}"/>`).join('')}<polyline points="50,50 ${pt(h,24)}" class="hora"/><polyline points="50,50 ${pt(m,36)}" class="min"/></svg><div>${['14h45','15h15'].map((t,k)=>`<button class="op" data-r="${k}" aria-pressed="${k===i}">${t}<br>${fr(l[k][1])}</button>`).join('')}</div>`;
  $$('[data-r]').forEach(b=>b.onclick=()=>{i=+b.dataset.r;des();ouvirUm(l[i][2]);});};des();}
function pPalavra(p){const w=p.w;if(FIG.por[w.id])return pPalavraFig(p);app.innerHTML=topo(p)+`<div class="verbete">${w.img?figImg(w):''}<h1>${fr(w.f)}</h1>${w.s?`<p class="sub">soa como “${esc(w.s)}”</p>`:''}<p class="grande">${esc(w.p)}</p><p>${fr(w.e)}</p><p class="sub">${esc(w.o)}</p></div>${S.semSom?'':ouvirBts(w.a)}`+pe(cont());if(!S.semSom)ouvirUm(w.a);}

/* ---------- registro de respostas ---------- */
async function registrar(p,o){
  const x=p.x||{},ef=p.dial&&S.lido[kd(p)]&&p.h==='escuta'?'leitura':p.h,k=p.v==='carta'?p.w.id:ef!==p.h?p.id&&base(p.id)+'~leitura':x.k||x.id;
  const d={k,item:p.v==='carta'?p.w.id:x.id,aula:p.aula,ver:CT.aulas[p.aula]?.versao||1,h:ef||'vocabulario',modo:p.modo,prim:p.modo!=='refaz'&&!S.res[p.id],aval:'auto',ajuda:false,reps:p.dial?S.play[kd(p)]||0:0,lento:!!(p.dial&&S.lento[kd(p)]),seg:Math.min(600,Math.round((agora()-S.t0)/1000)),...o};
  if(p.modo==='refaz')d.ajuda=true;
  if(p.dial&&S.viu[kd(p)]&&ef==='escuta')d.ajuda=true;
  if(x.guiadaSe&&S.res[x.guiadaSe]&&S.res[x.guiadaSe].res!=='certo')d.ajuda=true;
  let e;try{e=await D.evento('resp',d);}catch(_){avisar('Não foi possível salvar. Libere espaço no iPhone e toque de novo.');return null;}
  S.res[p.id]={res:d.res,resp:d.resp,certo:d.certo,h:d.h,q:x.q||x.f||(p.w&&p.w.p),ajuda:d.ajuda,aval:d.aval,ev:e.id};delete S.rasc[p.id];
  if(['errado','naosei'].includes(d.res)&&d.aval==='auto'&&p.modo!=='refaz'&&p.modo!=='sim')S.ordem.splice(Math.min(S.i+3,S.ordem.length),0,'r~'+base(p.id));
  S.dado=S.i+1;await salvarAnd();return e;
}

/* ---------- questões ---------- */
const acentos='<div class="acentos" role="group" aria-label="Letras francesas">'+[...'àâçéèêëîïôùûüœ’'].map(c=>`<button type="button" data-l="${c}">${c}</button>`).join('')+'</div>';
function respostaCheia(x){return x.t==='mc'?(x.q.includes('___')?x.q.replace('___',x.op[x.c]).replace(/' /g,"'"):x.op[x.c]):x.t==='esc'?x.op[x.c]:x.t==='txt'?(x.q.includes('___')?x.q.replace('___',x.r[0]):x.r[0]):x.r?x.r[0][0].toUpperCase()+x.r[0].slice(1):'';}
function ligarAcentos(){const t=$('#tx');$$('[data-l]').forEach(b=>{b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{const i=t.selectionStart,f=t.selectionEnd;t.setRangeText(b.dataset.l,i,f,'end');t.focus();t.dispatchEvent(new Event('input'));};});}
const rascunho=p=>{const t=$('#tx');if(!t)return;t.value=S.rasc[p.id]||'';let z;t.oninput=()=>{avisar('');S.rasc[p.id]=t.value;clearTimeout(z);const s=S;z=setTimeout(()=>{if(S===s)salvarAnd();},600);};};
function pItem(p){
  const x=p.x,mult=x.t==='mc'||x.t==='esc',lido=p.dial&&(S.lido[kd(p)]||p.dial.ler);let sel=null,ordem=[],c='';
  if(mult)c=(x.t==='esc'?ouvirBts(x.a):'')+(x.figs?'<div class="figs">':'')+Motor.embaralhar(x.op.map((_,k)=>k),S.semente+p.id).map(k=>x.figs?`<button class="op of" aria-pressed="false" data-op="${k}" aria-label="Imagem">${figImg(x.figs[k])}<span lang="fr">${esc(x.op[k])}</span></button>`:`<button class="op" aria-pressed="false" data-op="${k}">${esc(x.op[k])}</button>`).join('')+(x.figs?'</div>':'');
  else if(x.t==='ord')c='<div class="fichas" id="fa" aria-label="Sua frase"></div><div class="fichas b" id="fb"></div>';
  else if(x.t!=='par')c=(x.t==='dit'?ouvirBts(x.a):x.img?`<p class="sub">${x.sem?'Com o artigo.':''}</p>`:x.d?`<p class="sub">Complete com: <b>${esc(x.d)}</b></p>`:'')+`<input type="text" id="tx" ${x.d===''?'':'lang="fr"'} autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="Sua resposta" aria-describedby="er">${acentos}`;
  const ajudas=S.sim?'':`<div class="ajudas">${x.pista?'<button class="lk" id="pis">Pista</button>':''}${p.dial&&!lido?'<button class="lk" id="ver">Não entendi este trecho</button>':''}<button class="lk" id="ns">Não sei</button></div>`;
  app.innerHTML=topo(p)+(p.dial?(lido?`<details class="painel"><summary>Reler o texto</summary>${falasHtml(p.dial)}</details>`:player(p)):'')+`<p class="q" ${x.q.includes('___')?'lang="fr"':''}>${esc(x.q)}</p>${x.img?figImg(x,'m'):''}${x.t==='ord'?'<p class="sub">Monte a frase em francês.</p>':''}<div id="corpo">${c}</div>${ajudas}<div id="ap"></div>`+pe(S.sim?`<div class="duas"><button class="go2" id="ant" ${S.i?'':'hidden'}>Anterior</button><button class="go" id="vf">${S.i===S.ordem.length-1?'Entregar':'Próxima'}</button></div>`:'<button class="go" id="vf">Verificar</button>');
  if(x.t==='par')return pares(p);
  if(!S.semSom&&(x.t==='dit'||x.t==='esc'))ouvirUm(x.a);
  $$('.op').forEach(o=>o.onclick=()=>{sel=+o.dataset.op;avisar('');$$('.op').forEach(q=>q.setAttribute('aria-pressed',q===o));if(S.sim)S.esc[p.id]=sel;});
  if(x.t==='ord'){const des=()=>{const f=k=>`<button class="ficha" lang="fr" data-k="${k}">${esc(x.w[k])}</button>`;$('#fa').innerHTML=ordem.map(f).join('');$('#fb').innerHTML=x.w.map((_,k)=>ordem.includes(k)?'':f(k)).join('');$$('.ficha').forEach(q=>q.onclick=()=>{const k=+q.dataset.k;ordem=ordem.includes(k)?ordem.filter(z=>z!==k):[...ordem,k];avisar('');des();});};des();}
  const tx=$('#tx');if(tx){rascunho(p);ligarAcentos();tx.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#vf').click();}};}
  if(S.sim){if(mult&&S.esc[p.id]!==undefined){sel=S.esc[p.id];$(`[data-op="${sel}"]`).setAttribute('aria-pressed',true);}
    if(tx){tx.value=S.esc[p.id]||'';const o=tx.oninput;tx.oninput=()=>{o();S.esc[p.id]=tx.value;};}
    $('#ant').onclick=()=>{S.i--;salvarAnd();passo();};$('#vf').onclick=()=>S.i===S.ordem.length-1?entregar():seguir();return;}
  if($('#pis'))$('#pis').onclick=()=>{S.pista=true;$('#ap').innerHTML=`<p class="dica">${esc(x.pista)}</p>`;};
  if($('#ver'))$('#ver').onclick=()=>trecho(p);
  let ocupado=false;const dar=async(res,resp,obs)=>{if(ocupado)return;ocupado=true;const certo=respostaCheia(x),e=await registrar(p,{res,resp,certo,ajuda:S.pista});ocupado=false;if(!e)return;
    $$('.op,.ficha,#tx,.ajudas button').forEach(q=>{q.disabled=true;});if(mult)$$('.op').forEach(o=>{const k=+o.dataset.op;if(k===x.c)o.classList.add('c');else if(k===sel)o.classList.add('e');});
    resultado(p,res,{certo,obs,sel,e});};
  $('#ns').onclick=()=>{sel=null;dar('naosei','');};
  $('#vf').onclick=()=>{
    if(p.dial&&!lido&&!S.play[kd(p)])return avisar('Ouça o recado antes de responder.');
    if(mult){if(sel===null)return avisar('Escolha uma opção.');dar(Motor.corrigir(x,sel).res,x.op[sel]);}
    else if(x.t==='ord'){if(ordem.length<x.w.length)return avisar('Use todas as palavras.');const r=ordem.map(k=>x.w[k]).join(' ');dar(Motor.corrigir(x,r).res,r);}
    else{const r=tx.value.trim();if(!r)return avisar('Escreva uma resposta ou toque em Não sei.');const c=Motor.corrigir(x,r);if(c.res==='errado'&&x.sem&&Motor.corrigirTexto([x.sem],r).res==='certo')return dar('parcial',r,'A palavra está certa. Faltou o artigo, que mostra o gênero.');if(c.res==='errado'&&x.sem&&Motor.corrigirTexto([x.sem],semArtigo(Motor.limpar(r))).res==='certo')return dar('parcial',r,'A palavra está certa. O artigo é outro.');dar(c.res,r,c.obs);}
  };
}
/* Uma ajuda por vez: a frase devagar, depois o francês, depois a tradução. */
function trecho(p){let i=0;const n=p.dial.falas.length;const des=v=>{const f=p.dial.falas[i];$('#ap').innerHTML=`<div class="dica"><p class="sub">Frase ${i+1} de ${n}</p>${v>0?`<p>${fr(f.f)}</p>`:''}${v>1?`<p>${esc(f.p)}</p>`:''}<div class="ajudas"><button class="lk" id="d1">Repetir devagar</button>${v<2?`<button class="lk" id="d2">${v?'Ver a tradução':'Ver em francês'}</button>`:''}${n>1?'<button class="lk" id="d3">Outra frase</button>':''}</div></div>`;
  $('#d1').onclick=async()=>{if(await ouvirUm(f.a,.7))contarPlay(.7);};if($('#d2'))$('#d2').onclick=()=>{S.viu[kd(p)]=true;salvarAnd();des(v+1);};if($('#d3'))$('#d3').onclick=()=>{i=(i+1)%n;des(0);};};des(0);ouvirUm(p.dial.falas[0].a,.7).then(ok=>ok&&contarPlay(.7));}
const TIT={certo:'Certo',errado:'Ainda não',naosei:'Sem problema, veja como é',parcial:'Quase'};
function resultado(p,res,{certo,obs,sel,e}){
  const x=p.x,com=x.com&&sel!=null?x.com[sel]:null,aj=S.res[p.id].ajuda&&res==='certo';
  $('#pe').className='pe '+(res==='certo'?'ok':'no');avisar('');$('#ap').innerHTML='';
  $('#msg').innerHTML=`<div class="msg cab"><div><h3>${TIT[res]}${aj?', com ajuda':''}</h3>${obs?`${esc(obs)}<br>`:''}${res!=='certo'&&certo&&!(x.op&&x.op.includes(certo)&&res!=='naosei')?`${fr(certo)}<br>`:''}${esc(com||x.ex)}${x.com?`<details><summary>Ver todas as alternativas</summary>${x.op.map((o,k)=>`<p><b>${esc(o)}</b>. ${esc(x.com[k])}</p>`).join('')}</details>`:''}<div class="ajudas"><button class="lk" id="gu">Guardar no caderno</button>${res!=='certo'&&sel!=null||res==='errado'&&x.r?'<button class="lk" id="ct">Minha resposta também faz sentido</button>':''}</div></div>${x.a&&!S.semSom?somBt(x.a,'a frase'):''}</div>`;
  $('#gu').onclick=()=>{guardarNota({fr:certo,pt:x.t==='ord'?x.q:'',obs:x.ex,a:x.a,fonte:CT.aulas[p.aula]?.titulo||p.aula});$('#gu').textContent='Guardado';$('#gu').disabled=true;};
  if($('#ct'))$('#ct').onclick=async()=>{await D.evento('contesta',{alvo:e.id,item:x.id,resp:S.res[p.id].resp});$('#ct').textContent='Separada para conferir. Não conta como erro';$('#ct').disabled=true;folga();};
  $$('#msg details').forEach(d=>d.ontoggle=folga);
  const v=$('#vf');v.textContent='Continuar';v.onclick=seguir;v.hidden=false;folga();
  if(x.a&&!S.semSom&&x.t!=='dit'&&x.t!=='esc')ouvirUm(x.a);
}
function pares(p){
  const x=p.x,E=x.p.map((_,i)=>i),dir=Motor.embaralhar(E,S.semente+'d'+p.id),esq=Motor.embaralhar(E,S.semente+'e'+p.id);let a=null,erros=0,n=0;
  $('#vf').hidden=true;$('#ns').hidden=true;
  $('#corpo').innerHTML=`<div class="pares">${esq.map((k,i)=>`<button class="op" lang="fr" aria-pressed="false" data-lado="f" data-k="${k}">${esc(x.p[k][0])}</button><button class="op" aria-pressed="false" data-lado="p" data-k="${dir[i]}">${esc(x.p[dir[i]][1])}</button>`).join('')}</div>`;
  $$('.op').forEach(o=>o.onclick=async()=>{
    $$('.op.e').forEach(q=>q.classList.remove('e'));avisar('');
    if(!a||a.dataset.lado===o.dataset.lado){if(a)a.setAttribute('aria-pressed',false);a=a===o?null:o;if(a)a.setAttribute('aria-pressed',true);return;}
    const b=a;a=null;b.setAttribute('aria-pressed',false);
    if(b.dataset.k!==o.dataset.k){erros++;[b,o].forEach(q=>q.classList.add('e'));return avisar('Não combinam. Tente outro par.');}
    [b,o].forEach(q=>{q.disabled=true;q.classList.add('c');});
    if(++n===E.length){const res=erros?'parcial':'certo',t=erros?plural(erros,'troca','trocas')+' no caminho.':'Todas de primeira.';if(await registrar(p,{res,resp:t,certo:''})){$('#pe').className='pe '+(erros?'no':'ok');$('#msg').innerHTML=`<div class="msg"><h3>${TIT[res]}</h3>${t}</div>`;const v=$('#vf');v.textContent='Continuar';v.hidden=false;v.onclick=seguir;folga();}}
  });
}
/* Produção própria: o app aponta as informações que reconheceu, mostra um modelo, e quem conclui é você. */
function pAberta(p){
  const x=p.x;app.innerHTML=topo(p)+(p.dial&&!p.dial.ler&&!S.lido[kd(p)]&&!S.semSom?player(p):'')+`<p class="q">${esc(x.q)}</p><textarea id="tx" lang="fr" rows="4" autocapitalize="sentences" autocorrect="off" spellcheck="false" aria-label="Sua resposta em francês" aria-describedby="er"></textarea>${acentos}<div class="ajudas"><button class="lk" id="pis">Pista</button><button class="lk" id="pu">Pular</button></div><div id="ap"></div>`+pe('<button class="go" id="vf">Comparar com um modelo</button>');
  rascunho(p);ligarAcentos();$('#pis').onclick=()=>{S.pista=true;$('#ap').innerHTML=`<p class="dica">${esc(x.pista)}</p>`;};
  $('#pu').onclick=async()=>{if(await registrar(p,{res:'pulado',aval:'autoav',resp:''}))seguir();};
  $('#vf').onclick=()=>{const t=$('#tx').value.trim();if(!t)return avisar('Escreva sua resposta ou toque em Pular.');
    const c=Motor.verCriterios(x.crit,t);$('.ajudas').hidden=true;$('#tx').readOnly=true;
    $('#ap').innerHTML=`<section class="tab"><h3>O que o app reconheceu</h3>${c.map(q=>`<p class="cri ${q.ok?'s':''}">${ic(q.ok?'check':'minus')}<span>${esc(q.n)}${q.ok?'':': não encontrei'}</span></p>`).join('')}<h3>Um modelo possível</h3><p>${fr(x.m)}</p><p class="sub">Outras formas também valem. O app não corrige a gramática do texto livre. Para isso, cole sua frase no chat do projeto.</p></section>`;
    $('#pe').innerHTML='<div><div id="msg"></div><div class="erro" id="er" aria-live="polite"></div><p class="sub">Comparando com o modelo, você:</p><div class="notas"><button data-n="certo">Consegui sozinho</button><button data-n="ajuda">Consegui com ajuda</button><button data-n="errado">Ainda não</button></div><button class="lk" id="rf">Reescrever antes de avaliar</button></div>';folga();$('#ap').scrollIntoView({block:'start'});
    $('#rf').onclick=()=>{S.pista=true;S.rasc[p.id]=t;pAberta(p);folga();};
    $$('[data-n]').forEach(b=>b.onclick=async()=>{const n=b.dataset.n;$$('[data-n]').forEach(q=>{q.disabled=true;});if(await registrar(p,{res:n==='errado'?'errado':'certo',ajuda:S.pista||n==='ajuda',aval:'autoav',resp:t,certo:x.m,crit:c.map(q=>q.ok)}))seguir();});};
}
function pCarta(p){const w=p.w;
  app.innerHTML=topo(p)+`<div class="verbete">${w.img?figImg(w):''}<p class="sub">Como se diz em francês?</p><p class="grande">${esc(w.p)}</p><div id="ver" aria-live="polite"></div></div>`+pe('<div id="bts"><button class="go" id="mo">Tentei, mostrar</button></div>');
  $('#mo').onclick=()=>{$('#ver').innerHTML=`<h1>${fr(w.f)}</h1><p>${fr(w.e)}</p><p class="sub">${esc(w.o)}</p>`;if(!S.semSom)ouvirUm(w.a);
    $('#bts').innerHTML='<div class="notas q4"><button data-n="nao">Não lembrei</button><button data-n="dif">Com dificuldade</button><button data-n="sim">Lembrei</button><button data-n="fac">Fácil</button></div>';folga();
    $$('[data-n]').forEach(b=>b.onclick=async()=>{const n=b.dataset.n;$$('[data-n]').forEach(q=>{q.disabled=true;});if(await registrar(p,{res:n==='nao'?'errado':'certo',dificil:n==='dif',aval:'autoav',nota:n,resp:'',certo:w.f}))seguir();});};}

/* ---------- fala ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,grav=null,fluxo=null,semSR=false;
/* Chave sonora simples: parle, parles e parlent contam como a mesma palavra; allé e aller também. */
const chave=w=>{if(w.length>3)w=w.replace(/(er|ez|ée?s?)$/,'3');w=Motor.semAcento(w);if(w.length>4)w=w.replace(/ent$/,'');if(w.length>3)w=w.replace(/es$|e$|s$|t$|x$/,'');return w;};
const NUM={1:'un',2:'deux',3:'trois',4:'quatre',5:'cinq',6:'six',7:'sept',8:'huit',9:'neuf',10:'dix',11:'onze',12:'douze',13:'treize',14:'quatorze',15:'quinze',16:'seize',20:'vingt',30:'trente',40:'quarante',50:'cinquante',60:'soixante'};
const palavras=s=>Motor.limpar(s).replace(/(\d+)h30/g,'$1 heures et demie').replace(/(\d+)h15/g,'$1 heures et quart').replace(/14h45|2h45/g,'trois heures moins le quart').replace(/(\d+)h/g,'$1 heures').replace(/\d+/g,n=>NUM[n]||n).replace(/['-]/g,' ').split(' ').filter(Boolean);
function comparar(alvo,dito){
  const A=palavras(alvo),W=palavras(dito).map(chave),n=A.length,m=W.length,T=[...Array(n+1)].map(()=>Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)T[i][j]=chave(A[i])===W[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
  const ok=Array(n).fill(false);let i=0,j=0;while(i<n&&j<m){if(chave(A[i])===W[j]){ok[i++]=true;j++;}else if(T[i+1][j]>=T[i][j+1])i++;else j++;}
  return A.map((w,k)=>[w,ok[k]]);
}
function pararVoz(){if(rec){const r=rec;rec=null;try{r.abort();}catch(e){}}if(grav&&grav.state==='recording')try{grav.stop();}catch(e){}grav=null;if(fluxo){fluxo.getTracks().forEach(t=>t.stop());fluxo=null;}}
function pFala(p){
  const x=p.x;
  if(S.semFala){ /* sem microfone, a mesma frase vira produção escrita */
    const q={...x,t:'aberta',q:x.t==='rep'?`Escreva em francês: ${x.p}`:`Responda por escrito: ${x.f}`,m:x.t==='rep'?x.f:x.m,crit:[x.t==='rep'?{n:'Mesma frase do modelo',re:['^'+Motor.semAcento(Motor.limpar(x.f)).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$']}:{n:'Usou o começo pedido',re:[Motor.semAcento(x.re)]}],pista:x.t==='rep'?'Comece com '+x.f.split(' ').slice(0,2).join(' '):x.m};S.p={...p,v:'aberta',x:q,h:'escrita',nome:'Por escrito'};return pAberta(S.p);}
  app.innerHTML=topo(p)+`<p class="q" lang="fr">${esc(x.f)}</p><p class="sub">${esc(x.p)}</p>${x.t==='resp'?`<p>Responda começando com ${fr(x.m)}</p>`:''}${S.semSom?'':ouvirBts(x.a)}<div class="mic"><button id="mic" aria-label="Falar">${ic('microphone')}</button><span class="sub" id="ms" aria-live="polite">Toque e fale</span></div><div class="ajudas" style="justify-content:center"><button class="lk" id="gr">Gravar e comparar minha voz</button></div><div id="fbk"></div>`+pe('<button class="go2" id="vf">Pular</button>');
  $('#mic').onclick=()=>SR&&!semSR?ouvirVoz(p):gravar(p);$('#gr').onclick=()=>gravar(p);
  $('#vf').onclick=async()=>{const r=S.res[p.id];if(!r&&!(await registrar(p,{res:S.gravou===p.id?'aberta':'pulado',aval:'autoav',resp:''})))return;seguir();};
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
    if(['not-allowed','service-not-allowed','language-not-supported','audio-capture'].includes(erro)){semSR=true;avisar('O reconhecimento de fala não está liberado aqui. Toque de novo para gravar e comparar.');}
    else avisar(erro==='network'?'Sem conexão para reconhecer a fala. Você ainda pode gravar e comparar.':'Não ouvi nada. Fale mais perto do microfone.');folga();};
  try{r.start();}catch(e){clearTimeout(lim);rec=null;avisar('O microfone não abriu. Tente de novo.');}
}
async function avaliar(p,txt){
  const x=p.x;let ok,n,t,h='',m;
  if(x.t==='rep'){const c=comparar(x.f,txt);n=c.filter(q=>q[1]).length;t=c.length;ok=n/t>=.8;
    h=`<p class="pal" lang="fr">${c.map(([w,o])=>`<span class="${o?'s':'x'}">${esc(w)}</span>`).join(' ')}</p>`;m=`<h3>${n} de ${t} palavras reconhecidas</h3>${ok?'O reconhecedor entendeu a frase.':'Ouça devagar e repita, com atenção às palavras sublinhadas.'}`;
  }else{ok=Motor.semAcento(Motor.limpar(txt)).includes(Motor.semAcento(x.re));n=ok?1:0;t=1;m=`<h3>${ok?'Você usou a estrutura pedida':'Não reconheci a estrutura pedida'}</h3>${ok?'':'Comece com '+esc(x.m)}`;}
  if(!S.res[p.id])await registrar(p,{res:'aberta',aval:'transcricao',n,t,resp:txt,certo:x.f});
  $('#msg').innerHTML=`<div class="msg">${m}</div>`;$('#fbk').innerHTML=h+`<p class="sub">O app ouviu: ${fr(txt)}. Isso mede se dá para entender, não o seu sotaque.</p>`;
  $('#pe').className='pe '+(ok?'ok':'no');avisar('');liberar();
}
async function gravar(p){
  if(grav&&grav.state==='recording'){grav.stop();return;}
  if(!navigator.mediaDevices||!window.MediaRecorder)return avisar('Este navegador não dá acesso ao microfone. Você pode pular esta etapa.');
  silenciar();const s0=S,i=S.i,vale=()=>S===s0&&S.i===i;let s;
  try{s=await navigator.mediaDevices.getUserMedia({audio:true});}catch(e){if(vale())avisar('O microfone está bloqueado. Libere nas permissões deste site ou pule a etapa.');return;}
  if(!vale()){s.getTracks().forEach(t=>t.stop());return;}
  fluxo=s;const g=grav=new MediaRecorder(s),ps=[];g.ondataavailable=e=>ps.push(e.data);
  g.onstop=()=>{s.getTracks().forEach(t=>t.stop());if(!vale())return;fluxo=null;$('#mic').classList.remove('on');$('#ms').textContent='Toque para gravar de novo';S.gravou=p.id;
    const u=URL.createObjectURL(new Blob(ps,{type:g.mimeType}));$('#fbk').innerHTML=`<p class="sub">Sua gravação fica só aqui e some ao sair da etapa.</p><div class="ouvir"><button data-a="${p.x.a}">${ic('volume')}Modelo</button><button id="eu">${ic('player-play')}Minha voz</button></div>`;
    $('#eu').onclick=()=>{silenciar();som.src=u;som.playbackRate=1;som.play().catch(falhou);};liberar();};
  g.start();avisar('');$('#mic').classList.add('on');$('#ms').textContent='Gravando. Toque para parar';
  setTimeout(()=>{if(g.state==='recording')g.stop();},15000);
}

/* ---------- fim ---------- */
async function entregar(){
  const vazias=S.ordem.filter(id=>S.esc[id]===undefined||S.esc[id]==='').length;if(vazias&&!S.avisouVazias){S.avisouVazias=true;return avisar(`${plural(vazias,'questão está','questões estão')} sem resposta. Toque de novo para entregar assim.`);}
  const b=$('#vf');b.disabled=true;
  for(const id of [...S.ordem]){if(S.res[id])continue;const p=resolver(id),x=p.x,r=S.esc[id];let res='naosei',resp='';if(r!==undefined&&r!==''){res=Motor.corrigir(x,r).res;resp=x.op?x.op[r]:r;}S.t0=agora();if(!(await registrar(p,{res,resp,certo:respostaCheia(x)}))){b.disabled=false;return;}}
  S.i=S.ordem.length;await salvarAnd();fim();
}
const auto=r=>r.aval==='auto'&&r.res!=='pulado';
async function fim(){
  const s=S,R=Object.entries(s.res).filter(([k])=>k[1]!=='~'||k[0]!=='r').map(([,v])=>v),ex=R.filter(auto),certos=ex.filter(r=>r.res==='certo'&&!r.ajuda),com=ex.filter(r=>r.res==='certo'&&r.ajuda);
  if(s.fechada)return;app.innerHTML='<p class="vazio">Guardando...</p>';
  {s.fechada=true;
    if(s.aula){await D.evento('aula',{aula:s.aula,ver:CT.aulas[s.aula].versao||1,certos:certos.length,total:ex.length,seg:Math.round(s.seg),semSom:!!s.semSom});
      const C=Motor.cartas(D.eventos),A=CT.aulas[s.aula];
      for(const b of A.blocos)for(const w of b.vocab||[])if(!C[w.id])await D.evento('novo',{k:w.id,t:'vocab',item:w.id,h:'vocabulario'});
      if(A.transferencia&&!s.semSom)for(const x of A.transferencia.itens)if(x.k&&!C[x.k])await D.evento('novo',{k:x.k,t:'item',item:x.id,h:'escuta'});
      if(sb&&D.uid)D.lembrarSC={dia:D.hoje(),nota:'Aula: '+A.titulo};}
    await D.doc('and:'+s.chave,{},true);}
  const tot=Motor.cartas(D.eventos),am=Motor.maisDias(D.hoje(),1),nAm=Object.values(tot).filter(c=>c.vence===am&&!c.suspensa).length;
  const bom=certos.find(r=>r.h==='escuta')||certos[0],ruim=ex.find(r=>r.res!=='certo');
  const prod=R.find(r=>r.aval==='autoav'&&r.h==='escrita'&&r.res==='certo'&&!r.ajuda);
  S=null;app.style.paddingBottom='40px';silenciar();
  const nh=h=>({escuta:'de ouvido',leitura:'na leitura',gramatica:'na gramática',vocabulario:'nas palavras'}[h]||'');
  app.innerHTML=`<div class="pag"><h1>${s.sim?'Simulado corrigido':s.aula?esc(CT.aulas[s.aula].titulo):'Treino feito'}</h1></div>
  <p class="resumo">${ex.length?`${certos.length} de ${ex.length} certas de primeira, sem ajuda${com.length?`. Mais ${com.length} com ajuda`:''}.`:'Sessão registrada.'}</p>
  ${bom?`<section class="tab"><h3>Você acertou ${nh(bom.h)}</h3><p>${esc(bom.q)}<br>${esc(bom.resp||bom.certo)}</p></section>`:''}
  ${prod?`<section class="tab"><h3>Você escreveu, pela sua avaliação sem ajuda</h3><p>${fr(prod.resp)}</p></section>`:''}
  ${ruim?`<section class="tab"><h3>O que vale treinar</h3>${ex.filter(r=>r.res!=='certo').map(r=>`<p>${esc(r.q)}<br><span class="sub">Você: ${esc(r.resp||'não sei')}</span><br>${fr(r.certo)}</p>`).join('')}</section>`:''}
  <p>${nAm?`Amanhã: ${plural(nAm,'item','itens')} para revisar.`:'Nada vence amanhã.'}</p><p class="sub" data-estado></p><button class="go" data-aba="hoje">Concluir</button>`;
  scrollTo(0,0);estadoTxt();
  D.sincronizar().then(async()=>{if(D.lembrarSC&&D.estado==='salvo'){const l=D.lembrarSC;D.lembrarSC=null;await sb.from('checkins').upsert({user_id:D.uid,dia:l.dia,item:'frances',feito:true,nota:l.nota},{onConflict:'user_id,dia,item'});}}).catch(()=>{});
}
