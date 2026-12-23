/* Envio de e-mails pelo Resend (https://resend.com). A chave vem só da variável RESEND_API_KEY, nunca do código.
   Sem chave: no computador de quem desenvolve, o e-mail aparece no terminal. Em produção, a recuperação fica desligada. */
function criarEmail({ chave, remetente, producao }){
  if(!chave || !remetente) return producao ? null : async m => console.log(`\n--- E-mail (não enviado) para ${m.para}\n${m.assunto}\n${m.texto}\n---`);
  return async ({ para, assunto, texto, html }) => {
    const r = await fetch("https://api.resend.com/emails", { method:"POST", signal:AbortSignal.timeout(15000),
      headers:{ Authorization:`Bearer ${chave}`, "Content-Type":"application/json" },
      body:JSON.stringify({ from:remetente, to:[para], subject:assunto, text:texto, html }) });
    if(!r.ok) throw new Error(`Resend respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`);
  };
}
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mensagemRecuperar = (nome, link) => ({
  assunto:"IF-ENEM: crie uma senha nova",
  texto:`Olá, ${nome}!\n\nPara criar uma senha nova, abra este link em até 1 hora:\n${link}\n\nSe você não pediu isso, ignore este e-mail: sua senha continua a mesma.`,
  html:`<p>Olá, ${esc(nome)}!</p><p>Para criar uma senha nova, abra este link em até 1 hora:</p><p><a href="${esc(link)}">Criar senha nova</a></p><p>Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.</p>`
});
module.exports = { criarEmail, mensagemRecuperar };
