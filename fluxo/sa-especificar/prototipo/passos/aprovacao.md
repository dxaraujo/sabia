---
{"resumo": "Pergunta a resposta do cliente: aprovado (com quem, data, versão e evidência) vira uma decisão da ficha do item; ajuste e aguardando ficam no Em aberto."}
---
## Entrada

A versão `v<N>` aguardando o cliente e a ficha do item (`decisoes`, `em_aberto`).

## Faça

Pergunte:

```
Protótipo v<N> — <id>: qual a resposta do cliente?
aprovado: <nome (papel)> · <AAAA-MM-DD> · <ata-<nn> | e-mail>
ajuste: <o que o cliente pediu>
aguardando
```

- **Aprovado.** Só com quem, data, versão e evidência; faltando uma, é aguardando. Decisão nova na ficha: `decisao`
  `Protótipo v<N> aprovado`, `por_que` `o cliente aprovou a tela`, `quem` `<nome> (<papel>)`, `quando` e `fonte` (`ata-nn` ou `e-mail`), com o próximo
  `numero`. No mesmo commit, `concluida_em` = hoje na linha `<id> · prototipação`. A pergunta `aprovação do cliente da v<N>` sai do Em
  aberto. O e-mail fica com quem o recebeu. A decisão do protótipo não tira a aprovação da ficha nem do PRD; o que a
  versão aprovada traz e as Regras e os Cenários não têm (um filtro, um campo) vira, no mesmo commit, a pergunta
  `regra nova da v<N> aprovada: <o quê>`, para `especificador`, com `bloqueia` = os ids das EL ou `esta fatia`, no Em aberto, e o passo `devolver`
  oferece a `sa-refinar.detalhar`.
- **Aprovado pela equipe.** Quem tem `especificador` ou `produto` aprova no "sim" da ficha: a mesma decisão, com `por_que`
  `a equipe aprovou a tela` e `fonte` `conversa`, e `concluida_em` na linha `<id> · prototipação`. A espera do cliente sai do Em aberto, ou fica
  sem `bloqueia` se ele ainda vai responder.
- **Base.** A tela aprovada traz um tipo que os exemplos da base não têm → copie-a para `exemplos/`, no mesmo commit, sem dado do item, e diga.
- **Ajuste.** A tarefa de prototipação segue aberta. A pergunta do Em aberto vira `ajuste da v<N>: <pedido> · aguardando a v<N+1>`. A versão nova já está na
  pasta → passo `registrar`.
- **Aguardando.** Nada muda nem se grava → passo `devolver`.

A gravação é a do passo `gravar`, com a mensagem `<id> protótipo v<N>: aprovado` ou `<id> protótipo v<N>: ajuste`.

## Saída

Aprovado ou ajuste sem a versão nova → passo `gravar`. Ajuste com a versão nova na pasta → passo `registrar`.
Aguardando → passo `devolver`, sem gravar.

## Pare se

Nenhum caso próprio deste passo: sem resposta, a espera fica no Em aberto e bloqueia só as EL.
