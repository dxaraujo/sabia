---
{"resumo": "Com artefatos afetados com inclui, altera ou exclui: pergunta a autonomia da especificação e chama a sa-especificar.elm, que prepara o texto dos requisitos e pede a aprovação."}
---
## Entrada

Os artefatos afetados do passo `artefatos`; na volta da especificação manual (`alterei ft-nnn`), a ficha com `Especificação: manual`.

## Faça

Artefatos afetados sem `inclui`, `altera` ou `exclui` → pule este passo (sem
pergunta e sem a linha Especificação na ficha).

Todos já aprovados (`npx sabia requisitos situacao <id>`) e com o texto que a fatia não muda → pule também: não há o que especificar, e o
`requisitos reservar` traz a cópia quando a fatia começar.

Na volta do "alterei" (a ficha já tem `Especificação: manual`) → pule as escolhas e chame a `sa-especificar.elm` a
partir da `sa-especificar.elm.sincronizar`; depois, siga do item 3.

1. **Escolhas da especificação**, num bloco só e antes de chamar a skill; cada uma fica aberta até a resposta da pessoa:
   - **Autonomia**, fixa até o fim da especificação e independente da autonomia da codificação; mostre a recomendada
     (a `autonomia` do `.sabia/local/perfil.json`) e as outras: `IA supervisionada` (o agente edita e o especificador
     aprova) · `IA autopilot` (só a edição vai a um subagente, sem perguntas, e o especificador aprova) · `manual` (o especificador altera direto no DOORS; só com os requisitos no ELM).
   - **ELM**, com os itens de trabalho nele: "deseja incluir <id> no ELM na Sprint <nn>, com a tarefa <DEV|ESP|ATD> no seu nome?". O ELM fora do ar não dispensa a pergunta.
   Grave `Especificação: <autonomia>` no cabeçalho da ficha só com a resposta explícita.
2. **Chame a `sa-especificar.elm`** com o especificador presente, a autonomia e a resposta do ELM. Ela abre em
   `fatias/<id>/requisitos/` a cópia de cada requisito cujo texto muda, avisa quando outra fatia está com ele e grava o commit de
   referência, direto na branch base.
   - IA supervisionada ou IA autopilot: edita, e o especificador aprova todos numa pergunta só.
   - Manual: o especificador altera direto no DOORS, e a skill encerra a especificação nesta sessão; na volta
     (`alterei`), ela sincroniza e segue para a aprovação.
3. **Volta**: a `sa-especificar.elm` devolve os arquivos aprovados e os pendentes, e os que estão com outra
   fatia: o refinamento segue, e o desenvolvimento só começa depois do MR dela.
4. **Sem o especificador na sessão**: os artefatos afetados ficam gravados, e a ficha segue para a aprovação com
   o aviso. A aprovação é lembrada no MR e no merge, sem travar.

## Saída

Os requisitos aprovados e pendentes, e a linha Especificação → passo `duvidas`.
