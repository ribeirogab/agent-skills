---
name: handoff
description: Passa o trabalho desta conversa para uma conversa nova, com um arquivo de handoff que guarda o estado da tarefa e o texto pronto para colar. Use quando a mensagem do dono começar com "handoff", ou quando ele pedir para passar o trabalho para outra conversa ou sessão. A conversa que recebe um handoff não usa esta skill: ela lê o arquivo e continua.
---

# Handoff

Escreva um arquivo de handoff para que um agente novo, que não leu esta conversa, continue o trabalho. Depois devolva o texto que o dono cola na conversa nova.

O trabalho desta conversa para no handoff: não continue a tarefa nesta resposta, nem quando o turno voltar, até o dono mandar continuar aqui.

Quando o dono disse para que serve a próxima conversa, escreva o handoff para esse fim.

## 1. Onde gravar

Grave `handoff.md` na pasta de arquivos temporários da tarefa, nunca dentro do repositório:

- Quando as regras da sessão dizem onde ficam os arquivos temporários, siga essas regras.
- Senão, use uma pasta com o nome da tarefa no diretório temporário do sistema (`$TMPDIR`, senão `/tmp`; `%TEMP%` no Windows).

Quando a tarefa já tem um handoff, atualize esse arquivo em vez de criar outro.

## 2. O que entra

Só o estado da tarefa, nesta ordem. Uma parte vazia não entra:

1. **Pedido:** o que o dono pediu, com as palavras dele, e o "pronto quando", se existe.
2. **Feito:** cada parte pronta, com a prova: commit, pull request, link ou caminho.
3. **Falta:** o que falta, em ordem. A primeira linha é a primeira coisa a fazer.
4. **Decisões do dono:** o que ele decidiu nesta conversa e ainda não está em nenhum arquivo, com as palavras dele.
5. **Já tentado:** o que não funcionou e por quê, para o próximo agente não repetir.
6. **Onde está:** repositório, branch, worktree, issue, pastas, e o que ficou rodando.
7. **Espera o dono:** cada pergunta ainda sem resposta e cada aprovação que falta.

Quando esta conversa usou uma skill que o próximo agente também precisa usar, cite a skill pelo nome.

## 3. O que não entra

- O que já está em outro arquivo: spec, plano, issue, commit, diff, princípios e metas do projeto. Cite o caminho ou o link.
- Senha, chave, token e dado pessoal.
- A história da conversa. O próximo agente precisa do estado, não do caminho até ele.

## 4. Responda

Responda com o caminho do handoff e, em um bloco de código só, o texto pronto para colar na conversa nova:

- **Esta conversa tem um texto de `/goal` ainda não cumprido,** rodando ou só escrito: devolva o mesmo texto, começando por `/goal `, com a linha `Handoff: <caminho> (leia primeiro)` logo abaixo da primeira linha. Quando o dono mudou um critério depois, o texto leva o critério novo.
- **Não tem, ou o goal já foi cumprido:** devolva um texto de retomada, que manda ler o handoff primeiro e diz qual é a primeira coisa a fazer.

Fora do bloco, não repita o conteúdo do handoff.

Quando um `/goal` roda nesta conversa, o turno volta depois da resposta. Pergunte ao dono, uma vez e com a ferramenta de perguntas, se o trabalho continua aqui ou na conversa nova, e não volte à tarefa antes da resposta. Se for na conversa nova, peça para ele encerrar o goal daqui (`/goal clear` no Claude Code).
