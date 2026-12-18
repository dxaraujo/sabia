---
{"resumo": "Inventário de skills e toolkits; liga desvios de passo e de tipo aos agentes pelo papel."}
---
## Entrada

Os tipos do projeto.

## Faça

Siga o [toolkits.md](~/.sabia/framework/skills/sa-setup/references/toolkits.md): procure toolkits e skills
avulsas (exceto `sabia` e `sa-*`) e mostre o cartão W5 com nome, para quê, origem, toolkit e papéis.

0. **Os toolkits dos índices, pelo CLI:** `npx sabia toolkits listar --json` na raiz traz os toolkits de todos os índices
   cadastrados, com `mais_recente`, `projeto`, `tipos_de_projeto` e `detectado` (a detecção do toolkit casa com o
   projeto), sem baixar nada. Com mais de um repositório, o `detectado_em` diz em quais casou: antes da primeira gravação do `agentes.json`,
   rode o mesmo comando na pasta de cada um. Entram no W5 com a origem "índice" e, os `detectado: true`, pré-marcados 🔍. Só o índice público
   (o que vem no Sabiá) ou nenhum → o cartão T1 do [wizard.md](~/.sabia/framework/skills/sa-setup/references/wizard.md) e
   `npx sabia toolkits indice <url>`. Os escolhidos são baixados no passo `agentes`, pelo CLI; a pessoa não precisa ir
   ao terminal.
0. **A pasta das skills dos toolkits** (`pasta_skills` do `agentes.json`): no W5, a linha "Pasta das skills" com
   `.agents/skills/` 📐 padrão (uma cópia, que o Kiro IDE e o opencode leem sozinhos e o Kiro CLI pelo `skill://`) ou
   `por-alvo` (uma cópia em `.kiro/skills/` e outra em `.opencode/skills/`, conforme os alvos). Só pergunte se a pessoa
   quiser mudar; o padrão não grava a chave.

1. `skills[].papeis` e `steering[].papeis` mapeiam para os agentes: desenvolvedor → `sa-desenvolvedor`,
   especificador e produto → `sa-especificador`, pesquisador → os dois, revisor e verificador → `sa-desenvolvedor`.
2. Tipos HF, UC, REG, MSG, EL, RF e RNF vão ao `sa-especificador`; a ET as-built, ao `sa-desenvolvedor`; os critérios
   de revisão e o texto `verificacao`, ao prompt do `sa-desenvolvedor`, como "na revisão (`sa-revisar.revisar`)" e
   "na verificação (`sa-verificar.verificar`)".
3. Os desvios usam ids de passo (ex.: `sa-desenvolver.codificar.tarefa`) e vão ao prompt do agente que roda a skill
   do passo; a skill vai também ao subagente que roda o passo. `passo` num passo sem desvio → ❌, e a skill não é
   ligada. Agente de toolkit (`agentes` do `toolkit.json`, `passo.agente`) → aviso, e é ignorado.
4. Liste também os agentes do projeto (fora os `sa-*`) com o "para quê": são oferecidos no passo `agentes-papeis`.
5. **Projeto do zero:** a `deteccao` por arquivo não acha nada; pré-marque o toolkit e as skills cuja `stack` casa
   com a Stack do `## Projeto` (a da entrevista), com a fonte 🙋.
6. Mostre o bloco Fluxos (W5-F): o que o projeto customizou em `.sabia/fluxo/` e `.sabia/template/`.

## Saída

→ passo `agentes-papeis`.

## Pare se

- Toolkit nunca é ligado sem o "sim" da pessoa.
