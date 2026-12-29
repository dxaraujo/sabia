// O zip, que é o que um .xlsx é por fora: escrito e lido aqui, sem dependência.
import { deflateRawSync, inflateRawSync } from "node:zlib";

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** { caminho: texto } → o zip. A data dos arquivos é fixa: a mesma planilha dá os mesmos bytes. */
export function zipar(arquivos) {
  const corpo = [], indice = [];
  let pos = 0;
  for (const [nome, texto] of Object.entries(arquivos)) {
    const n = Buffer.from(nome), cru = Buffer.from(texto), z = deflateRawSync(cru), cab = Buffer.alloc(26);
    cab.writeUInt16LE(20, 0); cab.writeUInt16LE(0x800, 2); cab.writeUInt16LE(8, 4); cab.writeUInt16LE(0x21, 8);
    cab.writeUInt32LE(crc(cru), 10); cab.writeUInt32LE(z.length, 14); cab.writeUInt32LE(cru.length, 18); cab.writeUInt16LE(n.length, 22);
    const local = Buffer.concat([Buffer.from("PK\x03\x04"), cab, n, z]), fim = Buffer.alloc(14);
    fim.writeUInt32LE(pos, 10);
    corpo.push(local); indice.push(Buffer.concat([Buffer.from("PK\x01\x02"), Buffer.from([20, 0]), cab, fim, n])); pos += local.length;
  }
  const dir = Buffer.concat(indice), eocd = Buffer.alloc(22);
  eocd.write("PK\x05\x06", 0, "latin1"); eocd.writeUInt16LE(indice.length, 8); eocd.writeUInt16LE(indice.length, 10); eocd.writeUInt32LE(dir.length, 12); eocd.writeUInt32LE(pos, 16);
  return Buffer.concat([...corpo, dir, eocd]);
}

/** O zip → leitor (caminho) → texto ou null. Pelo índice do fim, que tem os tamanhos certos em qualquer programa. */
export function abrirZip(b) {
  const f = b.lastIndexOf("PK\x05\x06", undefined, "latin1"), onde = new Map();
  if (f < 0) throw new Error("não é um .xlsx");
  for (let k = 0, p = b.readUInt32LE(f + 16); k < b.readUInt16LE(f + 10); k++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error("o .xlsx está corrompido");
    const n = b.readUInt16LE(p + 28);
    onde.set(b.toString("utf8", p + 46, p + 46 + n), { modo: b.readUInt16LE(p + 10), tam: b.readUInt32LE(p + 20), local: b.readUInt32LE(p + 42) });
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return (nome) => {
    const e = onde.get(nome);
    if (!e) return null;
    const ini = e.local + 30 + b.readUInt16LE(e.local + 26) + b.readUInt16LE(e.local + 28), z = b.subarray(ini, ini + e.tam);
    return (e.modo === 0 ? z : inflateRawSync(z, { maxOutputLength: 64 * 2 ** 20 })).toString("utf8");
  };
}
