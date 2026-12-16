---
{"resumo": "Copia para .sabia/fluxo/ ou .sabia/template/ pelo npx sabia skills copiar, com a base e os links da cópia."}
---
## Entrada

O ponto e a forma.

## Faça

A cópia sai sempre de `npx sabia skills copiar <id>`, na raiz do projeto: ele grava a `base` (o sha do original no
framework) e o corpo compilado, com os links acertados para a pasta da cópia (continuam relativos ao arquivo, como diz o
aviso no topo), e devolve o caminho:

- trocar → `npx sabia skills copiar <skill>.<fluxo>.<passo>` (grava `.sabia/fluxo/<skill>/<fluxo>/passos/<passo>.md`);
- inserir → `.sabia/fluxo/<skill>/<fluxo>/passos/<novo>.md` com `{"resumo": "<uma frase>"}` e as quatro seções
  (`## Entrada`, `## Faça`, `## Saída`, `## Pare se`), e em `.sabia/fluxo/<skill>/<fluxo>/<fluxo>.md`
  `{"inserir": [{"id": "<novo>", "depois": "<passo>"}]}`; link para o Sabiá, relativo ao arquivo:
  `../../../../../.agents/skills/<skill>/…`, com a linha `_Os links deste arquivo são relativos à pasta dele (como em
  Markdown), não à raiz da skill._` logo abaixo do resumo;
- remover → `{"remover": ["<passo>"]}` no mesmo `<fluxo>.md` do projeto;
- template → `npx sabia skills copiar <skill>/<nome>.md` (grava `.sabia/template/<skill>/<nome>.md`);
- template de um tipo de artefato → `.sabia/template/requisitos/template-<tipo>.md`, sobre o template em vigor do tipo: o do
  toolkit que desvia o tipo (`npx sabia skills copiar <caminho do template do tipo no toolkit>`) ou, sem toolkit, o do
  Sabiá (`npx sabia skills copiar requisitos/template-<tipo>.md`).

Cópia que já existe → não sobrescreva: mostre e ofereça editar. A pessoa edita (ou a `sa-setup`, a pedido dela,
mostrando o diff). As travas continuam valendo.

## Saída

Editado → passo `regenerar`.

## Pare se

- Nunca monte a cópia à mão nem calcule a `base` de outro jeito: o `npx sabia skills copiar` é quem acerta a base e os links.
