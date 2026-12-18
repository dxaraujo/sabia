---
{"resumo": "Formato do status.md da fatia (rápida e completo): Trilha, Autonomia, Fase, MR, Publicação e as seções Repositórios (no item em mais de um), Desvios, Em aberto, Lições aprendidas e Retomar."}
---
# ft-<nnn> — <título>

| Campo | Valor |
|---|---|
| Trilha | <rapida \| completo> |
| Autonomia | <IA supervisionada \| IA autopilot \| manual> |
| Fase | <— \| implementando \| revisando \| verificando \| pr-aberto \| retrabalho> |
| MR | <— \| !<iid> <url>> |

<!-- Trilha: escolhida por quem desenvolve ao assumir (sa-desenvolver.iniciar.assumir); a troca é um Desvio (Tipo trilha).
     A trilha trivial não tem status.md: o estado fica no MR e no último commit.
     Autonomia: quem codifica, escolhida ao assumir e fixa até o fim da tarefa. manual = só a geração do
     código-fonte é da pessoa; status.md, branch, plano, validar, revisão, verificação, Lições aprendidas e MR seguem iguais.
     Fase: — até o plano ser aprovado (sa-plano.plano.aprovar grava implementando); depois, quem conduz a
     codificação grava. Só um dos valores da lista; o que está sendo feito vai no Retomar. em-revisao não é fase: é
     derivado do MR aberto.
     Publicação: só com ELM e arquivos em elm/, depois do merge. Acrescente a linha
     | Publicação | <pendente | publicada AAAA-MM-DD> | — a sa-especificar.archive grava pendente e a
     sa-elm.publicar grava publicada. Linha ausente = nada a publicar ou ainda antes do merge. -->

## Repositórios

| Repositório | Branch | MR | Estado |
|---|---|---|---|
| <nome do principal> (principal) | <branch> | <— \| !<iid> <url>> | <— \| aberto> |
| <nome> | <branch> | <— \| !<iid> <url>> | <— \| aberto> |

<!-- Só com a seção Repositórios no sabia.md; senão, tire a seção. Uma linha por repositório que o item toca, e sempre a do principal (a spec). O
     campo MR de cima é o do principal. Enquanto há MR aberto, quem diz o que entrou é o GitLab; a sa-desenvolver.encerrar grava
     `mesclado AAAA-MM-DD` no archive, com todos mesclados. -->

## Desvios

| Data | Tipo | O quê | Decisão |
|---|---|---|---|

<!-- O que saiu do plano. Data AAAA-MM-DD · Tipo ∈ plano · trilha · disjuntor · atribuição. No autopilot, também os achados
     triados pela recomendação do revisor. -->

## Em aberto

| Pergunta | Para quem | Bloqueia |
|---|---|---|

<!-- Pergunta ao especificador ou ao P.O., ou dependência (ex.: bd-nnn da DDL). Para quem ∈ especificador · P.O. ·
     <usuario>. Bloqueia ∈ tarefa N.M · MR · nada. No autopilot, o que gravaria na branch base entra aqui como
     "cadastrar: <tipo> · <título> · origem ft-<nnn>" e volta à pessoa no resumo. -->

## Lições aprendidas

| Lição | Origem | Regra proposta |
|---|---|---|

<!-- Gravadas antes do MR (sa-desenvolver.codificar.licoes-aprendidas). Origem ∈ tarefa N.M · MR !<n> · CT-nn. A curadoria é da
     retrospectiva do ciclo (sa-planejamento.retrospectiva), que leva as escolhidas ao regras-aprendidas.md da equipe. -->

## Retomar

Feito: <o que foi feito> · Próximo: <o próximo passo exato>

<!-- No manual: "codificação manual; avise quando terminar". Falha de ambiente: "⚠️ ambiente: <o que faltou>".
     Gravado por sa-desenvolver.iniciar, sa-plano.plano, sa-desenvolver.codificar (a cada tarefa e na pausa) e
     sa-status.fechar-sessao. -->
