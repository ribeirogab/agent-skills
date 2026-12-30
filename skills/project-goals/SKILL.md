---
name: project-goals
description: As metas deste repositório, guardadas em `docs/goals.md` ou em `docs/goals/*.md`, os números que dizem se o projeto e cada parte dele estão bons o bastante. Leia antes de construir um pedido, para achar ou escrever a medida dele, e antes de dizer que algo ficou pronto, melhorou ou piorou.
---

# Metas do projeto

As metas respondem "já está bom o bastante?". Uma meta é um número que você mede sozinho, antes e depois de uma mudança. Esta skill diz como ler e medir. O conteúdo é de cada repositório, e nunca entra nesta skill.

## 1. Leia

As metas ficam em um destes lugares, ou nos dois, no repositório em que você está trabalhando:

- `docs/goals.md`: todas em um arquivo.
- `docs/goals/*.md`: um arquivo por parte do projeto.

Leia tudo o que existir, inteiro, antes de construir e antes de perguntar ao dono quanto algo pode custar, pesar ou demorar. Quando existem os dois, valem os dois.

Quando nenhum existe, diga isso ao dono em uma linha. Não crie o arquivo nem a pasta.

## 2. Meça antes

Para cada meta em que o pedido pode mexer, rode o comando que ela dá e anote o valor de hoje. O valor escrito no arquivo pode estar velho: vale o que o comando mostrar.

## 3. A medida de um pedido

1. Quando o pedido tem um "pronto quando", a medida é ele. Transforme cada parte que pode virar número ou checagem em um comando que roda.
2. Quando não tem, escreva a checagem antes de construir: o que se mede, com qual comando, o valor de hoje e o valor que significa que deu certo.
3. Quando só o olho pode julgar, diga isso e mostre o antes e o depois do mesmo jeito.

## 4. Meça depois

Nenhuma meta pode piorar além do limite por causa de um pedido. Rode os mesmos comandos depois da mudança e mostre os dois valores, antes e depois.

Quando o pedido não cabe na meta, pare antes de construir e mostre ao dono a conta. Não mude a meta para caber.

Quando a parte não tem medida, diga isso e mostre o resultado. Só construa uma medida nova quando o dono mandar.

## 5. Quem muda as metas

Só o dono inclui, muda ou tira uma meta. Proponha na entrega, com o comando, o valor de hoje e o arquivo em que ela entraria. Não escreva nenhum arquivo de metas antes do sim dele à proposta. Depois do sim, escreva no formato que o repositório já usa:

- Existe `docs/goals/`: no arquivo da parte, ou em um arquivo novo na pasta.
- Existe só `docs/goals.md`: nesse arquivo.
- Não existe nenhum: crie `docs/goals.md`.

Quando um pedido muda o valor de uma parte, atualize o valor de hoje dessa meta na mesma mudança.
