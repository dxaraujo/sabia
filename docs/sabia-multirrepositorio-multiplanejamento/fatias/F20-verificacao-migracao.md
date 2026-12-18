# F20 — Verificação da migração

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M4 — Verificação da migração · publicação na **3.0.0** |
| **Branch** | `sabia3/f20-verificacao-migracao` (a partir de `sabia3/integracao`) |
| **Depende de** | [F06](F06-migracao-atualizar.md) |
| **Tamanho** | M |
| **Decisões da demanda** | E5, E6, seção 7 |

**Na demanda (seção 10):** **Verificação da migração:** confere que nada ficou sem a sigla e só então vira `ids_com_sigla` para `true`

## Escopo

**Objetivo.** Depois que a equipe segue a orientação `.sabia/migracao-v3.md`, uma verificação confere que tudo
ganhou a sigla e só então vira `ids_com_sigla` para `true`. Antes desta fatia, a equipe vira a chave à mão.

**Escopo.**
- `cli/`: comando `sabia migracao verificar [--gravar] [--json]` (nome provisório). Confere, pela lista da
  orientação: arquivos e pastas sem id sem sigla, mensagens de commit da base, branches remotas, e o `pa` do ELM
  (`conferirPas` da F12: formato `ccm.equipes`, e o time, a categoria e o backlog da equipe). Sem `--gravar`, só
  relata; com `--gravar` e tudo certo, vira a chave para `true`.
- `sa-elm`: um passo que confere os títulos de IB e de tarefa no EWM e devolve o resultado para o comando. A chave
  só vira com as duas partes certas.
- Ajuda do CLI e o último passo da orientação passam a citar o comando.
- Na recusa, cita cada lugar com id antigo; sem a resposta da `sa-elm`, não vira a chave e diz o que falta; com a
  chave já `true`, não muda nada. Nunca troca id, reescreve histórico ou faz push.

**Testes.** `cli/migracao.test.mjs` (novo); cenário M4 na `prova.test.mjs`.
**Riscos.** Falso positivo em texto que só parece id (ex.: `FT-` em exemplo do formato antigo) → a lista vem da
orientação, não de uma busca solta.

## Mudanças em relação ao plano

- **D1 — Os ids procurados saem do backlog e das atas, e não só da orientação.** Depois da troca, o antigo de `pab-ft-031` ainda é procurado nos
  commits, nos testes e nas branches, mesmo com a orientação apagada ou refeita.
- **D2 — Os textos do próprio Sabiá não contam** (as skills, os agentes, os toolkits e as cópias de fluxo e template): os exemplos `ft-031` deles
  davam falso positivo, também no levantamento do `sabia atualizar`.
- **D3 — Confere contra o que está publicado:** pede a branch base, sem alteração sem commit e igual à do remoto, e faz `git fetch`.
- **D4 — A `sa-elm` só lê os títulos; quem julga é o comando.** O passo `titulos` da `sa-elm.conferir` grava `.sabia/local/migracao-ewm.json`, e o
  comando diz os que faltam e os que ainda têm o id antigo.
- **D5 — A equipe que decidir não reescrever o histórico** ainda vira a chave à mão: o comando não tem exceção.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | `sabia migracao verificar [--gravar] [--json]`, o passo `titulos` da `sa-elm.conferir` e o fim da orientação citando o comando. 265 testes passam. |
