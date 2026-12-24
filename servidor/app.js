/* Site e API do IF-ENEM. Toda permissão é conferida aqui: o que o navegador esconde ou mostra é só conforto. */
const path = require("node:path"), crypto = require("node:crypto"), express = require("express");
const { gerarHash, conferir } = require("./senha"), { POR_ID, BANCO_VERSAO, questao } = require("./questoes"), { mensagemRecuperar } = require("./email");

const RAIZ = path.join(__dirname, "..");
const PARADA_MAX = "-2 hours", VIDA_MAX = "-7 days";     // sessão sem uso / idade máxima da sessão
const EQUIPE = ["geral", "professor", "monitor"], EDITORES = ["geral", "professor"];
const LIMITE_GRATIS = 10;                                // questões por dia no plano grátis
const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone:"America/Sao_Paulo" });   // 2026-12-31, em Brasília
const agora = (ajuste = "+0 seconds") => `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '${ajuste}')`;   // mesmo formato das datas gravadas
const PAGO = `(u.plano = 'pago' AND (u.plano_ate IS NULL OR u.plano_ate > ${agora()}))`;
const LETRAS = ["A", "B", "C", "D", "E"];
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const RE_EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

class Erro extends Error { constructor(status, msg, extra){ super(msg); this.status = status; this.extra = extra; } }
const exigir = (ok, msg, status = 400) => { if(!ok) throw new Erro(status, msg); };
const texto = (v, max, nome) => { const t = typeof v === "string" ? v.trim() : ""; exigir(t && t.length <= max && !t.includes("\0"), `${nome}: preencha com até ${max} caracteres.`); return t; };
const senhaValida = s => { exigir(typeof s === "string" && s.length >= 8 && s.length <= 200, "A senha deve ter de 8 a 200 caracteres."); return s; };
const inteiro = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const sha = t => crypto.createHash("sha256").update(t).digest("hex");
const emailValido = v => { const e = texto(v, 200, "E-mail").toLowerCase(); exigir(RE_EMAIL.test(e), "E-mail inválido."); return e; };
/* A equipe entra com e-mail ou com um nome curto. Só quem usa e-mail recupera a senha sozinho. */
const usuarioValido = v => { if(typeof v === "string" && v.includes("@")) return emailValido(v); const u = texto(v, 40, "Usuário").toLowerCase(); exigir(/^[\p{L}\p{N}._-]+$/u.test(u), "Usuário: use letras, números, ponto, hífen ou sublinhado, sem espaços."); return u; };

/* Limite de tentativas, na memória: suficiente enquanto houver uma cópia só do servidor. */
function limitador(minutos){
  const m = new Map();
  setInterval(() => { const t = Date.now(); for(const [k, v] of m) if(v.fim < t) m.delete(k); }, 60000).unref();
  return {
    cheio:(k, max) => { const v = m.get(k); return !!v && v.fim > Date.now() && v.n >= max; },
    soma:k => { const v = m.get(k); if(v && v.fim > Date.now()) v.n++; else m.set(k, { n:1, fim:Date.now() + minutos * 60000 }); },
    zera:k => m.delete(k)
  };
}

/* Simulado em andamento ou enviado: só questões que existem, sem repetição, e só respostas de A a E. */
function simulado(s){
  exigir(s && RE_UUID.test(s.id), "Simulado inválido.");
  exigir(Array.isArray(s.ids) && s.ids.length >= 1 && s.ids.length <= POR_ID.size && new Set(s.ids).size === s.ids.length && s.ids.every(n => POR_ID.has(n)), "Questões inválidas.");
  const resp = {};
  for(const n of s.ids){ const r = (s.resp || {})[n]; if(LETRAS.includes(r)) resp[n] = r; }
  return { id:s.id, tamanho:inteiro(s.tamanho, 1, 500) ? s.tamanho : s.ids.length, ids:s.ids, resp,
    idx:inteiro(s.idx, 0, s.ids.length - 1) ? s.idx : 0, seg:inteiro(s.seg, 0, 864000) ? s.seg : 0 };
}

/* Ajustes da equipe. Os textos vão parar em atributos HTML do site, então aspas, < > e \ não são aceitos crus. */
const limpo = (v, max, nome) => texto(v, max, nome).replace(/[<>\\`]/g, "").replace(/"/g, "”").replace(/'/g, "’");
function conteudoValido(d){
  exigir(d && Array.isArray(d.questoes) && Array.isArray(d.blocos) && Array.isArray(d.removidos), "Conteúdo inválido.");
  exigir(d.questoes.length <= POR_ID.size && d.blocos.length <= 100 && d.removidos.length <= 5000, "Conteúdo grande demais.");
  const url = u => { exigir(typeof u === "string" && u.length <= 200 && /^https:\/\/(www\.|m\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)\/[\w\-./?=&%]+$/.test(u), "Use um link do YouTube que comece com https://."); return u; };
  const blocos = d.blocos.map(b => {
    exigir(b && /^[a-z0-9-]{1,80}$/.test(b.id) && Array.isArray(b.videos) && b.videos.length <= 500, "Bloco inválido.");
    return { id:b.id, nome:limpo(b.nome, 100, "Nome do bloco"), icone:limpo(b.icone || "📘", 16, "Ícone"), videos:b.videos.map(v => ({
      titulo:limpo(v.titulo, 200, "Título"), url:url(v.url), ok:v.ok !== false,
      ...(/^\d{4}-\d{2}-\d{2}$/.test(v.verificado) ? { verificado:v.verificado } : {}), ...(v.fonte ? { fonte:limpo(v.fonte, 100, "Fonte") } : {}) })) };
  });
  const questoes = d.questoes.map(q => {
    exigir(q && POR_ID.has(q.n), "Questão inválida.");
    const r = { n:q.n };
    if(q.gab != null){ exigir(LETRAS.includes(q.gab), "Gabarito inválido."); r.gab = q.gab; }
    if(q.assunto != null){ exigir(/^[a-z0-9-]{1,80}$/.test(q.assunto), "Assunto inválido."); r.assunto = q.assunto; }
    if(q.dif != null){ exigir(["f", "m", "d"].includes(q.dif), "Dificuldade inválida."); r.dif = q.dif; }
    return r;
  });
  return { versao:BANCO_VERSAO, questoes, blocos, removidos:d.removidos.map(url) };
}

async function criarPrimeiroAdmin({ consulta }, usuario, senha){
  if((await consulta("SELECT 1 FROM usuarios WHERE papel = 'geral' LIMIT 1")).length) return;
  if(!usuario || !senha) return console.warn("Ainda não há administrador: defina ADMIN_USUARIO e ADMIN_SENHA e reinicie.");
  await consulta("INSERT INTO usuarios (id, papel, nome, login, senha_hash) VALUES ($1, 'geral', $2, $3, $4)",
    [crypto.randomUUID(), usuario.trim(), usuarioValido(usuario), await gerarHash(senhaValida(senha))]);
  console.log("Administrador criado. A variável ADMIN_SENHA já pode ser apagada.");
}

const paraResultado = r => ({ id:r.id, userId:r.usuario_id, data:r.data, total:r.total, ac:r.ac, er:r.total - r.ac, branco:r.branco, seg:r.seg, itens:r.itens });

function criarApp(banco, { producao = false, enviarEmail = null, site = "" } = {}){
  const { consulta, transacao } = banco, app = express(), api = express.Router();
  const COOKIE = producao ? "__Host-ifenem" : "ifenem", OPC_COOKIE = { httpOnly:true, sameSite:"lax", secure:producao, path:"/" };
  const falhas = limitador(15), cadastros = limitador(60), envios = limitador(60), pedidos = limitador(60);
  app.disable("x-powered-by");
  if(producao) app.set("trust proxy", 1);
  /* Na Render, o pedido passa pela Cloudflare e por endereços internos que mudam a cada vez, e "req.ip" muda junto.
     O endereço de quem acessa vem neste cabeçalho, que a Cloudflare sempre regrava. */
  const ipDe = req => producao && req.get("CF-Connecting-IP") || req.ip;

  app.use((req, res, next) => {
    res.set({ "X-Content-Type-Options":"nosniff", "Referrer-Policy":"strict-origin-when-cross-origin", "X-Frame-Options":"SAMEORIGIN",
      "Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://i.ytimg.com https://www.ifpb.edu.br; frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'" });
    if(producao) res.set("Strict-Transport-Security", "max-age=31536000");
    next();
  });

  /* ---------- Sessão ---------- */
  const lerCookie = req => { for(const p of (req.headers.cookie || "").split(";")){ const i = p.indexOf("="); if(p.slice(0, i).trim() === COOKIE) return p.slice(i + 1).trim(); } return null; };
  async function abrirSessao(req, res, u){
    const velho = lerCookie(req), token = crypto.randomBytes(32).toString("base64url");
    if(velho) await consulta("DELETE FROM sessoes WHERE token_hash = $1", [sha(velho)]);
    await consulta("INSERT INTO sessoes (token_hash, usuario_id) VALUES ($1, $2)", [sha(token), u.id]);
    res.cookie(COOKIE, token, OPC_COOKIE);   // sem prazo: some ao fechar o navegador
  }
  const VALIDA = `s.vista > ${agora(PARADA_MAX)} AND s.criada > ${agora(VIDA_MAX)}`;
  setInterval(() => consulta(`DELETE FROM sessoes AS s WHERE NOT (${VALIDA})`).then(() => consulta(`DELETE FROM recuperacoes WHERE criada < ${agora("-1 hour")}`))
    .catch(e => console.error("Limpeza de sessões:", e.message)), 3600000).unref();

  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    // Pedido de outro site: barrado pelo navegador (Sec-Fetch-Site) e pela exigência de JSON, que um formulário comum não envia
    if(req.method !== "GET"){
      exigir(["same-origin", undefined].includes(req.headers["sec-fetch-site"]), "Origem não permitida.", 403);
      exigir(req.is("application/json"), "Envie JSON.", 415);
    }
    next();
  });
  api.put("/conteudo", express.json({ limit:"1mb" }));
  api.use(express.json({ limit:"100kb" }));
  api.use(async (req, res, next) => {
    const token = lerCookie(req);
    if(token){
      const [u] = await consulta(`SELECT u.id, u.papel, u.nome, u.login, u.criado, s.vista < ${agora("-1 minute")} AS renovar
        FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id WHERE s.token_hash = $1 AND ${VALIDA}`, [sha(token)]);
      if(u && u.renovar) await consulta(`UPDATE sessoes SET vista = ${agora()} WHERE token_hash = $1`, [sha(token)]);
      req.eu = u;
    }
    next();
  });
  /* X-Usuario é a conta que a página mostra. Se outra aba entrou com outra conta, o pedido não pode valer para ela. */
  const so = (...papeis) => (req, res, next) => {
    exigir(req.eu && req.get("X-Usuario") === req.eu.id, "Sua sessão terminou. Entre de novo.", 401);
    exigir(papeis.includes(req.eu.papel), "Seu perfil de acesso não permite esta ação.", 403);
    next();
  };

  /* ---------- Planos ---------- */
  async function planoDe(q, id){
    const [p] = await q(`SELECT ${PAGO} AS pago, u.plano_ate AS ate, (SELECT coalesce(sum(questoes), 0) FROM uso WHERE usuario_id = u.id AND dia = $2) AS usadas
      FROM usuarios u WHERE u.id = $1`, [id, hoje()]);
    return p.pago ? { tipo:"pago", ate:p.ate } : { tipo:"gratis", limite:LIMITE_GRATIS, usadas:p.usadas };
  }
  /* Conta as questões de um simulado, uma vez só. Chamar dentro de uma transação, para dois pedidos juntos não passarem do limite. */
  async function contaUso(q, id, s){
    const [ja] = await q("SELECT usuario_id, ids FROM uso WHERE simulado_id = $1", [s.id]);
    if(ja) return exigir(ja.usuario_id === id && JSON.stringify(ja.ids) === JSON.stringify(s.ids), "Simulado inválido.", 409);
    const p = await planoDe(q, id);
    if(p.tipo === "gratis" && p.usadas + s.ids.length > LIMITE_GRATIS)
      throw new Erro(402, `O plano grátis inclui ${LIMITE_GRATIS} questões por dia. Volte amanhã ou conheça o plano pago.`);
    await q("INSERT INTO uso (simulado_id, usuario_id, dia, questoes, ids) VALUES ($1, $2, $3, $4, $5)", [s.id, id, hoje(), s.ids.length, JSON.stringify(s.ids)]);
  }
  const POR_ASSUNTO = `SELECT r.usuario_id, i.value->>'assunto' AS assunto, count(*) AS total, sum(i.value->>'ok') AS ac
        FROM resultados r JOIN json_each(r.itens) i`;
  /* No plano grátis vão só os totais por assunto. As respostas e os tempos, base da análise completa, ficam no servidor. */
  const topicosDe = async id => Object.fromEntries((await consulta(`${POR_ASSUNTO} WHERE r.usuario_id = $1 GROUP BY 1, 2`, [id])).map(x => [x.assunto, { total:x.total, ac:x.ac, er:x.total - x.ac }]));
  const resumido = ({ itens, seg, ...r }) => r;

  /* ---------- Dados da tela ---------- */
  async function dados(u){
    const [cont] = await consulta("SELECT versao, dados FROM conteudo"), conteudo = { versao:cont.versao, dados:cont.dados };
    if(!u){   // visitante: só a lista de vídeo-aulas, sem os ajustes das questões
      const { blocos, removidos } = cont.dados || {};
      return { sessao:null, conteudo:{ versao:cont.versao, dados:{ ...(blocos && { blocos }), ...(removidos && { removidos }) } } };
    }
    if(u.papel === "aluno"){
      const plano = await planoDe(consulta, u.id), gratis = plano.tipo === "gratis";
      const [rs, avisos, [and], [foto], topicos] = await Promise.all([
        consulta("SELECT * FROM resultados WHERE usuario_id = $1 ORDER BY data", [u.id]),
        consulta("SELECT id, data, lida, titulo, texto, link FROM (SELECT * FROM avisos WHERE usuario_id = $1 ORDER BY id DESC LIMIT 100) a ORDER BY id", [u.id]),
        consulta("SELECT versao, dados FROM andamentos WHERE usuario_id = $1", [u.id]),
        consulta("SELECT foto FROM usuarios WHERE id = $1", [u.id]), gratis ? topicosDe(u.id) : null]);
      return { sessao:{ role:"aluno", id:u.id, nome:u.nome, email:u.login, criado:u.criado }, conteudo, plano, topicos, resultados:rs.map(paraResultado).map(r => gratis ? resumido(r) : r),
        avisos:avisos.map(a => ({ ...a, userId:u.id })), andamento:and || null, foto:foto.foto || "" };
    }
    const [us, porAssunto, [geral], sugestoes, equipe] = await Promise.all([
      consulta(`SELECT u.id, u.nome, u.login AS email, u.criado, ${PAGO} AS pago, u.plano_ate AS "planoAte", count(r.id) AS simulados FROM usuarios u LEFT JOIN resultados r ON r.usuario_id = u.id
        WHERE u.papel = 'aluno' GROUP BY u.id ORDER BY u.criado`),
      consulta(`${POR_ASSUNTO} GROUP BY 1, 2`),
      consulta("SELECT count(*) AS simulados, coalesce(round(avg(ac * 100.0 / total)), 0) AS media FROM resultados"),
      consulta("SELECT s.id, s.data, s.lida, s.tipo, s.texto, u.nome FROM sugestoes s JOIN usuarios u ON u.id = s.usuario_id ORDER BY s.id"),
      u.papel === "geral" ? consulta("SELECT id, nome, login AS usuario, papel AS tipo FROM usuarios WHERE papel <> 'aluno' ORDER BY criado") : []]);
    const stats = {};
    us.forEach(x => stats[x.id] = { simulados:x.simulados, resp:0, ac:0, er:0, topicos:{} });
    porAssunto.forEach(x => { const s = stats[x.usuario_id], er = x.total - x.ac; if(!s) return;
      s.resp += x.total; s.ac += x.ac; s.er += er; s.topicos[x.assunto] = { total:x.total, ac:x.ac, er }; });
    return { sessao:{ role:"admin", id:u.id, nome:u.nome, tipo:u.papel }, conteudo, usuarios:us, stats, geral, sugestoes, admins:equipe };
  }
  api.get("/saude", async (req, res) => { await consulta("SELECT 1"); res.json({ ok:true }); });
  api.get("/eu", async (req, res) => res.json(await dados(req.eu)));

  /* ---------- Contas ---------- */
  const criarConta = async (papel, nome, login, senha) => {
    const [u] = await consulta("INSERT INTO usuarios (id, papel, nome, login, senha_hash) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (login) DO NOTHING RETURNING id, papel, nome, login, criado",
      [crypto.randomUUID(), papel, texto(nome, 120, "Nome"), login, await gerarHash(senhaValida(senha))]);
    exigir(u, papel === "aluno" ? "Já existe uma conta com este e-mail." : "Esse usuário já existe.", 409);
    return u;
  };
  api.post("/cadastro", async (req, res) => {
    exigir(!cadastros.cheio(ipDe(req), 100), "Muitos cadastros seguidos nesta rede. Tente de novo mais tarde.", 429);
    const { nome, email, senha } = req.body || {};
    texto(nome, 120, "Nome"); const login = emailValido(email); senhaValida(senha);
    cadastros.soma(ipDe(req));
    const u = await criarConta("aluno", nome, login, senha);
    await abrirSessao(req, res, u); res.status(201).json(await dados(u));
  });
  api.post("/entrar", async (req, res) => {
    const { login, senha, equipe } = req.body || {};
    exigir(typeof login === "string" && login.length <= 200 && typeof senha === "string" && senha.length <= 200, "Preencha usuário e senha.");
    const l = login.trim().toLowerCase(), chaves = [[`${l}|${ipDe(req)}`, 10], [`l|${l}`, 50], [`ip|${ipDe(req)}`, 300]];
    exigir(!chaves.some(([k, max]) => falhas.cheio(k, max)), "Muitas tentativas. Aguarde 15 minutos e tente de novo.", 429);
    const [u] = await consulta("SELECT id, papel, nome, login, criado, senha_hash FROM usuarios WHERE login = $1 AND (papel <> 'aluno') = $2", [l, !!equipe]);
    if(!await conferir(senha, u && u.senha_hash)){
      chaves.forEach(([k]) => falhas.soma(k));
      throw new Erro(401, equipe ? "Usuário ou senha de administrador inválidos." : "E-mail ou senha inválidos.");
    }
    falhas.zera(chaves[0][0]); falhas.zera(chaves[1][0]);
    await abrirSessao(req, res, u); res.json(await dados(u));
  });
  api.post("/sair", async (req, res) => {
    if(req.eu && req.get("X-Usuario") !== req.eu.id) return res.json({});   // outra aba já entrou com outra conta: não derruba essa sessão
    const t = lerCookie(req); if(t) await consulta("DELETE FROM sessoes WHERE token_hash = $1", [sha(t)]);
    res.clearCookie(COOKIE, OPC_COOKIE); res.json({});
  });
  /* ---------- Senha ---------- */
  /* Toda troca derruba as sessões abertas (menos a de quem está trocando) e anula os links de recuperação. */
  async function gravarSenha(q, id, hash, manter = ""){
    await q("UPDATE usuarios SET senha_hash = $1 WHERE id = $2", [hash, id]);
    await q("DELETE FROM sessoes WHERE usuario_id = $1 AND token_hash <> $2", [id, manter]);
    await q("DELETE FROM recuperacoes WHERE usuario_id = $1", [id]);
  }
  /* A resposta é a mesma com ou sem conta, e não espera o envio: ninguém descobre por aqui quem tem cadastro. */
  api.post("/senha/esqueci", async (req, res) => {
    exigir(enviarEmail && site, "A recuperação por e-mail ainda não está ligada. Fale com a equipe.", 503);
    const login = emailValido((req.body || {}).email), chaves = [[`e|${login}`, 3], [`ip|${ipDe(req)}`, 100]];
    exigir(!chaves.some(([k, max]) => pedidos.cheio(k, max)), "Muitos pedidos seguidos. Tente de novo mais tarde.", 429);
    chaves.forEach(([k]) => pedidos.soma(k));
    res.json({});
    try {
      const [u] = await consulta("SELECT id, nome FROM usuarios WHERE login = $1", [login]); if(!u) return;
      const token = crypto.randomBytes(32).toString("base64url");
      await consulta("INSERT INTO recuperacoes (token_hash, usuario_id) VALUES ($1, $2)", [sha(token), u.id]);
      await enviarEmail({ para:login, ...mensagemRecuperar(u.nome, `${site}/#/nova-senha/${token}`) });
    } catch(e){ console.error("Recuperação de senha:", e.message); }
  });
  api.post("/senha/nova", async (req, res) => {
    const { token, senha } = req.body || {}, chave = `ip|${ipDe(req)}`;
    exigir(!falhas.cheio(chave, 300), "Muitas tentativas. Aguarde 15 minutos e tente de novo.", 429);
    senhaValida(senha);
    const VALE = `token_hash = $1 AND criada > ${agora("-1 hour")}`, t = typeof token === "string" ? sha(token) : "";
    const invalido = () => { falhas.soma(chave); throw new Erro(400, "Este link venceu ou já foi usado. Peça outro."); };
    if(!(await consulta(`SELECT 1 FROM recuperacoes WHERE ${VALE}`, [t])).length) invalido();   // antes do hash, que é caro
    const hash = await gerarHash(senha);
    const login = await transacao(async q => {
      const [r] = await q(`DELETE FROM recuperacoes WHERE ${VALE} RETURNING usuario_id`, [t]); if(!r) return null;
      await gravarSenha(q, r.usuario_id, hash);
      return (await q("SELECT login FROM usuarios WHERE id = $1", [r.usuario_id]))[0].login;
    });
    if(!login) invalido();
    falhas.zera(`${login}|${ipDe(req)}`); falhas.zera(`l|${login}`);
    res.json({});
  });
  api.put("/minha-senha", so("aluno", ...EQUIPE), async (req, res) => {
    const { atual, senha } = req.body || {}, chave = `troca|${req.eu.id}`;
    exigir(!falhas.cheio(chave, 10), "Muitas tentativas. Aguarde 15 minutos e tente de novo.", 429);
    exigir(typeof atual === "string" && atual.length <= 200, "Informe a senha atual."); senhaValida(senha);
    const [u] = await consulta("SELECT senha_hash FROM usuarios WHERE id = $1", [req.eu.id]);
    if(!await conferir(atual, u && u.senha_hash)){ falhas.soma(chave); throw new Erro(400, "A senha atual está errada."); }
    const hash = await gerarHash(senha);
    await transacao(q => gravarSenha(q, req.eu.id, hash, sha(lerCookie(req))));
    falhas.zera(chave); res.json({});
  });

  api.post("/usuarios", so(...EDITORES), async (req, res) => {
    const { tipo, nome, login, senha } = req.body || {};
    exigir(tipo === "aluno" || EQUIPE.includes(tipo), "Tipo de usuário inválido.");
    exigir(tipo === "aluno" || req.eu.papel === "geral", "Só o administrador geral cria administradores.", 403);
    await criarConta(tipo, nome, tipo === "aluno" ? emailValido(login) : usuarioValido(login), senha);
    res.status(201).json({});
  });
  const alvo = async (req, q = consulta) => { exigir(RE_UUID.test(req.params.id), "Usuário inválido."); const [u] = await q("SELECT id, papel FROM usuarios WHERE id = $1", [req.params.id]); exigir(u, "Usuário não encontrado.", 404); return u; };
  api.put("/usuarios/:id/senha", so(...EDITORES), async (req, res) => {
    const u = await alvo(req);
    exigir(u.papel === "aluno" || req.eu.papel === "geral", "Só o administrador geral troca a senha da equipe.", 403);
    exigir(u.id !== req.eu.id, "Para a sua própria conta, use Trocar senha.", 403);   // que pede a senha atual
    const h = await gerarHash(senhaValida((req.body || {}).senha));
    await transacao(q => gravarSenha(q, u.id, h));
    res.json({});
  });
  /* Liberação manual. O pagamento, quando existir, muda as mesmas colunas, só com a confirmação do provedor. */
  api.put("/usuarios/:id/plano", so("geral"), async (req, res) => {
    const u = await alvo(req), { plano, dias = null } = req.body || {};
    exigir(u.papel === "aluno", "Só estudantes têm plano.");
    exigir(["gratis", "pago"].includes(plano) && (dias === null || inteiro(dias, 1, 3660)), "Plano inválido.");
    await consulta("UPDATE usuarios SET plano = $1, plano_ate = $2 WHERE id = $3",
      [plano, plano === "pago" && dias ? new Date(Date.now() + dias * 864e5).toISOString() : null, u.id]);
    res.json({});
  });
  api.delete("/usuarios/:id", so(...EDITORES), async (req, res) => {
    const u = await alvo(req);
    exigir(u.papel === "aluno" || req.eu.papel === "geral", "Só o administrador geral remove administradores.", 403);
    exigir(u.id !== req.eu.id, "Você não pode remover a própria conta.", 403);   // assim sempre sobra um administrador geral
    await transacao(async q => {   // apaga tabela por tabela, sem depender das chaves estrangeiras estarem ligadas no banco
      for(const t of ["sessoes", "recuperacoes", "resultados", "andamentos", "avisos", "sugestoes", "uso"]) await q(`DELETE FROM ${t} WHERE usuario_id = $1`, [u.id]);
      await q("DELETE FROM usuarios WHERE id = $1", [u.id]);
    });
    res.json({});
  });

  /* ---------- Simulados ---------- */
  api.put("/andamento", so("aluno"), async (req, res) => {
    const s = simulado((req.body || {}).sim), { base, forca } = req.body, eu = req.eu.id;
    const r = await transacao(async q => {
      const [atual] = await q("SELECT versao, dados FROM andamentos WHERE usuario_id = $1", [eu]);
      if((await q("SELECT 1 FROM resultados WHERE id = $1", [s.id])).length) return { conflito:atual || null };   // já foi enviado
      // "base" é a versão que este aparelho conhece: se mudou, ele junta as respostas e tenta de novo
      if(!forca && (atual ? atual.versao : null) !== (base ?? null)) return { conflito:atual || null };
      await contaUso(q, eu, s);
      const [n] = await q(`INSERT INTO andamentos (usuario_id, dados) VALUES ($1, $2)
        ON CONFLICT (usuario_id) DO UPDATE SET dados = excluded.dados, versao = andamentos.versao + 1 RETURNING versao`, [eu, JSON.stringify(s)]);
      return { versao:n.versao };
    });
    if("conflito" in r) return res.status(409).json({ erro:"O simulado mudou em outro aparelho.", atual:r.conflito });
    res.json(r);
  });
  api.delete("/andamento/:id", so("aluno"), async (req, res) => {
    await consulta("DELETE FROM andamentos WHERE usuario_id = $1 AND dados->>'id' = $2", [req.eu.id, req.params.id]); res.json({});
  });
  api.post("/resultados", so("aluno"), async (req, res) => {
    const s = simulado((req.body || {}).sim), eu = req.eu.id;
    const avisos = (Array.isArray(req.body.avisos) ? req.body.avisos : []).slice(0, 2).map(a => {
      exigir(a && /^#\/[\w\-/]{1,80}$/.test(a.link), "Aviso inválido."); return [texto(a.titulo, 120, "Aviso"), texto(a.texto, 500, "Aviso"), a.link]; });
    const [{ dados:cont }] = await consulta("SELECT dados FROM conteudo");
    const itens = s.ids.map(n => { const q = questao(n, cont), m = s.resp[n] || null; return { n, ano:q.ano, assunto:q.assunto, marcada:m, gab:q.gab, ok:m === q.gab }; });
    const r = await transacao(async q => {
      const [ja] = await q("SELECT * FROM resultados WHERE id = $1", [s.id]);
      if(ja) return ja.usuario_id === eu ? ja : null;   // reenvio do mesmo simulado
      await contaUso(q, eu, s);
      const [novo] = await q(`INSERT INTO resultados (id, usuario_id, total, ac, branco, seg, itens) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [s.id, eu, itens.length, itens.filter(i => i.ok).length, itens.filter(i => !i.marcada).length, s.seg, JSON.stringify(itens)]);
      for(const a of avisos) await q("INSERT INTO avisos (usuario_id, titulo, texto, link) VALUES ($1, $2, $3, $4)", [eu, ...a]);
      await q("DELETE FROM andamentos WHERE usuario_id = $1 AND dados->>'id' = $2", [eu, s.id]);
      return novo;
    });
    exigir(r, "Simulado inválido.", 409);
    const plano = await planoDe(consulta, eu);
    res.status(201).json({ resultado:paraResultado(r), plano, topicos:plano.tipo === "gratis" ? await topicosDe(eu) : null });
  });
  /* A correção de cada simulado continua aberta nos dois planos. */
  api.get("/resultados/:id", so("aluno"), async (req, res) => {
    exigir(RE_UUID.test(req.params.id), "Resultado inválido.");
    const [r] = await consulta("SELECT * FROM resultados WHERE id = $1 AND usuario_id = $2", [req.params.id, req.eu.id]);
    exigir(r, "Resultado não encontrado.", 404); res.json({ resultado:paraResultado(r) });
  });

  /* ---------- Perfil, avisos e sugestões ---------- */
  api.post("/avisos/lidos", so("aluno"), async (req, res) => { await consulta("UPDATE avisos SET lida = true WHERE usuario_id = $1 AND NOT lida", [req.eu.id]); res.json({}); });
  api.put("/foto", so("aluno"), async (req, res) => {
    const f = (req.body || {}).foto;
    exigir(typeof f === "string" && f.length <= 80000 && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(f), "Imagem inválida.");
    await consulta("UPDATE usuarios SET foto = $1 WHERE id = $2", [f, req.eu.id]); res.json({});
  });
  api.post("/sugestoes", so("aluno"), async (req, res) => {
    const { tipo, texto:t } = req.body || {};
    exigir(!envios.cheio(req.eu.id, 10), "Você já enviou várias sugestões. Tente de novo mais tarde.", 429);
    await consulta("INSERT INTO sugestoes (usuario_id, tipo, texto) VALUES ($1, $2, $3)", [req.eu.id, texto(tipo, 60, "Tipo"), texto(t, 600, "Sugestão")]);
    envios.soma(req.eu.id); res.status(201).json({});
  });
  const idSug = req => { exigir(/^\d{1,9}$/.test(req.params.id), "Sugestão inválida."); return Number(req.params.id); };
  api.put("/sugestoes/:id", so(...EDITORES), async (req, res) => { await consulta("UPDATE sugestoes SET lida = $1 WHERE id = $2", [!!(req.body || {}).lida, idSug(req)]); res.json({}); });
  api.delete("/sugestoes/:id", so(...EDITORES), async (req, res) => { await consulta("DELETE FROM sugestoes WHERE id = $1", [idSug(req)]); res.json({}); });

  /* ---------- Questões e vídeo-aulas ---------- */
  api.put("/conteudo", so(...EDITORES), async (req, res) => {
    const { base, dados:d } = req.body || {}, novo = conteudoValido(d);
    const [r] = await consulta("UPDATE conteudo SET dados = $1, versao = versao + 1 WHERE versao = $2 RETURNING versao, dados", [JSON.stringify(novo), inteiro(base, 0, 2e9) ? base : -1]);
    exigir(r, "Outra pessoa da equipe alterou o conteúdo. Os dados foram atualizados: repita a sua alteração.", 409);
    res.json(r);
  });
  api.get("/exportar", so("geral"), async (req, res) => {
    const [usuarios, resultados, avisos, sugestoes, [conteudo]] = await Promise.all([
      consulta("SELECT id, papel, nome, login, criado, plano, plano_ate FROM usuarios ORDER BY criado"), consulta("SELECT * FROM resultados ORDER BY data"),
      consulta("SELECT * FROM avisos ORDER BY id"), consulta("SELECT * FROM sugestoes ORDER BY id"), consulta("SELECT versao, dados FROM conteudo")]);
    const txt = JSON.stringify({ gerado:new Date(), usuarios, resultados, avisos, sugestoes, conteudo }, null, 2);
    res.type("json").send(txt);
  });

  api.use((req, res) => res.status(404).json({ erro:"Endereço não encontrado." }));
  api.use((e, req, res, next) => {
    if(res.headersSent) return next(e);
    const status = e instanceof Erro || e.status >= 400 && e.status < 500 ? e.status : 500;
    if(status === 500) console.error(req.method, req.path, e);
    res.status(status).json({ erro:e instanceof Erro ? e.message : status === 500 ? "Erro no servidor. Tente de novo em instantes." : "Pedido inválido.", ...e.extra });
  });
  app.use("/api", api);

  /* ---------- Site: só estas pastas são públicas. O resto do projeto (servidor, revisão, .git) não é servido. ---------- */
  for(const p of ["css", "js", "img", "pdf"]) app.use("/" + p, express.static(path.join(RAIZ, p), { index:false, redirect:false, maxAge:p === "img" ? "7d" : 0 }));
  app.get("/", (req, res) => res.set("Cache-Control", "no-cache").sendFile("index.html", { root:RAIZ }));
  app.use((req, res) => res.status(404).type("text").send("Página não encontrada."));
  return app;
}
module.exports = { criarApp, criarPrimeiroAdmin };
