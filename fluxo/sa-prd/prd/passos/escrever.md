---
{"resumo": "Escreve o prd.md e o texto de cada requisito no arquivo dele, em <planejamento>/requisitos/, pelo template do tipo; o PRD cita."}
---
## Entrada

O `prd.md`, as decisões e a ação de cada requisito (passo `similares`) e a seção Especificação do `.sabia/sabia.md`
(Telas, REG com dados técnicos).

## Faça

Tipo com skill de toolkit no seu prompt (sem agente: a seção Tipos com skill de toolkit do `.sabia/sabia.md`) → o
arquivo desse tipo sai pela skill, com o fluxo e o template do tipo; na volta, confira-o pelo formato abaixo.

Proporcional ao tamanho. O texto de cada requisito mora no arquivo dele, em `<planejamento>/requisitos/`; o PRD só o cita, numa
linha da tabela Requisitos (template `sa-prd/prd.md`):

- **inclui:** `npx sabia requisitos novo <TIPO> "<título>" --funcionalidade <nome> --item <ep-nn>` cria o arquivo e dá o id, que não
  muda mais.
- **altera e exclui:** `npx sabia requisitos abrir <requisito> --item <ep-nn>` traz a cópia de trabalho; com ELM, confira antes a
  versão atual pela `sa-elm.baixar`. No altera, o arquivo fica com o texto inteiro no estado depois; no exclui, como veio, e o
  motivo vai na tabela.

O tipo GL só com `glossario: "doors"`; com o glossário em arquivo, o termo novo vai a ele pela entrevista, e não vira
requisito.

- Corpo pelo template do tipo (`requisitos/template-hf.md`, `requisitos/template-uc.md`, `requisitos/template-reg.md`, `requisitos/template-msg.md`,
  `requisitos/template-el.md`, `requisitos/template-gl.md`, `requisitos/template-rf.md`, `requisitos/template-rnf.md`), e o começo do arquivo pelo
  `sa-elm/elm-arquivo.md`, com a fonte em `sources`.
- **HF:** os cenários Dado · Quando · Então do requisito, com o Então verificável. Sem CT.csv: os CT-nn nascem na
  ficha.
- **UC:** só com Casos de uso = `sim`; o comportamento novo vai em HF.
- **RF e RNF:** só quando o pedido traz uma capacidade ou uma métrica que vale por si (contrato, norma, requisito de qualidade); o comportamento continua em HF ou UC.
- **EL:** só com Telas = `sim`, e a fonte é o protótipo aprovado (um D-nn `Protótipo v<N> aprovado`). Sem ele →
  `sa-especificar.prototipo`; a EL fica no Em aberto, bloqueando só ela.
- **Sem ET:** a ET é só as-built, no `design.md` da fatia.
- Sem fonte, vai ao Em aberto (`Pergunta | Para quem | Bloqueia`).

Grave a cada rodada pelo commit direto na branch base (passo `gravar`, commit `ep-nn prd: <o quê>`, com os requisitos), e volte aqui.

## Pare se

Nenhum caso próprio deste passo: o que falta vai ao Em aberto e bloqueia só o que depende dele.
