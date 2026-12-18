# F19 — Documentação

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | Publicação da **3.0.0** (fecha a versão; depois dela, a integração vai para o `main`) |
| **Branch** | `sabia3/f19-documentacao` (a partir de `sabia3/integracao`) |
| **Depende de** | todas as anteriores, a [F20](F20-verificacao-migracao.md) inclusive |
| **Tamanho** | M |
| **Decisões da demanda** | — |

**Na demanda (seção 10):** **Documentação:** README, guia `sabia`, ajuda do CLI, referências da `sa-setup`

## Escopo

- README (as tabelas "O que a setup instala" e "Onde as coisas moram", o diagrama), `skills/sabia/SKILL.md`, ajuda
  do CLI, referências da `sa-setup`; um guia "várias equipes" e um "vários repositórios"; o mapa interativo
  (`gh-pages`), se mudar o fluxo.
- Nenhum `docs/adr`, `FT-nnn` sem sigla ou `.sabia/planejamento/` literal na documentação, fora dos exemplos do
  formato antigo na migração.

## Mudanças em relação ao plano

- **D1 — Os dois guias ficam em `skills/sabia/references/`**, e não em `docs/`: o README aponta para eles e o agente responde com o mesmo texto.
- **D2 — O site (`gh-pages`) fica para a publicação da 3.0.0.** Ele é público e descreve a versão do npm: mudar antes mostraria comandos que
  ninguém tem.
- **D3 — A ajuda do CLI e as referências da `sa-setup` já vieram em cada fatia.** Aqui, só a conferência.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | Os guias "várias equipes" e "vários repositórios", o README e a skill `sabia`. 265 testes passam. |
