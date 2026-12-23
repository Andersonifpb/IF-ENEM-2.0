/* Banco de dados. Com DATABASE_URL usa o Postgres indicado (Render). Sem ela, um Postgres embutido (PGlite)
   que grava na pasta .dados e serve só para desenvolver e testar. */
const fs = require("node:fs"), path = require("node:path");

async function abrirBanco({ url, pasta } = {}){
  let consulta, transacao, fechar;
  if(url){
    const { Pool } = require("pg"), pool = new Pool({ connectionString:url, max:8 });
    pool.on("error", e => console.error("Conexão com o banco perdida:", e.message));
    consulta = (sql, p) => pool.query(sql, p).then(r => r.rows);
    transacao = async f => {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        const r = await f((sql, p) => c.query(sql, p).then(x => x.rows));
        await c.query("COMMIT"); c.release(); return r;
      } catch(e){ await c.query("ROLLBACK").then(() => c.release(), x => c.release(x)); throw e; }
    };
    fechar = () => pool.end();
  } else {
    if(process.env.NODE_ENV === "production") throw new Error("Defina DATABASE_URL: o banco embutido não serve para produção.");
    const { PGlite } = require("@electric-sql/pglite"), db = await PGlite.create(pasta);
    consulta = (sql, p) => db.query(sql, p).then(r => r.rows);
    transacao = f => db.transaction(tx => f((sql, p) => tx.query(sql, p).then(r => r.rows)));
    fechar = () => db.close();
  }
  await migrar(consulta, transacao);
  return { consulta, transacao, fechar };
}

/* Aplica, em ordem, os arquivos de migracoes/ que este banco ainda não recebeu.
   Um comando por vez, separados por ponto e vírgula: não use esse sinal dentro de textos ou comentários do SQL. */
async function migrar(consulta, transacao){
  const pasta = path.join(__dirname, "migracoes");
  await transacao(async q => {
    await q("SELECT pg_advisory_xact_lock(20262026)");   // duas cópias do servidor subindo juntas
    await q("CREATE TABLE IF NOT EXISTS migracoes (nome text PRIMARY KEY, aplicada timestamptz NOT NULL DEFAULT now())");
    const feitas = new Set((await q("SELECT nome FROM migracoes")).map(m => m.nome));
    for(const nome of fs.readdirSync(pasta).filter(f => f.endsWith(".sql")).sort()){
      if(feitas.has(nome)) continue;
      const comandos = fs.readFileSync(path.join(pasta, nome), "utf8").replace(/--.*$/gm, "").split(";");
      for(const c of comandos) if(c.trim()) await q(c);
      await q("INSERT INTO migracoes (nome) VALUES ($1)", [nome]);
    }
  });
}
module.exports = { abrirBanco };
