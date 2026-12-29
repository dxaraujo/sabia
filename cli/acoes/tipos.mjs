// Os tipos de item e as situações em que ele não anda mais.
export const IMPEDIDOS = ["impedida", "impedido"];

export const ehEpico = (item) => item.tipo === "épico";
export const ehSustentacao = (item) => item.tipo === "sustentação";
export const ehFatiaOuBug = (item) => item.tipo === "fatia" || item.tipo === "bug";
