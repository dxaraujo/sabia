# F09 — Steering

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f09-steering-equipes` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md), [F08](F08-fluxos-planejamento.md) |
| **Tamanho** | M |
| **Decisões da demanda** | Q5, Q12 |

**Na demanda (seção 10):** **Steering:** seções Equipes no `sabia.md`; Regras aprendidas por equipe

## Escopo

- `skills/sa-setup/assets/steering/sabia.md`: seção Equipes (gerada) e a regra do `npx sabia equipe`; sai a parte
  das Regras aprendidas da equipe.
- `fluxo/sa-planejamento/retrospectiva/*`: grava em `<planejamento>/regras-aprendidas.md`; `sa-revisar`, `sa-plano`
  leem as duas fontes; `template/sa-planejamento/regras-aprendidas.md`.
- `cli/agentes.mjs`: imprime a seção Equipes (o mesmo mecanismo das tabelas de toolkit).
- O revisor de um item cita as regras aprendidas da equipe dele e as do repositório, nunca as de outra equipe.

## Mudanças em relação ao plano

- **D1 — A seção Regras aprendidas continua no `sabia.md`, agora só com as do repositório** (Q12). A retrospectiva não
  grava mais nela: passar uma regra da equipe para o repositório é pedido de uma pessoa, com o "sim".
- **D2 — Mais leitores que os do escopo.** Além do plano e do revisor, leem as duas fontes o `sa-desenvolver.codificar`,
  o `sa-elm.lint`, o `sa-status.licoes-aprendidas` e, no CLI, a página da Retrospectiva (a lição que já é regra) e a tela
  Lições aprendidas do painel, que marca a regra do repositório.
- **D3 — O plano e o revisor leem as da equipe na branch base** (`git show origin/<branch_base>:…`), como a ficha: a
  retrospectiva grava lá, e a branch do item pode ser mais antiga.
- **D4 — A tabela Equipes sai sempre na saída do `sabia agentes gerar`** e também é regravada no `sabia.md` pelos
  comandos de toolkit, se a seção existe. No `sabia.md` do Sabiá 2, que não a tem, o gerador avisa que falta e a
  `sa-setup` a cria ao remontar o arquivo.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | Seção Equipes no modelo e no gerador; Regras aprendidas da equipe em `<planejamento>/regras-aprendidas.md`, com os leitores das duas fontes nos fluxos, no agente revisor e no CLI. 227 testes passam. |
