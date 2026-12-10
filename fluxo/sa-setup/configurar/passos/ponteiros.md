---
{"resumo": "Liga o sabia.md a cada alvo (steering do Kiro, instructions do opencode.json) e, com eles, os arquivos de entrada que o projeto já tem, como os do Reversa."}
---
## Entrada

Os alvos e o `sabia.md` gravado.

## Faça

1. Kiro → `.kiro/steering/sabia.md` com uma linha: `#[[file:.sabia/sabia.md]]`.
2. opencode → `.sabia/sabia.md` em `instructions` do `opencode.json`, por mescla; nunca reescreva o arquivo.
3. Arquivos de entrada que o projeto já tem (`AGENTS.md` e `CLAUDE.md` na raiz, como os que o Reversa cria) valem como
   steering, sem alterar nem copiar o conteúdo:
   - Kiro → `.kiro/steering/projeto.md` com `inclusion: always` e uma linha `#[[file:<arquivo>]]` por arquivo;
   - opencode → cada um em `instructions` do `opencode.json`, por mescla, depois do `.sabia/sabia.md`; o `AGENTS.md`
     da raiz fica de fora, porque o opencode já o carrega.
   O `AGENTS.md` que a própria setup criou (a primeira linha é `<!-- criado pela sa-setup do Sabiá -->`) fica fora do `projeto.md` quando
   `product.md`, `tech.md` e `structure.md` estão em `.kiro/steering/`: o Kiro já carrega o mesmo conteúdo pelo trio.
   O `AGENTS.md` do projeto, sem essa linha, continua no ponteiro. Os do trio não precisam de ponteiro: o Kiro carrega
   todo `.md` de `.kiro/steering/`.
   Arquivo que sumiu sai do ponteiro e das `instructions`. As skills `reversa-*` do projeto ficam onde estão.

Grave com o "ok" do cartão W8.

## Saída

→ passo `agentes`.

## Pare se

- Nunca reescreva o `opencode.json`.
