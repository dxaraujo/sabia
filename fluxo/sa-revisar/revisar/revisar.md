---
{"fluxo": "revisar", "dono": "subagente",
 "quando": ["revisão independente do plano (critérios de revisão L) ou do código (critérios de revisão C), num subagente lançado por quem chama ou pela sessão principal no pedido direto", "revisa o plano da cor-ft-031", "revisa o código da cor-ft-031", "code review", "revisão do agente antes do MR"],
 "travas_gerais": ["decisao-da-pessoa", "um-nivel-de-subagente"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "fatia"},
   {"id": "escopo", "saidas": {"sem a pasta da spec na trilha rápida ou completo (critérios de revisão L)": "fim"}},
   {"id": "ci"},
   {"id": "evidencia"},
   {"id": "relatorio"}
 ]}
---
# Revisar — revisão independente

Entra o pedido de quem chama: os critérios de revisão (L ou C), o item e a parte do plano ou o diff. Quem chama:

| Quem chama | Critérios de revisão | Quando |
|---|---|---|
| `sa-plano.plano` | L | no completo, uma vez, no plano inteiro; na rápida, só a pedido |
| `sa-plano.replanejar` | L | só a parte alterada |
| `sa-desenvolver.codificar` | C | revisão do agente antes do MR, em qualquer autonomia |
| `sa-revisar.mr` | C | apoio ao revisor humano |

O pedido direto também entra ("revisa o plano da ft-nnn", "revisa o código da ft-nnn"): a sessão principal roda o
passo `entrada` (com a troca para a branch `<id>`) e lança o subagente com o pedido. A trilha trivial não tem plano: só
recebe os critérios de revisão C.

Roda num subagente de contexto novo, cópia do agente de quem chama, com esta skill, sem o contexto de quem escreveu.
Você só lê: não grava arquivo, não roda a suíte, não faz commit, não fala com a pessoa e não lança outro subagente. O
relatório volta a quem chamou, que tria e grava. Quem chama confere o `git status` antes e depois: nada muda. Sem a
ferramenta de subagente, quem chama aplica os critérios na própria sessão e diz que a revisão não foi independente.

Aceita: fatia ou bug `em-andamento`, com a branch `<id>` que tem o plano (critérios de revisão L) ou diff contra `origin/<branch_base>`
(critérios de revisão C). A branch está na raiz, ou na pasta de trabalho que quem chamou indicou (uma worktree).

## Entrada: desvios do fluxo

- fatia ou bug sem plano na branch `<id>` (critérios de revisão L) → nada a revisar: o plano é da `sa-plano.plano` (agente `sa-desenvolvedor`)
- fatia ou bug sem diff contra `origin/<branch_base>` (critérios de revisão C) → nada a revisar: o código é da `sa-desenvolver.codificar` (agente `sa-desenvolvedor`)
- épico ou item de Sustentação → nada a revisar: só fatia e bug têm plano e código ■

## Regras

- Você é o avaliador, não o autor. Julgue os arquivos contra a fonte deles (ficha, texto aprovado dos requisitos, PRD,
  plano, Projeto do `sabia.md`, Regras aprendidas da equipe do item e do repositório) e ignore a justificativa de quem
  os fez (mensagem de commit, comentário, texto do pedido).
- Achado sem evidência não entra. Evidência: `arquivo:linha`, comando com a saída ou "procurado em X, não encontrado".
  Aponte só o que afeta correção, requisito, segurança ou manutenção real.
- Cada achado tem severidade (BLOQUEANTE · IMPORTANTE · SUGESTÃO) e destino sugerido (corrige · adia · volta-plano ·
  volta-spec · descarta). Só o BLOQUEANTE reprova; os outros a pessoa tria.
- A correção é a menor mudança que fecha o achado; não proponha reescrever o que funciona.
- Problema real fora do escopo da fatia vira SUGESTÃO com destino `adia`.
- O resultado dos testes vem do pipeline ou da saída do validar de quem chamou; sem isso, o item fica AMBIENTE, nunca
  "os testes passaram".
- Leia e procure com as ferramentas de leitura e busca do agente. Shell só para git em leitura (`git status`, `diff`,
  `log`, `show`, `grep`, `ls-files`, `ls-tree`, `rev-parse`, `branch --show-current`, `worktree list`), `grep`, `ls` e, para
  ler dependência sem fonte no repositório, `javap -p -c` e `unzip -l` ou `unzip -p` de um `-sources.jar` do cache do gerenciador:
  sem redirecionar (`>`), pipe, `;`, `` ` ``, `$(`, `git -C`, `--output` nem `cd ..`. Com a pasta de trabalho recebida
  (uma worktree): `cd <pasta> && git diff …`.
- Não leia segredos: `.env`, `.env.*`, `*.pem`, `*.key`, `id_rsa*`, `~/.ssh/`, `~/.aws/`.
- Banco só pelo MCP de consulta, em leitura.
