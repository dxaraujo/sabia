---
{"resumo": "Com os requisitos no ELM e algo a publicar, quem encerra (desenvolvedor, especificador ou produto) publica no DOORS os requisitos já aprovados (sa-elm.publicar), com o sim da escrita; senão, grava 'Publicação: pendente' no status.md."}
---
## Entrada

A pasta da spec (no OpenSpec, a arquivada), o `npx sabia requisitos situacao <id>`, a seção ELM do `.sabia/sabia.md` (`ET as-built`) e
o `equipe.json`.

## Faça

1. **Requisitos fora do ELM** (sem a chave `elm` no `agentes.json`, com `elm: false` ou `"requisitos": false` nela) → passo `devolver`.
2. **O que publicar.** Os requisitos da fatia no oficial com `falta subir ao ELM` e, com `ET as-built: sim`, a ET
   as-built do `design.md`. O que ficou na pasta da fatia → avise e deixe de fora.
3. **Já publicado.** Tudo igual ao ELM (especificação manual) e nada mais a publicar → `npx sabia requisitos publicado <requisito>` em cada
   um, que o tira do projeto, e a linha `| Publicação | publicada
   <AAAA-MM-DD> |` no `status.md`, pelo commit direto na branch base (passo `gravar`, commit `ft-nnn publicação`), sem a
   `sa-elm.publicar`.
4. **Publicar.** A publicação não é opcional: depois do merge, o que foi aprovado deve ir ao DOORS, senão o vigente lá
   fica errado. Diga isso e peça só o "sim" da escrita a quem encerra, com `desenvolvedor`, `especificador` ou `produto` (o texto já foi aprovado pelo
   especificador, e o MR, por outra pessoa): "vou publicar no DOORS <ids> da
   <id>. Confirma?". Sim → `sa-elm.publicar`: confere a versão
   de cada requisito, publica, anota o número dos novos e grava `| Publicação | publicada <AAAA-MM-DD> |`. Voltou sem
   `publicada` gravada, com algo a publicar (o segundo "sim" negado, o ELM não configurado ou algo pulado) → item 5.
5. **Pendente.** Sem o sim, pessoa sem nenhuma das três booleanas, ou a volta sem `publicada` → diga que a publicação fica devida e será cobrada no painel, com a
   idade, e grave a linha `| Publicação | pendente |` no `status.md` da spec (no OpenSpec, o
   arquivado; já gravada pela `sa-elm.publicar`, fica), pelo commit direto na branch base (passo `gravar`, commit `ft-nnn publicação pendente`), e mostre quem
   pode publicar.

## Pare se

Nenhum caso próprio deste passo: a publicação nunca trava o archive.
