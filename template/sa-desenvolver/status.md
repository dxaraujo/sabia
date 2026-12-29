---
{"resumo": "Formato do status.json da fatia (rápida e completo): trilha, autonomia, fase, MR, publicação, execução, repositórios (no item em mais de um), desvios, em aberto, lições aprendidas e retomar."}
---
# Status — `<planejamento>/fatias/<id>-<slug>/status.json`

Na pasta da fatia, na branch do item. A trilha trivial não tem `status.json`: o estado fica no MR e no último commit.

```json
{
  "$schema": "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/status.schema.json",
  "id": "cor-ft-031",
  "titulo": "<o do backlog.md>",
  "trilha": "completo",
  "autonomia": "IA supervisionada",
  "fase": "pr-aberto",
  "mr": { "iid": 42, "url": "<url>" },
  "repositorios": [
    { "nome": "backend", "principal": true, "branch": "cor-ft-031", "iid": 42, "url": "<url>", "estado": "aberto" },
    { "nome": "frontend", "branch": "cor-ft-031" }
  ],
  "desvios": [{ "data": "2026-10-14", "tipo": "plano", "o_que": "<o que mudou>", "decisao": "<o que se decidiu>" }],
  "em_aberto": [{ "pergunta": "<a pergunta>", "para_quem": "P.O.", "bloqueia": "tarefa 2.1" }],
  "licoes_aprendidas": [{ "licao": "<o que se aprendeu>", "origem": "CT-003", "regra_proposta": "<a regra>" }],
  "retomar": "Feito: <o que foi feito> · Próximo: <o próximo passo exato>"
}
```

O schema é o `schemas/status.schema.json`. **Campo sem conteúdo não aparece**, e campo fora do schema é recusado (`npx sabia planejamento conferir`).

| Campo | Regra |
|---|---|
| `trilha` | `rapida` · `completo`, escolhida por quem desenvolve ao assumir (`sa-desenvolver.iniciar.assumir`); a troca é um desvio de tipo `trilha` |
| `autonomia` | `IA supervisionada` · `IA autopilot` · `manual`: quem codifica, escolhida ao assumir e fixa até o fim. No `manual`, só a geração do código-fonte é da pessoa; o resto segue igual |
| `fase` | `implementando` · `revisando` · `verificando` · `pr-aberto` · `retrabalho`. Não aparece até o plano ser aprovado (`sa-plano.plano.aprovar` grava `implementando`); depois, quem conduz a codificação grava. O que está sendo feito vai no `retomar`. `em-revisao` não é fase: é derivado do MR aberto |
| `mr` | o do repositório principal |
| `publicacao` | `pendente` · `publicada AAAA-MM-DD`: só com ELM e requisito tocado, depois do merge. A `sa-especificar.archive` grava `pendente` e a `sa-elm.publicar`, `publicada`. Sem o campo, nada a publicar ou ainda antes do merge |
| `execucao` | só depois do merge: a `sa-desenvolver.encerrar.concluir` grava o que o `npx sabia loop resumo <id> --json` devolve (`tentativas`, `minutos`, `reprovacoes`, `teto`, `voltas_de_revisao`, `minutos_em_revisao`). Sem o campo, antes do merge ou sem o loop na máquina de quem encerrou |
| `repositorios` | só com a seção Repositórios no `sabia.md`: um por repositório que o item toca, e sempre o principal (o da spec). Enquanto há MR aberto, quem diz o que entrou é o GitLab; a `sa-desenvolver.encerrar` grava `estado` `mesclado` e `mesclado_em` no concluir, com todos mesclados |
| `desvios` | o que saiu do plano. `tipo` ∈ `plano` (desvio leve ou replanejamento) · `trilha` · `atribuição` (mudou de responsável) · `repositório` (um a mais ou a menos, ou o MR trocado) · `subagente` (a pesquisa ou a tarefa na própria sessão, sem a ferramenta de subagente) · `recomendação` (a decisão que a IA autopilot tomou pela recomendação do passo ou do revisor) · `aprovação` (o merge aceito sem o CI verde ou sem revisão, com quem aceitou) |
| `em_aberto` | pergunta ao especificador ou ao P.O., ou dependência (ex.: `bd-nnn` da DDL). `para_quem` ∈ `especificador` · `P.O.` · `<usuario>` · `o revisor`. `bloqueia` ∈ `tarefa N.M` · `MR` · `merge`; o que não bloqueia nada não leva o campo. Na IA autopilot, o que gravaria na branch base entra aqui como `cadastrar: <tipo> · <título> · origem ft-<nnn>`, e cada oferta do ELM como `ELM a fazer: <a oferta>`; voltam à pessoa no resumo, e as do ELM viram ofertas no `sa-desenvolver.encerrar` |
| `licoes_aprendidas` | gravadas antes do MR (`sa-desenvolver.codificar.mr`). `origem` ∈ `tarefa N.M` · `MR !<n>` · `CT-nnn`. A curadoria é da retrospectiva do ciclo (`sa-planejamento.retrospectiva`), que leva as escolhidas ao `regras-aprendidas.md` da equipe |
| `retomar` | no manual, `codificação manual; avise quando terminar`. Falha de ambiente: `⚠️ ambiente: <o que faltou>`. Na IA autopilot, a parada: `precisa da pessoa: <motivo>`. Conflito: `conflito com a branch base`. Sem CI, o baseline: `baseline: <os vermelhos herdados \| verde>` |
