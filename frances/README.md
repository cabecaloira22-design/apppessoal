# À demain

App pessoal de francês. Site estático em https://cabecaloira22-design.github.io/apppessoal/frances/, com conta e histórico no Supabase (projeto `segundo-cerebro`). Sem build e sem dependências para instalar: o que está nesta pasta é o que vai ao ar quando a `main` recebe um push.

## Arquivos

- `config.js`: nome, curso e versão. O nome também aparece em `index.html` e `manifest.json`, lidos pelo iPhone antes do código.
- `motor.js`: correção, revisão espaçada, métricas e plano. Lógica pura, com a data sempre recebida de fora.
- `dados.js`: gravação no aparelho (IndexedDB), fila de envio, sincronização, conflitos e cópia de segurança.
- `sessao.js`: áudio, questões, fala e andamento da aula. `telas.js`: as cinco abas e os ajustes.
- `sw.js`: uso sem internet. Só responde por esta pasta e nunca guarda dados da conta.
- `curso.json`, `aulas/`, `verbos.json`, `cenas.json`, `audio/`: conteúdo.
- `migracoes/`: SQL já aplicado. As tabelas `frances_*` são da versão anterior e ficaram intactas.

## Como os dados funcionam

Cada resposta é um evento com id criado no aparelho (`ademain_eventos`). Eventos só entram, nunca mudam, então reenviar não duplica. Revisões e estatísticas são recalculadas a partir deles. Perfil, ponto da aula, notas, textos e tempo ficam em `ademain_docs`, com número de versão.

Só a conta titular lê e grava, por regra do banco. Cadastros novos são recusados por um gatilho em `auth.users`, que vale para todo o projeto Supabase, inclusive o Segundo Cérebro. Para liberar: `drop trigger bloquear_cadastro on auth.users;`

Podem ficar públicos: URL do projeto, chave `anon`, aulas e áudios. Nunca coloque aqui: `service_role`, senha do banco ou dados do aluno.

## Testar

    node --test testes/motor.test.js
    node testes/conteudo.mjs
    python3 testes/fluxos.py            # Playwright, com servidor falso

## Adicionar uma aula

1. Copie uma aula de `aulas/` e troque o `id` e os ids dos itens. Ids publicados nunca mudam. Se corrigir uma questão, aumente `versao`.
2. Itens com o mesmo `k` são variações do mesmo ponto e dividem a mesma revisão.
3. Gere os áudios: `python3 ferramentas/gerar_audio.py aulas/ID.json audio/ID PASTA_DAS_VOZES`.
4. Inclua o id em `curso.json` e na lista de `sw.js`, e aumente a versão em `sw.js` e `config.js`. Sem isso, o iPhone continua com a versão antiga.
5. Rode os testes.

Outra voz: ajuste `HOMENS` e as vozes no gerador. Outro idioma: novo `curso` em `config.js` e novos pacotes, porque os registros já são separados por curso.

Vozes sintéticas do projeto Piper: siwis (dados SIWIS, CC BY 4.0) e upmc (dados UPMC, CC BY-SA 4.0). Ícones Tabler (MIT).
