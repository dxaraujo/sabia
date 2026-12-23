---
{"resumo": "Fecha a fatia para a revisão: lições aprendidas, ADR e as-built no design.md, e o MR com evidência, risco e artefatos afetados, em cada repositório do item."}
---
## Entrada

A branch verificada (`ACEITO`), o `status.md`, o `design.md`, o resumo da revisão do agente e o bloco 🔎.

## Faça

1. **Lições aprendidas**, uma linha por lição no `status.md`: Lição · Origem (`tarefa N.M`, `MR !<n>` ou `CT-nn`) · Regra
   proposta. No trivial, vão na seção do MR. Aqui só se registra.
2. **ADR.** Decisão que atravessa fatias (banco, framework, padrão de integração) → a pasta da chave `adr` do
   `agentes.json` (padrão `.sabia/adr/`), `<sigla>-NNNN-<titulo>.md`, com a sigla da equipe e NNNN = o maior dela + 1, no
   formato Nygard: Status · Context · Decision · Consequences · Origem `ft-nnn`. As outras ficam no `design.md`.
3. **As-built**, só com `ET as-built: sim` na seção ELM do `sabia.md`: ajuste no `design.md` Components and Interfaces,
   Data Models e Decisões técnicas ao que foi feito, pelo template `requisitos/template-et.md` (OpenSpec: Decisions; na
   rápida sem `design.md`, crie-o só com Decisions). Tipo `ET` com skill de toolkit → a ET sai pela skill, com o fluxo e
   o template do tipo, nessas seções. A publicação é do archive.
4. **Texto do MR** pelo `.gitlab/merge_request_templates/Default.md` do projeto ou, sem ele, pelo template
   `sa-desenvolver/pr.md`, que diz o que vai em cada seção. Título `<ft-nnn> — <título>`.
5. **O código mudou algum requisito?** Em toda trilha, também na trivial: rode `npx sabia requisitos conferir <id>` e leia o diff do
   que ele lista. Já previsto na ficha, ou só mudança interna → nada, nem pergunte. Requisito que diz outra coisa, ou
   comportamento sem requisito → Em aberto do especificador, com o texto pronto para ele só conferir e aprovar (`REG-2101/R3: "já tem 5
   livros" → "já tem 8 livros"`). Na seção Artefatos afetados do MR, cada requisito leva os arquivos que o cumprem.
6. **Aprovação**, por `npx sabia requisitos situacao <id>`: aprovados, na branch base, e nenhuma decisão posterior que mude a
   regra. Falta algo → o MR abre com o aviso no topo ("requisitos pendentes: <ids> — <sem aprovação | desatualizado | fora da
   branch base>"), com linha no Em aberto (com ELM, `Bloqueia: merge`), e diga "editar os requisitos da <id>" no
   `sa-especificador`. Reaprovado → a `sa-plano.replanejar` revê os critérios.
7. **Entrega**, nesta ordem: commit do que faltar, com a árvore limpa; push da branch (com o "sim"); `git fetch` e `git
   rev-parse HEAD` = `git rev-parse origin/<branch>`; o MR pelo `gitlabpr`: já existe (retrabalho) → atualize a
   descrição; senão `gitlab_criar_mr` (destino `<branch_base>`, `remover_origem: true`). Sem o MCP, a pessoa abre o MR
   com "apagar a branch de origem" marcado e passa o link.
   - **Tags**, com `tags_no_mr` do `acordos.json` (`false` desliga): as `tags` do item vão como `labels`, e a descrição
     ganha, abaixo do título, `Tags: <tags> · Release: <a do item ou a do épico pai; senão —>` (na sub-release, `<sub> ·
     dentro de <release>`).
   - **Mais de um repositório:** um MR em cada um que tem commit, e sempre no principal (só com a spec, quando não tem
     código), com o mesmo título, a Evidência de cada um e a seção MRs do item. O principal por último; depois,
     complete os links em cada descrição (sem como editar, num comentário). Repositório da tabela sem commit → com o
     "sim", tire a linha e apague a branch dele.
8. No `status.md`: Fase `pr-aberto`, MR `!<iid> <url>` (o do principal), o MR e o Estado `aberto` de cada linha da tabela
   e o Retomar; commit e push.

## Pare se

- Um dos MRs não abriu → grave os que abriram na tabela e diga qual falta: a próxima entrada abre só ele.
- Push sem o "sim" → não há MR: pare com o título e o texto prontos.
- Remoto diferente do local → diga o que falta.
