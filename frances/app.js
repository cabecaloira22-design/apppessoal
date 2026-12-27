'use strict';
/* Motor das aulas de francês. O conteúdo vem de aulas/<id>.json e o áudio de audio/<id>/. */
const SB_URL='https://sbovxslbyuxoqoliskob.supabase.co';
const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNib3Z4c2xieXV4b3FvbGlza29iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NDUyNDksImV4cCI6MjExMjMyMTI0OX0.B0YcwquzcUa7q6S9OcPm1U519p9Zfs2UnuC4CJo5E4E';
let sb=null;try{sb=window.supabase.createClient(SB_URL,SB_KEY);}catch(e){}

const app=document.getElementById('app');
const AULA=(new URLSearchParams(location.search).get('aula')||'piloto').replace(/[^\w-]/g,'');
const CHAVE='frances:'+AULA;
const som=new Audio();som.preload='auto';
let aula,passos=[],E={i:-1,res:{},seg:0},timer=null,parar=null;

const esc=s=>String(s).replace(/ ([?!:;])/g,'\u00a0$1').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>app.querySelector(s);
const salvar=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(E));}catch(e){}};
const semAcento=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe');
const limpar=s=>s.toLowerCase().replace(/[’`´]/g,"'").replace(/[.,!?;:«»"…]/g,' ').replace(/\s+/g,' ').trim();

function tocar(a,vel=1){som.pause();som.src=`audio/${AULA}/${a}.mp3`;som.load();som.preservesPitch=true;som.webkitPreservesPitch=true;som.defaultPlaybackRate=vel;som.playbackRate=vel;return som.play();}
function tocarOuAvisar(a,vel){tocar(a,vel).catch(e=>{if(e.name==='AbortError')return;const x=$('.erro');if(x)x.textContent='O áudio não tocou. Confira o volume e a internet e toque de novo.';});}
async function tocarFila(lista,vel){
  let vivo=true;const antes=parar;if(antes)antes();let solta=()=>{};parar=()=>{vivo=false;som.pause();solta();};
  for(const a of lista){if(!vivo)return;await new Promise(r=>{solta=r;som.onended=som.onerror=()=>r();tocar(a,vel).catch(r);});som.onended=som.onerror=null;await new Promise(r=>setTimeout(r,320));}
}
const botoesOuvir=a=>`<div class="ouvir"><button data-a="${a}"><i class="ti ti-volume" aria-hidden="true"></i>Ouvir</button><button data-a="${a}" data-v="0.7"><i class="ti ti-volume" aria-hidden="true"></i>Devagar</button></div>`;

function montarPassos(){
  aula.blocos.forEach((b,bi)=>{
    if(b.tipo==='listening'){
      passos.push({b:bi,v:'dialogo'});
      b.itens.forEach((x,k)=>passos.push({b:bi,v:'item',x,id:bi+'.'+k}));
      passos.push({b:bi,v:'texto'});
    }else if(b.tipo==='licao'){passos.push({b:bi,v:'licao'},{b:bi,v:'vocab'});}
    else b.itens.forEach((x,k)=>passos.push({b:bi,v:b.tipo==='fala'?'fala':'item',x,id:bi+'.'+k,ini:k===0}));
  });
}
function topo(p){
  const seg=aula.blocos.map((b,bi)=>{const t=passos.filter(q=>q.b===bi);const f=bi<p.b?t.length:bi>p.b?0:t.indexOf(p);return `<i><b style="width:${f/t.length*100}%"></b></i>`;}).join('');
  return `<div class="topo"><button class="ib" data-x="volta" aria-label="Voltar"><i class="ti ti-arrow-left" aria-hidden="true"></i></button><div class="trilha" aria-hidden="true">${seg}</div></div><h2 tabindex="-1" style="outline:none">${esc(aula.blocos[p.b].nome)}</h2>`;
}
const continuar='<button class="go" data-x="ok">Continuar</button>';
function avancar(){E.i++;salvar();render();}

function render(){
  if(parar){parar();parar=null;}som.pause();
  if(rec){try{rec.abort();}catch(e){}rec=null;}pararGravacao();
  if(E.i<0)return inicio();
  if(E.i>=passos.length)return fim();
  const p=passos[E.i],b=aula.blocos[p.b];
  ({dialogo:telaDialogo,texto:telaTexto,licao:telaLicao,vocab:telaVocab,item:telaItem,fala:telaFala})[p.v](p,b);
  scrollTo(0,0);const h=$('h2');if(h)h.focus({preventScroll:true});
}
function inicio(){
  const tem=Object.keys(E.res).length;
  app.innerHTML=`<h1 style="margin-top:18px">${esc(aula.titulo)}</h1><p class="sub" style="margin-top:6px">${esc(aula.subtitulo)}</p>
  <div class="bloco">${aula.blocos.map(b=>`<div class="linha"><div>${esc(b.nome)}</div><span class="sub">${b.itens?b.itens.length+' questões':'explicação'}</span></div>`).join('')}</div>
  <p class="sub">Use fone, se puder, e fique num lugar onde dê para falar em voz alta.</p>
  <button class="go" data-x="ok">Começar</button>`;
}
function telaDialogo(p,b){
  app.innerHTML=topo(p)+`<p style="margin-top:8px">${esc(b.intro)}</p><div class="ouvir"><button data-fila="1"><i class="ti ti-player-play" aria-hidden="true"></i>Ouvir</button><button data-fila="0.75"><i class="ti ti-player-play" aria-hidden="true"></i>Devagar</button></div><div class="erro" aria-live="polite"></div><button class="go" data-x="ok">Responder</button>`;
}
function telaTexto(p,b){
  app.innerHTML=topo(p)+`<p style="margin-top:8px">Agora leia enquanto ouve. Toque no alto-falante para repetir uma fala.</p><div class="bloco">${b.falas.map(f=>`<div class="linha"><div><span class="sub">${esc(f.q)}</span><br><b lang="fr">${esc(f.f)}</b><br><span class="sub">${esc(f.p)}</span></div><button class="ib" data-a="${f.a}" aria-label="Ouvir a fala"><i class="ti ti-volume" aria-hidden="true"></i></button></div>`).join('')}</div><div class="erro" aria-live="polite"></div>`+continuar;
}
function telaLicao(p,b){
  app.innerHTML=topo(p)+`<p style="font-weight:650;margin-top:8px">${esc(b.titulo)}</p>${b.texto.map(t=>`<p>${esc(t)}</p>`).join('')}<div class="bloco">${b.tabela.map(([s,v,a])=>`<div class="linha"><div lang="fr">${esc(s)} <b>${esc(v)}</b></div><button class="ib" data-a="${a}" aria-label="Ouvir ${esc(v)}"><i class="ti ti-volume" aria-hidden="true"></i></button></div>`).join('')}</div><p>${esc(b.nota)}</p><div class="erro" aria-live="polite"></div>`+continuar;
}
function telaVocab(p,b){
  app.innerHTML=topo(p)+`<p style="margin-top:8px">Ouça e repita cada palavra em voz alta.</p><div class="bloco">${b.vocab.map(v=>`<div class="linha"><div><b lang="fr">${esc(v.f)}</b> <span class="sub">(${esc(v.s)})</span><br>${esc(v.p)}<br><span lang="fr">${esc(v.e)}</span><br><span class="sub">${esc(v.o)}</span></div><button class="ib" data-a="${v.a}" aria-label="Ouvir ${esc(v.f)}"><i class="ti ti-volume" aria-hidden="true"></i></button></div>`).join('')}</div><div class="erro" aria-live="polite"></div>`+continuar;
}

/* ---------- exercícios ---------- */
function telaItem(p,b){
  const x=p.x,lst=b.tipo==='listening';let sel=null,ordem=[];
  const cab=topo(p)+(p.ini&&b.intro?`<p class="sub" style="margin-top:6px">${esc(b.intro)}</p>`:'')+(lst?'<div class="ouvir"><button data-fila="1"><i class="ti ti-player-play" aria-hidden="true"></i>Ouvir de novo</button><button data-fila="0.75"><i class="ti ti-player-play" aria-hidden="true"></i>Devagar</button></div>':'');
  let c='';
  if(x.t==='mc')c=x.op.map((o,k)=>`<button class="op" aria-pressed="false" data-op="${k}">${esc(o)}</button>`).join('');
  else if(x.t==='ord')c='<div class="fichas" id="fa" aria-label="Sua frase"></div><div class="fichas b" id="fb"></div>';
  else c=(x.t==='dit'?botoesOuvir(x.a):`<p class="sub">Complete com: <b>${esc(x.d)}</b></p>`)+'<input type="text" id="tx" lang="fr" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="Sua resposta" aria-describedby="er">';
  app.innerHTML=cab+`<p class="q">${esc(x.q)}</p>${c}<div class="erro" id="er" aria-live="polite"></div><div id="fbk" aria-live="polite"></div><button class="go" id="vf">Conferir</button>`;
  const er=$('#er');
  if(x.t==='mc')app.querySelectorAll('.op').forEach(o=>o.onclick=()=>{sel=+o.dataset.op;er.textContent='';app.querySelectorAll('.op').forEach(q=>q.setAttribute('aria-pressed',q===o));});
  if(x.t==='ord'){const des=()=>{const f=k=>`<button class="ficha" lang="fr" data-k="${k}">${esc(x.w[k])}</button>`;$('#fa').innerHTML=ordem.map(f).join('');$('#fb').innerHTML=x.w.map((_,k)=>ordem.includes(k)?'':f(k)).join('');app.querySelectorAll('.ficha').forEach(q=>q.onclick=()=>{const k=+q.dataset.k;ordem=ordem.includes(k)?ordem.filter(z=>z!==k):[...ordem,k];er.textContent='';des();});};des();}
  const tx=$('#tx');if(tx){tx.oninput=()=>{er.textContent='';};tx.onkeydown=e=>{if(e.key==='Enter')$('#vf').click();};}
  $('#vf').onclick=()=>{
    let ok,resp,certo,obs='';
    if(x.t==='mc'){if(sel===null){er.textContent='Escolha uma opção.';return;}ok=sel===x.c;resp=x.op[sel];certo=x.op[x.c];app.querySelectorAll('.op').forEach((o,k)=>{o.disabled=true;if(k===x.c)o.classList.add('c');else if(k===sel)o.classList.add('e');});}
    else if(x.t==='ord'){if(ordem.length<x.w.length){er.textContent='Use todas as palavras.';return;}resp=ordem.map(k=>x.w[k]).join(' ');ok=x.r.includes(resp);certo=x.r[0];app.querySelectorAll('.ficha').forEach(q=>{q.disabled=true;});}
    else{resp=tx.value.trim();if(!resp){er.textContent='Escreva uma resposta.';return;}certo=x.r[0];const l=limpar(resp);ok=x.r.some(r=>limpar(r)===l);if(!ok&&x.r.some(r=>semAcento(limpar(r))===semAcento(l))){ok=true;obs=' Faltou só o acento.';}tx.disabled=true;}
    if(!E.res[p.id]){E.res[p.id]={ok,resp,certo,q:x.q,b:b.nome};salvar();}
    const mostra=x.t==='mc'?x.op[x.c]:x.t==='txt'?x.q.replace('___',certo):certo;
    $('#fbk').innerHTML=`<div class="fb ${ok?'ok':'no'}"><b>${ok?'Certo.':'Ainda não.'}${obs}</b>${ok?'':`Resposta: ${esc(mostra)}<br>`}${esc(x.ex)}</div>${x.a&&x.t!=='dit'?botoesOuvir(x.a):''}`;
    if(x.a&&x.t!=='dit')tocarOuAvisar(x.a);
    const v=$('#vf');v.textContent='Continuar';v.onclick=avancar;v.scrollIntoView({block:'nearest'});
  };
}

/* ---------- fala ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,grav=null,fluxo=null;
/* Chave sonora simples: parle, parles e parlent contam como a mesma palavra. */
const chave=w=>{if(w.length>3)w=w.replace(/(er|ez|ée?s?)$/,'3');w=semAcento(w);if(w.length>4)w=w.replace(/ent$/,'');if(w.length>3)w=w.replace(/es$|e$|s$|t$|x$/,'');return w;};
const palavras=s=>limpar(s).replace(/['-]/g,' ').split(' ').filter(Boolean);
function comparar(alvo,dito){
  const A=palavras(alvo),D=palavras(dito).map(chave),n=A.length,m=D.length,T=[...Array(n+1)].map(()=>Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)T[i][j]=chave(A[i])===D[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
  const ok=Array(n).fill(false);let i=0,j=0;while(i<n&&j<m){if(chave(A[i])===D[j]){ok[i++]=true;j++;}else if(T[i+1][j]>=T[i][j+1])i++;else j++;}
  return A.map((w,k)=>[w,ok[k]]);
}
function telaFala(p,b){
  const x=p.x,resp=x.t==='resp';
  app.innerHTML=topo(p)+(p.ini?`<p class="sub" style="margin-top:6px">${esc(b.intro)}</p>`:'')+`<p class="q" lang="fr">${esc(x.f)}</p><p class="sub">${esc(x.p)}</p>${resp?`<p>Responda começando com <b lang="fr">${esc(x.m)}</b></p>`:''}${botoesOuvir(x.a)}
  <div class="mic"><button id="mic" aria-label="Falar"><i class="ti ti-microphone" aria-hidden="true"></i></button><span class="sub" id="ms" aria-live="polite">Toque e fale</span></div><div id="fbk" aria-live="polite"></div><div class="erro" id="er" aria-live="polite"></div><button class="go2" data-x="ok">Pular</button>`;
  $('#mic').onclick=()=>SR&&E.mic!=='nao'?ouvir(p,x):gravar(p,x);
}
function liberar(){const z=$('[data-x=ok]');z.className='go';z.textContent='Continuar';}
function ouvir(p,x){
  if(rec){try{rec.stop();}catch(e){}return;}
  if(parar)parar();som.pause();
  const r=rec=new SR();r.lang='fr-FR';r.interimResults=true;r.maxAlternatives=1;r.continuous=false;
  let txt='',erro='';const vivo=()=>rec===r;
  const lim=setTimeout(()=>{try{r.stop();}catch(e){}},12000);
  r.onstart=()=>{if(!vivo())return;$('#mic').classList.add('on');$('#ms').textContent='Ouvindo. Toque para parar';$('#er').textContent='';};
  r.onresult=e=>{txt=[...e.results].map(q=>q[0].transcript).join(' ');if(vivo())$('#ms').textContent=txt;};
  r.onerror=e=>{erro=e.error;};
  r.onend=()=>{clearTimeout(lim);if(!vivo())return;rec=null;$('#mic').classList.remove('on');$('#ms').textContent='Toque para tentar de novo';
    if(txt)return avaliar(p,x,txt);
    if(['not-allowed','service-not-allowed','language-not-supported','audio-capture'].includes(erro)){E.mic='nao';E.erroMic=erro;salvar();$('#er').textContent='O reconhecimento de fala não está liberado aqui. Toque de novo para gravar e comparar com o modelo.';}
    else $('#er').textContent=erro==='network'?'Sem conexão para reconhecer a fala. Tente de novo.':'Não ouvi nada. Fale mais perto do microfone e tente de novo.';};
  try{r.start();}catch(e){clearTimeout(lim);rec=null;$('#er').textContent='O microfone não abriu. Tente de novo.';}
}
function avaliar(p,x,txt){
  let ok,html,n,t;
  if(x.t==='rep'){const c=comparar(x.f,txt);n=c.filter(q=>q[1]).length;t=c.length;ok=n/t>=.8;
    html=`<p class="pal" lang="fr">${c.map(([w,o])=>`<span class="${o?'s':'n'}">${esc(w)}</span>`).join(' ')}</p><div class="fb ${ok?'ok':'no'}"><b>${n} de ${t} palavras reconhecidas</b>${ok?'Deu para entender bem.':'Ouça devagar e repita, com atenção às palavras sublinhadas.'}<br><span class="sub">O site ouviu: ${esc(txt)}</span></div>`;
  }else{ok=semAcento(limpar(txt)).includes(x.re);n=ok?1:0;t=1;
    html=`<div class="fb ${ok?'ok':'no'}"><b>${ok?'A estrutura está certa.':'Faltou a estrutura pedida.'}</b>${ok?'':`Comece com ${esc(x.m)}<br>`}<span class="sub">O site ouviu: ${esc(txt)}</span></div>`;}
  const v=E.res[p.id];E.res[p.id]={fala:1,ok:ok||!!(v&&v.ok),n:Math.max(n,v?v.n||0:0),t,resp:v&&(v.n||0)>n?v.resp:txt,q:x.f,vezes:(v?v.vezes||1:0)+1,b:'Fala'};salvar();
  $('#fbk').innerHTML=html;liberar();
}
function pararGravacao(){if(grav&&grav.state==='recording')try{grav.stop();}catch(e){}grav=null;if(fluxo){fluxo.getTracks().forEach(t=>t.stop());fluxo=null;}}
async function gravar(p,x){
  if(grav&&grav.state==='recording'){grav.stop();return;}
  if(!navigator.mediaDevices||!window.MediaRecorder){$('#er').textContent='Este navegador não dá acesso ao microfone. Abra no Safari.';return;}
  if(parar)parar();som.pause();const aqui=E.i;
  let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true});}catch(e){E.erroMic=e.name;salvar();if($('#er'))$('#er').textContent='O microfone está bloqueado. Libere nas permissões deste site e tente de novo.';return;}
  if(E.i!==aqui){s.getTracks().forEach(t=>t.stop());return;}
  fluxo=s;const g=grav=new MediaRecorder(s),partes=[];g.ondataavailable=e=>partes.push(e.data);
  g.onstop=()=>{s.getTracks().forEach(t=>t.stop());if(E.i!==aqui)return;fluxo=null;$('#mic').classList.remove('on');$('#ms').textContent='Toque para gravar de novo';
    const url=URL.createObjectURL(new Blob(partes,{type:g.mimeType}));
    $('#fbk').innerHTML='<p>Compare sua gravação com o modelo. Dá para entender cada palavra?</p><audio controls style="width:100%"></audio>';$('#fbk audio').src=url;
    E.res[p.id]={fala:1,grav:1,q:x.f,b:'Fala'};salvar();liberar();};
  g.start();$('#er').textContent='';$('#mic').classList.add('on');$('#ms').textContent='Gravando. Toque para parar';
  setTimeout(()=>{if(g.state==='recording')g.stop();},12000);
}

/* ---------- fim ---------- */
function relatorio(){
  const r=Object.values(E.res),ex=r.filter(q=>!q.fala),fa=r.filter(q=>q.fala),L=[`Resultado da aula de francês: ${aula.titulo} (${aula.id})`,`Tempo: ${Math.max(1,Math.round(E.seg/60))} min`,`Exercícios: ${ex.filter(q=>q.ok).length} de ${ex.length}`];
  const er=ex.filter(q=>!q.ok);if(er.length){L.push('Erros:');er.forEach(q=>L.push(`- [${q.b}] ${q.q} | respondi: ${q.resp} | certo: ${q.certo}`));}
  L.push('Fala:');if(!fa.length)L.push('- pulei');fa.forEach(q=>L.push(q.grav?`- ${q.q} | só gravei`:`- ${q.q} | ${q.n} de ${q.t} | o site ouviu: ${q.resp} | tentativas: ${q.vezes}`));
  if(E.erroMic)L.push('Aviso do microfone: '+E.erroMic);
  return L.join('\n');
}
async function fim(){
  const r=Object.values(E.res),ex=r.filter(q=>!q.fala),ok=ex.filter(q=>q.ok).length,er=ex.filter(q=>!q.ok);
  app.innerHTML=`<h2 tabindex="-1" style="margin-top:18px">Aula concluída</h2><p class="nota" style="margin:18px 0 4px">${ok}/${ex.length}</p><p class="sub">exercícios certos em ${Math.max(1,Math.round(E.seg/60))} min</p>
  ${er.length?`<div class="bloco">${er.map(q=>`<div class="linha"><div>${esc(q.q)}<br><span class="sub">Você: ${esc(q.resp)}</span><br><b>${esc(q.certo)}</b></div></div>`).join('')}</div>`:''}
  <p style="margin-top:14px">Copie o resultado e cole no chat do projeto. A próxima aula parte dos seus erros.</p>
  <button class="go" id="cp">Copiar resultado</button><button class="go2" id="sc" hidden>Marcar francês no Segundo Cérebro</button><div class="erro" id="er" aria-live="polite" style="color:var(--tx2)"></div><textarea id="ta" readonly aria-label="Resultado da aula" hidden></textarea>
  <button class="go2" id="re">Refazer a aula</button>`;
  scrollTo(0,0);
  $('#cp').onclick=async()=>{const t=relatorio();try{await navigator.clipboard.writeText(t);$('#er').textContent='Copiado. Agora cole no chat.';}catch(e){const a=$('#ta');a.hidden=false;a.value=t;a.focus();a.select();$('#er').textContent='Selecione o texto abaixo e copie.';}};
  $('#re').onclick=()=>{E={i:-1,res:{},seg:0};salvar();render();};
  if(!sb)return;
  try{const {data}=await sb.auth.getSession();const bt=$('#sc');if(!data.session||!bt)return;bt.hidden=false;
    bt.onclick=async()=>{const d=new Date(),dia=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      const {error}=await sb.from('checkins').upsert({user_id:data.session.user.id,dia,item:'frances',feito:true,nota:'Aula: '+aula.titulo},{onConflict:'user_id,dia,item'});
      $('#er').textContent=error?'Não deu para marcar. Tente de novo.':'Francês de hoje marcado.';};
  }catch(e){}
}

app.addEventListener('click',e=>{
  const a=e.target.closest('[data-a]');if(a){if(parar){parar();parar=null;}tocarOuAvisar(a.dataset.a,+(a.dataset.v||1));return;}
  const f=e.target.closest('[data-fila]');if(f){tocarFila(aula.blocos[passos[E.i].b].falas.map(q=>q.a),+f.dataset.fila);return;}
  const x=e.target.closest('[data-x]');if(!x)return;
  if(x.dataset.x==='volta'){E.i--;salvar();render();}else avancar();
});
setInterval(()=>{if(aula&&!document.hidden&&E.i>=0&&E.i<passos.length){E.seg++;if(E.seg%10===0)salvar();}},1000);
fetch(`aulas/${AULA}.json`).then(r=>{if(!r.ok)throw 0;return r.json();}).then(j=>{
  aula=j;montarPassos();try{const s=JSON.parse(localStorage.getItem(CHAVE));if(s&&s.res)E=s;}catch(e){}
  if(E.i>passos.length)E.i=passos.length;render();
}).catch(()=>{app.textContent='Não deu para carregar a aula. Confira a internet e recarregue a página.';});
