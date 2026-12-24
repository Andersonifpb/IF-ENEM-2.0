/* npm test · usa um banco em arquivo temporário. Para testar na Turso, defina TESTE_TURSO_URL e TESTE_TURSO_TOKEN
   com um banco VAZIO, só de testes. */
const { test, before, after } = require("node:test"), assert = require("node:assert/strict"), { randomUUID } = require("node:crypto");
const { abrirBanco } = require("../servidor/db"), { criarApp, criarPrimeiroAdmin } = require("../servidor/app"), { POR_ID } = require("../servidor/questoes");

let banco, srv, base;
const emails = [];
const SENHA = randomUUID();   // senha só deste teste
const idsQ = [...POR_ID.keys()];

/* Um navegador de mentira: guarda o cookie e a conta mostrada na página. */
function navegador(){
  const n = { cookie:"", id:"" };
  n.pede = async (metodo, rota, corpo, cab = {}) => {
    const r = await fetch(base + rota, { method:metodo, redirect:"manual",
      headers:{ "Content-Type":"application/json", "X-Usuario":n.id, Cookie:n.cookie, ...cab }, body:metodo === "GET" ? undefined : JSON.stringify(corpo || {}) });
    const c = r.headers.get("set-cookie"); if(c) n.cookie = c.split(";")[0];
    n.ultimo = r;
    const j = await r.json().catch(() => null);
    if(j && j.sessao) n.id = j.sessao.id;
    return { s:r.status, j };
  };
  return n;
}
const aluno = async email => { const n = navegador(), r = await n.pede("POST", "/api/cadastro", { nome:"Aluno Teste", email, senha:SENHA }); assert.equal(r.s, 201); return n; };
const equipe = async login => { const n = navegador(), r = await n.pede("POST", "/api/entrar", { login, senha:SENHA, equipe:true }); assert.equal(r.s, 200); return n; };
const sim = (n = 3, resp = {}) => ({ id:randomUUID(), tamanho:15, ids:idsQ.slice(0, n), resp, idx:0, seg:60 });
let geral, professor, monitor;

before(async () => {
  banco = await abrirBanco({ url:process.env.TESTE_TURSO_URL, chave:process.env.TESTE_TURSO_TOKEN });
  await criarPrimeiroAdmin(banco, "Chefe", SENHA);
  srv = criarApp(banco, { site:"https://site.test", enviarEmail:async m => { emails.push(m); } }).listen(0); await new Promise(r => srv.once("listening", r));
  base = `http://127.0.0.1:${srv.address().port}`;
  geral = await equipe("CHEFE");
  for(const t of ["professor", "monitor"]) assert.equal((await geral.pede("POST", "/api/usuarios", { tipo:t, nome:t, login:t, senha:SENHA })).s, 201);
  professor = await equipe("professor"); monitor = await equipe("monitor");
});
after(async () => { srv.closeAllConnections(); srv.close(); await banco.fechar(); });

test("cadastro: guarda hash, recusa repetido e dados ruins", async () => {
  const a = await aluno("Ana@Exemplo.test");
  assert.match(a.ultimo.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(a.ultimo.headers.get("set-cookie"), /SameSite=Lax/i);
  const [u] = await banco.consulta("SELECT * FROM usuarios WHERE login = 'ana@exemplo.test'");
  assert.match(u.senha_hash, /^scrypt:/); assert.ok(!u.senha_hash.includes(SENHA));
  const n = navegador(), c = x => n.pede("POST", "/api/cadastro", { nome:"X", email:"novo@exemplo.test", senha:SENHA, ...x });
  assert.equal((await c({ email:"ANA@exemplo.test" })).s, 409);
  assert.equal((await c({ senha:"curta" })).s, 400);
  assert.equal((await c({ email:"sem-arroba" })).s, 400);
  assert.equal((await c({ nome:"  " })).s, 400);
  assert.equal((await c({ papel:"geral", tipo:"geral" })).j.sessao.role, "aluno");
});

test("entrar e sair: a sessão antiga deixa de valer", async () => {
  await aluno("bia@exemplo.test");
  const n = navegador();
  assert.equal((await n.pede("POST", "/api/entrar", { login:"bia@exemplo.test", senha:"errada-123" })).s, 401);
  assert.equal((await n.pede("POST", "/api/entrar", { login:"bia@exemplo.test", senha:SENHA, equipe:true })).s, 401);
  assert.equal((await n.pede("POST", "/api/entrar", { login:"BIA@exemplo.test", senha:SENHA })).s, 200);
  const velho = n.cookie;
  assert.equal((await n.pede("GET", "/api/eu")).j.sessao.nome, "Aluno Teste");
  await n.pede("POST", "/api/sair"); n.cookie = velho;
  assert.equal((await n.pede("GET", "/api/eu")).j.sessao, null);
});

test("sessão parada por mais de 2 horas expira", async () => {
  const a = await aluno("parada@exemplo.test");
  await banco.consulta("UPDATE sessoes SET vista = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-121 minutes') WHERE usuario_id = $1", [a.id]);
  assert.equal((await a.pede("PUT", "/api/andamento", { sim:sim() })).s, 401);
});

test("muitas senhas erradas bloqueiam por um tempo", async () => {
  await aluno("alvo@exemplo.test"); const n = navegador(); let r;
  for(let i = 0; i < 11; i++) r = await n.pede("POST", "/api/entrar", { login:"alvo@exemplo.test", senha:"errada-" + i });
  assert.equal(r.s, 429);
});

test("pedidos de outro site ou de outra conta são recusados", async () => {
  const a = await aluno("caio@exemplo.test"), b = await aluno("davi@exemplo.test");
  assert.equal((await a.pede("PUT", "/api/andamento", { sim:sim() }, { "Sec-Fetch-Site":"cross-site" })).s, 403);
  assert.equal((await a.pede("PUT", "/api/andamento", { sim:sim() }, { "Content-Type":"text/plain" })).s, 415);
  assert.equal((await a.pede("PUT", "/api/andamento", { sim:sim() }, { "X-Usuario":b.id })).s, 401);
  assert.equal((await navegador().pede("PUT", "/api/andamento", { sim:sim() })).s, 401);
});

test("resultado: o servidor corrige, ignora notas inventadas e não duplica", async () => {
  const a = await aluno("eva@exemplo.test"), s = sim(3);
  s.resp = { [s.ids[0]]:POR_ID.get(s.ids[0]).gab, [s.ids[1]]:["A", "B"].find(l => l !== POR_ID.get(s.ids[1]).gab), 99999:"A" };
  const corpo = { sim:s, ac:3, itens:[], avisos:[{ titulo:"T", texto:"X", link:"#/resultado/" + s.id }] };
  const r = await a.pede("POST", "/api/resultados", corpo);
  assert.equal(r.s, 201);
  assert.deepEqual([r.j.resultado.total, r.j.resultado.ac, r.j.resultado.er, r.j.resultado.branco], [3, 1, 2, 1]);
  assert.equal((await a.pede("POST", "/api/resultados", corpo)).j.resultado.id, s.id);
  const eu = (await a.pede("GET", "/api/eu")).j;
  assert.equal(eu.resultados.length, 1); assert.equal(eu.avisos.length, 1);
  await a.pede("POST", "/api/avisos/lidos"); assert.equal((await a.pede("GET", "/api/eu")).j.avisos[0].lida, true);
  const b = await aluno("fabio@exemplo.test");
  assert.equal((await b.pede("POST", "/api/resultados", corpo)).s, 409);
  assert.equal((await b.pede("GET", "/api/eu")).j.resultados.length, 0);
  assert.equal((await a.pede("POST", "/api/resultados", { sim:{ ...sim(), ids:[136, 136] } })).s, 400);
  assert.equal((await a.pede("POST", "/api/resultados", { sim:{ ...sim(), ids:[99999] } })).s, 400);
  assert.equal((await a.pede("POST", "/api/resultados", { sim:sim(), avisos:[{ titulo:"a", texto:"b", link:"javascript:alert(1)" }] })).s, 400);
});

test("andamento: um aparelho não apaga as respostas do outro", async () => {
  const a = await aluno("gabi@exemplo.test"), s = sim(3, { [idsQ[0]]:"A" });
  const v1 = await a.pede("PUT", "/api/andamento", { sim:s, base:null }); assert.equal(v1.s, 200);
  const v2 = await a.pede("PUT", "/api/andamento", { sim:{ ...s, resp:{ [idsQ[0]]:"A", [idsQ[1]]:"B" } }, base:v1.j.versao }); assert.equal(v2.s, 200);
  const velho = await a.pede("PUT", "/api/andamento", { sim:s, base:v1.j.versao });
  assert.equal(velho.s, 409); assert.equal(velho.j.atual.dados.resp[idsQ[1]], "B");
  assert.equal((await a.pede("GET", "/api/eu")).j.andamento.dados.resp[idsQ[1]], "B");
  await a.pede("DELETE", "/api/andamento/" + randomUUID()); assert.ok((await a.pede("GET", "/api/eu")).j.andamento);
  await a.pede("POST", "/api/resultados", { sim:s }); assert.equal((await a.pede("GET", "/api/eu")).j.andamento, null);
  assert.deepEqual((await a.pede("PUT", "/api/andamento", { sim:s, forca:true })).j.atual, null);   // já enviado: não volta
});

test("permissões por perfil", async () => {
  const a = await aluno("hugo@exemplo.test"), id = a.id, conteudo = { base:0, dados:{ questoes:[], blocos:[], removidos:[] } };
  const status = async (n, m, r, c) => (await n.pede(m, r, c)).s;
  for(const n of [a, monitor]){
    assert.equal(await status(n, "POST", "/api/usuarios", { tipo:"aluno", nome:"Z", login:"z@exemplo.test", senha:SENHA }), 403);
    assert.equal(await status(n, "PUT", `/api/usuarios/${id}/senha`, { senha:SENHA }), 403);
    assert.equal(await status(n, "DELETE", `/api/usuarios/${id}`), 403);
    assert.equal(await status(n, "PUT", "/api/conteudo", conteudo), 403);
    assert.equal(await status(n, "DELETE", "/api/sugestoes/1"), 403);
  }
  for(const n of [a, monitor, professor]) assert.equal(await status(n, "GET", "/api/exportar"), 403);
  assert.equal(await status(professor, "POST", "/api/usuarios", { tipo:"geral", nome:"Z", login:"z", senha:SENHA }), 403);
  assert.equal(await status(professor, "DELETE", `/api/usuarios/${geral.id}`), 403);
  assert.equal(await status(professor, "PUT", `/api/usuarios/${geral.id}/senha`, { senha:SENHA }), 403);
  assert.equal(await status(geral, "DELETE", `/api/usuarios/${geral.id}`), 403);
  assert.equal(await status(geral, "PUT", "/api/andamento", { sim:sim() }), 403);
  assert.deepEqual((await professor.pede("GET", "/api/eu")).j.admins, []);
  const eu = JSON.stringify((await a.pede("GET", "/api/eu")).j); assert.ok(!eu.includes("scrypt") && !eu.includes("ana@exemplo.test"));
  const exp = await geral.pede("GET", "/api/exportar"); assert.equal(exp.s, 200); assert.ok(!JSON.stringify(exp.j).includes("scrypt"));
});

test("professor troca a senha do aluno e a sessão aberta cai; excluir apaga o histórico", async () => {
  const a = await aluno("iris@exemplo.test"); await a.pede("POST", "/api/resultados", { sim:sim() });
  const e = (await monitor.pede("GET", "/api/eu")).j; assert.equal(e.stats[a.id].simulados, 1); assert.equal(e.stats[a.id].resp, 3);
  assert.equal((await professor.pede("PUT", `/api/usuarios/${a.id}/senha`, { senha:SENHA + "2" })).s, 200);
  assert.equal((await a.pede("PUT", "/api/andamento", { sim:sim() })).s, 401);
  assert.equal((await a.pede("POST", "/api/entrar", { login:"iris@exemplo.test", senha:SENHA + "2" })).s, 200);
  assert.equal((await professor.pede("DELETE", `/api/usuarios/${a.id}`)).s, 200);
  assert.equal((await banco.consulta("SELECT 1 FROM resultados WHERE usuario_id = $1", [a.id])).length, 0);
});

test("conteúdo: vale na correção, limpa HTML e não aceita gravação por cima", async () => {
  const n = idsQ[0], certo = POR_ID.get(n).gab, outro = certo === "A" ? "B" : "A";
  const d = { questoes:[{ n, gab:outro }], removidos:[], blocos:[{ id:"area", nome:"Área <img src=x>", icone:"A", videos:[{ titulo:"Teste d'água \"1\"", url:"https://www.youtube.com/watch?v=wQpi2ZfrITw" }] }] };
  const v = (await professor.pede("GET", "/api/eu")).j.conteudo.versao;
  const r = await professor.pede("PUT", "/api/conteudo", { base:v, dados:d });
  assert.equal(r.s, 200); assert.ok(!/[<>"']/.test(r.j.dados.blocos[0].nome + r.j.dados.blocos[0].videos[0].titulo));
  assert.equal((await geral.pede("PUT", "/api/conteudo", { base:v, dados:d })).s, 409);
  const ruim = u => professor.pede("PUT", "/api/conteudo", { base:v + 1, dados:{ ...d, blocos:[{ ...d.blocos[0], videos:[{ titulo:"x", url:u }] }] } });
  assert.equal((await ruim("javascript:alert(1)")).s, 400); assert.equal((await ruim("https://exemplo.test/watch?v=wQpi2ZfrITw")).s, 400);
  const a = await aluno("joao@exemplo.test"), s = { ...sim(1), resp:{ [n]:outro } };
  assert.equal((await a.pede("POST", "/api/resultados", { sim:s })).j.resultado.ac, 1);
});

test("foto e sugestão", async () => {
  const a = await aluno("lia@exemplo.test"), foto = "data:image/jpeg;base64,/9j/4AAQ";
  assert.equal((await a.pede("PUT", "/api/foto", { foto })).s, 200); assert.equal((await a.pede("GET", "/api/eu")).j.foto, foto);
  assert.equal((await a.pede("PUT", "/api/foto", { foto:"data:image/svg+xml;base64,AAAA" })).s, 400);
  assert.equal((await a.pede("POST", "/api/sugestoes", { tipo:"Outro", texto:"Mais aulas" })).s, 201);
  const [s] = (await monitor.pede("GET", "/api/eu")).j.sugestoes; assert.equal(s.nome, "Aluno Teste");
  assert.equal((await professor.pede("PUT", `/api/sugestoes/${s.id}`, { lida:true })).s, 200);
  assert.equal((await professor.pede("DELETE", `/api/sugestoes/${s.id}`)).s, 200);
});

test("só as pastas do site são públicas", async () => {
  const s = async r => (await fetch(base + r)).status;
  for(const r of ["/", "/js/app.js", "/css/tema.css", "/pdf/formulario-enem.pdf", "/api/saude"]) assert.equal(await s(r), 200, r);
  for(const r of ["/package.json", "/servidor/app.js", "/.env", "/.git/config", "/revisao/classificacao-questoes.csv", "/js/..%2fpackage.json", "/js/%2e%2e/servidor/app.js", "/api/nada"]) assert.equal(await s(r), 404, r);
});

const espera = async f => { for(let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };
const pedeLink = async email => { const n = emails.length, r = await navegador().pede("POST", "/api/senha/esqueci", { email }); assert.equal(r.s, 200);
  await espera(() => emails.length > n); return (emails[n] ? emails[n].texto : "").match(/https:\/\/site\.test\/#\/nova-senha\/([\w-]{43})/)?.[1]; };

test("recuperar senha: link de uso único, com prazo, que derruba as sessões", async () => {
  const a = await aluno("rec@exemplo.test"), n = navegador(), nova = SENHA + "-nova", troca = (token, senha = nova) => n.pede("POST", "/api/senha/nova", { token, senha });
  const t1 = await pedeLink("REC@exemplo.test"), t2 = await pedeLink("rec@exemplo.test"); assert.ok(t1 && t2 && t1 !== t2);
  assert.ok(!JSON.stringify(await banco.consulta("SELECT * FROM recuperacoes")).includes(t1));
  assert.equal((await troca(t1, "curta")).s, 400);
  assert.equal((await troca("A".repeat(43))).s, 400); assert.equal((await troca(undefined)).s, 400);
  const dois = await Promise.all([troca(t1), troca(t1)]); assert.deepEqual(dois.map(r => r.s).sort(), [200, 400]);
  assert.equal((await troca(t2)).s, 400);   // o outro link também deixa de valer
  assert.equal((await a.pede("GET", "/api/eu")).j.sessao, null);
  assert.equal((await n.pede("POST", "/api/entrar", { login:"rec@exemplo.test", senha:SENHA })).s, 401);
  assert.equal((await n.pede("POST", "/api/entrar", { login:"rec@exemplo.test", senha:nova })).s, 200);
  const t3 = await pedeLink("rec@exemplo.test"); await banco.consulta("UPDATE recuperacoes SET criada = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-61 minutes')");
  assert.equal((await troca(t3)).s, 400);
  assert.equal((await n.pede("POST", "/api/senha/esqueci", { email:"rec@exemplo.test" })).s, 429);
});

test("recuperar senha: não revela quem tem conta", async () => {
  const antes = emails.length, r = await navegador().pede("POST", "/api/senha/esqueci", { email:"ninguem@exemplo.test" });
  assert.deepEqual([r.s, r.j], [200, {}]); await new Promise(r => setTimeout(r, 150)); assert.equal(emails.length, antes);
});

test("trocar a própria senha: pede a atual e mantém só esta sessão", async () => {
  const a = await aluno("troca@exemplo.test"), outro = navegador(); await outro.pede("POST", "/api/entrar", { login:"troca@exemplo.test", senha:SENHA });
  assert.equal((await a.pede("PUT", "/api/minha-senha", { atual:"errada-123", senha:SENHA + "3" })).s, 400);
  assert.equal((await navegador().pede("PUT", "/api/minha-senha", { atual:SENHA, senha:SENHA + "3" })).s, 401);
  assert.equal((await a.pede("PUT", "/api/minha-senha", { atual:SENHA, senha:SENHA + "3" })).s, 200);
  assert.ok((await a.pede("GET", "/api/eu")).j.sessao); assert.equal((await outro.pede("GET", "/api/eu")).j.sessao, null);
});

test("equipe com e-mail recupera a senha; só o geral troca a senha da equipe", async () => {
  assert.equal((await geral.pede("POST", "/api/usuarios", { tipo:"monitor", nome:"M", login:"Equipe@Exemplo.test", senha:SENHA })).s, 201);
  assert.ok(await pedeLink("equipe@exemplo.test"));
  assert.equal((await professor.pede("PUT", `/api/usuarios/${monitor.id}/senha`, { senha:SENHA })).s, 403);
  assert.equal((await geral.pede("PUT", `/api/usuarios/${monitor.id}/senha`, { senha:SENHA })).s, 200);
  assert.equal((await monitor.pede("GET", "/api/eu")).j.sessao, null);
  assert.equal((await geral.pede("PUT", `/api/usuarios/${geral.id}/senha`, { senha:SENHA })).s, 403);
});

test("sem chave de e-mail, a recuperação avisa que está desligada", async () => {
  const s2 = criarApp(banco).listen(0); await new Promise(r => s2.once("listening", r));
  const r = await fetch(`http://127.0.0.1:${s2.address().port}/api/senha/esqueci`, { method:"POST", headers:{ "Content-Type":"application/json" }, body:'{"email":"a@exemplo.test"}' });
  s2.closeAllConnections(); s2.close(); assert.equal(r.status, 503);
});

test("visitante recebe a lista de vídeo-aulas, mas não os ajustes das questões", async () => {
  const d = (await navegador().pede("GET", "/api/eu")).j, c = (await professor.pede("GET", "/api/eu")).j.conteudo;
  assert.ok(c.dados.questoes.length && c.dados.blocos.length);   // gravados no teste de conteúdo
  assert.deepEqual(Object.keys(d).sort(), ["conteudo", "sessao"]); assert.equal(d.sessao, null);
  assert.deepEqual(d.conteudo, { versao:c.versao, dados:{ blocos:c.dados.blocos, removidos:c.dados.removidos } });
});

const lote = (de, n) => ({ id:randomUUID(), tamanho:n, ids:idsQ.slice(de, de + n), resp:{}, idx:0, seg:60 });
const plano = (quem, id, corpo) => quem.pede("PUT", `/api/usuarios/${id}/plano`, corpo);

test("plano grátis: 10 questões por dia, contadas uma vez, inclusive em simulado abandonado", async () => {
  const a = await aluno("gratis@exemplo.test"), poe = sim => a.pede("PUT", "/api/andamento", { sim, forca:true }), envia = sim => a.pede("POST", "/api/resultados", { sim });
  const usadas = async () => (await a.pede("GET", "/api/eu")).j.plano.usadas;
  assert.equal((await poe(lote(0, 11))).s, 402); assert.equal((await envia(lote(0, 11))).s, 402); assert.equal(await usadas(), 0);
  const s = lote(0, 6); assert.equal((await poe(s)).s, 200); assert.equal((await poe(s)).s, 200); assert.equal(await usadas(), 6);
  assert.equal((await poe({ ...s, ids:idsQ.slice(20, 26) })).s, 409);   // mesmo simulado com outras questões
  assert.equal((await envia({ ...s, ids:idsQ.slice(20, 40) })).s, 409);
  await a.pede("DELETE", "/api/andamento/" + s.id); assert.equal(await usadas(), 6);
  assert.equal((await envia(lote(6, 5))).s, 402);
  const juntos = await Promise.all([envia(lote(6, 4)), envia(lote(10, 4)), envia(lote(14, 4))]);
  assert.deepEqual(juntos.map(r => r.s).sort(), [201, 402, 402]); assert.equal(await usadas(), 10);
  await banco.consulta("UPDATE uso SET dia = date(dia, '-1 day') WHERE usuario_id = $1", [a.id]);   // virou o dia
  assert.equal((await envia(s)).s, 201); assert.equal(await usadas(), 0);                // começou ontem: já estava contado
  assert.equal((await poe(lote(0, 10))).s, 200);
});

test("plano pago: ilimitado, com prazo, e só o administrador geral muda", async () => {
  const a = await aluno("pago@exemplo.test"), envia = sim => a.pede("POST", "/api/resultados", { sim });
  monitor = await equipe("monitor");   // um teste anterior trocou a senha dele e encerrou a sessão
  for(const n of [a, monitor, professor]) assert.equal((await plano(n, a.id, { plano:"pago" })).s, 403);
  assert.equal((await plano(geral, a.id, { plano:"ouro" })).s, 400); assert.equal((await plano(geral, a.id, { plano:"pago", dias:0 })).s, 400);
  assert.equal((await plano(geral, geral.id, { plano:"pago" })).s, 400);
  assert.equal((await plano(geral, a.id, { plano:"pago", dias:30 })).s, 200);
  assert.equal((await envia(lote(0, 45))).s, 201); assert.equal((await envia(lote(45, 45))).s, 201);
  const p = (await a.pede("GET", "/api/eu")).j.plano; assert.equal(p.tipo, "pago"); assert.ok(Math.abs(new Date(p.ate) - Date.now() - 30 * 864e5) < 6e5);
  const aberto = lote(0, 30); assert.equal((await a.pede("PUT", "/api/andamento", { sim:aberto, forca:true })).s, 200);
  await banco.consulta("UPDATE usuarios SET plano_ate = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 second') WHERE id = $1", [a.id]);
  assert.equal((await envia(lote(0, 1))).s, 402); assert.equal((await envia(aberto)).s, 201);   // o que já tinha começado pode terminar
  assert.equal((await geral.pede("GET", "/api/eu")).j.usuarios.find(u => u.id === a.id).pago, false);
});

test("análise completa: o plano grátis recebe totais, e a correção de cada simulado continua aberta", async () => {
  const a = await aluno("analise@exemplo.test"), s = lote(0, 5); s.resp = { [s.ids[0]]:"A", [s.ids[1]]:"B" };
  const r = await a.pede("POST", "/api/resultados", { sim:s }); assert.equal(r.j.resultado.itens.length, 5); assert.equal(r.j.plano.usadas, 5);
  let eu = (await a.pede("GET", "/api/eu")).j;
  assert.ok(!("itens" in eu.resultados[0]) && !("seg" in eu.resultados[0]));
  assert.equal(Object.values(eu.topicos).reduce((t, x) => t + x.total, 0), 5); assert.deepEqual(eu.topicos, r.j.topicos);
  assert.equal((await a.pede("GET", "/api/resultados/" + s.id)).j.resultado.itens.length, 5);
  assert.equal((await (await aluno("curioso@exemplo.test")).pede("GET", "/api/resultados/" + s.id)).s, 404);
  await plano(geral, a.id, { plano:"pago" }); eu = (await a.pede("GET", "/api/eu")).j;
  assert.equal(eu.resultados[0].itens.length, 5); assert.equal(eu.topicos, null); assert.equal(eu.plano.ate, null);
});

test("em produção, o limite de senhas erradas segue quem acessa, e não o endereço interno da hospedagem", async () => {
  const s = criarApp(banco, { producao:true }).listen(0); await new Promise(r => s.once("listening", r));
  const tenta = (ip, i) => fetch(`http://127.0.0.1:${s.address().port}/api/entrar`, { method:"POST", body:JSON.stringify({ login:"ninguem@exemplo.test", senha:"errada" + i }),
    headers:{ "Content-Type":"application/json", "CF-Connecting-IP":ip, "X-Forwarded-For":`203.0.113.9, 10.0.0.${i}` } }).then(r => r.status);
  try {
    for(let i = 0; i < 10; i++) assert.equal(await tenta("198.51.100.1", i), 401);
    assert.equal(await tenta("198.51.100.1", 10), 429); assert.equal(await tenta("198.51.100.2", 11), 401);
  } finally { s.closeAllConnections(); s.close(); }
});
