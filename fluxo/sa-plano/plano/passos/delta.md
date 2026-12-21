---
{"resumo": "Copia para o delta, sem reescrever, o texto completo de cada requisito tocado, com id, ação e versão de referência."}
---
## Entrada

Os artefatos afetados da ficha (`<sigla>-<id>` · inclui | altera | exclui · versão de referência), os arquivos aprovados de `elm/` (com
ELM) ou a especificação vigente com as regras aprovadas da ficha (sem ELM).

## Faça

1. Para cada requisito tocado, copie o texto completo, sem reescrever, com `<sigla>-<id>`, a ação e a versão de referência.
   Do arquivo de `elm/`, só o corpo, sem o frontmatter.
   Fonte: com ELM, o arquivo aprovado em `elm/`; sem ELM, o vigente da especificação vigente com as regras aprovadas da ficha,
   sem mudar o sentido.
2. OpenSpec: `specs/<cap>/spec.md` com `## ADDED Requirements` (inclui), `## MODIFIED Requirements` (altera) e
   `## REMOVED Requirements` (exclui, com Reason e Migration).
3. Kiro: `requirements.md` (no bug da rápida, `bugfix.md`, seção Requisitos tocados) com o bloco completo de cada
   requisito e a linha `**Ação:**`.
4. O formato de cada um está no template do formato: `sa-plano/spec-openspec.md` ou `sa-plano/spec-kiro.md`.
5. Delta já existe (sincronização da especificação manual) → mantenha o texto e só o ponha no arquivo da trilha.
6. Quem desenvolve acha que o texto precisa mudar → Em aberto ao especificador; não edite.

## Saída

Delta com o texto aprovado → passo `escrever`.

## Pare se

- Requisito sem texto aprovado nos artefatos afetados → volta ao passo `texto-aprovado`.
