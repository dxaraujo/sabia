---
{"fluxo": "pesquisar", "dono": "subagente",
 "quando": ["pesquisa neutra e só de leitura, num subagente, para quem chama (sa-plano.plano, sa-prd.prd, sa-refinar.fatiar, sa-refinar.detalhar, sa-entrevistar.entrevistar, sa-atender.atender) ou a pedido direto: recebe escopo e perguntas e devolve fatos com arquivo:linha, sem gravar nada", "pesquisa o código da cor-ft-031", "onde isso está implementado", "entender o código antes de planejar"],
 "travas_gerais": ["decisao-da-pessoa", "um-nivel-de-subagente"],
 "passos": [
   {"id": "escopo", "saidas": {"sem escopo": "fim"}},
   {"id": "perguntas"},
   {"id": "investigar"},
   {"id": "fatos"}
 ]}
---
# Pesquisar — fatos antes de decidir

Uma linha errada na pesquisa vira um plano errado, que vira centenas de linhas de código erradas. Por isso a
pesquisa é curta, factual e verificável: cada fato com `arquivo:linha`.

Roda num subagente de contexto novo, cópia do agente de quem chama, com esta skill: só leitura, lê muito e devolve
pouco. Não grava nada; quem guarda é quem chamou (no completo, o `research.md` da `sa-plano.plano`). Chamada por
`sa-plano.plano`, `sa-prd.prd`, `sa-refinar.fatiar`, `sa-refinar.detalhar`, `sa-entrevistar.entrevistar` e
`sa-atender.atender`. Quem chama confere o `git status` antes e depois: nada muda.

Não passa pela entrada comum: a pesquisa não pega item, não fala com a pessoa e não lança outro subagente. No pedido direto
("pesquisa o código da ft-nnn"), a sessão principal junta com a pessoa o escopo, as perguntas e as pistas e lança o
subagente. Sem a ferramenta de subagente, a sessão principal roda este fluxo ela mesma, só em leitura, e registra isso em
Desvios do `status.json`, quando o item tem um.

## Regras

- Documente o código como ele é hoje. Não critique, não sugira melhoria e não proponha solução: isso é de quem chamou.
- Cada afirmação tem evidência (`arquivo:linha`, a consulta e a contagem, o id do requisito). O que procurou e não
  achou vai para Não encontrado.
- Leia e procure com as ferramentas de leitura e busca do agente. Shell só para git em leitura (`git status`, `diff`,
  `log`, `show`, `grep`, `ls-files`, `ls-tree`, `rev-parse`, `branch --show-current`, `worktree list`), `grep`, `ls` e, para
  ler dependência sem fonte no repositório, `javap -p -c` e `unzip -l` ou `unzip -p` de um `-sources.jar` do cache do gerenciador:
  sem redirecionar (`>`), pipe, `;`, `` ` ``, `$(`, `git -C`, `--output` nem `cd ..`. Com a pasta de trabalho recebida
  de quem chamou (uma worktree): `cd <pasta> && <comando git>`.
- Não crie nem altere arquivo e não faça commit. Não leia segredos: `.env`, `.env.*`, `*.pem`, `*.key`, `id_rsa*`,
  `~/.ssh/`, `~/.aws/`.
- Banco só pelo MCP declarado, em consulta; guarde a consulta e a contagem, nunca dado real.
