---
{"resumo": "Oferece seguir para a sa-planejamento.inicial; se veio só aplicar os dados do ELM, encerra."}
---
## Entrada

O commit feito ou recusado.

## Faça

1. Veio só para aplicar os dados de uma `sa-elm.setup` → diga o que mudou e encerre.
2. Sem `<planejamento>/equipe.json` → ofereça seguir para a `sa-planejamento.inicial` (no agente
   `sa-especificador`), que cria o `equipe.json` (`usuario`, as booleanas `desenvolvedor` · `especificador` ·
   `produto` e o `elm_login` opcional) e o `acordos.json`, e pergunta o modo (`kanban` ou `scrumban`) e o escopo (`aberto`
   ou `definido`) da equipe.
3. **Projeto do zero:** o próximo é a `sa-planejamento.inicial`, que cria a equipe, e depois a demanda do esqueleto,
   que a setup deixa escrita para a pessoa colar no `sa-especificador`: **"nova demanda: criar o esqueleto do projeto
   — <stack, módulos e estrutura planejados do `## Projeto` e do steering>; pronto quando os Comandos do
   `.sabia/sabia.md` rodam e a estrutura planejada do steering é confirmada"**. A `sa-triar` a cadastra pelo caminho
   de sempre (num backlog vazio, `ft-001`), e o esqueleto segue como fatia, com plano, TDD e MR. Depois do merge dele, peça "atualizar a configuração do
   Sabiá" para rodar os Comandos e trocar a estrutura planejada pela real.
4. Diga que cada pessoa, na primeira sessão num agente desta máquina, preenche o perfil (`sa-status.perfil`: o
   usuário do GitLab, as equipes, a ativa e a autonomia preferida, em `.sabia/local/perfil.json`, fora do git); toda
   skill que não o acha começa por ele.
5. Com a equipe → mostre a tabela "Quero… / Diga" do cartão final: "nova demanda: …" (`sa-triar`), "minha próxima"
   (`sa-status`), "onde parei?" (`sa-status`).

Com ELM e bundle com mais de 7 dias: "o bundle do ELM é de <n> dias atrás. Deseja atualizá-lo agora?" (`sa-elm.baixar`).

## Saída

Sim → passa a `sa-planejamento.inicial`. Só os dados do ELM → fim.
