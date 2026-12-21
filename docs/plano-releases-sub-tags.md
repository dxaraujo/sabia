# Plano: tags nas releases e sub-releases (3.0.10)

Desenvolvido direto no repositório, fora do fluxo do Sabiá. Continua o `plano-tags-roadmap.md`. Ordem: D1 → D2 → D3
→ D4 → D5, cada parte num commit próprio; no fim, a versão 3.0.10.

## O que muda

- A release ganha **tags**, uma lista livre com as mesmas regras das tags dos itens.
- A release pode ter **sub-releases**: a `1` tem a `1.1`, a `1.2` e a `1.3`. A sub-release tem as datas, os
  objetivos, os itens e as tags dela, e as tags da sub-release podem ser outras que as da release.

## D1 — Formato do `roadmap.md` e a leitura

```markdown
# Roadmap

## 1

| Campo | Valor |
|---|---|
| Objetivos | o cliente se atende sozinho |
| Tags | autoatendimento |
| Início | 2027-01-04 |
| Fim | 2027-04-30 |
| Concluída em | |

## 1.1

| Campo | Valor |
|---|---|
| Dentro de | 1 |
| Objetivos | extrato no app |
| Tags | extrato, mobile |
| Início | 2027-01-04 |
| Fim | 2027-02-12 |
| Concluída em | |

### Itens
- cor-ep-03
- cor-ft-041
```

- **Sub-release:** é a seção com o campo `Dentro de` e o nome da release. O nome é livre (`1.1`, `R1-a`): o Sabiá
  não deduz a release pelo número. Cada seção continua um `## <nome>`, então o `roadmap.md` de hoje continua válido
  sem mudança.
- **Um nível só:** a sub-release não tem sub-release. `Dentro de` que aponta para uma sub-release, para uma release
  que não existe ou para ela mesma vira aviso, e a seção é lida como release.
- **Ordem:** a sub-release fica logo depois da release dela, na ordem da prioridade. Fora de ordem, o Sabiá lê do
  mesmo jeito e avisa.
- **Datas:** a sub-release tem Início e Fim obrigatórios, como a release. Fora do período da release, vira aviso
  (não erro).
- **Itens:** a release que tem sub-releases não tem itens próprios: todo item fica numa sub-release. A lista
  `### Itens` nela vira aviso ("os itens da 1 vão para uma sub-release") e os itens ficam sem release até o agente
  movê-los. A release sem sub-release segue com os itens dela, como hoje. Um item continua numa release só, o que
  vale também entre sub-releases: a segunda vez é recusada, com aviso.
- **Tags:** o campo `Tags` (opcional), normalizado pelo `normalizarTags` (minúsculas, sem acento, kebab-case, até 5).
  A sub-release não herda as tags da release no arquivo; na tela, o filtro por tag da release mostra as
  sub-releases dela.
- `lerRoadmap` devolve `dentro_de` e `tags` em cada release; o formato antigo segue lido, sem sub-release e sem tags.

## D2 — O cálculo (`cli/roadmap.mjs`)

- **Previsão:** a sequência da vazão segue a ordem do arquivo, nas releases sem sub-release e nas sub-releases (a
  release com sub-releases não tem itens: não entra na sequência).
- **Release com sub-releases:** o total e os feitos são a soma das sub-releases, e a previsão é a da última delas. O estado e o prazo saem das datas da release, como hoje; se uma sub-release
  está atrasada ou em risco, a release ganha a marca "sub-release atrasada" (sem mudar o estado dela).
- **Conclusão:** a release só pode ser concluída depois de todas as sub-releases. O aviso "todos os itens
  terminaram" passa a valer para a sub-release e, quando todas estão concluídas, para a release.
- `roadmapDaEquipe` devolve as releases de topo com `subs: [...]` (a mesma forma), e `releaseDosItens` dá a
  sub-release do item (o card mostra `1.2`, e o filtro sabe que ela é da `1`).

## D3 — Fluxos e as tags

- **`sa-planejamento.inicial`:** cria, revê e conclui as sub-releases, como as releases; pergunta as tags de cada
  uma e confere as parecidas pelo `sabia tags --parecidas` (mostra as parecidas e pergunta, nunca troca sozinho).
  Concluir a release com sub-release aberta é recusado. Ao criar a primeira sub-release de uma release com itens,
  pergunta para qual sub-release vai cada item.
- **`sabia tags`:** as tags em uso passam a incluir as das releases (`tagsEmUso`), e as parecidas são procuradas
  nas duas listas. O `--juntar <de> <para>` troca também no `roadmap.md`, no mesmo commit.
- **MR:** nada muda. As labels continuam sendo só as tags do item; a linha "Tags · Release" da descrição mostra a
  sub-release com a release (`1.2 · dentro de 1`).
- **Review e `sa-status`:** a release em curso com as sub-releases dela (as em curso e as atrasadas).
- Template `template/sa-planejamento/roadmap.md`, `regras.md` e o passo `inicial/passos/roadmap.md`.

## D4 — Painel da equipe

- **Gantt:** a release com sub-releases tem a barra de resumo (mais fina, com o avanço de todas), e as sub-releases
  vêm logo abaixo, recuadas, com a barra, o prazo e a previsão de cada uma. O clique na barra da release abre e
  fecha as sub-releases; o da sub-release abre os itens dela. As tags da release aparecem na coluna fixa, como chips.
- **Lista:** um bloco por release, e dentro dele um sub-bloco por sub-release (o mesmo desenho, com as tags).
- **Quadro:** o selo do card mostra a sub-release (`1.2`), com a release no title. O filtro "Release ▾" fica em
  árvore: marcar a `1` vale os itens dela e de todas as sub-releases; dá para marcar só a `1.2`.
- O checkbox "Tags" mostra ou esconde também as tags das releases no Gantt e na Lista.

## D5 — Roadmap completo (`sabia roadmap`)

- O mesmo Gantt da D4, por equipe.
- **Filtro por tag:** vale pelas tags das releases, das sub-releases e dos itens. A release aparece quando ela, uma
  sub-release dela ou um item dela tem a tag; a sub-release, quando ela, a release dela ou um item dela tem a tag.
- **Resumo:** conta as releases de topo; "atrasadas" e "em risco" contam também as sub-releases, com o número das
  duas ("2 atrasadas, 1 delas sub-release").
- `--json --todas` traz `subs` e `tags`.

## Testes e versão

- `roadmap.test.mjs`: o formato com `Dentro de` e `Tags`, os avisos (dois níveis, pai que não existe, fora do
  período, fora de ordem), a previsão em sequência com sub-releases, a soma e a conclusão.
- `tags.test.mjs`: as tags das releases em uso, nas parecidas e no juntar.
- `painel.test.mjs` e `sabia.test.mjs`: o selo da sub-release no card, o filtro em árvore, o `--json` com `subs`.
- README, a ajuda do `sabia roadmap` e do `sabia tags`.
- Versão 3.0.10 (`plugin.json`, `cli/package.json`, `cli/package-lock.json` e o `version` das skills), a tag
  `sabia-3.0.10` e o push; a publicação do CLI no npm fica com você.

## Decidido

1. Um nível só de sub-release (sem `1.1.1`).
2. A release com sub-releases não tem itens próprios: todo item fica numa sub-release.
3. O MR leva só as tags do item; as das releases não entram.
4. O filtro por tag do roadmap completo vale pelas tags das releases, das sub-releases e dos itens.
