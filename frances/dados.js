'use strict';
/* Dados do aluno: gravados primeiro no aparelho e depois na conta (Supabase, com login do Segundo Cérebro). */
const SB_URL='https://sbovxslbyuxoqoliskob.supabase.co';
const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNib3Z4c2xieXV4b3FvbGlza29iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NDUyNDksImV4cCI6MjExMjMyMTI0OX0.B0YcwquzcUa7q6S9OcPm1U519p9Zfs2UnuC4CJo5E4E';
let sb=null;try{sb=window.supabase.createClient(SB_URL,SB_KEY);}catch(e){}

const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hoje=()=>iso(new Date());
const maisDias=(dia,n)=>{const [a,m,d]=dia.split('-').map(Number);return iso(new Date(a,m-1,d+n));};
const ler=k=>{try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}};
const guardar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const novoId=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));

const INTERVALOS=[1,3,7,14,30,60];
const D={
  uid:null,estado:'local',aoMudar(){},
  d:Object.assign({dono:null,tent:[],cartas:{},min:{},pend:{t:{},c:{},m:{},k:{}}},ler('fr:dados')),
  salvar(){guardar('fr:dados',this.d);},
  segundos(dia){return this.d.min[dia]||0;},
  somar(s){const h=hoje();this.d.min[h]=(this.d.min[h]||0)+s;this.d.pend.m[h]=1;this.salvar();},
  tentativa(t){this.d.tent.push(t);this.d.pend.t[t.id]=1;this.d.pend.k[t.dia]=t.titulo;this.salvar();this.enviar();},
  carta(chave,tipo,dados,errou){
    const c=this.d.cartas[chave];
    if(!c)this.d.cartas[chave]={tipo,dados,nivel:0,vence:maisDias(hoje(),1),acertos:0,erros:errou?1:0};
    else if(errou){c.nivel=0;c.vence=maisDias(hoje(),1);c.erros++;}
    else return;
    this.d.pend.c[chave]=1;this.salvar();
  },
  responder(chave,ok){
    const c=this.d.cartas[chave];if(!c)return;
    if(ok){c.acertos++;c.nivel=Math.min(5,c.nivel+1);}else{c.erros++;c.nivel=0;}
    c.vence=maisDias(hoje(),INTERVALOS[c.nivel]);this.d.pend.c[chave]=1;this.salvar();
  },
  vencidas(){const h=hoje();return Object.entries(this.d.cartas).filter(([,c])=>c.vence<=h).sort((a,b)=>a[1].vence<b[1].vence?-1:1).map(([k])=>k);},
  async iniciar(){
    if(!sb)return;
    const {data}=await sb.auth.getSession();
    if(data.session)await this.conectar(data.session.user.id);
  },
  async entrar(email,senha){const {data,error}=await sb.auth.signInWithPassword({email,password:senha});if(error)throw error;await this.conectar(data.user.id);},
  async sair(){await this.enviar();await sb.auth.signOut({scope:'local'});this.uid=null;this.estado='local';this.d={dono:null,tent:[],cartas:{},min:{},pend:{t:{},c:{},m:{},k:{}}};this.salvar();},
  async conectar(uid){
    if(this.d.dono&&this.d.dono!==uid)this.d={dono:uid,tent:[],cartas:{},min:{},pend:{t:{},c:{},m:{},k:{}}};
    this.uid=uid;this.d.dono=uid;this.salvar();await this.sincronizar();
  },
  async tudo(tabela,ordem){const r=[];for(let i=0;;i+=1000){const {data,error}=await sb.from(tabela).select('*').order(ordem).range(i,i+999);if(error)throw error;r.push(...data);if(data.length<1000)return r;}},
  async sincronizar(){
    try{
      const [t,c,m]=await Promise.all([this.tudo('frances_tentativas','id'),this.tudo('frances_cartas','chave'),this.tudo('frances_minutos','dia')]);
      const tem=new Set(this.d.tent.map(x=>x.id));t.forEach(x=>{if(!tem.has(x.id))this.d.tent.push(x);});this.d.tent.sort((a,b)=>a.created_at<b.created_at?-1:1);
      c.forEach(({chave,tipo,dados,nivel,vence,acertos,erros})=>{if(!this.d.pend.c[chave])this.d.cartas[chave]={tipo,dados,nivel,vence,acertos,erros};});
      m.forEach(x=>{this.d.min[x.dia]=Math.max(this.d.min[x.dia]||0,x.segundos);});
      this.salvar();await this.enviar();
    }catch(e){this.estado='erro';}
    this.aoMudar();
  },
  async enviar(){
    if(!this.uid||this.enviando)return;this.enviando=true;
    const p=this.d.pend,u=this.uid,agora=new Date().toISOString();
    const lote=async(tabela,mapa,linhas,conf)=>{const ks=Object.keys(mapa);if(!ks.length)return;const foto=ks.map(k=>JSON.stringify(linhas(k)));const {error}=await sb.from(tabela).upsert(ks.map(linhas),{onConflict:conf});if(error)throw error;ks.forEach((k,i)=>{if(JSON.stringify(linhas(k))===foto[i])delete mapa[k];});};
    try{
      await lote('frances_tentativas',p.t,k=>{const {titulo,...x}=this.d.tent.find(q=>q.id===k);return{...x,user_id:u};},'id');
      await lote('frances_cartas',p.c,k=>({user_id:u,chave:k,...this.d.cartas[k],updated_at:agora}),'user_id,chave');
      await lote('frances_minutos',p.m,k=>({user_id:u,dia:k,segundos:this.d.min[k],updated_at:agora}),'user_id,dia');
      await lote('checkins',p.k,k=>({user_id:u,dia:k,item:'frances',feito:true,nota:'Aula: '+p.k[k]}),'user_id,dia,item');
      this.estado='salvo';
    }catch(e){this.estado='erro';}
    this.enviando=false;this.salvar();
  }
};
