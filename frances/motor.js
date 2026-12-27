'use strict';
/* Lógica pura: datas, correção, revisão espaçada, métricas e plano. Sem tela, sem rede e com data sempre informada. */
const Motor=(()=>{
  const INTERVALOS=[1,3,7,14,30,60,120];
  const diaLocal=(ms,fuso)=>new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));
  const maisDias=(dia,n)=>{const [a,m,d]=dia.split('-').map(Number);return new Date(Date.UTC(a,m-1,d+n)).toISOString().slice(0,10);};
  const entre=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);

  /* ---------- correção de texto ---------- */
  const semAcento=s=>s.replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const limpar=s=>s.toLowerCase().normalize('NFC').replace(/[’`´ʼ]/g,"'").replace(/[.,!?;:«»"“”…()]/g,' ').replace(/(\d+)\s*h\s*(\d{2})?/g,(_,a,b)=>a+'h'+(b||'')+' ').replace(/\s*'\s*/g,"'").replace(/\s+/g,' ').trim();
  /* Pares em que o acento muda a palavra: a troca é erro, não detalhe de grafia. */
  const PARES=new Set(['a','ou','la','du','sur','mur','cote','notre','votre']);
  const SEM_RISCO=new Set(['cafe','the','cle','musee','sante','universite','epele']);
  function acentoMuda(alvo,dito){if(SEM_RISCO.has(semAcento(alvo)))return false;return PARES.has(semAcento(alvo))||(semAcento(alvo).endsWith('e')&&/é$/.test(alvo)!==/é$/.test(dito))||/ée?s?$/.test(alvo)&&!/ée?s?$/.test(dito);}
  function corrigirTexto(aceitas,resposta,estrito=false){
    const r=limpar(resposta);
    for(const a of aceitas)if(limpar(a)===r)return{res:'certo',obs:''};
    for(const a of aceitas){
      const A=limpar(a).split(' '),R=r.split(' ');
      if(A.length!==R.length||!A.every((w,i)=>semAcento(w)===semAcento(R[i])))continue;
      const dif=A.map((w,i)=>[w,R[i]]).filter(([x,y])=>x!==y);
      if(dif.some(([x,y])=>acentoMuda(x,y)))return{res:'parcial',obs:`O acento muda a palavra: ${dif.map(([x,y])=>`${x}, e não ${y}`).join('; ')}.`};
      return estrito?{res:'parcial',obs:`Você ouviu certo. No ditado, a grafia conta: ${dif.map(d=>d[0]).join(', ')}.`}:{res:'certo',obs:`Sentido correto, revise a grafia: ${dif.map(d=>d[0]).join(', ')}.`};
    }
    return{res:'errado',obs:''};
  }
  /* Resposta aberta: só diz quais informações reconheceu. Nunca vira acerto automático. */
  const verCriterios=(criterios,texto)=>{const t=semAcento(limpar(texto));return criterios.map(c=>({n:c.n,ok:c.re.some(p=>new RegExp(p).test(t))}));};
  function corrigir(x,resposta){
    if(x.t==='mc'||x.t==='esc')return{res:resposta===x.c?'certo':'errado',obs:''};
    if(x.t==='ord')return{res:x.r.some(r=>limpar(r)===limpar(resposta))?'certo':'errado',obs:''};
    if(x.t==='txt'||x.t==='dit')return corrigirTexto(x.r,resposta,x.t==='dit');
    return{res:'aberta',obs:''};
  }

  /* ---------- revisão espaçada: recalculada a partir dos eventos ---------- */
  const ordenar=evs=>[...new Map(evs.map(e=>[e.id,e])).values()].sort((a,b)=>a.em<b.em?-1:a.em>b.em?1:a.id<b.id?-1:1);
  const contestados=evs=>new Set(evs.filter(e=>e.tipo==='contesta').map(e=>e.d.alvo));
  function cartas(eventos){
    const C={},fora=contestados(eventos);
    for(const e of ordenar(eventos)){
      const d=e.d,k=d.k;if(!k)continue;
      if(e.tipo==='novo'){if(!C[k])C[k]={k,tipo:d.t,item:d.item,h:d.h,nivel:0,vence:maisDias(e.dia,1),acertos:0,erros:0,lapsos:0,dias:[],desde:e.dia,hist:[]};continue;}
      if(e.tipo==='adia'){if(C[k]){if(d.suspensa!==undefined)C[k].suspensa=d.suspensa;if(d.ate)C[k].vence=d.ate;}continue;}
      if(e.tipo!=='resp'||fora.has(e.id))continue;
      if(!['certo','errado','naosei','parcial'].includes(d.res))continue;
      let c=C[k];
      if(!c){if(d.res==='certo'&&!d.ajuda)continue;c=C[k]={k,tipo:'item',item:d.item,h:d.h,nivel:0,vence:maisDias(e.dia,1),acertos:0,erros:0,lapsos:0,dias:[],desde:e.dia,hist:[]};if(d.res!=='certo')c.erros=1;c.ultimo=d.item;c.hist.push([e.dia,d.res]);continue;}
      c.ultimo=d.item;c.hist.push([e.dia,d.res]);
      if(d.res==='errado'||d.res==='naosei'){if(d.prim!==false)c.erros++;if(c.nivel>0)c.lapsos++;c.nivel=0;c.vence=maisDias(e.dia,1);c.dias=[];}
      else if(d.res==='parcial'||d.ajuda){if(e.dia>=c.vence)c.vence=maisDias(e.dia,1);}
      else if(e.dia>=c.vence){ /* antes do vencimento, repetir não adianta estágio */
        c.acertos++;if(!c.dias.includes(e.dia))c.dias.push(e.dia);
        c.nivel=Math.min(INTERVALOS.length-1,c.nivel+1);c.vence=maisDias(e.dia,INTERVALOS[d.dificil?c.nivel-1:c.nivel]);
      }
    }
    for(const c of Object.values(C))c.resolvida=c.erros>0&&c.dias.length>=2;
    return C;
  }
  const fila=(C,hoje)=>Object.values(C).filter(c=>!c.suspensa&&c.vence<=hoje).sort((a,b)=>b.erros-a.erros||(a.vence<b.vence?-1:a.vence>b.vence?1:a.k<b.k?-1:1));
  /* Depois de uma pausa, o atraso é diluído em vez de cair todo no mesmo dia. */
  const cotaRevisao=(n,minutos)=>Math.min(n,Math.max(3,Math.round(minutos*.3*60/25)));

  /* ---------- métricas ---------- */
  function validas(eventos){const f=contestados(eventos);return ordenar(eventos).filter(e=>e.tipo==='resp'&&!f.has(e.id)&&e.d.prim!==false&&e.d.aval==='auto'&&['certo','errado','naosei','parcial'].includes(e.d.res));}
  const taxa=(n,d)=>({n,d,v:d?n/d:null});
  const independente=evs=>{const v=validas(evs);return taxa(v.filter(e=>e.d.res==='certo'&&!e.d.ajuda).length,v.length);};
  const primeiraEscuta=evs=>{const v=validas(evs).filter(e=>e.d.h==='escuta'&&e.d.reps>0),ok=v.filter(e=>e.d.res==='certo'&&!e.d.ajuda);return{primeira:taxa(ok.filter(e=>e.d.reps===1&&!e.d.lento).length,v.length),total:taxa(ok.length,v.length)};};
  const retencao=evs=>{const f=contestados(evs),v=ordenar(evs).filter(e=>e.tipo==='resp'&&e.d.modo==='rev'&&!f.has(e.id)&&e.d.prim!==false&&['certo','errado','naosei','parcial'].includes(e.d.res)),g=a=>{const q=v.filter(e=>e.d.aval===a);return taxa(q.filter(e=>e.d.res==='certo'&&!e.d.ajuda).length,q.length);};return{auto:g('auto'),autoav:g('autoav')};};
  function porHabilidade(evs){const o={};for(const e of validas(evs))(o[e.d.h]=o[e.d.h]||[]).push(e);return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,taxa(v.filter(e=>e.d.res==='certo'&&!e.d.ajuda).length,v.length)]));}
  /* Limiares: menos de 60% nas últimas 10 pede apoio; 85% em dois dias pede desafio. */
  function ajuste(evs,h){const v=validas(evs).filter(e=>e.d.h===h).slice(-10);if(v.length<10)return'medir';const ok=v.filter(e=>e.d.res==='certo'&&!e.d.ajuda),t=ok.length/10;return t<.6?'apoio':t>=.85&&new Set(ok.map(e=>e.dia)).size>=2?'desafio':'variar';}
  const sequencia=(dias,hoje)=>{const s=new Set(dias);let d=s.has(hoje)?hoje:maisDias(hoje,-1),n=0;while(s.has(d)){n++;d=maisDias(d,-1);}return n;};

  /* ---------- plano do dia ---------- */
  function plano({eventos,hoje,minutos,aulas,feitas,andamento}){
    const C=cartas(eventos),f=fila(C,hoje),nRev=cotaRevisao(f.length,minutos),porque=[];
    const prox=andamento||aulas.find(a=>!feitas.has(a.id))||null;
    if(nRev)porque.push(`${nRev} ${nRev===1?'item venceu':'itens venceram'} na revisão${f.length>nRev?`, e outros ${f.length-nRev} ficam para os próximos dias`:''}.`);
    const er=f.slice(0,nRev).filter(c=>c.erros>1).length;if(er)porque.push(`${er} ${er===1?'deles você errou':'deles você errou'} mais de uma vez.`);
    if(prox)porque.push(andamento?'Você parou no meio desta aula.':'É a próxima aula da sua trilha.');
    for(const h of ['escuta','gramatica'])if(ajuste(eventos,h)==='apoio')porque.push(`Sua taxa em ${h==='escuta'?'escuta':'gramática'} está abaixo de 60% nas últimas 10 respostas, então vale usar as pistas.`);
    return{rev:f.slice(0,nRev).map(c=>c.k),pendentes:f.length,aula:prox,porque};
  }
  /* Embaralha sempre igual para a mesma semente, para a retomada não mudar a ordem. */
  function embaralhar(a,semente){a=[...a];let h=2166136261;for(const c of semente)h=Math.imul(h^c.charCodeAt(0),16777619);for(let i=a.length-1;i>0;i--){h=Math.imul(h^h>>>15,2246822507);h^=h>>>13;const j=(h>>>0)%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
  return{INTERVALOS,diaLocal,maisDias,entre,semAcento,limpar,corrigirTexto,verCriterios,corrigir,cartas,fila,cotaRevisao,validas,independente,primeiraEscuta,retencao,porHabilidade,ajuste,sequencia,plano,embaralhar,ordenar,contestados};
})();
if(typeof module!=='undefined')module.exports=Motor;
