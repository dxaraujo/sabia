---
{"resumo": "Na volta do manual, o trecho e os CT-nn; em toda autonomia, a suíte completa uma vez pelo pipeline da branch, contra o baseline, a cobertura e, no OpenSpec com validar_spec, o openspec validate."}
---
## Entrada

A branch com todas as tarefas feitas, ou a volta da codificação manual ("terminei").

## Faça

1. **Volta do manual**: árvore suja → mostre o `git status` e proponha o commit do que a pessoa fez (com o "sim").
   Compile, rode os testes do trecho tocado e confira um teste com o `CT-nn` para cada cenário da ficha e da spec.
   Cobrir testes e cenários é de quem codificou: aponte o que falta e não trave.
2. **Suíte completa**, uma vez, em toda autonomia, comparada com o baseline do passo `preparar`. Sem baseline anotado
   (a volta do manual pula o `preparar`), meça-o antes em `origin/<branch_base>`, pela regra do `preparar`. Com CI declarado no
   `.sabia/sabia.md`: push da branch e o pipeline dela, lido pelo MCP do CI. Sem CI, ou com o MCP fora do ar: a suíte
   roda local, pelos Comandos, em todas as colunas (com mais de um repositório, as dos que o item toca). Cobertura pelo gate dos Comandos.
   Com mais de um repositório, a suíte e o pipeline são de cada um, contra o baseline dele; um vermelho segura todos.
3. **Spec**, só no OpenSpec com `validar_spec` e fora da trilha trivial:
   `openspec validate <id>-<slug> --type change --strict --no-interactive`. Reprovada → o ajuste (tarefa sem
   checkbox, delta mexido no replanejar) vira tarefa nova no fim do `tasks.md` e volta ao passo `tarefa`.
4. Mostre a evidência: o comando e o resultado. "Passou" sem a saída não vale.
5. Vermelho novo (verde no baseline) → tarefa nova no fim do `tasks.md` e volta ao passo `tarefa`; no manual, vai a
   quem codificou, que avisa de novo.
6. Falha de ambiente (não do código) → registre `⚠️ ambiente: <o que faltou>` no Retomar; a pessoa decide se
   segue (na IA autopilot, `precisa da pessoa: ambiente`).

## Saída

Suíte verde contra o baseline → passo `revisar`.

## Pare se

- Falha de ambiente sem o "sim" de seguir.
- No manual, vermelho novo → vai a quem codificou; o fluxo espera o "terminei".
