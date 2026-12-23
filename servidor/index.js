const path = require("node:path");
const { abrirBanco } = require("./db"), { criarApp, criarPrimeiroAdmin } = require("./app");

async function iniciar(){
  const banco = await abrirBanco({ url:process.env.DATABASE_URL, pasta:path.join(__dirname, "..", ".dados") });
  await criarPrimeiroAdmin(banco, process.env.ADMIN_USUARIO, process.env.ADMIN_SENHA);
  const porta = Number(process.env.PORT) || 3000;
  const srv = criarApp(banco, { producao:process.env.NODE_ENV === "production" })
    .listen(porta, () => console.log(`IF-ENEM em http://localhost:${porta}`));
  for(const s of ["SIGTERM", "SIGINT"]) process.once(s, () => srv.close(() => banco.fechar().finally(() => process.exit(0))));
}
iniciar().catch(e => { console.error("O servidor não subiu:", e.message); process.exit(1); });
