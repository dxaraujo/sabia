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
- O arquivo fica em `.sabia/local/`, fora do git. Depois de gravado o projeto, ele não serve mais: o que vale é o backlog.
