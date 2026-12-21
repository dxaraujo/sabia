---
{"fluxo": "codificar", "dono": "sa-desenvolvedor",
 "quando": ["codificar a fatia com TDD e backpressure em camadas, uma tarefa por subagente, revisão do agente (sa-revisar.revisar), verificação do agente (sa-verificar.verificar), lições aprendidas e MR; retomar, corrigir os achados do MR, seguir depois da codificação manual ou retomar a IA autopilot", "implementa a ft-031", "retoma a ft-031", "corrige os achados do MR", "terminei", "abre o MR", "autopilot ft-031"],
 "travas_gerais": ["sim-da-pessoa", "backpressure", "sem-force", "elm-pela-sa-elm", "elm-pelo-especificador", "elm-aprovado-no-merge"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "fatia"},
   {"id": "ler", "saidas": {"volta da codificação manual ('terminei')": "validar", "rápida ou completo sem o plano": "fim"}},
   {"id": "preparar", "saidas": {"árvore suja ou pull --ff-only falhou": "fim", "dependência que não instala": "fim"}},
   {"id": "retrabalho", "saidas": {"conversa volta-plano do MR": "→ sa-plano.replanejar", "MR fechado sem merge": "fim"}},
   {"id": "tarefa", "subagente": true, "desvio": true, "travas": ["toolkit-sem-commit", "um-nivel-de-subagente"], "saidas": {"ainda há tarefa": "tarefa", "o código não bate com o plano, ou trabalho fora do escopo": "desvio", "a tarefa precisa de DDL": "banco", "duas correções seguidas sem progresso, ou contexto cheio": "sem-progresso", "teste que parece errado: a pessoa decide": "tarefa", "precisa da pessoa (IA autopilot): teste que parece errado": "fim", "manual: espera o 'terminei'": "fim", "todas as tarefas marcadas": "atualizar"}},
   {"id": "desvio", "travas": ["decisao-da-pessoa"], "saidas": {"tratado, ainda há tarefa": "tarefa", "arquitetural ou irreversível decidido, ou texto novo aprovado: replanejar": "→ sa-plano.replanejar", "trivial que precisa de plano: troca para a rápida": "→ sa-plano.plano", "arquitetural ou irreversível sem a decisão da pessoa": "fim", "só restam tarefas bloqueadas pelo Em aberto": "fim"}},
   {"id": "banco", "saidas": {"ainda há tarefa que não depende da DDL": "tarefa", "só restam tarefas que dependem da DDL": "fim"}},
   {"id": "sem-progresso", "saidas": {"Retomar gravado: sessão nova": "fim"}},
   {"id": "atualizar", "saidas": {"rebase sem o sim: segue com o aviso": "validar", "conflito que não fecha": "fim", "push recusado": "fim"}},
   {"id": "validar", "saidas": {"vermelho novo: tarefa nova": "tarefa", "openspec validate reprovou: tarefa nova": "tarefa", "manual: vermelho novo, espera o 'terminei'": "fim", "falha de ambiente sem o sim de seguir": "fim"}},
   {"id": "revisar", "chama": "sa-revisar.revisar", "travas": ["um-nivel-de-subagente"], "saidas": {"corrige: tarefas [R<n>]": "tarefa", "volta-plano": "→ sa-plano.replanejar", "volta-plano na trivial: troca para a rápida": "→ sa-plano.plano", "BLOQUEANTE que depende do especificador ou do P.O.": "fim", "AMBIENTE sem o sim de seguir": "fim", "sem a ferramenta de subagente": "fim"}},
   {"id": "verificar", "chama": "sa-verificar.verificar", "travas": ["aceite-independente", "um-nivel-de-subagente"], "saidas": {"ACEITO": "licoes-aprendidas", "REJEITADO: o ❌ vira tarefa": "tarefa", "AMBIENTE sem o sim de seguir": "fim", "sem a ferramenta de subagente": "fim"}},
   {"id": "licoes-aprendidas"},
   {"id": "as-built"},
   {"id": "mr", "saidas": {"um dos MRs não abriu": "fim", "push sem o sim": "fim", "remoto diferente do local": "fim"}},
   {"id": "avisar", "chama": "sa-elm.horas", "travas": ["revisao-independente"], "saidas": {"MR já aprovado e CI verde": "→ sa-desenvolver.encerrar", "seguir para o merge sem aprovação, com o CI verde": "→ sa-desenvolver.encerrar", "esperando a revisão": "fim", "IA autopilot: MR aberto, resumo à pessoa": "fim"}},
   {"id": "cadastro", "de": "cadastro"},
   {"id": "gravar", "de": "commit-na-branch-base"}
 ]}
---
# Codificar — TDD, backpressure e MR

Do plano aprovado (ou da trilha trivial) ao MR aberto: uma tarefa por vez em TDD, cada uma num subagente, backpressure
em camadas, revisão do agente (`sa-revisar.revisar`) e verificação do agente (`sa-verificar.verificar`), cada uma num
subagente com a skill do papel, lições aprendidas e MR com evidência e Artefatos afetados. O fluxo termina no MR: a
revisão recomendada é de outro desenvolvedor, e o merge é do fluxo `encerrar`.

Deste fluxo: item `em-andamento` com branch `<id>` e plano aprovado (Fase `implementando`, `revisando`, `verificando`
ou `retrabalho`) ou trilha trivial; MR aberto com thread não resolvida, CI vermelho ou conflito (Fase `pr-aberto`:
retrabalho); a volta da codificação manual ("terminei"); a retomada da IA autopilot ("autopilot ft-nnn"). Na retomada,
o Retomar do `status.md` (no trivial, o MR ou o último commit) diz o passo.

**Manual**: só a geração do código-fonte é da pessoa. No "terminei", o fluxo segue do validar com as mesmas
validações e, dali em diante, roda como na IA supervisionada (a pessoa decide e dá o sim).

**IA autopilot**: a sessão trabalha na worktree `.sabia/local/wt/<id>`, pelas regras do [ia-autopilot.md](~/.sabia/framework/skills/sa-desenvolver/references/ia-autopilot.md), e
termina no MR aberto ou num "precisa da pessoa".

Os passos `cadastro` e `gravar` são o cadastro comum e o commit direto na branch base: outros passos os incluem e voltam.

## Entrada: desvios do fluxo

- sem branch `<id>` → `sa-desenvolver.iniciar`
- `elegivel` com branch `<id>` (voltou na virada) → `sa-desenvolver.iniciar`
- trilha rápida ou completo com Fase — (plano não aprovado) → `sa-plano.plano`
- MR aprovado com CI verde, ou MR já mergeado → `sa-desenvolver.encerrar`
