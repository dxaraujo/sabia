// As telas que o projeto tem, na ordem das abas. O servidor usa a mesma função para as páginas da review e da retrospectiva.

/** → [[id, nome]] */
export function telasDe(doc) {
  const tem = { entregas: doc?.entregas || doc?.metricas, roadmap: doc?.roadmap || doc?.burnup || doc?.conferencia, backlog: doc?.indice };
  return [["entregas", "Entregas"], ["roadmap", "Roadmap"], ["migracao", doc?.migracao?.tipo === "atualização" ? "Atualização" : "Migração"], ["equipe", "Equipe"], ["backlog", "Backlog"], ["regras", "Lições aprendidas"], ["acordos", "Acordos"], ["projeto", "Projeto"]].filter(([id]) => (id in tem ? tem[id] : doc?.[id]));
}
