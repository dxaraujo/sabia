---
{"resumo": "Pergunta o formato_spec (Kiro ou OpenSpec); no OpenSpec, exige o CLI openspec e pergunta o validar_spec."}
---
## Entrada

Os alvos do passo `pre-checagem` e a versão do `openspec` que ele achou (ou a falta dele).

## Faça

1. **Formato.** Pergunte sempre: Kiro (`.kiro/specs/`) ou OpenSpec (`openspec/changes/`). Recomendado: Kiro (padrão
   da empresa; com o Kiro nos alvos, a spec aparece no painel de specs da IDE). Em atualização, mostre o gravado e só
   pergunte se a pessoa quer mudar; trocar o formato não move as specs que já existem: avise.
2. **Kiro.** `validar_spec: false`, sem perguntar: o `kiro-cli` não tem comando que valide a spec (só os agentes, no
   passo `conferir`); a conferência da spec é a da revisão (`sa-revisar.revisar`), pelos critérios de revisão L.
3. **OpenSpec.** O CLI `openspec` é obrigatório: é ele que arquiva a spec depois do merge (`openspec archive`) e cria
   a estrutura `openspec/` no passo `openspec`. Confira `openspec --version`:
   - faltando → mostre como instalar (`npm install -g @fission-ai/openspec@latest`, com Node 22.20+, ·
     `brew install openspec` · `curl -fsSL https://openspec.dev/cli/install.sh | sh`) e pergunte de novo depois da
     instalação, ou se fica com o Kiro;
   - presente → pergunte **"Validar a spec pelo CLI no plano?"**: sim ⭐ (`openspec validate <change> --strict` antes
     da aprovação do plano, na volta do replanejar e antes do MR) | não (só a conferência da revisão, `sa-revisar.revisar`). Vira o
     `validar_spec` (`true` | `false`).
4. Vão no `agentes.json` (`formato_spec`, `validar_spec`) e na seção Especificação do `sabia.md` (linhas Formato da
   spec e Validação da spec). As skills compiladas leem as chaves quando rodam.

## Saída

→ passo `pasta-produto`.

## Pare se

- OpenSpec escolhido sem o CLI instalado: não siga com o OpenSpec.
- Nunca grave `validar_spec: true` com o Kiro.
