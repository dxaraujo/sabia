---
{"resumo": "Propõe quem precisa terminar antes de quem, só onde há motivo, com o motivo de cada uma, e confere se não há ciclo."}
---
## Entrada

O rascunho com os itens.

## Faça

1. Proponha o `Depende de` só quando um item precisa do que o outro entrega: o dado, a tela, a regra ou o acesso. "Faz
   sentido fazer antes" é ordem, não precedência: a ordem das linhas já resolve.
2. Mostre uma linha por precedência, com o motivo: `F7 espera F3: usa o cadastro que ela cria`.
3. Depender de um épico é esperar todas as fatias dele. Prefira a fatia: o épico inteiro alonga o projeto sem precisar.
4. O que outra equipe ou alguém de fora entrega não entra aqui: é impedimento, quando chegar a hora.
5. Rode `npx sabia projeto .sabia/local/projeto.md --inicio <data>`: erro (ciclo, referência que não existe) se corrige
   agora, com a pessoa.
6. **Origem Reversa**: procure os motivos no `dependencies.md`, na `spec-impact-matrix.md` (na raiz ou em `traceability/`)
   e no dicionário de dados da extração: quem grava a tabela vem antes de quem a lê. A virada espera todos os épicos. As
   linhas Depende de do molde (grupo a grupo, categoria a categoria) são as primeiras a propor; com a `migration/`, sem
   molde: a fatia de implementação que leva regra sem cenário depende da de especificação do épico.

## Saída

As precedências com o ok, sem erro → passo `releases`.
