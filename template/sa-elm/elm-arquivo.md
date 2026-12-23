---
{"resumo": "O arquivo de um requisito: os dados no começo (type, title, funcionalidade, versao, status, verified, elm, itens, codigo, sources) e o corpo inteiro pelo template do tipo; o id vai no nome do arquivo e não muda."}
---
```markdown
---
type: <História de Usuário | Caso de Uso | Regra | Mensagem | Leiaute | Termo | Requisito>
title: <título>
funcionalidade: <emprestimo | _comum>
versao: 2.0
status: draft | stable
verified: {by: ana.souza, at: 2026-12-23, hash: 9f2c41d07b3e}
elm: {id: 2101, visto_em: 2026-12-20T14:03, hash: 41c07a9be210}
itens: [ft-031]
codigo: [src/emprestimo/ValidadorEmprestimo.java]
sources: [{id: D-02}, {id: ata-03 [12:40]}]
---
<o corpo inteiro do requisito, pelo template do tipo>
```

- **Onde:** `<planejamento>/requisitos/`, sem subpasta, enquanto falta aprovar ou codificar; `docs/requisitos/<funcionalidade>/`
  quando o item termina. Em `docs/` ninguém edita à mão.
- **Nome e id:** `<id>-<slug>.md`, com o título em kebab-case, sem acento, até 5 palavras. O que veio do ELM, `REG-2101`; o que
  nasceu aqui, `HF-emprestimo-04`. O id não muda, nem quando o requisito ganha número no ELM.
- **Quem preenche:** o comando `npx sabia requisitos` grava todos os campos, menos `title`, `sources` e o `status: draft` de quem
  edita. Não invente `versao`, `verified` nem `elm`.

| Campo | Para quê |
|---|---|
| `funcionalidade` | a pasta de destino em `docs/requisitos/`; `_comum` para o que várias usam |
| `versao` | sobe na aprovação: 1.0 → 2.0 quando o comportamento muda, 1.0 → 1.1 quando só o texto muda |
| `verified` | quem aprovou e a marca do texto: mudou o texto, a aprovação deixa de valer |
| `elm` | o número, a versão vista e a marca do texto que era igual lá; sem ele, ou com a marca diferente, falta subir |
| `itens` | as fatias, os bugs e o épico que mexem nele agora; sai quando vai para `docs/` |
| `codigo` | os arquivos que cumprem o requisito |
| `sources` | de onde veio: D-nn das Decisões, ATA com o minuto, requisito, arquivo da extração |

- **Citar outro requisito:** pelo id, com a condição quando é uma só (`REG-2101/R3`), e o título se ajudar. Sem link: o comando o
  monta quando o texto sobe ao ELM.
- **Corpo:** sem título `#` nem linha de aprovação; as partes são rótulos em negrito (`**Narrativa:**`), para o mesmo texto servir ao
  delta e ao DOORS. Linhas seguidas do mesmo bloco terminam com ` \`: sem isso, o ELM junta tudo numa linha.
- **YAML válido** no começo, e sem resto de conversão do DOORS no corpo (`\*\*`, `\` solto).
- **Validação formal:** HF, UC e REG têm a seção no template do tipo; ela roda a cada edição e antes da aprovação.
- **Formato antigo:** o item que já tem arquivos em `elm/` da pasta da spec termina neles, com `type`, `title`, `status`, `verified`
  e `sources`.
