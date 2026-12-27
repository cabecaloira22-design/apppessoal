-- À demain: eventos, documentos e conta única. Não contém e-mail nem segredo.
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

-- Quem é titular fica fora do alcance do aplicativo.
create table privado.titular (user_id uuid primary key references auth.users(id) on delete cascade);
create or replace function privado.eh_titular() returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from privado.titular t where t.user_id = (select auth.uid())) $$;
grant usage on schema privado to authenticated;
revoke all on function privado.eh_titular() from public, anon;
grant execute on function privado.eh_titular() to authenticated;
-- Só preenche quando há exatamente uma conta confirmada. Não existe "o primeiro visitante vira dono".
insert into privado.titular
select id from auth.users where email_confirmed_at is not null and (select count(*) from auth.users) = 1;

-- Com a titular definida, nenhum cadastro novo é aceito neste projeto.
create or replace function privado.bloquear_cadastro() returns trigger language plpgsql security definer set search_path = ''
as $$ begin
  if exists (select 1 from privado.titular) then raise exception 'Cadastro indisponível' using errcode = 'P0001'; end if;
  return new;
end $$;
revoke all on function privado.bloquear_cadastro() from public, anon, authenticated;
create trigger bloquear_cadastro before insert on auth.users for each row execute function privado.bloquear_cadastro();

-- Eventos de estudo: só entram, nunca mudam. O id nasce no aparelho, então reenviar não duplica.
create table public.ademain_eventos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  curso text not null check (length(curso) between 2 and 20),
  tipo text not null check (tipo in ('resp','novo','aula','contesta','adia','conquista')),
  dia date not null, em timestamptz not null,
  d jsonb not null check (pg_column_size(d) < 20000),
  recebido_em timestamptz not null default clock_timestamp());
create index ademain_eventos_sinc on public.ademain_eventos (user_id, curso, recebido_em, id);

-- Documentos editáveis: perfil, ponto da aula, notas, diário e tempo por dia.
create table public.ademain_docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  curso text not null check (length(curso) between 2 and 20),
  chave text not null check (length(chave) between 1 and 120),
  dados jsonb not null check (pg_column_size(dados) < 200000),
  versao integer not null default 1 check (versao > 0),
  apagado boolean not null default false,
  atualizado_em timestamptz not null default clock_timestamp(),
  primary key (user_id, curso, chave));
create index ademain_docs_sinc on public.ademain_docs (user_id, curso, atualizado_em);

alter table public.ademain_eventos enable row level security;
alter table public.ademain_docs enable row level security;
revoke all on public.ademain_eventos, public.ademain_docs from anon, authenticated;
grant select, insert, delete on public.ademain_eventos to authenticated;
grant select, insert, update, delete on public.ademain_docs to authenticated;
create policy titular_le on public.ademain_eventos for select to authenticated using ((select auth.uid()) = user_id and (select privado.eh_titular()));
create policy titular_insere on public.ademain_eventos for insert to authenticated with check ((select auth.uid()) = user_id and (select privado.eh_titular()));
create policy titular_apaga on public.ademain_eventos for delete to authenticated using ((select auth.uid()) = user_id and (select privado.eh_titular()));
create policy titular_le on public.ademain_docs for select to authenticated using ((select auth.uid()) = user_id and (select privado.eh_titular()));
create policy titular_insere on public.ademain_docs for insert to authenticated with check ((select auth.uid()) = user_id and (select privado.eh_titular()));
create policy titular_altera on public.ademain_docs for update to authenticated using ((select auth.uid()) = user_id and (select privado.eh_titular())) with check ((select auth.uid()) = user_id and (select privado.eh_titular()));
create policy titular_apaga on public.ademain_docs for delete to authenticated using ((select auth.uid()) = user_id and (select privado.eh_titular()));

-- Grava só se o aparelho conhece a versão atual. Senão devolve a da nuvem, com gravou = false.
create or replace function public.ademain_salvar_doc(p_curso text, p_chave text, p_dados jsonb, p_base integer, p_apagado boolean default false)
returns table (versao integer, dados jsonb, apagado boolean, gravou boolean) language plpgsql security invoker set search_path = ''
as $$ begin
  return query insert into public.ademain_docs as a (curso, chave, dados, versao, apagado) values (p_curso, p_chave, p_dados, p_base + 1, p_apagado)
    on conflict (user_id, curso, chave) do update set dados = excluded.dados, apagado = excluded.apagado, versao = a.versao + 1, atualizado_em = clock_timestamp()
    where a.versao = p_base returning a.versao, a.dados, a.apagado, true;
  if not found then return query select a.versao, a.dados, a.apagado, false from public.ademain_docs a where a.user_id = (select auth.uid()) and a.curso = p_curso and a.chave = p_chave; end if;
end $$;
revoke all on function public.ademain_salvar_doc(text,text,jsonb,integer,boolean) from public, anon;
grant execute on function public.ademain_salvar_doc(text,text,jsonb,integer,boolean) to authenticated;
