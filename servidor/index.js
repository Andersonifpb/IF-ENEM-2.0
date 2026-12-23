const path = require("node:path");
const { abrirBanco } = require("./db"), { criarApp, criarPrimeiroAdmin } = require("./app"), { criarEmail } = require("./email");

async function iniciar(){
  const banco = await abrirBanco({ url:process.env.TURSO_DATABASE_URL, chave:process.env.TURSO_AUTH_TOKEN, pasta:path.join(__dirname, "..", ".dados") });
  await criarPrimeiroAdmin(banco, process.env.ADMIN_USUARIO, process.env.ADMIN_SENHA);
  const porta = Number(process.env.PORT) || 3000;
  const producao = process.env.NODE_ENV === "production";
  // Endereço usado nos links dos e-mails. Nunca vem do pedido, que pode ser forjado. A Render preenche RENDER_EXTERNAL_URL.
  const site = (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || (producao ? "" : `http://localhost:${porta}`)).replace(/\/+$/, "");
  const enviarEmail = criarEmail({ chave:process.env.RESEND_API_KEY, remetente:process.env.EMAIL_REMETENTE, producao });
  if(!enviarEmail || !site) console.warn("Recuperação de senha desligada: defina RESEND_API_KEY, EMAIL_REMETENTE e SITE_URL.");
  const srv = criarApp(banco, { producao, enviarEmail, site })
    .listen(porta, () => console.log(`IF-ENEM em http://localhost:${porta}`));
  for(const s of ["SIGTERM", "SIGINT"]) process.once(s, () => srv.close(() => banco.fechar().finally(() => process.exit(0))));
}
iniciar().catch(e => { console.error("O servidor não subiu:", e.message); process.exit(1); });
