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

- **Ref**: provisória (`E1`, `F1`; bug também é `F`) ou o id de um item que já está no backlog (`ft-012`). No item que já
  existe, a célula vazia não apaga nada. O `sabia projeto --gravar` troca as provisórias pelos ids definitivos.
- **Tam.**: P, M ou G na fatia e no bug; vazio no épico.
- **Release**: a do épico vale para as fatias dele; preencha na fatia só quando ela sai em outra. A release que já está no
  `roadmap.md` não se repete na primeira tabela.
- **Depende de**: as referências que precisam terminar antes, separadas por vírgula.
- **Fonte**: de onde o item saiu (seção, página, linha da planilha). Vai para a ficha.

Na migração pela extração do Reversa, o rascunho leva mais estas partes:

```markdown
**Extração:** ../legado/_reversa_sdd
**Confronto:** ../legado/_reversa_sdd/confronto-sistema-novo.md

## Perguntas

| Pergunta | Dono | Segura | Fonte |
|---|---|---|---|
| O professor tem prazo dobrado? | bia.lima | F1, F2 | emprestimo/Q-01, BIB-EMP-04 |

## Já existe

| Já existe | Onde |
|---|---|
| BIB-EMP-07 | `LimiteService.verificar` |

## Não vai

| Não vai | Motivo |
|---|---|
| BIB-MUL-03, BIB-MUL-07..09 | o relatório em papel acabou |
```

- **Extração**: a pasta, relativa à raiz do projeto. Fica logo abaixo do título.
- **Confronto**: o arquivo que diz, regra a regra, o que o sistema novo já faz. Sem a linha, vale o `confronto*.md` ou
  `cruzamento*.md` da raiz da extração. A situação de cada regra vai à seção No sistema novo da ficha, e só a ela.
- **Já existe**: as regras que o sistema novo já cumpre por inteiro, com onde. Não viram item.
- **Fonte** dos itens: os ids das regras, separados por vírgula, com intervalo (`BIB-EMP-01..03`); a unit vai na frente
  quando o id se repete ou não é de regra (`emprestimo/RF-01`).
- **Perguntas**: a lacuna 🔴 com o dono e as fatias que ela segura; vai ao Em aberto da ficha de cada uma.
- **Não vai**: as regras que o sistema novo não terá, com o motivo dito pela pessoa.
- Ao gravar, o que cada item cobre, as perguntas, o que já existe e o que não vai ficam no `<planejamento>/cobertura.md`, que o
  `npx sabia reversa cobertura` confere contra o backlog até o fim do projeto.

- O arquivo fica em `.sabia/local/`, fora do git. Depois de gravado o projeto, ele não serve mais: o que vale é o backlog.
