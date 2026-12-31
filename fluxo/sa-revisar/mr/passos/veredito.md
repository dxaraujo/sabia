---
{"resumo": "A pessoa tria cada achado (corrige · adia · volta-plano · volta-spec · descarta), oferece revisão humana quando o Risco pede (na fatia com `verificacao: reforçada`, pede) e aprova no MR sem BLOQUEANTE aberto, ou pede mudanças."}
---
## Entrada

Os achados (passo `criterios-revisao`).

## Faça

1. A pessoa tria cada achado:

| Destino | O que acontece |
|---|---|
| corrige | thread no MR; ajuste pequeno vai como suggested change, que o autor aplica |
| adia | cadastro de um bug ou fatia com `origem ft-nnn` na `obs` (passo `cadastro`) |
| volta-plano | thread para o autor, que segue pela `sa-plano.replanejar` |
| volta-spec | thread; o autor registra em Em aberto do `status.json` a pergunta ao especificador, que decide e ajusta o requisito pela `sa-especificar.elm` e a `sa-plano.replanejar` revê os critérios |
| descarta | o motivo vai na thread |

2. BLOQUEANTE só sai por `corrige` ou por `descarta` com o motivo.
3. Risco do MR pede revisão humana → ofereça a `sa-verificar.revisao-humana` antes de aprovar.
   Na fatia com `verificacao: reforçada` na ficha (`<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json`), a revisão é dupla: esta
   mais a `sa-verificar.revisao-humana` (a homologação), que você pede antes de aprovar, mesmo sem o Risco pedir. Na fatia de paridade
   (`tipo_fatia: paridade`), o lote de paridade próprio (os cenários da fatia na Verificação do agente) vale no lugar dela: só ofereça.
   A pessoa não faz a revisão humana → siga; a falta vai 🔴 ao merge (`sa-desenvolver.encerrar.aprovacao`), sem travar.
   Com mais de um repositório, a thread e a aprovação são no MR do repositório do achado; aprove cada um.
4. Sem BLOQUEANTE aberto → aprove no MR (com o "sim"). Com BLOQUEANTE aberto → peça mudanças no MR.

## Saída

Achados triados e o MR aprovado ou com mudanças pedidas. Algum `adia` → passo `cadastro`, um por achado adiado.
