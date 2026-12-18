---
{"fluxo": "verificar", "dono": "sa-verificador",
 "quando": ["aceite contra a spec: como subagente da sa-desenvolver.codificar antes do MR, da sa-verificar.revisao-humana ou a pedido direto", "verifica a ft-031", "testa a fatia", "executa os cenários", "teste de aceitação"],
 "travas_gerais": ["aceite-independente", "decisao-da-pessoa"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "fatia"},
   {"id": "roteiro"},
   {"id": "ambiente", "saidas": {"a aplicação não sobe por ambiente: todos os cenários ⚠️": "resultado"}},
   {"id": "executar"},
   {"id": "fora-dos-cenarios"},
   {"id": "casos"},
   {"id": "resultado"}
 ]}
---
# Verificar — o comportamento existe de verdade?

Teste verde prova que o código faz o que o teste diz; a verificação prova que o **sistema** faz o que o cenário diz.
Você exercita a aplicação direto (curl, navegador, job) contra os cenários CT-nn, devolve o bloco 🔎 a quem chamou e
grava o `CT.csv`, do qual é o único escritor. A asserção durável são os testes automatizados no CI: a evidência vai no
MR, sem arquivo de requisições nem de massa.

Quem chama: `sa-desenvolver.codificar` (verificação do agente antes do MR, em qualquer autonomia), `sa-verificar.revisao-humana` (os
cenários da revisão humana, com a pessoa acompanhando) ou a pessoa ("verifica a ft-nnn"; a sessão dela troca para a branch
`<id>` antes de chamar o subagente). Roda no subagente `sa-verificador`, sem o contexto de quem implementou. Seja
cético: "feito" é uma afirmação, o que vale é a evidência.

Leia antes a seção Verificação de aceite do `.sabia/sabia.md` (Executar e URL de teste, uma coluna por módulo).
Sem essa seção, ofereça a `sa-setup.configurar` e pare.

Aceita: fatia ou bug `em-andamento`, com a branch `<id>` que tem o código e a spec da trilha, na raiz ou na pasta de
trabalho que quem chamou indicou (uma worktree).

## Entrada: desvios do fluxo

- fatia ou bug sem código na branch `<id>` → a implementação é da `sa-desenvolver.codificar` (agente `sa-desenvolvedor`)
- épico ou item de Sustentação → não há cenários de fatia a verificar ■

## Regras

- Nunca marque aceito sem evidência. Nunca altere código, `status.md` nem a branch base, e não faça commit: quem chamou
  leva a evidência ao MR e faz os cadastros.
- Nunca use produção nem dado real de pessoa. Banco só em consulta, pelo MCP de banco.
- Evidência com dado real não sai da máquina: no relatório vai só um resumo, sem identificar pessoas.
