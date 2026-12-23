---
{"resumo": "Abre a cópia de trabalho de cada requisito que muda, de docs/requisitos/ ou do texto do ELM, e cria os novos com o id que não muda mais."}
---
## Entrada

As linhas dos artefatos afetados sem cópia em `<planejamento>/requisitos/`.

## Faça

1. **Altera e exclui.** `npx sabia requisitos abrir <requisito> --item <id>`. Ele copia de `docs/requisitos/` ou, se o
   requisito ainda não está lá, da cópia baixada do ELM, e aí pede a pasta de destino: `--funcionalidade <nome>` (a mesma
   dos requisitos vizinhos em `docs/requisitos/`; `_comum` para mensagem ou termo que várias usam).
   Com ELM, leia o texto atual pela `sa-elm.baixar` (modo artefato). Mudou em relação à cópia → grave o texto lido em
   `.sabia/local/<requisito>.md` e abra por ele, com `--arquivo`, `--titulo "<título>"` e `--visto <modificado_em>`. A versão
   de referência vai também à linha dos artefatos afetados.
   Corpo fora do template do tipo → avise já: "`<requisito>` está fora do modelo do Sabiá: junto com a alteração, o arquivo sai
   inteiro no template do tipo".
2. **Inclui.** Já existe pelo PRD → o mesmo `abrir`, que só soma o item. Senão, `npx sabia requisitos novo <TIPO>
   "<título>" --funcionalidade <nome> --item <id>`: o id que ele imprime (`HF-emprestimo-04`) não muda mais, nem quando o
   requisito ganhar número no ELM. Troque por ele o id da linha dos artefatos afetados. Épico com o texto em bloco no
   `prd.md` (formato antigo) → o corpo e os `sources` vêm do bloco.
   Regra de sistema legado, com a extração do Reversa: o rascunho sai do `requirements.md` e do `design.md` da unit e do
   `domain.md`, com o arquivo da extração e o `caminho:linha` nos `sources`; só o 🟢 conferido no código vira texto, e o 🟡 e
   o 🔴 vão ao Em aberto ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md)).
3. **Outro item no mesmo requisito** (o `abrir` diz qual) → avise e siga com os dois na mesma cópia: ela só vai a `docs/`
   quando os dois terminam.
4. **Sem acesso ao ELM** → `⚠️ não consegui ler o DOORS (<motivo>)`, com a idade da cópia baixada (o `generated.at` do
   `sync.md`), e pergunte "usar essa cópia como original provisório ou esperar o acesso?". Provisório → acrescente ao Em
   aberto da ficha `<requisito>: original provisório de <data>; conferir no DOORS | <especificador> | <requisito>`. Esperar →
   fica de fora, dito na sessão, e siga com os outros.

## Pare se

Nenhum caso próprio deste passo: o requisito sem original nem provisório aceito fica de fora.
