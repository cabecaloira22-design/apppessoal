'use strict';
/* Tudo é gravado primeiro no aparelho (IndexedDB), junto com a pendência de envio, e depois na conta. */
const agora=()=>Date.now()+(window.__relogio||0);
const novoId=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));
const pedir=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
let sb=null;try{sb=window.supabase.createClient(CONFIG.supabaseUrl,CONFIG.supabaseChave);}catch(e){}
const local={get(k){try{return localStorage.getItem('ademain:'+k);}catch(e){return null;}},set(k,v){try{v===null?localStorage.removeItem('ademain:'+k):localStorage.setItem('ademain:'+k,v);}catch(e){}}};

const D={
  uid:null,db:null,eventos:[],docs:{},fila:0,estado:'local',ultima:null,falha:false,aoMudar(){},
  get perfil(){const p=this.docs.perfil;return p&&!p.apagado?p.dados:null;},
  fuso(){return this.perfil&&this.perfil.fuso||CONFIG.fusoPadrao;},
  hoje(){return Motor.diaLocal(agora(),this.fuso());},
  aparelho(){let a=local.get('aparelho');if(!a){a=novoId().slice(0,8);local.set('aparelho',a);}return a;},

  async abrir(uid){
    if(this.db)this.db.close();
    const r=indexedDB.open(`ademain:${uid}:${CONFIG.curso}`,1);
    r.onupgradeneeded=()=>{const b=r.result;b.createObjectStore('eventos',{keyPath:'id'});b.createObjectStore('docs',{keyPath:'chave'});b.createObjectStore('fila',{keyPath:'k'});b.createObjectStore('meta',{keyPath:'k'});};
    this.db=await pedir(r);this.uid=uid;
    const t=this.db.transaction(['eventos','docs','fila','meta']);
    const [e,d,f,m]=await Promise.all([pedir(t.objectStore('eventos').getAll()),pedir(t.objectStore('docs').getAll()),pedir(t.objectStore('fila').count()),pedir(t.objectStore('meta').get('ultima'))]);
    this.eventos=e;this.docs=Object.fromEntries(d.map(x=>[x.chave,x]));this.fila=f;this.ultima=m?m.v:null;this.estado=f?'pendente':'salvo';
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  },
  /* Uma transação só: ou grava o dado e a pendência, ou não grava nada. */
  gravar(lojas,fn){return new Promise((ok,no)=>{let t;try{t=this.db.transaction(lojas,'readwrite');}catch(e){return no(e);}t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error);fn(n=>t.objectStore(n));});},
  async evento(tipo,d){
    const e={id:novoId(),tipo,em:new Date(agora()).toISOString(),dia:this.hoje(),d};
    try{await this.gravar(['eventos','fila'],s=>{s('eventos').put(e);s('fila').put({k:'e:'+e.id});});this.eventos.push(e);this.fila++;this.falha=false;}
    catch(x){this.falha=true;this.aoMudar();throw x;}
    this.marcar();return e;
  },
  async doc(chave,dados,apagado=false){
    const a=this.docs[chave],x={chave,dados,apagado,base:a?a.base:0,mexeu:agora()};
    try{await this.gravar(['docs','fila'],s=>{s('docs').put(x);s('fila').put({k:'d:'+chave});});this.docs[chave]=x;this.falha=false;}
    catch(e){this.falha=true;this.aoMudar();throw e;}
    this.marcar();
  },
  lista(prefixo){return Object.values(this.docs).filter(d=>d.chave.startsWith(prefixo)&&!d.apagado).sort((a,b)=>(b.dados.criado||0)-(a.dados.criado||0));},
  /* Tempo: um documento por dia e aparelho, para dois celulares somarem em vez de se sobrescreverem. */
  segundos(dia){let s=0;for(const d of Object.values(this.docs))if(d.chave.startsWith(`tempo:${dia}:`))s+=d.dados.s||0;return s;},
  somar(s){const k=`tempo:${this.hoje()}:${this.aparelho()}`,a=this.docs[k];return this.doc(k,{s:(a?a.dados.s:0)+s});},
  diasEstudados(min=60){const o={};for(const d of Object.values(this.docs))if(d.chave.startsWith('tempo:')){const k=d.chave.split(':')[1];o[k]=(o[k]||0)+d.dados.s;}return Object.keys(o).filter(k=>o[k]>=min);},

  marcar(){if(this.estado!=='sincronizando')this.estado='pendente';this.aoMudar();clearTimeout(this.t);this.t=setTimeout(()=>this.sincronizar(),1500);},
  async sincronizar(){
    if(!sb||!this.uid||!this.db)return;
    if(this.rodando)return this.rodando;
    this.rodando=(async()=>{
      const uid=this.uid;
      try{
        const {data}=await sb.auth.getSession();
        if(!data.session||data.session.user.id!==uid){this.semSessao=navigator.onLine;throw new Error('sem sessão');}
        this.semSessao=false;this.estado='sincronizando';this.aoMudar();
        await this.subir();await this.baixar();
        const f=await pedir(this.db.transaction('fila').objectStore('fila').count());this.fila=f;
        this.ultima=agora();await this.gravar(['meta'],s=>s('meta').put({k:'ultima',v:this.ultima}));
        this.estado=f?'pendente':'salvo';if(f){clearTimeout(this.t);this.t=setTimeout(()=>this.sincronizar(),1500);}
      }catch(e){this.estado='pendente';}
    })();
    try{await this.rodando;}finally{this.rodando=null;this.aoMudar();}
  },
  async subir(){
    const ks=(await pedir(this.db.transaction('fila').objectStore('fila').getAll())).map(x=>x.k),mapa=new Map(this.eventos.map(e=>[e.id,e]));
    const ev=ks.filter(k=>k[0]==='e').map(k=>mapa.get(k.slice(2))).filter(Boolean);
    for(let i=0;i<ev.length;i+=200){
      const lote=ev.slice(i,i+200),{error}=await sb.from('ademain_eventos').upsert(lote.map(({id,tipo,em,dia,d})=>({id,tipo,em,dia,d,curso:CONFIG.curso,user_id:this.uid})),{onConflict:'id',ignoreDuplicates:true});
      if(error)throw error;await this.gravar(['fila'],s=>lote.forEach(e=>s('fila').delete('e:'+e.id)));
    }
    for(const k of ks.filter(k=>k[0]==='d')){
      const chave=k.slice(2),x=this.docs[chave];if(!x)continue;
      const {data,error}=await sb.rpc('ademain_salvar_doc',{p_curso:CONFIG.curso,p_chave:chave,p_dados:x.dados,p_base:x.base,p_apagado:x.apagado});
      if(error)throw error;const r=data[0];if(!r)continue;
      const mudou=this.docs[chave]!==x;
      if(r.gravou){const n={...this.docs[chave],base:r.versao};this.docs[chave]=n;await this.gravar(['docs','fila'],s=>{s('docs').put(n);if(!mudou)s('fila').delete(k);});}
      else await this.conciliar(chave,this.docs[chave],r);
    }
  },
  /* A nuvem mudou em outro aparelho. Texto escrito guarda as duas versões; tempo fica com o maior; o resto fica com o que você acabou de mexer. */
  async conciliar(chave,x,r){
    if(/^(nota|diario):/.test(chave)&&JSON.stringify(x.dados)!==JSON.stringify(r.dados)&&!x.apagado&&!r.apagado){
      const c={chave:chave+'~'+this.aparelho(),dados:{...x.dados,conflito:true},apagado:false,base:0,mexeu:x.mexeu},n={chave,dados:r.dados,apagado:r.apagado,base:r.versao,mexeu:x.mexeu};
      this.docs[c.chave]=c;this.docs[chave]=n;await this.gravar(['docs','fila'],s=>{s('docs').put(c);s('docs').put(n);s('fila').put({k:'d:'+c.chave});s('fila').delete('d:'+chave);});return;
    }
    const dados=chave.startsWith('tempo:')?{s:Math.max(x.dados.s,r.dados.s)}:x.dados,apagado=chave.startsWith('tempo:')?false:x.apagado||(r.apagado&&!chave.startsWith('and:'));
    const n={...x,dados,apagado,base:r.versao};this.docs[chave]=n;await this.gravar(['docs'],s=>s('docs').put(n));
  },
  async baixar(){
    const m=await pedir(this.db.transaction('meta').objectStore('meta').get('cursor')),cur=m?m.v:{e:'1970-01-01T00:00:00Z',d:'1970-01-01T00:00:00Z'};
    const folga=t=>new Date(Math.max(0,Date.parse(t)-120000)).toISOString(),tem=new Set(this.eventos.map(e=>e.id));
    const paginas=async(tabela,col,campo,cb)=>{let de=folga(cur[campo]),i=0;for(;;){const {data,error}=await sb.from(tabela).select('*').eq('curso',CONFIG.curso).gte(col,de).order(col).order(campo==='e'?'id':'chave').range(i,i+499);if(error)throw error;await cb(data);if(data.length)cur[campo]=data[data.length-1][col];if(data.length<500)return;i+=500;}};
    await paginas('ademain_eventos','recebido_em','e',async l=>{const n=l.filter(x=>!tem.has(x.id)).map(({id,tipo,em,dia,d})=>({id,tipo,em:new Date(em).toISOString(),dia,d}));if(!n.length)return;await this.gravar(['eventos'],s=>n.forEach(e=>s('eventos').put(e)));n.forEach(e=>{tem.add(e.id);this.eventos.push(e);});});
    const pend=new Set((await pedir(this.db.transaction('fila').objectStore('fila').getAll())).map(x=>x.k));
    await paginas('ademain_docs','atualizado_em','d',async l=>{const n=l.filter(x=>!pend.has('d:'+x.chave)&&(!this.docs[x.chave]||this.docs[x.chave].base<x.versao)).map(x=>({chave:x.chave,dados:x.dados,apagado:x.apagado,base:x.versao,mexeu:Date.parse(x.atualizado_em)}));if(!n.length)return;await this.gravar(['docs'],s=>n.forEach(d=>s('docs').put(d)));n.forEach(d=>{this.docs[d.chave]=d;});});
    await this.gravar(['meta'],s=>s('meta').put({k:'cursor',v:cur}));
  },

  /* ---------- conta ---------- */
  async iniciar(){
    let s=null;try{if(sb)s=(await sb.auth.getSession()).data.session;}catch(e){}
    const uid=s?s.user.id:local.get('uid');if(!uid)return false;
    await this.abrir(uid);local.set('uid',uid);return true;
  },
  async entrar(email,senha){
    const {data,error}=await sb.auth.signInWithPassword({email,password:senha});if(error)throw error;
    await this.abrir(data.user.id);local.set('uid',data.user.id);
    await this.sincronizar();if(!this.ultima)throw new Error('sem histórico');
    await this.antigos();
  },
  /* Minutos da versão anterior do site. */
  async antigos(){try{const {data}=await sb.from('frances_minutos').select('dia,segundos');for(const x of data||[]){const k=`tempo:${x.dia}:antigo`;if(!this.docs[k])await this.doc(k,{s:x.segundos});}}catch(e){}},
  async sair(){
    await sb.auth.signOut({scope:'local'}).catch(()=>{});
    const nome=this.db.name;this.db.close();this.db=null;this.uid=null;this.eventos=[];this.docs={};this.fila=0;local.set('uid',null);
    await new Promise(r=>{const q=indexedDB.deleteDatabase(nome);q.onsuccess=q.onerror=q.onblocked=()=>r();});
  },
  async apagarTudo(){
    for(const t of ['ademain_eventos','ademain_docs']){const {error}=await sb.from(t).delete().eq('user_id',this.uid).eq('curso',CONFIG.curso);if(error)throw error;}
    await this.gravar(['eventos','docs','fila','meta'],s=>['eventos','docs','fila','meta'].forEach(n=>s(n).clear()));this.eventos=[];this.docs={};this.fila=0;
  },
  exportar(){return{formato:'ademain',versao:1,curso:CONFIG.curso,gerado:new Date(agora()).toISOString(),eventos:this.eventos,docs:Object.values(this.docs).map(({chave,dados,apagado})=>({chave,dados,apagado}))};},
  conferirCopia(j){
    if(!j||j.formato!=='ademain'||j.versao!==1||!Array.isArray(j.eventos)||!Array.isArray(j.docs))throw new Error('Este arquivo não é uma cópia do app.');
    if(j.curso!==CONFIG.curso)throw new Error('Esta cópia é de outro curso.');
    const uuid=/^[0-9a-f-]{36}$/i,dia=/^\d{4}-\d\d-\d\d$/;
    if(!j.eventos.every(e=>uuid.test(e.id)&&dia.test(e.dia)&&!isNaN(Date.parse(e.em))&&['resp','novo','aula','contesta','adia','conquista'].includes(e.tipo)&&e.d&&typeof e.d==='object')||!j.docs.every(d=>typeof d.chave==='string'&&d.chave.length<121&&d.dados&&typeof d.dados==='object'))throw new Error('A cópia está danificada.');
    const tem=new Set(this.eventos.map(e=>e.id));return{eventos:j.eventos.filter(e=>!tem.has(e.id)),docs:j.docs.filter(d=>!this.docs[d.chave]&&!d.apagado)};
  },
  async restaurar({eventos,docs}){
    const ds=docs.map(d=>({chave:d.chave,dados:d.dados,apagado:false,base:0,mexeu:agora()})),es=eventos.map(({id,tipo,em,dia,d})=>({id,tipo,em,dia,d}));
    await this.gravar(['eventos','docs','fila'],s=>{es.forEach(e=>{s('eventos').put(e);s('fila').put({k:'e:'+e.id});});ds.forEach(d=>{s('docs').put(d);s('fila').put({k:'d:'+d.chave});});});
    this.eventos.push(...es);ds.forEach(d=>{this.docs[d.chave]=d;});this.marcar();
  }
};
