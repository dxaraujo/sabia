# 3. Só o formato da versão atual

**Contexto.** Ler formatos antigos em todo lugar enchia o código e as skills de exceção.

**Decisão.** Desde a 3.9.2, o código do dia a dia só conhece o formato atual. No projeto de outra versão, ele para e manda rodar o `sabia atualizar`, que leva de
qualquer versão direto à última. Os conversores ficam em `cli/atualizacao/`, e só os comandos os usam.

**Custo.** A branch de um item em andamento também precisa ser atualizada. Os conversores ficam no repositório enquanto houver projeto antigo.
