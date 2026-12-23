---
{"resumo": "Sobe e traz, um por vez, só o aprovado, e anota cada um no próprio arquivo."}
---
## Entrada

A lista aprovada.

## Faça

- **Subir**, na ordem do catálogo de tipos ([mcp.md](~/.sabia/framework/skills/sa-elm/references/mcp.md)): o texto que `npx sabia requisitos
  corpo <requisito>` imprime, por `elm_publicar_req`, com o número e o `modificado` da cópia (sem número, cria). Logo depois,
  `elm_ler_req` e `npx sabia requisitos publicado <requisito> --elm <número> --visto <modificado novo>`. Os dois iguais, ele sai do
  projeto. `conflito` → alguém mudou agora: pule.
- **Trazer:** `npx sabia requisitos trazer <requisito>`; só mudou a forma ou uma palavra → `--so-texto`.
- **Os dois lados:** vale o do projeto → suba, com o `modificado` lido agora; vale o do ELM → traga; juntos → grave o texto juntado em
  `.sabia/local/`, `npx sabia requisitos trazer <requisito> --juntado <arquivo>` e suba.

Falhou um → siga com os outros e diga qual ficou.

## Saída

Os arquivos que os comandos listam → passo `gravar`, commit `elm: sincronizar <n> requisitos`.
