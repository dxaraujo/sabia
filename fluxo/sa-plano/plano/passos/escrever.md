---
{"resumo": "Escreve pela matriz trilha × formato: Quick Spec, Bugfix Spec ou spec completa no Kiro; proposal, delta, design e tasks no OpenSpec."}
---
## Entrada

O delta, os fatos da pesquisa, as decisões, a trilha (`status.json`), o tipo (fatia ou bug) e o `formato_spec`.

## Faça

1. Escreva pela matriz do template `sa-plano/spec.md`, com os modelos só do formato do projeto: o template `sa-plano/spec-kiro.md` ou o template `sa-plano/spec-openspec.md`:

   | Trilha | Kiro | OpenSpec |
   |---|---|---|
   | rápida fatia | Quick Spec: `requirements.md`, `design.md` e `tasks.md` numa passada, sem portões | `proposal.md` + delta + `tasks.md` |
   | rápida bug | Bugfix Spec: `bugfix.md`, `design.md`, `tasks.md` | `proposal.md` + delta MODIFIED + `tasks.md` |
   | completo | `requirements.md` → `design.md` → `tasks.md` | `proposal.md` + delta + `design.md` + `tasks.md` |

   Na migração com a `migration/` (a ficha tem `tipo_fatia`), a fatia P vai na rápida sem design: no Kiro, a Quick Spec sem o
   `design.md` (`requirements.md` e `tasks.md`), com as Decisões técnicas nas Notes do `tasks.md`; no OpenSpec, como na matriz.
   Não existe arquivo `plano.md`: o plano é a spec da matriz. O `status.json` e, no completo, o `research.md` ficam na pasta da fatia, fora da spec.
2. Escreva todas as partes de uma vez, na ordem da matriz: a revisão e a aprovação são do plano inteiro.
3. **Sem repetir.** O requisito mora no arquivo dele, e o esperado, no cenário: o desenho e as tarefas citam o `CT-nnn` e o id, sem
   copiar o texto. Seção sem conteúdo não aparece, salvo o título que a ferramenta exige. Alvo da spec com a pesquisa: até
   1.200 palavras na rápida e 2.500 no completo; passou, veja o que está repetido (o painel avisa, nada trava).
   `design.md`: os títulos do formato, Decisões técnicas e os critérios de pronto (Cenário `CT-nnn` · Como executar · Onde
   verificar). Com a `migration/`, o design parte da arquitetura alvo da pesquisa, com a origem citada
   (`migration/target_architecture.md § <componente>`); o `design.md` da unit é só consulta.
4. `tasks.md`: uma tarefa por comportamento, teste primeiro, comando de pronto e o `CT-nnn`; no Kiro com
   `_Requirements: N.M_`, no OpenSpec com `- [ ] 1.1`. Refatoração preparatória entra como tarefa. A última tarefa é
   a suíte completa. Com a `migration/`, as tarefas saem do design e dos cenários da fatia: o `tasks.md` da unit é só consulta.
   Com mais de um repositório, cada tarefa é de um só: cite os arquivos com o caminho dele (`repos/frontend/src/…`) e o comando da coluna dele. O
   contrato entre eles (a API que um expõe e o outro chama) vai no `design.md`, e a tarefa de quem expõe vem antes.
5. Aplique as Regras aprendidas, as da equipe e as do repositório, lidas no passo `ler`.
6. O plano mostra que a fatia passa de G → pare e ofereça "vira épico", como no `sa-desenvolver.iniciar.assumir`:
   pelo passo `gravar`, a linha `ep-nn` (`a-moldar`, `obs` `veio de ft-nnn`), a ficha dele, pela regra "Item que vira épico" do passo `cadastro`, e a FT `cancelada` com `virou ep-nn`.

## Saída

O plano inteiro escrito → passo `revisar`.

## Pare se

- Passa de G: vira épico (a saída passa ao pitch).
