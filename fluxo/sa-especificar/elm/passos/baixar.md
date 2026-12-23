---
{"resumo": "Abre na pasta da fatia a cópia de cada requisito que muda, do oficial ou do texto do ELM, e cria os novos com o id que não muda mais."}
---
## Entrada

As linhas dos artefatos afetados com texto a mudar e sem cópia em `fatias/<id>/requisitos/`.

## Faça

1. **Altera.** `npx sabia requisitos abrir <requisito> --item <id>`. Ele copia do oficial ou, se o requisito não está lá, da pasta
   local do ELM, e aí pede a pasta de destino: `--funcionalidade <nome>` (a mesma dos requisitos vizinhos; `_comum` para mensagem ou
   termo que várias usam). Exclui não abre cópia: o oficial sai com o MR.
   Com os requisitos no ELM, leia o texto atual pela `sa-elm.baixar` (modo artefato). Mudou em relação à cópia → grave o texto lido em
   `.sabia/local/<requisito>.md` e abra por ele, com `--arquivo`, `--titulo "<título>"` e `--visto <modificado_em>`. A versão
   de referência vai também à linha dos artefatos afetados.
   Corpo fora do template do tipo → avise já: "`<requisito>` está fora do modelo do Sabiá: junto com a alteração, o arquivo sai
   inteiro no template do tipo".
2. **Inclui.** Já existe pelo PRD → só abra se o texto muda. Senão, `npx sabia requisitos novo <TIPO>
   "<título>" --funcionalidade <nome> --item <id>`: o id que ele imprime (`HF-emprestimo-04`) não muda mais, nem quando o
   requisito ganhar número no ELM. Troque por ele o id da linha dos artefatos afetados. Épico com o texto em bloco no
   `prd.md` (formato antigo) → o corpo e os `sources` vêm do bloco.
   Regra de sistema legado, com a extração do Reversa: o rascunho sai do `requirements.md` e do `design.md` da unit e do
   `domain.md`, com o arquivo da extração e o `caminho:linha` nos `sources`; só o 🟢 conferido no código vira texto, e o 🟡 e
   o 🔴 vão ao Em aberto ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md)).
3. **O requisito está com outra fatia** (o `abrir` diz qual). Esta ainda não começou → a cópia abre; diga que ela só começa depois do
   MR da outra, e que o texto será conferido de novo. Esta já está em andamento → não abre: mostre a mensagem e deixe esse para
   depois do MR da outra.
4. **Sem acesso ao ELM** → `⚠️ não consegui ler o DOORS (<motivo>)`, com a idade da pasta local, se há uma (o `generated.at` do
   `sync.md`), e pergunte "usar essa cópia como original provisório ou esperar o acesso?". Provisório → acrescente ao Em
   aberto da ficha `<requisito>: original provisório de <data>; conferir no DOORS | <especificador> | <requisito>`. Esperar →
   fica de fora, dito na sessão, e siga com os outros.

## Pare se

Nenhum caso próprio deste passo: o requisito sem original nem provisório aceito fica de fora.
