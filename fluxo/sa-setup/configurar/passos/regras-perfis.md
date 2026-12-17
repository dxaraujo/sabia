---
{"resumo": "Mostra a capacidade de cada agente e as regras que vão no prompt, com as do ELM quando há ELM."}
---
## Entrada

O `perfis.json` e os dados do passo `elm`.

## Faça

Mostre, sem perguntas. A ferramenta só aplica a capacidade (`escrita` edita, `leitura` não edita); o resto são regras
em texto no prompt de cada agente:

1. **escrita** (`sa-desenvolvedor` e `sa-especificador`): ler e editar sem restrição por pasta, menos o harness e os
   segredos; push, merge, rebase, curl, wget, `--force-with-lease` da própria branch e escrita no GitLab só com o
   "sim"; nunca merge da branch base, `git pull` com merge, rebase interativo, `--force`, `reset --hard`,
   `--no-verify` nem destrutivos. O `sa-autopilot` também é escrita, mas só grava o `.sabia/local/loop-<id>.md` e a
   worktree, e nunca faz merge.
2. **leitura** (`sa-pesquisador` e `sa-revisor`): ler; não editam; comandos só de leitura.
3. **`sa-verificador`:** leitura, mais rodar a aplicação (Executar do `sabia.md`), curl na URL de teste e gravar o
   `CT.csv`.
4. **ELM:** só com `elm` diferente de `false`. Leitura em todos; escrita só nos principais, com a prévia e o "sim".
5. **Autopilot** (o `sa-autopilot` lança o `sa-desenvolvedor` na worktree com o pedido do template
   `sa-desenvolver/briefing-autopilot.md`): só o push da própria branch (sem `--force`; com `--force-with-lease`
   depois do rebase), o rebase dela na branch base e abrir ou atualizar o MR dela dispensam o "sim"; merge do MR, ELM
   e rede continuam bloqueados.

## Saída

→ passo `verificacao`.

## Pare se

- Nunca afrouxe uma regra por projeto.
