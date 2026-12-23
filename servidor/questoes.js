/* O servidor corrige com o mesmo banco de questões do site (js/banco-dados.js), somado aos ajustes da equipe. */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const codigo = fs.readFileSync(path.join(__dirname, "..", "js", "banco-dados.js"), "utf8");
const { BANCO, BANCO_VERSAO } = vm.runInNewContext(codigo + "\n;({ BANCO, BANCO_VERSAO })");
const POR_ID = new Map(BANCO.map(q => [q.n, q]));

function questao(n, conteudo){
  const b = POR_ID.get(n); if(!b) return null;
  const a = (conteudo.questoes || []).find(x => x.n === n) || {};
  return { n, ano:b.ano, gab:a.gab || b.gab, assunto:a.assunto || b.assunto };
}
module.exports = { POR_ID, BANCO_VERSAO, questao };
