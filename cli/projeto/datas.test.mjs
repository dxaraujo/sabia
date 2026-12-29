// node --test   (nesta pasta) — as datas e o JSON que o projeto inteiro lê.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { dataBr, dataLegivel, dataReal, diasEntre, ehData, somarDias } from "./datas.mjs";
import { lerJson } from "./json.mjs";

test("datas: o formato, a que o computador entende e a que existe no calendário são três regras", () => {
  const regras = (x) => [ehData(x), dataLegivel(x), dataReal(x)];
  assert.deepEqual(regras("2026-12-21"), [true, true, true]);
  assert.deepEqual(regras("2027-02-31"), [true, true, false]);
  assert.deepEqual(regras("2027-13-01"), [true, false, false]);
  for (const x of ["2026-12-21T10:00", "2026-12-21 por ana", " 2026-12-21", "21/12/2026", "", null, undefined]) assert.deepEqual(regras(x), [false, false, false], String(x));
});

test("datas: a conta de dias, a soma e a data como a pessoa lê", () => {
  assert.deepEqual([diasEntre("2026-12-30", "2027-01-02"), diasEntre("2027-01-02", "2026-12-30")], [3, -3]);
  assert.deepEqual([somarDias("2026-12-30", 3), somarDias("2027-03-01", -1), somarDias("2028-02-28", 1)], ["2027-01-02", "2027-02-28", "2028-02-29"]);
  assert.deepEqual([dataBr("2026-12-21"), dataBr("amanhã"), dataBr(null)], ["21/12/2026", "amanhã", ""]);
});

test("datas: o fuso da máquina não muda o dia", () => {
  const conta = `import { diasEntre, somarDias } from ${JSON.stringify(new URL("./datas.mjs", import.meta.url).href)}; console.log(somarDias("2026-12-21", 1), somarDias("2026-10-17", 2), diasEntre("2026-10-01", "2026-11-30"));`;
  for (const TZ of ["America/Sao_Paulo", "Pacific/Kiritimati", "Pacific/Pago_Pago", "UTC"])
    assert.equal(spawnSync(process.execPath, ["--input-type=module", "-e", conta], { encoding: "utf8", env: { ...process.env, TZ } }).stdout.trim(), "2026-12-22 2026-10-19 60", TZ);
});

test("json: o arquivo salvo com a marca de UTF-8 (BOM), como o Bloco de Notas faz, é lido", () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sabia-json-")), "a.json");
  try {
    fs.writeFileSync(f, '\uFEFF{ "a": 1 }'); assert.deepEqual(lerJson(f), { a: 1 });
    fs.writeFileSync(f, "{ a: 1 }"); assert.throws(() => lerJson(f), SyntaxError);
  } finally { fs.rmSync(path.dirname(f), { recursive: true, force: true }); }
});
