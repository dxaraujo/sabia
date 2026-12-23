---
{"resumo": "Escreve em planejamento/requisitos/, pelos templates do tipo: a regra por assunto, a história que a cita, as mensagens e os termos, com a origem e o código ligado."}
---
## Entrada

Os fatos do passo `levantar`.

## Faça

1. **Monte a lista antes de escrever**, e mostre: Requisito · Tipo · Assunto · Condições. Junte as regras pelo assunto: uma REG por
   contexto (`Validar empréstimo`), com as condições R1…Rn, e não uma por linha de código. O que mais de uma funcionalidade usa vai em
   `--funcionalidade _comum`.
2. **Crie na ordem do catálogo** (mensagem e termo, regra, caso de uso, história): `npx sabia requisitos novo <TIPO> "<título>" --funcionalidade
   <nome>`. Documento antigo → com `--arquivo <documento>`, que traz o texto e anota a origem; adeque-o ao template do tipo. Documento com
   número do ELM → `npx sabia requisitos abrir <requisito> --arquivo <documento> --funcionalidade <nome>`.
3. **Escreva o corpo** pelo template do tipo (`requisitos/template-reg.md`, `requisitos/template-hf.md`, `requisitos/template-uc.md`,
   `requisitos/template-msg.md`, `requisitos/template-gl.md`), na língua do negócio, sem nome de classe nem de tabela. A história cita a
   regra (`REG-emprestimo-01/R3`) e não repete o texto.
4. **A origem** vai no campo `sources` (`[{id: src/emprestimo/Validador.java:42}]` ou o id da regra da extração); numa REG, uma para cada
   condição, na ordem delas.
5. **O código:** `npx sabia requisitos ligar <requisito> <arquivos>`, com o que cumpre o requisito, sem os testes. O requisito que já
   existia e estava sem código ligado também entra aqui.

## Pare se

- Condição sem origem → não escreva: vai às dúvidas.
