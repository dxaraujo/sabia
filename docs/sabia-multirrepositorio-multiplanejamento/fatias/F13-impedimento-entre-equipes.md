# F13 — Impedimento entre equipes

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f13-impedimento-entre-equipes` (a partir de `sabia3/integracao`) |
| **Depende de** | [F07](F07-cli-por-equipe.md), [F11](F11-painel-equipes.md) |
| **Tamanho** | M |
| **Decisões da demanda** | P5, I1–I3 |

**Na demanda (seção 10):** **Impedimento entre equipes:** `por` em lista, revalidação no remoto, os avisos na equipe impedida e na que impede, no painel, na `sabia status` e na `sa-status`

## Escopo

- `skills/sa-triar/references/backlog.md` (`por` em lista); `cli/acoes.mjs` (`impedir` aceita lista e confere ids de
  outras equipes no remoto); `cli/status.mjs` (revalidação e os avisos); `cli/item.mjs` e telas (os avisos na equipe
  impedida e na que impede); `fluxo/sa-status/*` (painel, pendências, situação).
- Avisos (o item continua impedido; a pessoa libera): todos do `por` concluídos → "resolvido: pode liberar"; parte
  → o que falta; cancelado → "reveja o impedimento"; id inexistente → atenção; sem remoto → "não deu para conferir".
- Na equipe que impede, o card mostra "citada como impedimento de …". Id da própria equipe é conferido no backlog
  local.

## Mudanças em relação ao plano

- **D1 — Ao impedir, o item já concluído ou cancelado é recusado**, além do id que não existe: ele não impede mais nada.
  O próprio item também. Sem acesso ao remoto, grava e avisa que não conferiu.
- **D2 — O que não é item continua faltando:** com `por pag-ft-012, externo: infra`, a conclusão da `pag-ft-012` dá
  "resolvido em parte", porque ninguém confere a área.
- **D3 — A cópia desatualizada não resolve:** sem o `git fetch`, o aviso é "não deu para conferir", mesmo que a última
  cópia diga `concluida`.
- **D4 — Um leitor do remoto por projeto** (`remotoDoProjeto`), o mesmo para o quadro, a página do item e o roadmap: um
  `git fetch` por minuto; o que falhou só se repete depois de cinco. Com uma equipe só, nenhum. Com várias, todo quadro
  busca, mesmo sem impedimento: é o único jeito de saber se outra equipe citou um item desta.
- **D5 — O aviso de citação some** quando o item que impede termina, e só vale entre equipes.
- **D6 — O JSON da `sabia status`** ganha, no card, `impedida_por` (a situação de cada item) e `impede` (quem citou),
  só quando há.
- **D7 — A regra fica num lugar só:** a seção "Itens que impedem" do `backlog.md` da `sa-triar`; os fluxos apontam para ela.
  As `pendencias` ganham o passo `impedimento-a-rever`.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | `cli/impedimentos.mjs`, o `por` em lista conferido ao impedir, os avisos no quadro, na página do item e na `sabia status`, e os passos da `sa-status`. Testes com git de verdade e duas equipes em clones separados. 250 testes passam. |
