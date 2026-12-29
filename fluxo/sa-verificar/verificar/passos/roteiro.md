---
{"resumo": "Lê a seção Verificação de aceite do sabia.md e escreve, antes de executar, o roteiro de cada cenário CT-nnn da ficha e da spec, conforme a trilha e o formato; no bug, repete os passos da ficha: pré-condição · passos · esperado · CT-nnn, com a repetição e o erro em um item."}
---
## Entrada

A branch `<id>`, a ficha `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json`, a pasta da spec pelo `formato_spec` do
`agentes.json` e a seção Verificação de aceite do `.sabia/sabia.md` (Executar e URL de teste, uma coluna por módulo).
Quem chama a `sa-verificar.revisao-humana` passa os cenários escolhidos pela pessoa.

## Faça

1. Leia a seção Verificação de aceite do `.sabia/sabia.md`.
2. Os cenários vêm da ficha e da spec, conforme a trilha (no `status.json`; sem ele, trivial) e o formato:

| Trilha | Kiro | OpenSpec |
|---|---|---|
| trivial | os cenários do `.feature` e o teste que acompanha a mudança | o mesmo |
| rápida fatia | `requirements.md` da Quick Spec | o delta |
| rápida bug | `bugfix.md` | o delta MODIFIED |
| completo | `requirements.md` e `design.md` | o delta e o `design.md` |

3. O texto aprovado está nos arquivos dos requisitos (`npx sabia requisitos situacao <id>` diz onde): não leia o ELM.
4. Para cada cenário: pré-condição · passos · esperado (o "Então", com valores) · CT-nnn. Não afrouxe o "Então".
   O cenário que só cita o `requisito` tem o texto no arquivo dele: leia-o de lá.
   **No bug, o roteiro começa pelos `passos` da ficha**, um a um e na ordem: o `atual` não pode mais acontecer, e o `esperado` tem de aparecer.
   Esse roteiro é o do `CT-001`. Ficha sem passos → monte-os pelo `atual` e pelo teste da correção, e diga no 🔎 "passos do erro montados na verificação".
   Entram também a repetição (rodar duas vezes) e o erro em um item, quando se aplicam.
5. Item da linha `**Virada:**` do `cobertura.md`: entram também as regras do Já existe que o `npx sabia reversa batimento` mostra sem
   prova. Cada uma se confere no lugar que a tabela diz.
6. Sem cenário no `.feature` nem na spec → tire de 1 a 3 do Pedido e do que o diff faz, com o próximo CT-nnn livre, e diga no 🔎 "cenário tirado do
   pedido", para a pessoa conferir.
7. Cenário sem CT-nnn recebe o próximo CT-nnn livre da fatia, citado no 🔎 para o autor levar à spec e ao teste.

## Pare se

- Sem a seção Verificação de aceite no `.sabia/sabia.md` → devolva "falta a seção Verificação de aceite do
  `.sabia/sabia.md`: `sa-setup.configurar`" e pare; quem chamou oferece a configuração.
- Sem cenário e sem Pedido de onde tirá-lo → devolva "sem cenários nem pedido: a ficha é da `sa-refinar.detalhar`" e pare.
