---
{"resumo": "Oferece ligar o MCP do Playwright no projeto (opcional, recomendado com front-end ou telas): gerar e conferir o protótipo e verificar o front-end no navegador."}
---
## Entrada

Os tipos do passo `projeto` e a linha Telas do passo `especificacao`.

## Faça

1. **Quando oferecer:** projeto `frontend` ou `mobile`, ou Telas `sim`. Nos outros, ➖ e siga, sem perguntar. Já
   ligado (o servidor `playwright` no `.kiro/settings/mcp.json` ou no `opencode.json` do projeto) → mostre e siga.
2. **No cartão W4**, linha 9 (Playwright), com `sim ⭐` como padrão: "opcional e recomendado com front-end — o
   `sa-especificador` gera e confere o protótipo no navegador, e o `sa-desenvolvedor`, na verificação
   (`sa-verificar.verificar`), exercita as telas nos cenários CT-nn". A pessoa muda com `9: não`; aí o fluxo segue como hoje: o protótipo é feito fora, e a verificação do
   front-end usa o que a pessoa disser.
3. **Com o sim**, monte (gravado com o "ok" do W8, no passo `sabia-md`), por mescla, sem reescrever o arquivo:
   - Kiro → `.kiro/settings/mcp.json`, em `mcpServers`:
     `"playwright": {"command": "npx", "args": ["-y", "@playwright/mcp@0.0.86", "--isolated", "--headless", "--output-dir", ".sabia/local/playwright"]}`;
   - opencode → `opencode.json`, em `mcp`:
     `"playwright": {"type": "local", "command": ["npx", "-y", "@playwright/mcp@0.0.86", "--isolated", "--headless", "--output-dir", ".sabia/local/playwright"], "enabled": true}`;
   - nos agentes: `"playwright"` em `agentes.sa-especificador.mcp` e `agentes.sa-desenvolvedor.mcp` do `agentes.json`
     (servidor inteiro: ele só abre o navegador).
4. **O navegador:** o MCP usa o Chrome da máquina. Sem o Chrome, diga o comando, que a pessoa roda uma vez:
   `npx -y playwright@latest install chrome` (no Linux e no WSL, com `--with-deps`, que pede `sudo`). O
   `.sabia/local/` já está no `.gitignore`: as capturas de trabalho não vão para o git.

## Saída

→ passo `sustentacao`.

## Pare se

- Nunca ligue o Playwright sem o sim, nem o dê a outro agente além do `sa-especificador` e do `sa-desenvolvedor`.
