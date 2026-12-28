'use strict';
/* Palavras com imagem: cartões por tema, treino guiado e as mesmas revisões do resto do app.
   As questões não existem prontas: nascem do id. fig/ID/m = imagem → palavra, /e = som → imagem, /t = imagem → escrever. */
const FONTE_FIG='Palavras com imagem';
const TEMAS_FIG=[['nourriture','Comida'],['fruits','Frutas e verduras'],['boissons','Bebidas'],['cuisine','Cozinha'],['maison','Casa'],['vetements','Roupas'],['corps','Corpo'],['sante','Saúde'],['hygiene','Higiene'],['famille','Pessoas e família'],['emotions','Emoções'],['actions','Ações'],['adjectifs','Como é'],['formes','Cores e formas'],['nombres','Números e tempo'],['animaux','Animais'],['nature','Natureza'],['meteo','Clima'],['ville','Cidade'],['transport','Transporte'],['voyage','Viagem'],['argent','Compras e dinheiro'],['metiers','Profissões'],['ecole','Escola e escritório'],['techno','Tecnologia'],['outils','Ferramentas'],['sport','Esporte'],['arts','Música e arte'],['fetes','Festas e jogos'],['pays','Países'],['sciences','Ciências'],['societe','Sociedade']];
const FIG={lista:[],por:{},tema:{},fr:{}};
const normF=s=>Motor.limpar(s).replace(/^(le|la|les|un|une|des) |^l'/,'');
const semArtigo=f=>f.replace(/^(le|la|les) |^l'/i,'');
const tokens=s=>new Set(Motor.semAcento(Motor.limpar(s)).split(/[^a-z]+/).filter(w=>w.length>3));
const figImg=(w,c='',alt='')=>`<img class="fig ${c}" src="img/${w.img}.webp" alt="${esc(alt)}" width="300" height="300" loading="lazy" decoding="async">`;
function carregarFig(L){
  for(const [img,f,p,tema,nivel,o,a] of L){const w={id:'fig/'+img,img,f,p,tema,nivel,o,a,e:'',aula:FONTE_FIG};FIG.lista.push(w);FIG.por[w.id]=w;CT.vocab[w.id]=w;(FIG.tema[tema]=FIG.tema[tema]||[]).push(w);(FIG.fr[normF(f)]=FIG.fr[normF(f)]||[]).push(w);}
  /* As palavras das aulas ganham a imagem quando o francês é o mesmo e a tradução também bate. */
  for(const w of Object.values(CT.vocab)){if(w.img)continue;const t=tokens(w.p),p0=Motor.limpar(w.p.split(',')[0]);const m=(FIG.fr[normF(w.f)]||[]).find(x=>Motor.limpar(x.p.split(',')[0])===p0||[...tokens(x.p)].some(k=>t.has(k)));if(m)w.img=m.img;}
}
/* Alternativas do mesmo tema, sem sinônimos nem palavras que se contenham. */
function distrai(w,semente,n=3){
  const pt=tokens(w.p),ff=tokens(w.f),p0=Motor.limpar(w.p),ok=x=>x.id!==w.id&&Motor.limpar(x.p)!==p0&&![...tokens(x.p)].some(k=>pt.has(k))&&![...tokens(x.f)].some(k=>ff.has(k)),forma=x=>/^(le|la|les) |^l'/i.test(x.f)===/^(le|la|les) |^l'/i.test(w.f);
  const faixa=['A1','A2','B1','B2','C1'].indexOf(w.nivel),perto=x=>Math.abs(['A1','A2','B1','B2','C1'].indexOf(x.nivel)-faixa)<=1;
  const T=Motor.embaralhar(FIG.tema[w.tema].filter(x=>ok(x)&&forma(x)),semente),a=[...T.filter(perto),...T.filter(x=>!perto(x))];
  if(a.length<n)a.push(...Motor.embaralhar(FIG.lista.filter(x=>x.tema!==w.tema&&ok(x)&&forma(x)),semente).slice(0,n));
  const r=[];for(const x of a){if(r.length===n)break;if(!r.some(y=>Motor.limpar(y.p)===Motor.limpar(x.p)||normF(y.f)===normF(x.f)))r.push(x);}return r;
}
function itemFig(w,t){
  const id=`${w.id}/${t}`,ex=`${w.f}: ${w.p}.${w.o?` ${notaFig(w)}`:''}`,D3=t==='t'?[]:distrai(w,id);
  if(t==='m')return{t:'mc',id,k:w.id,q:'Qual é a palavra?',img:w.img,op:[w.f,...D3.map(x=>x.f)],c:0,ex,a:w.a};
  if(t==='e')return{t:'esc',id,k:w.id,q:'Ouça e toque na imagem certa.',figs:[w,...D3],op:[w.f,...D3.map(x=>x.f)],c:0,ex,a:w.a};
  const art=semArtigo(w.f)!==w.f;return{t:'txt',id,k:w.id,q:`Escreva em francês: ${w.p}`,img:w.img,r:[w.f],sem:art?semArtigo(w.f):null,d:art?'com o artigo':'uma palavra ou expressão',ex,a:w.a,pista:`Começa com “${semArtigo(w.f)[0]}” e tem ${plural(semArtigo(w.f).replace(/[^\p{L}]/gu,'').length,'letra','letras')}.`};
}
const GEN={m:'Masculino',f:'Feminino',mf:'Serve para os dois gêneros'};
function notaFig(w){const m=/^(mf|m|f)\b[;,. ]*(.*)$/.exec(w.o||'');const t=m?[GEN[m[1]],m[2]].filter(Boolean).join('. '):w.o||'';return t?t[0].toUpperCase()+t.slice(1).replace(/\.?$/,'.'):'';}
/* Chamado pelo resolver() da sessão. */
function resolverFig(b,p){
  const m=/^(fig\/\d+)(?:\/([met]))?(#pal|#carta)?$/.exec(b),w=m&&FIG.por[m[1]];if(!w)return null;
  if(!m[2])return{...p,v:m[3]==='#carta'?'carta':'palavra',w,aula:w.aula,nome:m[3]==='#carta'?'Revisão':'Palavra nova'};
  return{...p,v:'item',x:itemFig(w,m[2]),h:m[2]==='e'?'escuta':'vocabulario',aula:w.aula,nome:p.modo==='rev'?'Revisão':p.modo==='refaz'?'De novo, com o que você viu':{m:'Reconhecer',e:'Ouvir',t:'Escrever'}[m[2]]};
}
/* Na revisão, a dificuldade sobe com o estágio: reconhecer, ouvir, escrever. */
const revisaoFig=(c,semSom)=>{const k=c.k,n=c.nivel;return`v~${k}/${n>=3?'t':n===0?'m':n===1?(semSom?'m':'e'):(c.erros?'m':'t')}`;};

const estadoFig=()=>{const C=Motor.cartas(D.eventos),h=D.hoje(),v=FIG.lista.filter(w=>C[w.id]);return{C,vistas:new Set(v.map(w=>w.id)),vence:v.filter(w=>!C[w.id].suspensa&&C[w.id].vence<=h),fixas:v.filter(w=>C[w.id].nivel>=4||C[w.id].sabia).length};};
let cfgF={n:10,nv:'A1',b:'',lim:60,cobre:false};
const nivelF=()=>[...['A1','A2','B1','B2','C1'].map(n=>[n,n]),['todos','Todos']];
/* As próximas: primeiro o nível pedido, em ordem fixa que mistura os temas. */
function proximasFig(n,tema){const v=estadoFig().vistas;return Motor.embaralhar(FIG.lista,'ordem').filter(w=>!v.has(w.id)&&(!tema||w.tema===tema)&&(cfgF.nv==='todos'||w.nivel===cfgF.nv)).sort((a,b)=>a.nivel<b.nivel?-1:a.nivel>b.nivel?1:0).slice(0,n);}
function aprenderFig(tema){
  const l=proximasFig(cfgF.n,tema);if(!l.length)return avisar('Você já viu todas as palavras deste filtro. Troque o nível ou o tema.');
  const m=modos(),o=[],mis=a=>Motor.embaralhar(a,novoId());
  for(let i=0;i<l.length;i+=5){const g=l.slice(i,i+5);o.push(...g.map(w=>w.id+'#pal'),...mis(g).map(w=>w.id+'/m'),...(m.semSom?[]:mis(g).map(w=>w.id+'/e')));}
  o.push(...mis(l).map(w=>w.id+'/t'));comecar({chave:'palavras',titulo:'Palavras novas',ordem:o,...m});
}
function testarFig(l){const m=modos(),T=m.semSom?['m','t']:['m','e','t'];comecar({chave:'palavras',titulo:'Teste de palavras',ordem:Motor.embaralhar(l,novoId()).slice(0,cfgF.n).map((w,i)=>`t~${w.id}/${T[i%T.length]}`),...m});}
const cartaoFig=(w,v)=>`<button class="cf ${cfgF.cobre?'cb':''}" data-fig="${w.id}" ${cfgF.cobre?`aria-label="Imagem. Toque para ver a palavra"`:''}>${figImg(w)}<b lang="fr">${esc(w.f)}</b><span>${esc(w.p)}</span>${v.has(w.id)?ic('check'):''}</button>`;
const ligarCartoes=()=>$$('[data-fig]').forEach(b=>b.onclick=()=>{b.classList.remove('cb');b.removeAttribute('aria-label');$$('.cf.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');ouvirUm(FIG.por[b.dataset.fig].a);});
function mostrarGrade(l,v,on){const el=$('#gr');el.innerHTML=l.length?`<div class="grade">${l.slice(0,cfgF.lim).map(w=>cartaoFig(w,v)).join('')}</div>${l.length>cfgF.lim?`<button class="go2" id="ma">Ver mais ${Math.min(60,l.length-cfgF.lim)} de ${l.length-cfgF.lim}</button>`:''}`:'<p class="sub">Nenhuma palavra encontrada.</p>';ligarCartoes();if($('#ma'))$('#ma').onclick=()=>{cfgF.lim+=60;on();};}
function telaPalavras(tema){
  const E=estadoFig(),v=E.vistas,an=D.docs['and:palavras'],par=an&&!an.apagado&&an.dados.ordem;cfgF.lim=60;
  if(tema){const T=FIG.tema[tema]||[],nome=TEMAS_FIG.find(t=>t[0]===tema)[1],l=()=>T.filter(w=>cfgF.nv==='todos'||w.nivel===cfgF.nv).sort((a,b)=>a.nivel<b.nivel?-1:a.nivel>b.nivel?1:0),des=()=>mostrarGrade(l(),v,des),nn=proximasFig(cfgF.n,tema).length;
    app.innerHTML=volta(nome,`${T.filter(w=>v.has(w.id)).length} de ${T.length} já estudadas`)+escolha('fnv',nivelF(),cfgF.nv)+`<div class="duas"><button class="go" id="ap1" ${nn?'':'disabled'}>${nn?`Aprender ${nn}`:'Todas estudadas'}</button><button class="go2" id="te" ${l().length>3?'':'disabled'}>Testar</button></div><div class="erro" id="er" aria-live="polite"></div><div class="chips"><button class="chip" id="co" aria-pressed="${cfgF.cobre}">esconder as palavras</button></div><p class="sub">Toque numa imagem para ouvir.</p><div id="gr"></div>`;
    $$('[data-c="fnv"]').forEach(b=>b.onclick=()=>{cfgF.nv=b.dataset.v;telaPalavras(tema);});$('#ap1').onclick=()=>aprenderFig(tema);$('#te').onclick=()=>testarFig(l());$('#co').onclick=()=>{cfgF.cobre=!cfgF.cobre;$('#co').setAttribute('aria-pressed',cfgF.cobre);des();};des();return;}
  const nn=proximasFig(cfgF.n).length;
  app.innerHTML=volta('Palavras com imagem',`${v.size} de ${FIG.lista.length} estudadas`)+`<section class="foco">${par?`<h2>${esc(an.dados.titulo)}</h2><p class="sub">Você parou na etapa ${an.dados.i+1} de ${an.dados.ordem.length}.</p><button class="go" id="cn">Continuar</button><button class="lk" id="ds">Descartar e começar outro</button>`
    :`<h2>${nn?`Aprender ${plural(nn,'palavra nova','palavras novas')}`:'Você estudou todas deste nível'}</h2><p class="sub">Ver, reconhecer, ouvir e escrever. Cerca de ${Math.max(1,Math.round(nn*.8))} min.</p>${escolha('fn',[5,10,15,20].map(n=>[String(n),String(n)]),String(cfgF.n))}${escolha('fnv',nivelF(),cfgF.nv)}<button class="go" id="ap1" ${nn?'':'disabled'}>Começar</button>`}${E.vence.length?`<button class="go2" id="rf">Revisar ${plural(E.vence.length,'palavra','palavras')}</button>`:''}</section><div class="erro" id="er" aria-live="polite"></div>
  <label for="bf">Procurar em francês ou português</label><input id="bf" type="search" autocapitalize="off" autocorrect="off" value="${esc(cfgF.b)}"><div id="gr"></div><div id="te"><section class="tab"><h3>Temas</h3><div class="grade t2">${TEMAS_FIG.filter(([t])=>FIG.tema[t]).map(([t,n])=>{const T=FIG.tema[t],c=T.find(w=>w.nivel==='A1')||T[0];return`<button class="cf" data-tema="${t}">${figImg(c)}<b>${n}</b><span>${T.filter(w=>v.has(w.id)).length} de ${T.length}</span></button>`;}).join('')}</div></section></div>
  <p class="sub">Imagens: Sergio Palao para o <a href="https://arasaac.org" target="_blank" rel="noopener">ARASAAC</a>, propriedade do Governo de Aragão, licença CC BY-NC-SA. Sete são do Mulberry Symbols, CC BY-SA.</p>`;
  if($('#cn')){$('#cn').onclick=()=>retomar('palavras');$('#ds').onclick=async()=>{await D.doc('and:palavras',{},true);telaPalavras();};}else $('#ap1').onclick=()=>aprenderFig();
  $$('[data-c="fn"]').forEach(b=>b.onclick=()=>{cfgF.n=+b.dataset.v;telaPalavras();});$$('[data-c="fnv"]').forEach(b=>b.onclick=()=>{cfgF.nv=b.dataset.v;telaPalavras();});
  if($('#rf'))$('#rf').onclick=()=>{const m=modos();comecar({chave:'revisao',titulo:'Revisão de palavras',ordem:Motor.embaralhar(E.vence,novoId()).slice(0,30).map(w=>revisaoFig(E.C[w.id],m.semSom)),...m});};
  $$('[data-tema]').forEach(b=>b.onclick=()=>{sub=['palavras',b.dataset.tema];mostrar();scrollTo(0,0);});
  const busca=()=>{const q=Motor.semAcento(cfgF.b.trim().toLowerCase());$('#te').hidden=!!q;if(!q){$('#gr').innerHTML='';return;}const nota=w=>{const f=Motor.semAcento(normF(w.f)),p=Motor.semAcento(w.p.toLowerCase());return f===q||p===q?0:f.startsWith(q)||p.startsWith(q)?1:f.includes(q)||p.includes(q)?2:9;};mostrarGrade(FIG.lista.map(w=>[nota(w),w]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),v,busca);};
  $('#bf').oninput=e=>{cfgF.b=e.target.value;cfgF.lim=60;busca();};busca();
}
/* Cartão de palavra nova. "Já sei" pula os exercícios e agenda uma conferência para daqui a 30 dias. */
function pPalavraFig(p){const w=p.w,n=notaFig(w);
  app.innerHTML=topo(p)+`<div class="verbete fg">${figImg(w,'g')}<h1>${fr(w.f)}</h1><p class="grande">${esc(w.p)}</p>${n?`<p class="sub">${esc(n)}</p>`:''}</div>${S.semSom?'':ouvirBts(w.a)}`+pe('<div class="duas"><button class="go2" id="js">Já sei esta</button><button class="go" id="vf">Continuar</button></div>');
  if(!S.semSom)ouvirUm(w.a);let foi=false;
  const vai=async sabe=>{if(foi)return;foi=true;try{if(!Motor.cartas(D.eventos)[w.id])await D.evento('novo',{k:w.id,t:'vocab',item:w.id,h:'vocabulario'});
      if(sabe){await D.evento('adia',{k:w.id,ate:Motor.maisDias(D.hoje(),30)});S.ordem=S.ordem.filter((id,i)=>i<=S.i||!base(id).startsWith(w.id+'/'));}seguir();}
    catch(_){foi=false;avisar('Não foi possível salvar. Libere espaço no iPhone e toque de novo.');}};
  $('#vf').onclick=()=>vai(false);$('#js').onclick=()=>vai(true);}
