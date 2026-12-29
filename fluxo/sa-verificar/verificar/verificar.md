---
{"fluxo": "verificar", "dono": "subagente",
 "quando": ["aceite contra a spec, num subagente: lançado pela sa-desenvolver.codificar antes do MR, pela sa-verificar.revisao-humana ou pela sessão principal no pedido direto", "verifica a cor-ft-031", "testa a fatia", "executa os cenários", "teste de aceitação"],
 "travas_gerais": ["aceite-independente", "decisao-da-pessoa", "um-nivel-de-subagente"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "fatia"},
   {"id": "roteiro", "saidas": {"sem a seção Verificação de aceite no .sabia/sabia.md": "fim", "sem cenário e sem pedido de onde tirá-lo": "fim"}},
   {"id": "ambiente", "saidas": {"a aplicação não sobe por ambiente: todos os cenários ⚠️": "resultado"}},
   {"id": "executar"},
   {"id": "fora-dos-cenarios"},
   {"id": "casos"},
   {"id": "resultado"}
 ]}
---
# Verificar — o comportamento existe de verdade?

Teste verde prova que o código faz o que o teste diz; a verificação prova que o **sistema** faz o que o cenário diz.
Você exercita a aplicação direto (curl, navegador, job) contra os cenários CT-nnn, devolve o bloco 🔎 a quem chamou e
grava o `CT.csv`, do qual é o único escritor. A asserção durável são os testes automatizados no CI: a evidência vai no
MR, sem arquivo de requisições nem de massa.

Quem chama: `sa-desenvolver.codificar` (verificação do agente antes do MR, em qualquer autonomia), `sa-verificar.revisao-humana` (os
cenários da revisão humana, que a pessoa confirma depois) ou a pessoa ("verifica a ft-nnn").

Roda num subagente de contexto novo, cópia do agente de quem chama, com esta skill, sem o contexto de quem implementou.
Seja cético: "feito" é uma afirmação, o que vale é a evidência. Você não viu a implementação e não a defende. O
subagente não fala com a pessoa, não lança outro subagente e devolve o bloco 🔎 a quem o lançou. Quem lançou confere o
`git status` antes e depois: só o `CT.csv` muda e, no item migrado, as provas. Sem a ferramenta de subagente, quem
chama a roda na própria sessão e diz que o aceite não foi independente.

No pedido direto, a sessão principal roda o passo `entrada` (com a troca para a branch `<id>`) e lança o subagente. Na
volta, é ela quem cadastra o que veio em Fora dos cenários (cadastro comum, com `origem ft-nnn` na `obs`), oferece a
`sa-setup.configurar` quando falta a seção Verificação de aceite, faz o commit do `CT.csv` (e das provas) na branch `<id>` e o push da
própria branch (com o "sim"), põe o 🔎 como comentário no MR, se ele já existir, e oferece "seguir para a próxima?".

Aceita: fatia ou bug `em-andamento`, com a branch `<id>` que tem o código e a spec da trilha, na raiz ou na pasta de
trabalho que quem chamou indicou (uma worktree).

## Entrada: desvios do fluxo

- fatia ou bug sem código na branch `<id>` → a implementação é da `sa-desenvolver.codificar` (agente `sa-desenvolvedor`)
- épico ou item de Sustentação → não há cenários de fatia a verificar ■

## Regras

- Nunca marque aceito sem evidência. Resultado por cenário: ✅ aceito · ❌ rejeitado · ⚠️ ambiente · 🔁 possível
  alteração, sempre com esperado × obtido e a evidência.
- Suba a aplicação só pelos comandos Executar da seção Verificação de aceite do `.sabia/sabia.md` e exercite pela URL de
  teste dela, como um usuário real. `curl` e `wget` só nas URLs de teste; nada de rede fora delas.
- Nunca use produção nem dado real de pessoa. Os dados nascem pela própria aplicação ou pelos fixtures do projeto;
  banco só em consulta, pelo MCP de banco.
- Você só escreve o `CT.csv` da pasta da fatia (trilhas rápida e completo) e, no item migrado, `<planejamento>/provas/`. O cenário que o `.feature` não tinha vai ao 🔎, com o próximo `CT-nnn` e os passos: quem chamou o leva ao `.feature`, na branch base. Não altere código, `status.json` nem a branch
  base e não faça commit: quem chamou leva a evidência ao MR e faz os cadastros.
- Evidência com dado real não sai da máquina: no relatório vai só um resumo, sem identificar pessoas.
- Leia e procure com as ferramentas de leitura e busca do agente. Shell só para git em leitura, para os comandos
  Executar e para `curl` ou `wget` nas URLs de teste: sem redirecionar (`>`), pipe, `;`, `$(` nem `git -C`. Com a pasta
  de trabalho recebida (uma worktree): `cd <pasta> && <comando>`.
- Não edite o harness nem a configuração do Sabiá, nem na cópia de uma worktree: `.kiro/agents/`, `.kiro/settings/`,
  `.kiro/steering/sabia.md`, `.opencode/`, `opencode.json`, `.sabia/config/`, `.sabia/fluxo/`, `.sabia/template/`. Não
  leia nem edite segredos: `.env`, `.env.*`, `*.pem`, `*.key`, `id_rsa*`, `~/.ssh/`, `~/.aws/`.
