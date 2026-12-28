# À demain

App pessoal de francês. Site estático em https://cabecaloira22-design.github.io/apppessoal/frances/, com conta e histórico no Supabase (projeto `segundo-cerebro`). Sem build e sem dependências para instalar: o que está nesta pasta é o que vai ao ar quando a `main` recebe um push.

## Arquivos

- `config.js`: nome, curso e versão. O nome também aparece em `index.html` e `manifest.json`, lidos pelo iPhone antes do código.
- `motor.js`: correção, revisão espaçada, métricas e plano. Lógica pura, com a data sempre recebida de fora.
- `dados.js`: gravação no aparelho (IndexedDB), fila de envio, sincronização, conflitos e cópia de segurança.
- `sessao.js`: áudio, questões, fala e andamento da aula. `telas.js`: as cinco abas e os ajustes.
- `palavras.js`: palavras com imagem. As questões são montadas na hora a partir de `palavras.json`.
- `sw.js`: uso sem internet. Só responde por esta pasta e nunca guarda dados da conta.
- `curso.json`, `pacotes/` (um arquivo por nível), `som/`, `palavras.json`, `img/`, `verbos.json`, `cenas.json`, `audio/` (verbos e padaria): conteúdo. `pacotes/` e `som/` são gerados: não edite à mão.
- `roteiros/`: o texto das 240 aulas, que é o que se edita. `GUIA.md` explica o formato e `PLANO.md`, o currículo.
- `migracoes/`: SQL já aplicado. As tabelas `frances_*` são da versão anterior e ficaram intactas.

## Como os dados funcionam

Cada resposta é um evento com id criado no aparelho (`ademain_eventos`). Eventos só entram, nunca mudam, então reenviar não duplica. Revisões e estatísticas são recalculadas a partir deles. Perfil, ponto da aula, notas, textos e tempo ficam em `ademain_docs`, com número de versão.

Só a conta titular lê e grava, por regra do banco. Cadastros novos são recusados por um gatilho em `auth.users`, que vale para todo o projeto Supabase, inclusive o Segundo Cérebro. Para liberar: `drop trigger bloquear_cadastro on auth.users;`

Podem ficar públicos: URL do projeto, chave `anon`, aulas e áudios. Nunca coloque aqui: `service_role`, senha do banco ou dados do aluno.

## Testar

    node --test testes/motor.test.js
    node testes/conteudo.mjs
    python3 testes/fluxos.py            # Playwright, com servidor falso

## Corrigir ou acrescentar conteúdo

1. Edite o roteiro em `roteiros/`. Não insira nem tire linhas no meio de uma aula publicada: os ids seguem a ordem, e o histórico depende deles.
2. `python3 ferramentas/compilar.py` confere tudo e grava `pacotes/` e `ferramentas/clipes.json`.
3. `python3 ferramentas/gerar_audio.py PASTA_DAS_VOZES` gera só os áudios que mudaram e apaga os que sobraram.
4. Aumente a versão em `sw.js` e `config.js`. Sem isso, o iPhone continua com a versão antiga.
5. Rode os testes.

As palavras com imagem ficam em `roteiros/palavras.txt` (`id|francês|português|tema|nível|nota`). O id é o da imagem e não muda. `ferramentas/imagens.py` gera `img/`.

`ferramentas/ordens.json` guarda a segunda ordem aceita nas questões de montar frase.

Outra voz: ajuste `HOMENS`, `MULHERES` e `VOZ2` em `compilar.py` e as vozes em `gerar_audio.py`. Outro idioma: novo `curso` em `config.js` e novos pacotes, porque os registros já são separados por curso.

Vozes sintéticas do projeto Piper: siwis (dados SIWIS, CC BY 4.0) e upmc (dados UPMC, CC BY-SA 4.0). Ícones Tabler (MIT). Imagens: pictogramas de Sergio Palao para o ARASAAC (https://arasaac.org), propriedade do Governo de Aragão, licença CC BY-NC-SA 4.0, redimensionados e, em cerca de 35 casos, com selo ou texto apagado. As de id 20001 a 20007 são do Mulberry Symbols (CC BY-SA 4.0). A licença do ARASAAC proíbe uso comercial: para vender este app, seria preciso trocar as imagens ou pedir autorização.
