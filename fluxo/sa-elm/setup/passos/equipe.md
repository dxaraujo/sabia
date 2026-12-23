---
{"resumo": "Inclui uma equipe no pa que já existe: só o time, a categoria e o backlog dela; o resto é de todas."}
---
## Entrada

O `pa` em `ccm.equipes` e a sigla da equipe nova, que já está no `npx sabia equipes`.

## Faça

Sem os itens de trabalho no ELM → nada a incluir: os requisitos são de todas as equipes. Diga isso e vá ao passo `devolver`.

1. `elm_status(projeto)`: válido, com as equipes que já estão no `pa`. Erro `credencial` → diga o que preencher.
2. Bloco 1 do [pa.md](~/.sabia/framework/skills/sa-elm/references/pa.md): `elm_setup_descobrir` com o nome da PA do EWM e a pessoa escolhe o time e a
   categoria desta equipe.
3. Mostre o trecho `ccm.equipes.<sigla>` com o `time`, byte a byte; com o "sim", grave-o ao lado das outras equipes,
   sem tocar em mais nada.
4. Bloco 8 do `pa.md`, com `equipe = <sigla>`: a linha de base e o backlog dela. O MCP grava o `backlog` dentro da equipe.
   Equipe no modo kanban: também a iteração de acompanhamento, opcional.
5. `elm_status(projeto)` de novo: `valido`, com a sigla em `equipes`.

## Saída

A equipe no `pa` → passo `gravar`, commit `elm: equipe <sigla>`. Sem o MCP ou a credencial → passo `devolver`, e a equipe fica sem ELM até rodar de novo.

## Pare se

- O time ou o backlog já é de outra equipe do `pa` → mostre e pergunte: cada equipe tem os seus.
- Sem o "sim" → nada é gravado.
