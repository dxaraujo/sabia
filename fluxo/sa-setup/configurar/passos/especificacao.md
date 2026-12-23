---
{"resumo": "Pergunta 'REG com dados técnicos', 'Telas' e 'Casos de uso' e detecta a extração do Reversa para a seção Especificação do sabia.md."}
---
## Entrada

O `formato_spec` e os tipos do projeto.

## Faça

Vão com o padrão no cartão W4, que se confirma de uma vez; pergunte só a que a pessoa quiser mudar:

1. **REG com dados técnicos:** não (padrão) | sim. Sim: a regra pode trazer tabela e campo na forma original.
2. **Telas:** não | sim (padrão sim em projeto `frontend`). Sim: o quadro ganha a raia Em prototipação, e o protótipo é aprovado com a ficha (a resposta do cliente fica registrada, quando há). Ofereça
   criar a base de protótipos (`sa-especificar.prototipo`), que pode ficar para depois.
3. **Casos de uso:** não (padrão) | sim. Sim: o projeto descreve em UC o que já está descrito assim (sistemas
   existentes, lote, serviço, integração); o comportamento novo continua em HF.

Sem perguntar, procure a extração do Reversa: o `output_folder` do `.reversa/state.json` (padrão `_reversa_sdd/`), com pelo menos um `.md`. Achou → linha
Documentação do legado com a pasta e a data do último commit dela, mostrada no cartão; não achou → `não há`. Regras de
leitura: [reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md).

Vão na seção Especificação do `sabia.md`, com o `formato_spec` e o `validar_spec` (linha Validação da spec:
`openspec validate <change> --strict` ou `só a revisão (sa-revisar.revisar)`).

## Pare se

- Nunca deduza a resposta sem mostrar o padrão.
