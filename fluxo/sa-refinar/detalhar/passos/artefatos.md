---
{"resumo": "Busca no vigente os requisitos que as regras tocam, classifica em inclui, altera ou exclui, mostra o que achou e pergunta se há outro artefato afetado; sem nenhum, a ficha fica sem o campo."}
---
## Entrada

Regras e cenários dos passos anteriores, o Requisito citado do Pedido e, na fatia de épico, os artefatos afetados que a
`sa-refinar.fatiar` gravou.

## Faça

1. **Busque antes de perguntar**, pelo assunto, pelos termos e pela funcionalidade (`npx sabia requisitos situacao
   <funcionalidade>` lista os dela), a partir das Regras, dos Cenários e do Requisito citado, nesta ordem: o oficial
   (`.sabia/planejamento/requisitos/`) e, com os requisitos no ELM, a pasta local deles (`elm.bundle` do `agentes.json`, se há uma) e o
   próprio ELM. As tools `elm_*_local` leem o oficial e a pasta local; o mesmo requisito nos dois: vale o oficial. Está com uma
   fatia em desenvolvimento → diga qual e o que ela muda. Projeto que ainda não tem o requisito → procure também nas specs
   (`openspec/specs/`, `.kiro/specs/`); o achado entra pelo `npx sabia requisitos novo` com `--arquivo`. Diga a idade da pasta local ("de <n> dias atrás").
2. **Sem pasta local, com ela de mais de 7 dias, ou a busca nela não bastou** (só com os requisitos no ELM)**:** uma pergunta só, "busco no ELM? é
   mais demorado" (com a pasta velha, a outra opção é atualizá-la, pela `sa-elm.baixar`): classificar pela cópia velha pode duplicar o
   requisito no DOORS. Sem o aceite, siga com o que achou e registre que o ELM não foi consultado.
3. **Classifique**: `inclui` — regra, mensagem, termo ou comportamento que não existe no vigente; `altera` — regra da
   ficha que muda, contradiz ou restringe o texto vigente, ou caso de uso cujo fluxo muda; `exclui` — o requisito deixa de valer.
4. **Um item de `artefatos_afetados` por requisito tocado**: `requisito` (`<sigla>-<id>`), `acao` e `versao` (`<AAAA-MM-DDTHH:MM>`),
   com `<sigla>` ∈ `HF` · `UC` · `REG` · `MSG` · `EL` · `GL` · `RF` · `RNF`. `GL` só com `glossario: "doors"`; com o
   glossário em arquivo, o termo vai a ele e não entra aqui.
   - Existente: o id do arquivo (`REG-2101`, `HF-emprestimo-04`); a versão é o `modificado_em` do DOORS (`visto_em` do arquivo ou
     a da cópia baixada); sem os requisitos no ELM, sem o campo.
   - Novo: `npx sabia requisitos novo <TIPO> "<título>" --funcionalidade <nome> --item <id>` reserva o id, que não muda mais; sem
     `versao`. Na fatia de épico, ele já está no oficial, aprovado com o PRD: só cite; a cópia nasce quando a fatia começa.
   - Migração com a `migration/` (a ficha tem `tipo_fatia`): os requisitos da extração já estão no oficial e na ficha, com
     `altera`, desde a montagem: não os crie de novo nem peça o `requisitos abrir` (a fatia não começou; o `reservar` os copia
     quando ela começar). Só o que a extração não tinha entra como Novo, `inclui`.
   - Bug em que só o código está errado: o requisito não muda, então é citado no Pedido e não entra aqui. Para saber o texto que
     vale hoje, `npx sabia requisitos vigente <requisito>`: o oficial pode já trazer o que um épico aprovou e ninguém implementou.
5. **Mostre e pergunte uma vez só.** Diga os termos pesquisados e:
   - **Achou:** a tabela Requisito · Por que apareceu · Proposta, e pergunte "Existe outro artefato que possa ser afetado por
     essa regra e não está nesta lista?".
   - **Não achou:** "Realizei a pesquisa por estes termos e não encontrei nenhum artefato que referencie essa regra. Você
     conhece artefato que possa ser afetado por esta regra?".
   - Sim → a pessoa informa quais; classifique e grave cada um pelos itens 3 e 4. Não, e sem nenhum → a ficha fica sem o campo.
6. **Quem responde:** quem tem `especificador`, na fatia e no bug que toca requisito; no bug sem requisito tocado, quem conduz.
7. Diga se o ELM não foi consultado.

## Saída

Os `artefatos_afetados`, quando há → passo `elm`.

## Pare se

- Sem a resposta → não conclua que não há requisito: a pergunta vai ao Em aberto.
- Sem quem responde na sessão → grave o que a busca achou, mande a pergunta ao Em aberto, para os nomes com `especificador`,
  sem `bloqueia`, e siga.
