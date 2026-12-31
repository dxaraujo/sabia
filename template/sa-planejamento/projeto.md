---
{"resumo": "Formato do rascunho do projeto de escopo fechado (.sabia/local/projeto.md): as releases e todos os épicos e fatias, que o sabia projeto confere, planeja e grava."}
---
```markdown
# Rascunho do projeto

## Releases

| Release | Dentro de | Objetivos |
|---|---|---|
| R1 | | o fornecedor se cadastra sem papel |
| R2 | | a nota entra e é paga pelo portal |

## Itens

| Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte |
|---|---|---|---|---|---|---|---|
| E1 | épico | Cadastro do fornecedor | | | R1 | | seção 2 |
| F1 | fatia | Cadastrar a empresa pelo CNPJ | M | E1 | | | 2.1 |
| F2 | fatia | Enviar os documentos obrigatórios | G | E1 | | F1 | 2.2 |
| E2 | épico | Nota fiscal | | | R2 | | seção 3 |
| F3 | fatia | Enviar o XML da nota | M | E2 | | F1 | 3.1 |
```

- **Ref**: provisória (`E1`, `F1`; bug também é `F`) ou o id de um item que já está no backlog (`cor-ft-012`). No item que já
  existe, a célula vazia não apaga nada. O `sabia projeto --gravar` troca as provisórias pelos ids definitivos.
- **Tam.**: P, M ou G na fatia e no bug; vazio no épico.
- **Release**: a do épico vale para as fatias dele; preencha na fatia só quando ela sai em outra. A release que já está no
  `roadmap.md` não se repete na primeira tabela.
- **Objetivos** (na migração): a frase "o operador consegue X de ponta a ponta". Com a `migration/`, ao gravar, cada release do
  `roadmap.md` ganha também Prova (os cenários de `parity_tests/` das fatias dela, sem o `@meta`; na última, também a suíte inteira, o
  lote de paridade, a homologação e a troca), Pré-requisitos (as releases de que depende; na última, os do `cutover_plan.md`), Portão
  (os cenários da release passando; na última, o go / no-go do `cutover_plan.md` e os riscos abertos e em mitigação do
  `risk_register.md`) e Fonte (o arquivo de cada parte). O rascunho não tem essas colunas; o agente as ajusta no `roadmap.md`.
- **Depende de**: as referências que precisam terminar antes, separadas por vírgula.
- **Fonte**: de onde o item saiu (seção, página, linha da planilha). Vai para a ficha. O id de um requisito já
  escrito (`REG-emprestimo-01`) liga a fatia a ele, em Artefatos afetados.

Duas partes servem também fora do Reversa: **Perguntas**, em qualquer projeto, e **Virada**, na atualização de versão. Na migração pela extração do
Reversa, o rascunho leva todas estas:

```markdown
**Extração:** ../legado/_reversa_sdd
**Confronto:** .sabia/local/confronto.md
**Molde:** .sabia/local/molde-migracao.md
**Quando discordam:** vale o legado, menos o prazo da multa (decisão de bia.lima em 12/10)
**Virada:** F9

## Perguntas

| Pergunta | Dono | Segura | Fonte |
|---|---|---|---|
| O professor tem prazo dobrado? | bia.lima | F1, F2 | emprestimo/Q-01, BIB-EMP-04 |

## Já existe

| Já existe | Onde |
|---|---|
| BIB-EMP-07 | `LimiteService.verificar` |

## Não vai

| Não vai | Motivo | Código morto |
|---|---|---|
| BIB-MUL-03, BIB-MUL-07..09 | o relatório em papel acabou | |
| BIB-MUL-05 | a rotina não é chamada desde 2019 | sim |
```

Com a `migration/`, sem a linha **Molde**, a tabela de itens fica assim (o épico pelo contexto; as colunas novas, abaixo):

```markdown
| Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte | Tipo de fatia | Verificação | Integração |
|---|---|---|---|---|---|---|---|---|---|---|
| E1 | épico | Empréstimo | | | R1 | | BC-01 Circulação | | | |
| F1 | fatia | Escrever os cenários do empréstimo | P | E1 | | | EMP-02..03 | especificação | | |
| F2 | fatia | Empréstimo bloqueado para quem tem multa em aberto | M | E1 | | F1 | EMP-01..03 | implementação | | |
| E2 | épico | Paridade | | | R2 | | paridade | | | |
| F3 | fatia | O relatório da multa não volta | P | E2 | | | BIB-MUL-05 | paridade | reforçada | |
```

- **Extração**: a pasta, relativa à raiz do projeto. Fica logo abaixo do título.
- **Confronto**: o arquivo que diz, regra a regra, o que o sistema novo já faz. Sem a linha, vale o `confronto*.md` ou
  `cruzamento*.md` da raiz da extração. A situação de cada regra aparece no `mapa-migracao.md`, e só nele.
- **Molde**: os grupos e as categorias (template `sa-planejamento/molde-migracao.md`). Sem a linha, vale o de `.sabia/local/` ou o
  do planejamento. Com ele, regra sem casa e casa vazia sem resposta barram a gravação. Com a `migration/`, o molde não é lido:
  o épico é o contexto, dito na Fonte da linha do épico (`BC-01 Circulação`, ou `fundação`, `paridade`, `troca`).
- **Quando discordam**: o que vale quando o legado diz uma coisa e a norma ou o sistema novo diz outra. É obrigatória, e fica no `cobertura.md`.
- **Virada**: o item que desliga o legado ou, na atualização de versão, a última conferência. O que falta provar aparece com
  farol e não o impede: quem aceita fica registrado. Na atualização, o `sabia projeto` a grava no `cenarios.md`, que nasce vazio.
- **Já existe**: as regras que o sistema novo já cumpre por inteiro, com onde. Não viram item. As colunas `Em` e `Aprovado por`
  são opcionais aqui: sem elas, valem o dia e quem gravou. Com a `migration/`, cada linha vira uma REG `implementado`, sem
  fatia, aprovada por quem está no `Aprovado por`, no dia do `Em` (vazio, vale o dia); sem `Aprovado por`, a REG nasce a
  aprovar, com aviso, e quem grava não vira o aprovador.
- **Fonte** dos itens: os ids das regras, separados por vírgula, com intervalo (`BIB-EMP-01..03`); a unit vai na frente
  quando o id se repete ou não é de regra (`emprestimo/RF-01`).
- **Tipo de fatia** e **Verificação**: duas colunas a mais na tabela de itens, só com a `migration/` do Reversa. O tipo é
  obrigatório em toda fatia: `fundação`, `especificação`, `implementação` ou `paridade`. Pronto quando (o mesmo da aba Itens da
  planilha): fundação, o critério conferido (build passando, deploy no ar); especificação, os cenários escritos, ainda falhando, e o
  artefato aprovado; implementação, os cenários passando, a revisão aprovada e a conferência em homologação; paridade, os cenários de
  paridade passando e as divergências revisadas com o dono do negócio. A verificação é `padrão` ou `reforçada`;
  vazia, sai da conta. O tamanho da fatia que leva cenários é o da conta deles (P até 5, M de 6 a 12, G acima): o declarado
  diferente é aviso, e vale o declarado. A fatia G ou de paridade com verificação `padrão` também é aviso.
  A coluna **Integração** (`sim` ou vazia, só com a `migration/`) marca a fatia de integração externa ou de sincronização com o
  legado: o agente a escreve tirando das Bordas com o legado e do Backfill e delta da migração. A marcada é G e de verificação
  `reforçada`; o declarado diferente é aviso.
  A regra sem cenário vai a uma fatia de implementação que depende da de especificação do épico (uma por épico).
- **Perguntas**: `Até` é opcional: sem ela, é a véspera do período da primeira fatia que a pergunta segura. O que falta decidir (no Reversa, a lacuna 🔴), com o dono e as fatias que
  segura; ao gravar, cada uma ganha um id (`PER-01`), que o Em aberto da ficha cita. Com a `migration/`, o processo do escopo
  sem extração (`npx sabia reversa migracao`, Processos sem extração) pede uma pergunta com ele na Fonte, que segura a release,
  ou uma linha do Não vai; sem nenhuma das duas, o `npx sabia projeto` recusa. A pergunta segura as fatias das regras que ela cita
  na Fonte; a que não segura, o `npx sabia projeto` recusa.
- **Não vai**: as regras que o sistema novo não terá, com o motivo dito pela pessoa. As colunas `Em` e `Aprovado por` são opcionais aqui: sem
  elas, valem o dia e quem gravou. Ficam no `cobertura.md` e no mapa. Com a `migration/`, a coluna **Código morto** (`sim` ou
  vazia) marca a descartada (`BR-DESCARTAR`) que não deve voltar: o agente a propõe lendo a Justificativa, quem tem `produto`
  confirma. A marcada vai a uma fatia de paridade do épico de paridade (a Fonte cita o id), com o cenário negativo; sem ela, o
  `npx sabia projeto` recusa. As outras descartadas vão ao Não implementar das fatias.
- Ao gravar, o que cada item cobre, as perguntas, o que já existe e o que não vai ficam no `<planejamento>/cobertura.md`, que o
  `npx sabia reversa cobertura` confere contra o backlog até o fim do projeto. A pergunta ganha ali a coluna Resposta. Três tabelas
  nascem depois, escritas pelo agente ao encerrar um item: Exceções (`Exceção | Motivo | Aceita por | Em`, a regra que a virada aceita
  sem prova, com o "sim" de quem tem `produto`), Desvios da virada (`Desvio | Em | Aceito por | Farol | O que sabia | Motivo`, escrita pelo comando ou pelo painel) e Descobertas (`Descoberta | O que diz | Onde | Item`, a regra do legado que a extração não tinha). A Descoberta é o id dela, `DES-01`,
  `DES-02`…: ela entra no mapa e pede prova como as outras.
- Com a `migration/`, ao gravar, o `cobertura.md` ganha a tabela Candidato a RNF (`Candidato a RNF | Unit | Tipo | Evidência |
  Decisão | Motivo | Por | Em`), com os Requisitos Não Funcionais que o Reversa inferiu do código nas units que migram. Quem tem
  `produto` decide cada um: `aceito` vira requisito com `npx sabia requisitos novo RNF "<título>" --funcionalidade <unit>` (sem
  `--item`: nasce em análise); `descartado` fica na tabela, com o Motivo, que o `npx sabia reversa cobertura` cobra. Na decisão,
  preencha Por e Em.
- Com a `migration/`, ao gravar, cada épico ganha o `pitch.md` (o Problema pelo texto do contexto), o `prd.md` e a ficha com o
  investimento e o PRD aprovados por quem deu o "ok"; o `cobertura.md` fica sem a tabela Itens e sem a linha Molde (o que cada
  fatia cobre vem das `regras` da ficha), e o `mapa-migracao.md` traz o Contexto, o Cenário e a Release.
- Com a `migration/`, ao gravar, os requisitos nascem no oficial (`requisitos/<unit>/`), a aprovar, com a origem em `sources`: um
  RF por Requisito Funcional da unit e uma REG por grupo de regras 🟢 de uma fatia (o título da fatia, as regras como R1…Rn), em
  cada fatia que os toca com `altera`; o "ok" do PRD não os aprova. A 🟡 e a 🔴 não viram REG na montagem: viram na hora da
  resposta, com `npx sabia requisitos novo REG … --fonte <origem>`.

- O arquivo fica em `.sabia/local/`, fora do git. Depois de gravado o projeto, ele não serve mais: o que vale é o backlog.
