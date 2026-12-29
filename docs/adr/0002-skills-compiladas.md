# 2. As skills são compiladas para o projeto

**Contexto.** O fluxo usa passos comuns, templates, o que o projeto trocou e o que os toolkits acrescentam. O agente só lê arquivos.

**Decisão.** A fonte fica em `fluxo/`, `template/` e `skills/`; o `sabia instalar` monta skills completas em `.agents/skills/`, que é o formato aberto que as
ferramentas leem.

**Custo.** O passo comum se repete em cada fluxo do projeto (o modelo só lê o do passo em que está). Quem edita a cópia compilada perde a mudança ao atualizar: o lugar
certo é o override.
