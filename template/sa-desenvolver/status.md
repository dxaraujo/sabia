---
{"resumo": "Formato do status.md da fatia (rápida e completo): Trilha, Autonomia, Fase, MR, Publicação, Execução e as seções Repositórios (no item em mais de um), Desvios, Em aberto, Lições aprendidas e Retomar."}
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
     sa-elm.publicar grava publicada. Linha ausente = nada a publicar ou ainda antes do merge.
     Execução: só depois do merge. Acrescente a linha
     | Execução | <n> tentativas · <h>h<mm> · <r> reprovações · teto: <— | chave> | — a sa-desenvolver.encerrar.concluir a
     grava, no commit <FT> concluir, antes do archive, com o que o npx sabia loop resumo <id> devolve; depois, o loop do item é apagado.
     Linha ausente = antes do merge, ou sem o loop na máquina de quem encerrou. -->

## Repositórios

| Repositório | Branch | MR | Estado |
|---|---|---|---|
| <nome do principal> (principal) | <branch> | <— \| !<iid> <url>> | <— \| aberto \| mesclado AAAA-MM-DD> |
| <nome> | <branch> | <— \| !<iid> <url>> | <— \| aberto \| mesclado AAAA-MM-DD> |

<!-- Só com a seção Repositórios no sabia.md; senão, tire a seção. Uma linha por repositório que o item toca, e sempre a do principal (a spec). O
     campo MR de cima é o do principal. Enquanto há MR aberto, quem diz o que entrou é o GitLab; a sa-desenvolver.encerrar grava
     `mesclado AAAA-MM-DD` no concluir, com todos mesclados. -->

## Desvios

| Data | Tipo | O quê | Decisão |
|---|---|---|---|

<!-- O que saiu do plano. Data AAAA-MM-DD · Tipo ∈ plano · trilha · atribuição · repositório · subagente · recomendação.
     plano: desvio leve ou replanejamento; trilha: a troca de trilha; atribuição: o item que mudou de responsável;
     repositório: um repositório a mais ou a menos, ou o MR trocado; subagente: a pesquisa ou a tarefa na própria
     sessão, sem a ferramenta de subagente; recomendação: a decisão que a IA autopilot tomou pela recomendação do passo
     ou do revisor (achados triados, plano aprovado). -->

## Em aberto

| Pergunta | Para quem | Bloqueia |
|---|---|---|

<!-- Pergunta ao especificador ou ao P.O., ou dependência (ex.: bd-nnn da DDL). Para quem ∈ especificador · P.O. ·
     <usuario> · o revisor. Bloqueia ∈ tarefa N.M · MR · merge · nada. Na IA autopilot, o que gravaria na branch base
     entra aqui como "cadastrar: <tipo> · <título> · origem ft-<nnn>", e cada oferta do ELM como "ELM a fazer: <a oferta>";
     voltam à pessoa no resumo, e as do ELM viram ofertas no sa-desenvolver.encerrar. -->

## Lições aprendidas

| Lição | Origem | Regra proposta |
|---|---|---|

<!-- Gravadas antes do MR (sa-desenvolver.codificar.licoes-aprendidas). Origem ∈ tarefa N.M · MR !<n> · CT-nn. A curadoria é da
     retrospectiva do ciclo (sa-planejamento.retrospectiva), que leva as escolhidas ao regras-aprendidas.md da equipe. -->

## Retomar

Feito: <o que foi feito> · Próximo: <o próximo passo exato>

<!-- No manual: "codificação manual; avise quando terminar". Falha de ambiente: "⚠️ ambiente: <o que faltou>".
     Na IA autopilot, a parada: "precisa da pessoa: <motivo>". Conflito: "conflito com a branch base".
     Sem CI, o baseline do sa-desenvolver.codificar.preparar: "baseline: <os vermelhos herdados | verde>".
     Gravado por sa-desenvolver.iniciar (pasta), sa-plano.plano (aprovar, seguir), sa-plano.replanejar (aprovar),
     sa-desenvolver.codificar (a cada tarefa, em banco, sem-progresso, validar, mr e na parada da IA autopilot)
     e sa-status.fechar-sessao. -->
