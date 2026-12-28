// Confere os pacotes publicados e conta o que existe. Uso: node testes/conteudo.mjs
import fs from 'node:fs';import {createRequire} from 'node:module';const M=createRequire(import.meta.url)('../motor.js');
const ler=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url))),curso=ler('curso.json'),ids=new Set(),er=[],midia=new Set(),tab=[],enun=new Map();
for(const nv of curso.niveis){const c={nivel:nv.id,aulas:0,questoes:0,producoes:0,falas:0,expressoes:0,textos:0,palavrasNosTextos:0};
  const P=ler(`pacotes/${nv.id}.json`);if(P.map(a=>a.id).join()!==nv.blocos.flatMap(b=>b.aulas).join())er.push(nv.id+': pacote fora de ordem ou incompleto');
  for(const a of P){c.aulas++;const som=(x,o)=>{if(!x)return er.push(`${a.id}: ${o} sem áudio`);midia.add(x);if(!fs.existsSync(new URL(`../som/${x}.mp3`,import.meta.url)))er.push('falta som/'+x);};
    for(const b of [...a.blocos,...(a.transferencia?[a.transferencia]:[])]){if(b.falas)c.textos++;
      (b.falas||[]).forEach(f=>{c.palavrasNosTextos+=f.f.split(/\s+/).length;som(f.a,f.f);if(!f.p)er.push(a.id+': fala sem tradução');});(b.tabelas||(b.tabela?[{l:b.tabela}]:[])).forEach(t=>t.l.forEach(l=>som(l[2],l[1])));
      (b.vocab||[]).forEach(w=>{c.expressoes++;som(w.a,w.f);if(ids.has(w.id))er.push('id repetido '+w.id);ids.add(w.id);});
      for(const x of b.itens||[]){if(!x.id||ids.has(x.id))er.push('id repetido ou ausente '+x.id);ids.add(x.id);x.t==='aberta'?c.producoes++:['rep','resp'].includes(x.t)?c.falas++:c.questoes++;
        if(x.a)som(x.a,x.id);else if(['dit','esc','rep','resp'].includes(x.t))er.push(x.id+': sem áudio');
        if(['mc','esc'].includes(x.t)){if(!(x.c in x.op))er.push(x.id+': sem gabarito');if(new Set(x.op.map(M.limpar)).size!==x.op.length)er.push(x.id+': alternativas iguais');if(!x.ex)er.push(x.id+': sem comentário');if(x.t==='mc'&&x.q.includes('___')){const k=M.limpar(x.q);if(enun.has(k))er.push(`${x.id}: mesmo enunciado de ${enun.get(k)}`);enun.set(k,x.id);}}
        if(['txt','dit'].includes(x.t)&&(!x.r?.length||!x.ex))er.push(x.id+': sem resposta');
        if(['txt','dit'].includes(x.t)&&M.corrigir(x,x.r[0]).res!=='certo')er.push(x.id+': o gabarito não passa na correção');
        if(x.t==='ord'&&!x.r.every(r=>M.limpar(r).split(' ').sort().join(' ')===M.limpar(x.w.join(' ')).split(' ').sort().join(' ')))er.push(x.id+': palavras não montam a resposta');
        if(x.t==='aberta'){if(!x.pista)er.push(x.id+': sem pista');M.verCriterios(x.crit,x.m).filter(q=>!q.ok).forEach(q=>er.push(`${x.id}: o modelo não cumpre "${q.n}"`));}}}}
  tab.push(c);}
for(const [i,f,p,t,n,o,a] of ler('palavras.json')){if(!f||!p||!t||!n)er.push('palavra incompleta '+i);midia.add(a);if(!fs.existsSync(new URL(`../som/${a}.mp3`,import.meta.url)))er.push('falta som de '+f);if(!fs.existsSync(new URL(`../img/${i}.webp`,import.meta.url)))er.push('falta imagem de '+f);}
console.table(tab);const s=k=>tab.reduce((t,c)=>t+c[k],0);console.log({aulas:s('aulas'),questoes:s('questoes'),producoes:s('producoes'),expressoes:s('expressoes'),audios:midia.size});
for(const c of ler('cenas.json'))c.turnos.forEach((t,i)=>M.verCriterios(t.crit,t.m).filter(q=>!q.ok).forEach(q=>er.push(`cena ${c.id} turno ${i+1}: modelo não cumpre "${q.n}"`)));
if(er.length){console.error(er.slice(0,60).join('\n'),'\n'+er.length,'erros');process.exit(1);}console.log('Conteúdo válido');
