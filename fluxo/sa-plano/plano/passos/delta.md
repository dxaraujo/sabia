---
{"resumo": "Diz na spec quais requisitos a fatia muda, o que muda em cada um e os critérios de aceite, citando o arquivo; no OpenSpec, um comando monta a cópia completa que ele exige."}
---
## Entrada

Os artefatos afetados da ficha e os arquivos deles (`npx sabia requisitos situacao <id>`).

## Faça

1. **O requisito mora no arquivo dele.** A spec cita o id e o caminho, diz em uma frase o que muda e traz os critérios; não
   copia o texto.
2. **Kiro:** `requirements.md` (no bug da rápida, `bugfix.md`, seção Requisitos tocados), pelo template `sa-plano/spec-kiro.md`.
3. **OpenSpec:** o formato exige o texto completo no delta. `npx sabia requisitos delta <id>` monta
   `specs/<funcionalidade>/spec.md`, com ADDED (inclui), MODIFIED (altera) e REMOVED (exclui). Não o edite à mão: mudou o
   requisito, rode de novo. No REMOVED, complete o Reason e o Migration.
4. **Sem requisito tocado** → os critérios saem direto dos cenários do `.feature` da fatia (no OpenSpec, um requisito por comportamento, no
   formato do template `sa-plano/spec-openspec.md`).
5. Quem desenvolve acha que o texto do requisito precisa mudar → Em aberto ao especificador; não edite.
