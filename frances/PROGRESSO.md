# Progresso

Situação em 27/12/2026, versão 4.1.0.

## Funciona e foi testado com servidor falso no Chromium

Conta única, gravação no aparelho e na nuvem, retomada no ponto, uso sem internet, conflito entre aparelhos, cópia e restauração, plano do dia, 5 minutos, sem som, sem falar, revisão espaçada, questões por nível, simulado, teste de nível, escuta frase a frase, 13 verbos, uma conversa, caderno, diário, evolução e lembrete por calendário. As 240 aulas foram abertas e concluídas pelo teste automático. As permissões do banco foram testadas no banco real, com dados descartados.

## Conteúdo

240 aulas, 48 por nível, do A1 ao C1, com missão no fim de cada bloco e prova no fim de cada nível. São 480 diálogos e textos, 2.886 expressões, cerca de 7.000 exercícios e 12.517 áudios sintéticos.

Palavras com imagem: 3.180 palavras em 32 temas, do A1 ao C1, com áudio, busca, treino e revisão espaçada. Cada imagem foi vista por uma IA na escolha e por outra na conferência. As aulas mostram a mesma imagem quando a palavra coincide.

Escrito por IA e revisado por outras IAs que não escreveram os mesmos roteiros (cerca de 480 correções). Nenhum professor humano revisou. Os critérios das respostas abertas são por palavras-chave e podem aprovar uma resposta fraca. As questões de montar frase aceitam uma ordem, ou duas nas que estão em `ferramentas/ordens.json`.

## Como verificar

Os três comandos de teste do `README.md`. `fluxos.py --todas` percorre as 240 aulas (cerca de 1 hora).

## Falta

1. Correção de texto livre por IA: não construída.
2. Leitura interativa, contrastes de pronúncia e mais conversas.
3. Miniaula depois de três falhas no mesmo ponto.
4. Comparação mensal.
5. Entrada por código no e-mail: exige configurar o envio no painel do Supabase. Hoje é por senha.

## Não testado

iPhone físico, WebKit, VoiceOver, microfone real, login real nesta versão.

## Próxima ação

Ouvir o Leo sobre a primeira semana de uso no iPhone.
