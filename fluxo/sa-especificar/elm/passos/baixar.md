---
{"resumo": "Altera e exclui: grava em elm/ o original do DOORS pela sa-elm.baixar, com a versão de referência; inclui: cria o arquivo novo com o id provisório."}
---
## Entrada

As linhas dos artefatos afetados que ainda não têm arquivo em `elm/` ou commit de referência, e o template `sa-elm/elm-arquivo.md`.

## Faça

Arquivo de altera ou exclui já no disco, sem commit de referência (a gravação anterior parou) → não baixe de novo: vai
direto ao passo `referencia`.

Outro item em aberto muda o mesmo requisito (está nos artefatos afetados dele, ou no `elm/` da pasta da spec dele) → avise,
dizendo qual, e siga com os dois: a `sa-elm.publicar` confere se o texto mudou no DOORS antes de subir.

1. **Altera e exclui.** Peça à `sa-elm.baixar` (modo artefato) o texto inteiro, o título e o `modificado_em` pelo id.
   Grave `elm/<id do ELM>-<TIPO>-<slug>.md` pelo template `sa-elm/elm-arquivo.md`: o frontmatter (`type`, `title`
   do DOORS, `status: stable`, sem `verified`, e `sources` já finais: as D-nn da ficha e o próprio requisito) e o corpo como veio. A versão de referência vai também à linha dos artefatos afetados da ficha.
   Corpo fora do template do tipo (formato antigo do DOORS) → avise já, na sessão: "`<id>` está fora do modelo do Sabiá:
   junto com a alteração, o arquivo sai inteiro no template do tipo". A adequação é do passo `editar`; o commit de
   referência guarda o original como veio. O formato do ELM só fica por decisão explícita do especificador (passo
   `editar`).
2. **Inclui.** Crie `elm/ep<nn>-<nn>-<TIPO>-<slug>.md` (fatia de épico, com o mesmo id do `prd.md`) ou
   `elm/ft<nnn>-<nn>-<TIPO>-<slug>.md` (ex.: `ep03-01-REG-limite-saque.md`), com o id provisório `<sigla>-ep<nn>-<nn>`
   ou `<sigla>-ft<nnn>-<nn>` (ex.: `REG-ep03-01`) no nome (com a chave `equipes`, o item leva a sigla da equipe: arquivo `cor-ft031-01-HF-<slug>.md`, id provisório `HF-cor-ft031-01`), o frontmatter com `status: draft` e o corpo vazio, pelo template do tipo. Na fatia de épico, o corpo vem do bloco do `prd.md`, igual, e os `sources`, da linha Fonte do bloco.
   Requisito não documentado de sistema legado, com a extração do Reversa: o rascunho sai do `requirements.md` e do `design.md` da unit e do
   `domain.md`, no template do tipo, com o arquivo da extração e o `caminho:linha` do código nos `sources`; só o 🟢
   conferido no código vira texto, e o 🟡 e o 🔴 vão ao Em aberto ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md)).
3. **Sem acesso ao ELM.** A `sa-elm.baixar` não respondeu ou recusou por permissão → mostre, na sessão, `⚠️ não consegui ler o
   DOORS (<motivo>)` e a tabela Artefato · No bundle local · Sincronizado em (o `generated.at` do `sync.md`), dizendo a idade do
   bundle; com mais de 7 dias, diga que está desatualizado. Pergunte "usar o bundle como original provisório ou esperar o acesso
   ao ELM?". Provisório → grave o corpo do bundle (pelas tools `elm_*_local`) e acrescente ao Em aberto da ficha `<id>: original
   provisório do bundle de <data>; conferir no DOORS | <especificador> | <sigla>-<id>`. Esperar, ou artefato fora do bundle →
   fica de fora, dito na sessão, e siga com os outros.

## Pare se

Nenhum caso próprio deste passo: o artefato sem o original do DOORS nem o provisório aceito fica de fora.
