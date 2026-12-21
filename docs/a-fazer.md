# A fazer

## `sabia atualizar` faz o commit no fim

Hoje o `npx sabia atualizar` grava os arquivos do projeto e termina pedindo que a pessoa faça o commit
(`cli/sabia.mjs:800`: "→ faça o commit do que mudou (git status): skills, MCPs, .sabia/instalacao.json…"). Deve, no
fim, fazer ele mesmo o commit do que mudou, com a mensagem:

```
sabia: atualizar para versão x.x.x
```

`x.x.x` é a versão nova do Sabiá (a gravada no `.sabia/instalacao.json`).

A decidir na implementação:
- só os arquivos que o `atualizar` mexeu (skills, MCPs, `.sabia/instalacao.json`, `.sabia/config/`, agentes,
  `.sabia/sabia.md`, `.sabia/adr/` e orientação da migração), nunca `git add -A`: o que a pessoa já tinha alterado
  fica fora do commit;
- o caso "já na última versão" com agentes regenerados (`cli/sabia.mjs:784`): commit com a mesma mensagem ou sem
  commit;
- sem repositório git, ou com o índice já com coisas da pessoa: não commita e mantém a orientação de hoje;
- o `instalar` (`COMMIT`, `cli/sabia.mjs:651`) segue o mesmo caminho? (mensagem `sabia: instalar a versão x.x.x`);
- push não: só o commit local.
