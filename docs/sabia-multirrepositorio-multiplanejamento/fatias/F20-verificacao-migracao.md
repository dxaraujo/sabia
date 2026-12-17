# F20 — Verificação da migração

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M4 — Verificação da migração · publicação na **3.0.0** |
| **Branch** | `sabia3/f20-verificacao-migracao` (a partir de `sabia3/integracao`) |
| **Depende de** | [F06](F06-migracao-atualizar.md) |
| **Tamanho** | M |
| **Decisões da demanda** | E5, E6, seção 7 |

**Na demanda (seção 10):** **Verificação da migração:** confere que nada ficou sem a sigla e só então vira `ids_com_sigla` para `true`

## Escopo e critérios de aceite

**Objetivo.** Depois que a equipe segue a orientação `.sabia/migracao-v3.md`, uma verificação confere que tudo
ganhou a sigla e só então vira `ids_com_sigla` para `true`. Antes desta fatia, a equipe vira a chave à mão.

**Escopo.**
- `cli/`: comando `sabia migracao verificar [--gravar] [--json]` (nome provisório). Confere, pela lista da
  orientação: arquivos e pastas sem id sem sigla, mensagens de commit da base, branches remotas. Sem `--gravar`, só
  relata; com `--gravar` e tudo certo, vira a chave para `true`.
- `sa-elm`: um passo que confere os títulos de IB e de tarefa no EWM e devolve o resultado para o comando. A chave
  só vira com as duas partes certas.
- Ajuda do CLI e o último passo da orientação passam a citar o comando.

**Critérios de aceite.**
- CT-01 Fixture migrada por completo → relata tudo certo; com `--gravar`, `ids_com_sigla` vira `true`.
- CT-02 Um id antigo esquecido num arquivo, num nome, numa mensagem de commit ou numa branch remota → recusa, não
  muda a chave e cita cada lugar.
- CT-03 A parte do ELM sem resposta da `sa-elm` → não vira a chave e diz o que falta.
- CT-04 Rodar com a chave já `true` → não muda nada e diz que a migração já foi concluída.
- CT-05 O comando nunca troca id, nunca reescreve histórico e nunca faz push.

**Testes.** `cli/migracao.test.mjs` (novo); cenário M4 na `prova.test.mjs`.
**Riscos.** Falso positivo em texto que só parece id (ex.: `FT-` em exemplo do formato antigo) → a lista vem da
orientação, não de uma busca solta.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F20 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f20-verificacao-migracao` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
