# Plano: migrar o opencode para a V2

O schema do opencode (`https://opencode.ai/config.json`) marca como descontinuado o formato da V1 que o Sabiá ainda
grava. O opencode 2 lê os dois, mas o editor mostra avisos no `opencode.json` dos projetos. Este plano leva ao formato
da V2 o que o Sabiá gera e o que ele manda a pessoa escrever. A referência é o guia
[Migrate from V1](https://opencode.ai/docs/migrate-v1).

## 1. MCPs no `opencode.json`

O que muda:

| V1 (hoje) | V2 |
|---|---|
| servidores direto em `mcp` (`mcp.elm`) | em `mcp.servers` (`mcp.servers.elm`) |
| `"enabled": true` | sai: o servidor liga sozinho |
| `"enabled": false` | `"disabled": true` |
| `timeout` (número) | `timeout: {startup, catalog, execution}` |

Assim fica o `opencode.json` do projeto:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "elm": { "type": "local", "command": ["uvx", "mcp-elm@4.4.0"], "environment": { "UV_SYSTEM_CERTS": "true" } },
      "gitlabpr": { "type": "local", "command": ["uvx", "mcp-gitlabpr@2.3.0"], "environment": { "UV_SYSTEM_CERTS": "true" } },
      "playwright": { "type": "local", "command": ["npx", "-y", "@playwright/mcp@0.0.86", "--isolated", "--headless", "--output-dir", ".sabia/local/playwright"] }
    }
  },
  "instructions": [".sabia/sabia.md", ".kiro/steering/*.md"]
}
```

Onde mexer:

- **`cli/sabia.mjs`, `MCP_DO_ALVO.opencode.secao`**: hoje usa `mcp.servers` só se o arquivo já o tem. No arquivo
  novo, cria os servidores direto em `mcp`. Passa a gravar sempre em `mcp.servers`.
- **`cli/sabia.mjs`, `planoMcp`**: antes de mesclar, converte o arquivo da V1. Os servidores de `mcp` vão para
  `mcp.servers` (o que já estiver lá vence), `enabled: true` sai e `enabled: false` vira `disabled: true`. A linha do
  resumo diz "MCPs no formato da V2". O JSONC com comentários continua sem ser reescrito: a conversão vira aviso.
- **`cli/sabia.mjs`, `mcpsDoOpencode` e `tirarMcpDoOpencode`**: já leem os dois formatos. Ficam.
- **`fluxo/sa-setup/configurar/passos/navegador.md`**: o `playwright` vai em `mcp.servers` e sem `"enabled": true`.
- **`fluxo/sa-setup/configurar/passos/banco.md`, `fluxo/sa-setup/regras.md`, `skills/sa-setup/references/wizard.md`
  e `README.md`**: "chave `mcp`" passa a "`mcp.servers`".
- **Testes**: `cli/sabia.test.mjs` e `cli/prova.test.mjs` esperam `mcp.servers`, mais um teste da conversão do
  arquivo da V1 (com `enabled: true`, `enabled: false` e o aviso no JSONC com comentários).
- **Exemplos** (`sabia-exemplos`): os 6 `opencode.json` vão para `mcp.servers`, pela mesma conversão do CLI.

## 2. Agentes em `.opencode/agents/`

O frontmatter que `cli/agentes.mjs` (`opencode()`) gera está no formato da V1: `permission` agrupado por tool. A V2
ainda o traduz, mas o marca como descontinuado. Na V2 é uma lista ordenada em `permissions`, e `task` virou
`subagent`:

```yaml
# V1 (hoje)
permission:
  task: { "*": deny, sa-desenvolvedor: allow }
  skill: { "*": deny, sa-desenvolver: allow }
  external_directory: { "*": ask, "~/.sabia/*": allow }

# V2
permissions:
  - { action: subagent, resource: "*", effect: deny }
  - { action: subagent, resource: sa-desenvolvedor, effect: allow }
  - { action: skill, resource: "*", effect: deny }
  - { action: skill, resource: sa-desenvolver, effect: allow }
  - { action: external_directory, resource: "*", effect: ask }
  - { action: external_directory, resource: "~/.sabia/*", effect: allow }
```

- A ordem importa: a regra geral (`*`) vem antes da exceção. Conferir no guia
  [Permissions](https://opencode.ai/docs/permissions) qual regra vence antes de gerar.
- O arquivo é lido num formato só: com `permissions`, o que sobrar da V1 é ignorado. A conversão é do arquivo inteiro.
- `model` com variante vai como `provedor/modelo#variante`.
- **`external_directory`**: na V2 o padrão é liberar. A regra `"*": ask` passa a ser a que segura; ela fica.
- Testes de `cli/agentes.test.mjs` que conferem o frontmatter.

## 3. O que o Sabiá manda a pessoa escrever

- **`skills/sa-setup/references/harness-opencode.md`**:
  - as liberações de shell passam de `bash` a `shell`, em `permissions`;
  - `experimental.subagent_depth` continua (o `subagent_depth` no topo é ignorado na V2).
- Conferir em `skills/`, `fluxo/` e `template/` outras menções a `permission`, `bash`, `task` e `enabled` do opencode.

## 4. Fora do plano

- O Kiro (`.kiro/settings/mcp.json`) não muda.
- Os campos da V2 que o Sabiá não usa (`protocol`, `pool`, `codemode`) ficam de fora; o que a pessoa acrescentou ao
  servidor fica, como hoje.
- A configuração global da pessoa (`~/.config/opencode/`) não é do Sabiá.

## 5. Verificação

- `npm test` em `cli/`, com os testes novos da conversão.
- Instalar num projeto com `opencode.json` da V1 e conferir, contra o schema, que não sobra campo descontinuado.
- `opencode mcp list` no projeto: os servidores conectados.
- `opencode debug agents`: os dois agentes com as permissões de antes.

## 6. Entrega

Uma versão do Sabiá, com a entrada no `CHANGELOG.md`: "opencode no formato da V2: MCPs em `mcp.servers`, sem
`enabled`, e `permissions` nos agentes; o `opencode.json` da V1 é convertido no `sabia atualizar`".
