# 1. O estado mora em arquivos, no git do projeto

**Contexto.** O backlog, a sprint, as fichas e as decisões precisam ser lidos pela pessoa, pelo agente e pelo painel, e ter histórico.

**Decisão.** Tudo fica em `.sabia/`, no repositório de quem usa: tabelas em Markdown onde a pessoa edita, JSON com schema onde o programa confere. Cada
mudança de estado é um commit pequeno na branch base.

**Custo.** Duas pessoas gravando ao mesmo tempo disputam o push: toda gravação traz a base em dia antes. O histórico cresce em commits de planejamento.
