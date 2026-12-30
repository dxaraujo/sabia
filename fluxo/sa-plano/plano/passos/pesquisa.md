---
{"resumo": "Lança a sa-pesquisar.pesquisar num subagente; no completo, o que pesa numa decisão fica no research.md."}
---
## Entrada

A ficha, os requisitos afetados e a trilha.

## Faça

1. Não pergunte antes: use as pistas que a ficha e a pessoa já deram. Só peça pistas se a pesquisa não achar o ponto de entrada.
2. Lance a `sa-pesquisar.pesquisar` num subagente; sem a ferramenta de subagente, rode-a você mesmo, só em leitura, e
   registre em Desvios. Leve a pasta de trabalho, o escopo (ficha, requisitos afetados), as pistas e
   3 a 7 perguntas: pesquisa curta na rápida, factual na completo.
   Com a extração do Reversa, peça também o que a `traceability/spec-impact-matrix.md` liga ao trecho tocado e os
   `adrs/` da área ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md)).
   Com a `migration/` (a ficha tem `tipo_fatia`), no completo, peça também o que o design usa da arquitetura alvo: os componentes
   e o "Local no alvo" da unit no `migration/target_architecture.md`, o Mapeamento do `topology_decision.md`, o
   `target_data_model.md`, o `target_screens.md`, o `contracts.md` e o `openapi/` da unit; o `design.md` e o `tasks.md` da unit
   só para consulta. E, como referência, o que fica de fora do plano: o `<unit>/legacy-mapping.md`, a `traceability/` e o
   `migration/risk_register.md`. Na P migrada (`rapida`, sem design), só a pesquisa curta.
   Com a seção Repositórios no `sabia.md`, diga os do item e a pasta de cada um, e peça que aponte qual outro o comportamento toca.
3. Use os fatos no plano, com `arquivo:linha`. No completo, grave no `research.md` da pasta da fatia, pelo template `sa-plano/research.md`, só o
   que mudou ou sustenta uma decisão, e faça commit. Na rápida não há `research.md`: o fato entra onde é usado (o análogo na
   tarefa, a causa raiz e a restrição no desenho).
4. **Requisito que o código já cumpre:** `npx sabia requisitos de <arquivos que o plano vai mudar>`. Leia o
   que não está na ficha: a mudança altera o que o texto diz → conte à pessoa ("este código cumpre a REG-2101, que não está na
   ficha") e leve ao Em aberto do especificador; senão, siga sem perguntar.
5. Divergência entre o código e o texto que vale hoje (`npx sabia requisitos vigente <requisito>`): fora dos artefatos afetados → passo
   `cadastro` (`obs` `origem ft-nnn`); dentro → Em aberto ao especificador.

## Saída

Os fatos → passo `decisoes`.

## Pare se

- Não achou o ponto de entrada do comportamento → mostre o Não encontrado, peça pistas e pesquise de novo com elas; na IA
  autopilot, `precisa da pessoa (IA autopilot): pistas de onde olhar`.
