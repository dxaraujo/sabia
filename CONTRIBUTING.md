# Como contribuir

Leia antes a [ARCHITECTURE.md](ARCHITECTURE.md). Código, textos e nomes são em português do Brasil.

## Preparar

Precisa do Node 20.12 ou mais novo e do git.

```sh
cd cli && npm ci
node sabia.mjs -h                                    # o CLI, direto do repositório
node exemplos.mjs /tmp/exemplos --so kanban-aberto   # um projeto de exemplo, com dado fictício
cd /tmp/exemplos/kanban-aberto && node <repositório>/cli/sabia.mjs painel
```

## Testar

```sh
cd cli && npm test                                   # a suíte; um arquivo: node --test acoes/acoes.test.mjs
cd testes/navegador && npm ci && npm run preparar && npm test   # os painéis num navegador de verdade
node testes/pacote.mjs                               # o pacote do npm instalado numa pasta vazia
```

O CI (`.github/workflows/`) roda no Linux, no macOS e no Windows.

## Regras

- **Mudou comportamento, mudou teste.** O teste falha sem a mudança. Defeito corrigido leva o teste que o pega.
- **Reorganizar e mudar comportamento são commits separados.**
- **O formato em `.sabia/` é contrato.** Quem o muda escreve o conversor em `cli/atualizacao/`, com teste a partir de um projeto da versão anterior. Fora dessa pasta, o código
  só conhece o formato atual.
- **A regra fica num lugar só.** Duas cópias se juntam quando a regra é a mesma, não quando o código é parecido.
- **Dependência entre pastas** segue a ordem da ARCHITECTURE. O teste da trava acusa a que foge.
- **Dependência nova do npm** só com motivo escrito: o CLI roda por `npx` na máquina de quem usa.
- **Comentário** diz por que ou o que se espera; o que o código já diz não se repete.
- **Dado real nunca entra**, nem em exemplo nem em teste.

## O que anda junto

A mudança que a pessoa percebe leva, no mesmo commit, o README, o `CHANGELOG.md` e o fluxo ou template que a descreve. O site (branch `gh-pages`) acompanha.

## Lançar uma versão

1. A versão igual em `plugin.json`, `cli/package.json` e `cli/package-lock.json`.
2. A entrada dela em `cli/atualizacao/impactos.json`: o que muda para quem vem de outra versão, ou a lista vazia.
3. O `CHANGELOG.md`, os testes e `node testes/pacote.mjs`.
4. A tag `sabia-<versão>` e o `npm publish`, em `cli/`. Só quem mantém o projeto publica.
