---
{"resumo": "Grava o agentes.json e roda o gerador, que escreve os 2 agentes nos alvos."}
---
## Entrada

Tudo o que os passos montaram.

## Faça

1. Grave o `.sabia/config/agentes.json` no esquema do
   [agentes.md](~/.sabia/framework/skills/sa-setup/references/agentes.md): `alvos` (os do `.sabia/instalacao.json`), `sabia` (o `versao` dele),
   `formato_spec`, `validar_spec`, `equipes` (`[{sigla, nome, planejamento: ".sabia/planejamento", branch_base}]`, a equipe do passo
   `pasta-produto` com a base do passo `git`, e `branches_base` só do repositório em que a base tem outro nome), `repositorios` (só com mais
   de um), `ids_com_sigla` (`true` no projeto novo; o que estiver, na atualização), `pasta_skills` (só se `por-alvo`), `prefixo_branch`, `glossario`, `adr`, `elm` (`false` no projeto novo; na atualização, o que está gravado: quem muda é a `sa-elm.setup`),
   `agentes.<agente>.{modelo, mcp, skills, subagentes}`, sem `toolkits` nem `passos`: quem os preenche é o CLI, no item 2.
2. Para cada toolkit confirmado, `npx sabia toolkits instalar <nome> -y` na raiz (baixa do índice, se ainda não está na máquina): liga cada skill aos agentes
   pelos papéis e preenche `toolkits` e `passos`. A skill que a pessoa desmarcou sai de `agentes.<agente>.skills`.
3. `npx sabia agentes gerar --projeto <raiz>` sem `--gravar` imprime
   a tabela dos agentes (é a do cartão W8). Diferente do combinado → corrija o `agentes.json` e rode de novo.
4. Com o "ok" do cartão W8, o mesmo comando com `--gravar`: `.kiro/agents/sa-<nome>.json` e `.opencode/agents/sa-<nome>.md`
   conforme os alvos. Mostre os avisos (chave descontinuada no `agentes.json` → tire-a; `agentes.sa-pesquisador`,
   `sa-revisor` e `sa-verificador` passam ao `sa-desenvolvedor`) e os agentes antigos que o gerador removeu
   (`sa-autopilot`, `sa-pesquisador`, `sa-revisor`, `sa-verificador`).
   O Kiro pede confirmação para cada arquivo em `.kiro/agents/`: avise antes.

## Saída

Gravado → passo `backlog`. O gerador recusou (override ou caminho inválido) → passo `toolkits`, com o motivo.

## Pare se

- Nunca edite os agentes à mão.
