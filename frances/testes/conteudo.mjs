// Valida os pacotes e conta o que existe de verdade. Uso: node testes/conteudo.mjs
import fs from 'node:fs';import {createRequire} from 'node:module';const M=createRequire(import.meta.url)('../motor.js');
const ler=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url))),curso=ler('curso.json'),ids=new Set(),er=[],n={},midia=new Set();let semCom=0,vocab=0,falas=0,missoes=0;
const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
for(const id of curso.blocos.flatMap(b=>b.aulas)){
  const a=ler(`aulas/${id}.json`),som=(x,o)=>{if(!x){er.push(`${id}: ${o} sem áudio`);return;}const f=`audio/${id}/${x}.mp3`;midia.add(f);if(!fs.existsSync(new URL('../'+f,import.meta.url)))er.push('falta '+f);};
  if(a.id!==id)er.push(id+': id diferente');if(!a.objetivo)er.push(id+': sem objetivo');if(!sw.includes(`'${id}'`))er.push(id+': fora do sw.js');if(a.missao)missoes++;
  for(const b of [...a.blocos,...(a.transferencia?[a.transferencia]:[])]){
    (b.falas||[]).forEach(f=>{falas++;som(f.a,f.f);if(!f.p)er.push(id+': fala sem tradução');});(b.tabelas||(b.tabela?[{l:b.tabela}]:[])).forEach(t=>t.l.forEach(l=>som(l[2],l[1])));
    (b.vocab||[]).forEach(w=>{vocab++;som(w.a,w.f);if(ids.has(w.id))er.push('id repetido '+w.id);ids.add(w.id);});
    for(const x of b.itens||[]){
      if(!x.id||ids.has(x.id))er.push('id repetido ou ausente '+x.id);ids.add(x.id);n[x.t]=(n[x.t]||0)+1;
      if(x.a)som(x.a,x.id);
      if(['mc','esc'].includes(x.t)){if(!(x.c in x.op))er.push(x.id+': sem gabarito');if(new Set(x.op.map(M.limpar)).size!==x.op.length)er.push(x.id+': alternativas iguais');if(!x.ex)er.push(x.id+': sem comentário');if(x.com?x.com.length!==x.op.length:!++semCom)er.push(x.id+': comentários incompletos');}
      if(['txt','dit'].includes(x.t)&&(!x.r?.length||!x.ex))er.push(x.id+': sem resposta');
      if(x.t==='ord'&&!x.r.every(r=>M.limpar(r).split(' ').sort().join(' ')===M.limpar(x.w.join(' ')).split(' ').sort().join(' ')))er.push(x.id+': palavras não montam a resposta');
      if(x.t==='aberta'){if(!x.pista)er.push(x.id+': sem pista');M.verCriterios(x.crit,x.m).filter(c=>!c.ok).forEach(c=>er.push(`${x.id}: o próprio modelo não cumpre "${c.n}"`));}
      if(x.guiadaSe&&!ids.has(x.guiadaSe))er.push(x.id+': referência quebrada');}}
}
for(const c of ler('cenas.json'))c.turnos.forEach((t,i)=>M.verCriterios(t.crit,t.m).filter(q=>!q.ok).forEach(q=>er.push(`cena ${c.id} turno ${i+1}: modelo não cumpre "${q.n}"`)));
const q=Object.entries(n).filter(([t])=>!['aberta','rep','resp'].includes(t)).reduce((s,[,v])=>s+v,0);
console.log({aulas:curso.blocos.flatMap(b=>b.aulas).length,missoes,questoesCorrigiveis:q,producoes:n.aberta,falasNoMicrofone:n.rep+n.resp,expressoes:vocab,falasDeDialogo:falas,arquivosDeAudioSintetico:midia.size,gravacoesHumanas:0,semComentarioPorAlternativa:semCom,tipos:n});
if(er.length){console.error(er.join('\n'));process.exit(1);}console.log('Conteúdo válido');
