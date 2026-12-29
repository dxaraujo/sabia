// A spec e os requisitos oficiais de cada fatia de exemplo.
import { PLANEJAMENTO } from "../projeto/equipes.mjs";
import { serializar } from "../projeto/ficha.mjs";
import { maiuscula, urlMr } from "./texto.mjs";

/** Os comandos do `sabia.md`, pela stack de cada exemplo: [módulos, linhas de Comandos, linhas da Verificação]. */
const NPM = { deps: "npm --prefix frontend ci", comp: "npm --prefix frontend run build", teste: "npm --prefix frontend test", alvo: "npm --prefix frontend test -- {alvo}", lint: "npm --prefix frontend run lint", cob: "npm --prefix frontend run coverage · 80%", exec: "npm --prefix frontend start", url: "http://localhost:4200" };

export const COMANDOS = {
  "scrum-aberto": { backend: { deps: "—", comp: "mvn -f backend/pom.xml compile", teste: "mvn -f backend/pom.xml test", alvo: "mvn -f backend/pom.xml test -Dtest={alvo}", lint: "mvn -f backend/pom.xml checkstyle:check", cob: "mvn -f backend/pom.xml verify · 80%", exec: "mvn -f backend/pom.xml spring-boot:run", url: "http://localhost:8080" }, frontend: NPM },
  "scrum-fechado": { backend: { deps: "—", comp: "backend/gradlew -p backend classes", teste: "backend/gradlew -p backend test", alvo: "backend/gradlew -p backend test --tests {alvo}", lint: "backend/gradlew -p backend ktlintCheck", cob: "backend/gradlew -p backend koverVerify · 80%", exec: "backend/gradlew -p backend bootRun", url: "http://localhost:8080" }, frontend: NPM },
  "kanban-aberto": { api: { deps: "dotnet restore api", comp: "dotnet build api", teste: "dotnet test api", alvo: "dotnet test api --filter {alvo}", lint: "dotnet format api --verify-no-changes", cob: "dotnet test api --collect \"XPlat Code Coverage\" · 80%", exec: "dotnet run --project api/src", url: "http://localhost:5000" }, frontend: NPM },
  "kanban-fechado": { ponto: { deps: "pip install -r requirements.txt", comp: "python -m compileall -q ponto", teste: "pytest", alvo: "pytest {alvo}", lint: "ruff check ponto", cob: "pytest --cov=ponto · 85%", exec: "python manage.py runserver", url: "http://localhost:8000" } },
};

const execucao = (u) => ({ tentativas: u.tentativas, minutos: u.horas * 60 + u.horasMin, reprovacoes: u.voltas, voltas_de_revisao: u.voltas, minutos_em_revisao: u.revHoras * 60 + u.revMin });

/** Os arquivos da spec de uma fatia (OpenSpec), relativos à pasta dela. */
export function specDe(P, u) {
  const completo = u.tamanho === "G", feito = Boolean(u.fim), x = feito || u.fase === "pr-aberto" ? "x" : " ", alvo = COMANDOS[P.E.pasta], teste = Object.values(alvo)[0].teste, cap = u.ep.slug;
  return {
    ".openspec.yaml": `schema: spec-driven\ncreated: ${u.ini}\n`,
    "proposal.md": `**Fatia:** [${u.id}](${feito ? "../../../../" : "../../../"}${PLANEJAMENTO}/fatias/${u.id}-${u.slug}/${u.id}-${u.slug}.json) · **Trilha:** ${completo ? "completo" : "rapida"}

## Why
${u.ep.problema}

## What Changes
- ${maiuscula(u.efeito)}.

## Capabilities
### New Capabilities
- \`${cap}\`: ${u.titulo}

## Impact
- As telas e os dados do épico ${u.ep.titulo}.
${completo ? "" : `\n## Decisões técnicas\n- Seguir o padrão do módulo — a fatia não traz tecnologia nova (local)\n`}`,
    [`specs/${cap}/spec.md`]: `## ADDED Requirements\n\n${requisito(u)}\n`,
    ...(completo ? { "design.md": `## Context\nO épico ${u.ep.id} ainda não tem este comportamento.

## Goals / Non-Goals
**Goals:** ${u.efeito} · **Non-Goals:** ${u.ep.fora.toLowerCase()}

## Decisions
- Regra no domínio, e a tela só mostra — o mesmo cálculo serve à rotina e à tela; o teste não precisa de tela (local)

## Risks / Trade-offs
- ${u.ep.risco} → cenário próprio no CT-001
` } : {}),
    "tasks.md": `## 1. ${u.titulo}
- [${x}] 1.1 Teste: ${u.titulo.toLowerCase()} (CT-001), vermelho, e a regra ${u.reg}, verde — pronto: \`${teste}\`
- [${feito || u.fase === "pr-aberto" ? "x" : " "}] 1.2 Teste da tela com o CT-001, vermelho, e a tela, verde — pronto: \`${teste}\`

## 2. Validação
- [${x}] 2.1 Suíte completa (compilar, testes, lint, cobertura)
`,
  };
}

/** O status.json de uma fatia que começou, na pasta dela. */
export function statusDe(P, u) {
  const completo = u.tamanho === "G", feito = Boolean(u.fim);
  return serializar("status", { id: u.id, titulo: u.titulo, trilha: completo ? "completo" : "rapida", autonomia: "IA supervisionada", fase: feito ? "pr-aberto" : u.fase, mr: u.mr ? { iid: u.mr, url: urlMr(P, u) } : null, execucao: feito ? execucao(u) : null,
      licoes_aprendidas: u.licao && (feito || u.fase === "pr-aberto") ? [{ licao: "O caso só apareceu na revisão do CT-001", origem: `MR !${u.mr}`, regra_proposta: u.licao }] : [],
      retomar: `Feito: ${feito ? "tudo" : u.fase === "pr-aberto" ? "MR aberto · Próximo: esperar a revisão" : "tarefa 1.1 em curso · Próximo: terminar a regra e seguir para a 1.2"}` });
}

/** A fatia que já tem o requisito escrito: no último épico, só as primeiras. */
export const ultimoDividido = (P) => P.E.escopo === "fechado" && P.epicos.filter((e) => e.fatiado).at(-1);

export const temRequisito = (P, u) => Boolean(u.reg && u.ep.fatiado && (u.fim || u.ep !== ultimoDividido(P) || /-0[1-3]$/.test(u.reg)));

export const requisitoMd = (P, u, emAnalise) => `---\ntype: Regra\ntitle: ${u.titulo}\nfuncionalidade: ${u.ep.slug}\nversao: 1.0\n${u.fim ? "situacao: implementado\n" : emAnalise ? "situacao: em-analise\n" : "situacao: aprovado\n"}status: ${emAnalise && !u.fim ? "draft" : `stable\nverified: {by: ${P.po.usuario}, at: ${u.ep.fatiado}}`}${u.fim ? `\nalterado_por: [${u.id} 1.0 ${u.fim}]` : ""}\n---\n# ${u.titulo}\n\n- ${maiuscula(u.efeito)}.\n- Com ${u.dado}, quando ${u.quando}, ${u.entao}.\n`;

export const requisito = (u) => `### Requirement: ${u.reg} ${u.titulo}\n${maiuscula(u.efeito)}. O sistema SHALL garantir: ${u.entao}.\n\n#### Scenario: CT-001 ${u.titulo}\n- **GIVEN** ${u.dado}\n- **WHEN** ${u.quando}\n- **THEN** ${u.entao}`;
