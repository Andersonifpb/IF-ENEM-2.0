/* Banco de dados: Turso (SQLite na nuvem). Com TURSO_DATABASE_URL usa o banco indicado. Sem ela, um arquivo na
   pasta .dados, que serve só para desenvolver. Sem pasta (testes), um arquivo temporário. */
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const { createClient } = require("@libsql/client");

/* O SQLite não tem JSON nem verdadeiro/falso como tipo: estas colunas são convertidas na leitura, pelo nome. */
const JSONS = new Set(["itens", "dados", "ids"]), LOGICAS = new Set(["lida", "pago"]);
const valor = (coluna, v) => v === null ? null : JSONS.has(coluna) ? JSON.parse(v) : LOGICAS.has(coluna) ? !!v : v;
const linhas = r => r.rows.map(l => Object.fromEntries(r.columns.map((c, i) => [c, valor(c, l[i])])));
const comando = (sql, args = []) => ({ sql:sql.replace(/\$(\d+)/g, "?$1"), args });   // $1, $2... viram ?1, ?2...

async function abrirBanco({ url, chave, pasta } = {}){
  let temporaria = null;
  if(!url){
    if(process.env.NODE_ENV === "production") throw new Error("Defina TURSO_DATABASE_URL: o banco em arquivo não serve para produção.");
    if(pasta) fs.mkdirSync(pasta, { recursive:true }); else pasta = temporaria = fs.mkdtempSync(path.join(os.tmpdir(), "ifenem-"));
    url = "file:" + encodeURI(path.join(pasta, "if-enem.db").replace(/\\/g, "/"));
  }
  // "timeout" vale para o arquivo local ocupado por outro programa. No "fetch", uma conexão presa pararia a fila de gravações
  const cliente = createClient({ url, authToken:chave, timeout:5000, fetch:(...a) => fetch(a[0], { ...a[1], signal:AbortSignal.timeout(15000) }) });

  /* O SQLite grava um pedido por vez. A fila põe as gravações deste servidor em ordem: uma transação lê e grava sem
     ninguém no meio. Banco ocupado por outra cópia do servidor (durante uma publicação): espera um pouco e repete. */
  let fila = Promise.resolve();
  const emFila = f => { const r = fila.then(() => insistir(f)); fila = r.catch(() => {}); return r; };
  async function insistir(f){
    for(let vez = 1; ; vez++) try { return await f(); } catch(e){
      if(vez >= 6 || !/^SQLITE_BUSY/.test(e.code || "")) throw e;
      await new Promise(s => setTimeout(s, 150 * vez));
    }
  }
  const executar = (sql, p) => cliente.execute(comando(sql, p)).then(linhas);
  const consulta = (sql, p) => /^\s*SELECT/i.test(sql) ? insistir(() => executar(sql, p)) : emFila(() => executar(sql, p));
  /* Dentro de f, use só o "q" recebido: "consulta" com gravação esperaria a própria transação terminar. */
  const transacao = f => emFila(async () => {
    const t = await cliente.transaction("write");
    try { const r = await f((sql, p) => t.execute(comando(sql, p)).then(linhas), t); await t.commit(); return r; }
    finally { t.close(); }   // sem commit, desfaz tudo
  });
  const fechar = async () => { await fila; cliente.close();
    if(temporaria) try { fs.rmSync(temporaria, { recursive:true, force:true }); } catch {}   // o Windows pode segurar o arquivo até o programa terminar
  };
  await migrar(transacao);
  return { consulta, transacao, fechar };
}

/* Aplica, em ordem, os arquivos de migracoes/ que este banco ainda não recebeu. */
async function migrar(transacao){
  const pasta = path.join(__dirname, "migracoes");
  await transacao(async (q, t) => {
    await q("CREATE TABLE IF NOT EXISTS migracoes (nome TEXT PRIMARY KEY, aplicada TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')))");
    const feitas = new Set((await q("SELECT nome FROM migracoes")).map(m => m.nome));
    for(const nome of fs.readdirSync(pasta).filter(f => f.endsWith(".sql")).sort()){
      if(feitas.has(nome)) continue;
      await t.executeMultiple(fs.readFileSync(path.join(pasta, nome), "utf8"));
      await q("INSERT INTO migracoes (nome) VALUES ($1)", [nome]);
    }
  });
}
module.exports = { abrirBanco };
