# 8. Cada fatia tem a pasta própria

**Contexto.** Os arquivos de uma fatia ficavam em três lugares: a ficha solta em `fatias/`, os requisitos em `fatias/<id>/` e o status, a pesquisa, o `CT.csv`
e os protótipos dentro da pasta do Kiro ou do OpenSpec, que não os conhece.

**Decisão.** Tudo o que é do Sabiá fica em `<planejamento>/fatias/<id>-<slug>/`, com a ficha de mesmo nome dentro, como no épico. Na pasta da spec fica só o que a
ferramenta exige. O `pastasDaFatia` e o `pastasDaSpec` (`cli/projeto/spec.mjs`) são os dois únicos lugares que sabem onde cada uma está.

**Custo.** A mesma pasta recebe arquivos por dois caminhos: a ficha, os requisitos e os protótipos vão direto à branch base; o `status.json`, o `research.md` e o
`CT.csv` vão pela branch do item, com o MR. São arquivos diferentes, então não há conflito. O sabia-app lê os mesmos arquivos e precisa mudar junto.
