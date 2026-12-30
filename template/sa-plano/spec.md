---
{"resumo": "O plano da fatia: a matriz trilha × formato e as regras comuns do design.md e do tasks.md; os modelos estão no template do formato (spec-kiro.md ou spec-openspec.md)."}
---
# Spec da fatia — matriz e regras comuns

A pasta da spec é `.kiro/specs/<id>-<slug>/` (Kiro) ou `openspec/changes/<id>-<slug>/` (OpenSpec), pelo
`formato_spec` do `agentes.json`. O texto é no idioma do projeto; os títulos que a ferramenta valida ficam
exatamente como abaixo (em inglês, no Kiro e no OpenSpec). Seção sem conteúdo não aparece, salvo o título que a
ferramenta exige. Plano curto: quem aprova lê tudo numa sentada, e nada se repete entre os arquivos. Não existe arquivo `plano.md`: o plano é a spec da
matriz abaixo, com o `status.json`.

## Matriz trilha × formato

| Trilha | Kiro | OpenSpec |
|---|---|---|
| trivial | sem pasta: tudo no MR | sem pasta: tudo no MR |
| rápida fatia | Quick Spec: `requirements.md`, `design.md`, `tasks.md` numa passada, sem portões | `proposal.md`, `specs/<cap>/spec.md`, `tasks.md` |
| rápida bug | Bugfix Spec: `bugfix.md`, `design.md`, `tasks.md` | `proposal.md`, delta MODIFIED, `tasks.md` |
| completo | `requirements.md` → `design.md` → `tasks.md`, numa passada, com a revisão do agente no fim | `proposal.md`, delta, `design.md`, `tasks.md` |

Na migração com a `migration/` do Reversa (a ficha tem `tipo_fatia`), a fatia P vai na rápida sem design: no Kiro, a Quick Spec sem o
`design.md`. No completo, o design parte da arquitetura alvo (`migration/target_architecture.md § <componente>`, citada); o `design.md`
e o `tasks.md` da unit são só consulta.

Na pasta da spec, o Kiro tem também `.config.kiro` e o OpenSpec, `.openspec.yaml`. O `status.json` e o `CT.csv` (rápida e completo) e o
`research.md` (completo) ficam na pasta da fatia, `<planejamento>/fatias/<id>-<slug>/`. O texto dos requisitos não fica aqui: mora em `<planejamento>/fatias/<id>-<slug>/requisitos/`. Artefatos afetados com inclui, altera ou exclui exigem rápida ou completo.

**Os modelos de cada arquivo** estão no template do formato do `agentes.json` (`formato_spec`): o template
`sa-plano/spec-kiro.md` ou o template `sa-plano/spec-openspec.md`. Leia só o do projeto.

## Tamanho

A spec, com a pesquisa, mira até 1.200 palavras na rápida e 2.500 no completo. O painel avisa quando passa; nada trava.
Cada coisa mora num lugar só: o requisito no arquivo dele, o esperado no cenário `CT-nnn` do `.feature`, a decisão no desenho, o comando na tarefa.
Os outros citam pelo id.

## Regras comuns do `design.md`

O esperado de cada critério de pronto é o "Então" do cenário: cite o `CT-nnn`, sem copiar. O valor interno que o produz vai em
Data Models. A decisão que atravessa fatias vira ADR no MR; a local fica aqui. Onde o
projeto mantém ET (`ET as-built: sim` na seção ELM do `sabia.md`), Components and Interfaces, Data Models e Decisões
técnicas (OpenSpec: Decisions) formam a ET publicada; a codificação os ajusta ao que foi feito antes do MR.

Onde o projeto mantém ET, a forma dessas seções é o template `requisitos/template-et.md`.

## Regras comuns do `tasks.md`

- Uma tarefa = um comportamento: o teste que falha (no bug, o que reproduz o defeito) e a implementação que o faz
  passar, na mesma `N.M`.
- Toda tarefa diz o comando que prova que terminou e o `CT-nnn` que ela cobre. A de tela diz também qual tela do protótipo ela faz.
- Fatia com API e tela: a tarefa da API vem antes, e o contrato entre as duas fica no `design.md`.
- Refatoração preparatória no trecho tocado entra como tarefa própria, antes da mudança, em commit separado.
- A última tarefa é a suíte completa.
- Achado aceito da revisão do agente ou do MR entra como tarefa `[R<n>]` (ex.: `- [ ] [R1] 4.1 <correção>`).
- Kiro: o bloco ```` ```json ```` com `waves` não vazio é obrigatório; toda tarefa folha não marcada aparece em
  exatamente uma wave, inclusive as opcionais `*`; ids de wave contíguos a partir de 0; dependente (ou que mexe no
  mesmo arquivo) vai numa wave posterior.
- DDL não vira tarefa: vai para Riscos e, pelo cadastro, para um item BD.
