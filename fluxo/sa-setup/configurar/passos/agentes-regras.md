---
{"resumo": "Mostra a capacidade dos 2 agentes, as regras dos subagentes de papel e da IA autopilot que vão no prompt, com as do ELM quando há ELM."}
---
## Entrada

O `catalogo.json` e, na atualização, a chave `elm` gravada.

## Faça

Mostre, sem perguntas. A ferramenta só aplica a capacidade (`escrita` edita); o resto são regras em texto no prompt
de cada agente e nas skills:

1. **escrita** (`sa-desenvolvedor` e `sa-especificador`): ler e editar sem restrição por pasta, menos o harness e os
   segredos; push, merge, rebase, curl, wget, `--force-with-lease` da própria branch e escrita no GitLab só com o
   "sim", dado uma vez (o de assumir o item cobre os da branch e do MR dele); nunca merge da branch base, `git pull` com merge, rebase interativo, `--force`, `reset --hard`,
   `--no-verify` nem destrutivos.
2. **Subagente de papel** (a cópia do agente que a sessão principal lança): roda só o papel recebido, não lança outro
   (trava `um-nivel-de-subagente`) e devolve o resultado. Quem lançou confere o `git status` antes e depois: na
   pesquisa e na revisão, nada muda; na verificação, só o `CT.csv` e, no item migrado, as provas (roda a aplicação pelo Executar do `sabia.md`, com
   curl só na URL de teste); na tarefa e na edição dos requisitos, só os arquivos dela. Sem merge, sem ELM, sem gravar na
   branch base.
3. **ELM:** só com `elm` diferente de `false`. Leitura em todos; escrita só na sessão principal, com a prévia e o
   "sim"; nunca nos subagentes nem na IA autopilot.
4. **IA autopilot do desenvolvimento** (`sa-desenvolvedor`, regras da `sa-desenvolver`): o mesmo fluxo da IA
   supervisionada, na worktree `.sabia/local/wt/<id>`. Onde o passo perguntaria, segue a recomendação e registra em
   Desvios; numa parada, grava o Retomar, faz commit e push da branch e para com "precisa da pessoa". Só o push da
   própria branch (sem `--force`; com `--force-with-lease` depois do rebase), o rebase dela na branch base e abrir ou
   atualizar o MR dela dispensam o "sim"; merge do MR, ELM (vira `ELM a fazer`), gravar na branch base e rede além do
   git da branch, das URLs de teste e das leituras do `gitlabpr` e do CI continuam bloqueados. O disjuntor do
   `acordos.json` limita cada item.
5. **IA autopilot da especificação** (`sa-especificador`, regras do fluxo `sa-especificar.elm`): outro autopilot, com as regras
   dele: a edição dos requisitos vai ao subagente (`sa-especificar.elm.editar`) e a pessoa aprova.

## Pare se

- Nunca afrouxe uma regra por projeto.
