---
{"fluxo": "perfil", "dono": "sa-desenvolvedor",
 "quando": ["preencher ou mudar o perfil desta máquina (.sabia/local/perfil.json, fora do git): o usuário do GitLab, as equipes da pessoa, a equipe ativa e a autonomia que ela prefere; também quando outra skill não acha o arquivo", "meu perfil", "configurar meu perfil", "trabalhar na equipe pag", "trocar de equipe", "minha autonomia padrão é manual"],
 "travas_gerais": ["decisao-da-pessoa"],
 "passos": [
   {"id": "ler", "saidas": {"perfil gravado e o pedido muda só a ativa ou a autonomia": "gravar", "o CLI respondeu com erro": "fim"}},
   {"id": "perguntar", "saidas": {"sem resposta": "fim"}},
   {"id": "gravar", "saidas": {"o CLI recusou": "perguntar"}}
 ]}
---
# Perfil — quem é você nesta máquina

O `.sabia/local/perfil.json` diz ao Sabiá quem está na sessão e de qual equipe é a conversa. Ele fica fora do git: cada
pessoa tem o seu, em cada máquina. Tem quatro campos, todos obrigatórios:

| Campo | O quê |
|---|---|
| `usuario` | o seu usuário do GitLab, o mesmo do `usuario` no `equipe.json` |
| `equipes` | as siglas das equipes em que você trabalha |
| `ativa` | a equipe da conversa quando o pedido não diz qual; uma das `equipes` |
| `autonomia` | `IA supervisionada`, `IA autopilot` ou `manual`: vem como a recomendada ao assumir uma tarefa, e você confirma |

A equipe da conversa é, nesta ordem: a que o pedido disser, a da sigla do id do item, a única do projeto e a `ativa` do
perfil. Para trocar, diga "trabalhar na equipe `<sigla>`". Toda skill que não acha o arquivo começa por este fluxo e,
no fim dele, volta ao pedido. Quem não usa agente grava pelo CLI: `npx sabia perfil --usuario <usuário> --equipes
<sigla>,<sigla> --ativa <sigla> --autonomia "IA supervisionada"`.
