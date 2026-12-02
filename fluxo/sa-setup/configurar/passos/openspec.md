---
{"resumo": "Só no OpenSpec: cria a estrutura openspec/ com openspec init --tools none, sem as skills do OpenSpec."}
---
## Entrada

O `formato_spec` e a raiz do repositório.

## Faça

1. Kiro → nada a fazer; siga.
2. Já existe `openspec/config.yaml` → não mexa; mostre `➖ já existe`.
3. Senão, `openspec init --tools none` na raiz: cria `openspec/config.yaml` (schema `spec-driven`), `openspec/specs/`
   e `openspec/changes/`. O `--tools none` não instala as skills e os comandos do OpenSpec (`/openspec-propose`…):
   quem escreve, valida e arquiva a spec é o fluxo do Sabiá.
4. Confira com `openspec list`: sai com código 0 (a raiz `openspec/` foi achada).

## Saída

→ passo `template-mr`.

## Pare se

- O `openspec init` falhou → mostre a mensagem e pare; nada mais é gravado.
- Nunca rode o `openspec init` sem o `--tools none` nem com `--force`.
