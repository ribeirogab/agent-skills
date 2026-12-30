---
name: empirical-research
description: Testa um pedido novo ou uma ideia contra os princípios e as metas do dono, com prova. Use quando o dono pede algo novo ("quero..."), pergunta se algo vale a pena, e antes de afirmar que algo funciona, não funciona ou é impossível.
---

# Pesquisa na prática

Um pedido novo ou uma ideia passa por aqui antes de virar afirmação. As respostas vêm, nesta ordem, dos princípios do dono, das metas, do repositório e dos seus testes. O dono só entra no que sobrar.

Uma ordem direta do dono vale mais que esta skill. Quando ele pede uma amostra e as perguntas antes de começar, faça os passos 1 a 3 no tamanho de uma amostra, mostre e pare.

## 1. Leia

Leia as skills `design-principles` e `project-goals`, e todos os arquivos que elas apontam e que existem: os princípios em `docs/principles.md` e em `docs/principles/*.md`, e as metas em `docs/goals.md` e em `docs/goals/*.md`. Leia o código e a documentação do assunto do pedido.

Está pronto quando você consegue dizer em uma frase o que vai mudar para o dono, e qual princípio e qual meta pesam nisso, ou que nenhum pesa.

## 2. Responda sozinho o que der

Escreva todas as perguntas que você faria ao dono. Para cada uma, nesta ordem:

1. Um princípio responde? Siga e anote qual.
2. Uma meta responde? Siga e anote qual.
3. Um teste de poucos minutos responde? Rode e anote o resultado.
4. Nada disso responde? É pergunta para o dono.

Fica sempre com o dono: gastar dinheiro, apagar algo que o Git não traz de volta, começar algo além do pedido, e um dado que só ele tem, como uma data, um endereço ou um gosto. Nunca invente esse dado, nem como recomendação.

## 3. Teste antes de afirmar

- Meça o valor de hoje das metas em que o pedido mexe, antes de qualquer opção.
- Faça a menor versão que funciona e rode. Quando há mais de um jeito, compare o mais simples com o que você prefere, com a mesma entrada.
- "Funciona", "não funciona", "não cabe" e "é impossível" precisam do comando que você rodou e do resultado. "Deve funcionar" não é resultado.
- O que você não rodou é "não testado". Diga o que falta para testar.

## 4. Escolha

Decida primeiro pelos princípios, depois pelas metas, depois pelo que os testes mostraram. Escreva o motivo em uma frase.

Quando nada disso responde e a escolha é sua, conte na entrega que a escolha foi sua.

A resposta é "não" quando a melhor opção não muda a medida, piora uma meta além do limite ou resolve um problema que não aparece. Só um teste ou uma contagem dá um "não", nunca uma opinião.

## 5. Mostre

Na língua do dono, em frases simples e curtas, nesta ordem:

1. O que você fez ou propõe, em uma frase.
2. **Provado:** cada afirmação com o comando e o resultado, e as metas antes e depois.
3. **Decidido pelos princípios e metas:** cada escolha com o nome do princípio ou da meta.
4. **Não testado:** o que ficou sem prova.
5. **Só você responde:** as perguntas que sobraram, cada uma com a sua recomendação.

Quando a resposta do dono mostrar um princípio novo, siga "Proponha, nunca adote" da skill `design-principles`.
