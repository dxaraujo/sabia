---
{"resumo": "Pede pistas, lança a sa-pesquisar.pesquisar num subagente; no completo, o que pesa numa decisão fica no research.md."}
---
## Entrada

A ficha, os requisitos afetados e a trilha.

## Faça

1. Antes, pergunte à pessoa se tem pistas de onde olhar (módulo, classe, tela, tabela,
   requisito ou caso de uso relacionado), sem repetir o que a ficha já responde. Na IA autopilot, siga sem pistas.
2. Lance a `sa-pesquisar.pesquisar` num subagente; sem a ferramenta de subagente, rode-a você mesmo, só em leitura, e
   registre em Desvios. Leve a pasta de trabalho, o escopo (ficha, requisitos afetados), as pistas e
   3 a 7 perguntas: pesquisa curta na rápida, factual na completo.
   Com a extração do Reversa, peça também o que a `traceability/spec-impact-matrix.md` liga ao trecho tocado e os
   `adrs/` da área ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md)).
   Com a seção Repositórios no `sabia.md`, diga os do item e a pasta de cada um, e peça que aponte qual outro o comportamento toca.
3. Use os fatos no plano, com `arquivo:linha`. No completo, grave no `research.md`, pelo template `sa-plano/research.md`, só o
   que mudou ou sustenta uma decisão, e faça commit. Na rápida não há `research.md`: o fato entra onde é usado (o análogo na
   tarefa, a causa raiz e a restrição no desenho).
4. **Requisito que o código já cumpre:** `npx sabia requisitos de <arquivos que o plano vai mudar>`. Leia o
   que não está na ficha: a mudança altera o que o texto diz → conte à pessoa ("este código cumpre a REG-2101, que não está na
   ficha") e leve ao Em aberto do especificador; senão, siga sem perguntar.
5. Divergência entre documento e código: fora dos artefatos afetados → passo `cadastro` (`obs` `origem ft-nnn`); dentro dos artefatos afetados →
   Em aberto ao especificador, porque o texto aprovado pode precisar mudar.

## Saída

Os fatos → passo `decisoes`.

## Pare se

- Não achou o ponto de entrada do comportamento: pistas da pessoa → mostre o Não encontrado, pergunte e pesquise de
  novo com elas.
- Não achou o ponto de entrada, na IA autopilot → `precisa da pessoa (IA autopilot): pistas de onde olhar`.
