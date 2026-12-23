---
{"resumo": "Lê o pitch e as decisões dele; com a pessoa presente, pede pistas; os fatos do trecho tocado vêm da sa-pesquisar.pesquisar."}
---
## Entrada

O `pitch.md` (com as Decisões), o `prd.md` aberto e o `agentes.json` (`elm.bundle`, `glossario`, `adr`).

## Faça

1. **Ler.** O `pitch.md` e as decisões dele.
2. **Pistas.** Com a pessoa presente, pergunte antes da busca: telas, regras, sistemas ou ids do ELM que ela já sabe
   que o épico toca.
3. **Fatos.** Peça à `sa-pesquisar.pesquisar`, num subagente de contexto novo, cópia deste agente, com a skill
   `sa-pesquisar`, só do trecho tocado: o vigente na ordem
   o oficial dos requisitos (`npx sabia requisitos situacao`) → specs arquivadas → pasta local do ELM → ELM ao vivo (leitura), o código, o glossário pela chave `glossario` (o GL do DOORS com `"doors"`, ou o arquivo), os ADRs e, se o projeto a tem, a extração do Reversa ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md)). Pasta local
   desatualizada, pelo critério da `sa-elm.regras` → mostre a data e pergunte se baixa (`sa-elm.baixar`).
   Confira o `git status` antes e depois: a pesquisa não muda nada. Sem a ferramenta de subagente, rode a
   `sa-pesquisar.pesquisar` você mesmo, só em leitura, e diga isso.

Pasta local como fonte do vigente → diga a idade dela junto dos fatos; com mais de 7 dias, pergunte antes: "a pasta local do ELM é
de <n> dias atrás. Deseja atualizá-la antes da pesquisa?" (`sa-elm.baixar`).

## Pare se

Nenhum caso próprio deste passo: sem requisito no projeto nem no ELM, o vigente vem das specs e do código.
