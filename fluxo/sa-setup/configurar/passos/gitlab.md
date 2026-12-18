---
{"resumo": "Testa o MCP gitlabpr e mostra o modelo da credencial; sem GitLab, o MR sai como título e descrição."}
---
## Entrada

O `origin` da raiz.

## Faça

1. Teste uma vez `gitlab_listar_mrs(pasta=<raiz>, limite=1)` pelo MCP `gitlabpr`. Respondeu → ✅. Erro de rede →
   ⏸️ (testado de novo no passo `conferir`).
2. Erro de credencial → mostre as variáveis `GITLAB_API_URL` e `GITLAB_API_TOKEN` (token pessoal com
   escopo `api`): a pessoa as define no `env` do MCP; o agente não lê nem grava credencial.
3. A identidade é o `usuario` do perfil da pessoa (`.sabia/local/perfil.json`, pela `sa-status.perfil`): o usuário do
   GitLab dela, que está no `equipe.json`.
4. `origin` fora do GitLab, ou sem credencial → o MR sai como título e descrição. Nunca `gh` nem `glab`.
5. **Como o MR volta à base.** O Sabiá mergeia sempre com squash: os commits da fatia entram como um só. Mostre, sem
   perguntar, a orientação para quem administra o projeto no GitLab, em *Settings → Merge requests*: **Merge method:
   Fast-forward merge** (1 commit por item, sem commit de merge; sem ele, entra o commit do squash mais o de merge) e
   **Squash commits when merging:** *Allow* ou *Encourage* (nunca *Do not allow*). É configuração do projeto, nunca do
   Sabiá: a setup não a muda, e o fluxo funciona das duas formas.

## Saída

→ passo `banco`.

## Pare se

- Nunca leia o arquivo de credencial.
