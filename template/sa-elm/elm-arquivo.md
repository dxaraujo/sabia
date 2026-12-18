---
{"resumo": "Arquivo de artefato em elm/ da pasta da spec: frontmatter type · title · status · sources (verified na aprovação, publicado só no manual) e o corpo inteiro pelo template do tipo; o id vai no nome do arquivo."}
---
```markdown
---
type: <o tipo do DOORS para a sigla: História de Usuário | Regra | Leiaute | Mensagem | Caso de Uso | Termo | Requisito>
title: <título do DOORS>
status: draft | stable
verified: {by: human:<usuario>, at: <AAAA-MM-DD>}   # só com status: stable
sources: [{id: D-<nn>}, {id: ata-<nn> [mm:ss]}, {id: <sigla>-<id>}]
publicado: manual <AAAA-MM-DD>   # só na especificação manual
---
<o corpo inteiro do artefato, pelo template do tipo; no exclui, o original>
```

- **Caminho:** `<pasta da spec>/elm/`, com a pasta da spec `.kiro/specs/<id>-<slug>/` ou
  `openspec/changes/<id>-<slug>/`. Só com ELM e só os artefatos afetados da ficha.
- **Nome e id:** o id mora no nome do arquivo. Existente, `<id do ELM>-<TIPO>-<slug>.md` (ex.:
  `2101-REG-limite-saque.md`, id `REG-2101`); novo, `<ep|ft><nn>-<nn>-<TIPO>-<slug>.md` (ex.:
  `ep03-01-REG-limite-saque.md`, id provisório `REG-ep03-01`; na fatia de épico, o mesmo id do `prd.md`; com a chave `equipes`, o item leva a sigla da equipe: arquivo `cor-ft031-01-HF-<slug>.md`, id provisório `HF-cor-ft031-01`), renomeado
  para `<id do ELM>-<TIPO>-<slug>.md` na publicação. `<slug>`: o título em kebab-case, sem acento, até 5 palavras; no
  GL, o termo.
- **type:** o tipo do DOORS da sigla, na configuração do ELM do projeto (`rm.artefatos`).
- **title:** igual ao título do DOORS.
- **status:** `stable` no commit de referência, sem `verified`: é o texto vigente, que ninguém aprovou neste fluxo. `draft` na
  edição e no artefato novo. Na aprovação, por quem tem `especificador` ou `produto`, `stable` com o `verified`. Editado depois de
  aprovado, volta a `draft` e perde o `verified`. Aprovação pendente é `draft` sem `verified`: o `verified` é sempre o
  mapa `{by, at}`, nunca texto livre; aprovado sem a conferência com o DOORS, `{by, at, doors: nao-conferido}`.
- **Validação formal:** HF, UC e REG têm a seção Validação formal no template do tipo (fluxos, numeração e
  referências); ela roda a cada edição e antes da aprovação.
- **Frontmatter é YAML válido:** valor com `: ` no meio quebra a leitura; confira antes de gravar.
- **Sem resto de conversão:** sem `\*\*`, `\` solto numa linha nem negrito mal fechado vindos do DOORS.
- **sources:** de onde veio: D-nn da tabela Decisões do documento do item, ATA com o minuto da fala, requisito pelo
  id. No altera e no exclui, o próprio requisito.
- **publicado:** só na especificação manual, quando o texto já está no DOORS; a publicação não reenvia.
- **Ação e versão de referência** moram nos artefatos afetados da ficha (`<sigla>-<id> · inclui | altera | exclui · versão de referência`). A versão de referência é o `modificado_em` do DOORS no download; `—` no novo. A publicação compara e, se mudou, avisa e pula.
- **Ao DOORS sobe só o corpo:** a publicação tira o frontmatter.
- **Linhas seguidas** do mesmo bloco terminam com ` \`: sem isso, o ELM junta tudo numa linha.
- **Corpo sem cabeçalho:** sem título `#` nem linhas de aprovação, tipo ou ação; começa no primeiro rótulo do template.
- **Sem título Markdown no corpo:** as partes são rótulos em negrito (`**Narrativa:**`, `**1. <contexto>**`), para o
  mesmo texto servir ao bloco do `prd.md`, ao delta (dentro do `### Requirement:`) e ao DOORS.
- **Commit de referência:** o original, antes de qualquer edição; o git mostra a diferença contra ele.
- **Um artefato, uma fatia:** duas fatias não têm o mesmo artefato em `elm/` ao mesmo tempo; a segunda espera a
  primeira ficar cancelada ou com `Publicação: publicada`.
