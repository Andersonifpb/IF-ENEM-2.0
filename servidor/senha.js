/* Senhas com scrypt (N = 32768, r = 8, p = 3) e sal próprio para cada conta. */
const crypto = require("node:crypto"), { promisify } = require("node:util");
const scrypt = promisify(crypto.scrypt), OPC = { N:32768, r:8, p:3, maxmem:64 * 1024 * 1024 };

/* No máximo dois cálculos ao mesmo tempo: cada um usa 32 MB, e o plano menor da Render tem 512 MB. */
let livres = 2;
const fila = [];
async function calcular(senha, sal){
  if(livres > 0) livres--; else await new Promise(r => fila.push(r));
  try { return await scrypt(senha.normalize("NFC"), sal, 32, OPC); }
  finally { const prox = fila.shift(); if(prox) prox(); else livres++; }
}
async function gerarHash(senha){
  const sal = crypto.randomBytes(16);
  return ["scrypt", sal.toString("base64"), (await calcular(senha, sal)).toString("base64")].join(":");
}
/* Sem conta (nada guardado) o cálculo é feito do mesmo jeito, para o tempo de resposta não revelar quem tem cadastro. */
const VAZIO = ["scrypt", Buffer.alloc(16).toString("base64"), Buffer.alloc(32).toString("base64")].join(":");
async function conferir(senha, guardado){
  const [, sal, hash] = (guardado || VAZIO).split(":");
  const igual = crypto.timingSafeEqual(await calcular(senha, Buffer.from(sal, "base64")), Buffer.from(hash, "base64"));
  return !!guardado && igual;
}
module.exports = { gerarHash, conferir };
