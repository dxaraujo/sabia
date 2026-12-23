---
{"resumo": "Confere a pasta contra a matriz, valida com o openspec quando o projeto pede, e quem desenvolve aprova o plano: Fase implementando, commit e push."}
---
## Entrada

O plano escrito e revisado, e o `formato_spec` e o `validar_spec` do `agentes.json`.

## Faça

1. **Validação**, só no OpenSpec com `validar_spec: true`. Na raiz da branch, `openspec validate <id>-<slug> --type change
   --strict --no-interactive`, com o comando e a saída à mostra ("passou" sem a saída não vale).
   - `ERROR` ou `WARNING` → corrija no passo `escrever` o que ele apontou, sem mudar o texto aprovado do requisito; se o
     que reprova é o texto aprovado → Em aberto ao especificador.
   - `INFO` de merge ("Archive would refuse this delta") não reprova nem pede registro: o archive usa `--skip-specs`. Só a fatia no
     formato antigo, que funde o delta, o anota no Em aberto do `status.md`.
2. **Pasta:** os arquivos da matriz do template `sa-plano/spec.md` para a trilha, o tipo e o formato.
   Falta um, ou sobra um fora dela (como um `plano.md`) → passo `escrever`.
   **Com a seção Repositórios no `sabia.md`**, compare os do plano com a tabela do `status.md`. Falta um → crie nele a
   branch `<id>` pela base da equipe, com push, e acrescente a linha. Sobra um sem commit, que não é o
   principal → tire a linha e apague a branch dele. Diga isso no resumo do item 3: o "ok" de assumir já cobre.
3. Mostre `🧭 ft-nnn — <trilha> · <arquivos> · <n> tarefas · decisões · Em aberto`, e pergunte uma vez: "aprovo e sigo
   para a codificação? (sim | ajuste: <o quê> | só aprovo)". Na IA autopilot, o plano completo, revisado e
   válido se aprova pela recomendação, registrada em Desvios (Tipo `recomendação`) com o resumo 🧭.
4. No `status.md`: Fase `implementando` e o Retomar `Próximo: sa-desenvolver.codificar`. Commit dos arquivos do plano na
   branch e push.

## Pare se

- `validar_spec` ligado e o CLI `openspec` não achado → mostre como instalar
  (`npm install -g @fission-ai/openspec@latest` · `brew install openspec`).
- Validação reprovada ou ajuste pedido por quem desenvolve → passo `escrever`; nunca aprove o plano reprovado.
