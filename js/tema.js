/* =====================================================================
   tema.js · IF-ENEM 2.0 · camada de apresentação
   Carregar DEPOIS de servidor.js, app.js, banco-dados.js e videoaulas.js
   (sem videoaulas.js a biblioteca funciona, só com os vídeos do app.js e do banco-dados.js).
   Redefine as telas mantendo os nomes de função, IDs, rotas e chaves de
   armazenamento do app.js. A lógica de sessão, sorteio, correção,
   resultados, notificações e armazenamento continua a mesma.
   ===================================================================== */

/* ---------- 1. Imagens ---------- */
CONFIG.pastaQuestoes = PASTA_QUESTOES;   // pasta das questões: uma só fonte (banco-dados.js)
const fotoUrl = f => "img/" + f;
const IMG_ASSUNTO = { area:"geometriaplana.jpg", volume:"geometriaespacial.jpg", probabilidade:"probabilidade.jpg",
  estatistica:"matematica2.jpg", razao:"razaoproporcao.jpg", porcentagem:"porcentagem.jpg", funcoes:"funcao.jpg",
  combinatoria:"matematica3.jpg", progressoes:"progressao.jpg", equacoes:"equacao.jpg", trigonometria:"trigonometria.jpg",
  geral:"matematicageral.jpg" };
const IMG_GENERICAS = ["matematica.png", "matematica2.jpg", "matematica3.jpg", "razao.jpg"];   // assuntos sem foto própria
const imgAssunto = (b, i) => fotoUrl(IMG_ASSUNTO[b.id] || IMG_GENERICAS[i % IMG_GENERICAS.length]);
const semFoto = "this.closest('figure,.duotone').classList.add('sem-foto')";

/* ---------- 2. Marca e ícones ---------- */
/* Símbolo "Degrau": o I é mais baixo que o F; os topos sobem em degrau. Grade de 16 x 16 (nítido no favicon). */
const SIMBOLO = '<svg viewBox="0 0 16 16" focusable="false" aria-hidden="true"><rect class="s-bg" width="16" height="16"/><path class="s-fg" d="M2 7h3v7H2zM6 2h3v12H6zM9 2h5v3H9zM9 7h3v3H9z"/></svg>';
const logoHtml = admin => `<span class="logo-sym">${SIMBOLO}</span><span class="logo-txt">IF<i>-</i>ENEM</span>${admin ? " <small>ADMIN</small>" : ""}`;
const ICONES = {
  inicio:'<path d="M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z"/>',
  simulados:'<path d="M4 3h16v18H4zM8 7h2v2H8zM12.5 8h3.5M8 11h2v2H8zM12.5 12h3.5M8 15h2v2H8zM12.5 16h3.5"/>',
  videos:'<path d="M3 5h18v14H3z"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>',
  perfil:'<path d="M3 20h18M5 20v-6h4v6M10 20V9h4v11M15 20V4h4v16"/>',
  avisos:'<path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
  visao:'<path d="M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z"/>',
  usuarios:'<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20v-1.5C3 16 5.5 14 9 14s6 2 6 4.5V20M16 4.5a3.5 3.5 0 0 1 0 6.5M18.5 14.5c1.6.6 2.5 1.9 2.5 3.5V20"/>',
  questoes:'<path d="M5 3h10l4 4v14H5zM15 3v4h4M8 11h8M8 14.5h8M8 18h5"/>',
  config:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M13 4v4M7 10v4M15 16v4"/>',
  sair:'<path d="M10 4H4v16h6M14 8l4 4-4 4M18 12H9"/>',
  sol:'<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  lua:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${ICONES[n]}</svg>`;

/* ---------- 3. Utilidades de apresentação ---------- */
const dois = n => String(n).padStart(2, "0");
const fmtTempo = s => `${dois(Math.floor(s / 60))}:${dois(s % 60)}`;
const saudacao = () => { const h = new Date().getHours(); return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; };
const dataLonga = d => d.toLocaleDateString("pt-BR", { weekday:"long", day:"numeric", month:"long" });
const cab = (titulo, kicker, lead) => `<header class="pg-cab"><p class="kicker">${kicker}</p><h1 class="titulo-pg">${titulo}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}</header>`;
const secaoT = (n, titulo, meta, id) => `<header class="secao-t"><span class="secao-n">${n}</span><h2${id ? ` id="${id}"` : ""}>${titulo}</h2><span class="secao-meta">${meta || ""}</span></header>`;
const contador = () => { let i = 0; return () => dois(++i); };
const nomeSim = n => n <= 15 ? "Rápido" : n <= 30 ? "Intermediário" : "Completo";

/* ---------- 4. Dados: banco de questões, ajustes do admin, vídeos extras ---------- */
/* Dos ajustes salvos pelo admin só valem gabarito, assunto e dificuldade.
   O nome do arquivo, o número e o ano vêm sempre do banco: assim um ajuste antigo
   não volta a apontar para um arquivo com nome errado (ex.: .png no lugar de .PNG). */
const CAMPOS_EDITAVEIS = ["gab", "assunto", "dif"];
/* Vídeo-aulas: o catálogo de js/videoaulas.js manda na ordem e nos títulos; depois vêm os vídeos extras do
   banco-dados.js e os que o admin acrescentou. Um vídeo removido pelo admin fica em "removidos" e não volta. */
const CATALOGO = typeof VIDEOAULAS !== "undefined" ? VIDEOAULAS : {};
const FONTE_OBMEP = typeof FONTE_PORTAL !== "undefined" ? FONTE_PORTAL : "Portal da Matemática OBMEP";
const URL_MODULO = typeof PORTAL_MODULO !== "undefined" ? PORTAL_MODULO : "https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=";
let REMOVIDOS = new Set();
function juntarVideos(){
  const hojeIso = new Date().toISOString().slice(0, 10), link = yt => "https://www.youtube.com/watch?v=" + yt;
  const extras = typeof VIDEOS_EXTRAS !== "undefined" ? VIDEOS_EXTRAS : {};
  BL.forEach(b => {
    const antes = new Map(b.videos.map(v => [v.url, v])), lista = [];
    const usa = (titulo, yt, fonte, renomeia) => { const url = link(yt);
      if(REMOVIDOS.has(url) || lista.some(v => v.url === url)) return;
      const v = antes.get(url) || { titulo, url, ok:true, verificado:hojeIso };
      if(renomeia || !v.titulo) v.titulo = titulo;
      if(fonte) v.fonte = fonte;
      lista.push(v); antes.delete(url); };
    ((CATALOGO[b.id] || {}).videos || []).forEach(([t, yt]) => usa(t, yt, FONTE_OBMEP, true));
    (extras[b.id] || []).forEach(([t, yt]) => usa(t, yt, FONTE_OBMEP, false));
    b.videos = [...lista, ...antes.values()];
  });
}
/* Até a versão 2 o banco inteiro era salvo junto com qualquer ajuste, com "geral" e "m" em todas as questões.
   Esses dois valores são ignorados nos ajustes antigos, para não esconder a classificação do banco. */
function ajustesQuestoes(o){
  if(o.versao === BANCO_VERSAO) return o.questoes || [];
  if(o.versao !== 2) return [];
  return (o.questoes || []).map(q => ({ n:q.n, gab:q.gab, assunto:q.assunto === "geral" ? null : q.assunto, dif:q.dif === "m" ? null : q.dif }));
}
/* Só o que difere do banco é salvo: assim uma correção futura no banco-dados.js vale também para quem já fez ajustes. */
const soAjustes = () => QS.map(q => { const b = BANCO.find(x => x.n === q.n), a = { n:q.n };
  CAMPOS_EDITAVEIS.forEach(k => { if(b && q[k] !== b[k]) a[k] = q[k]; }); return a; }).filter(a => Object.keys(a).length > 1);
const _carregarDados = carregarDados;
carregarDados = function(){
  _carregarDados();
  const o = D.conteudo.dados, ov = ajustesQuestoes(o);
  QS = BANCO.map(b => {
    const q = { ...b }, a = ov.find(x => x.n === b.n);
    if(a) CAMPOS_EDITAVEIS.forEach(k => { if(a[k] != null) q[k] = a[k]; });
    return q;
  });
  REMOVIDOS = new Set(o.removidos || []);
  juntarVideos();
};
salvarDados = function(){ D.conteudo.dados = { versao:BANCO_VERSAO, questoes:soAjustes(), blocos:BL, removidos:[...REMOVIDOS] }; return enviaConteudo(); };

/* Sorteio sem repetição (Fisher-Yates) */
iniciarSimulado = function(n, novo){
  if(n > restantes()) return semSaldo();
  if(sim && !novo){
    modal(`<h3>Você tem um simulado em andamento</h3><p>${resumoAndamento()} Se começar outro, as respostas dele serão descartadas.</p>
      <div class="row"><button class="btn" type="button" onclick="fechaModal();location.hash='#/simulado'">Continuar o atual</button><button class="btn perigo" type="button" onclick="fechaModal();iniciarSimulado(${n},true)">Começar outro</button></div>`, "sm");
    return;
  }
  const pool = QS.map(q => q.n);
  for(let i = pool.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const ids = pool.slice(0, Math.min(n, pool.length)).sort((a, b) => a - b);
  sim = { id:novoId(), tamanho:n, ids, resp:{}, idx:0, inicio:Date.now(), base:null, mud:{}, forca:true };
  if(D.plano.tipo === "gratis") D.plano.usadas += ids.length;   // quem conta de verdade é o servidor
  vSimulado.mapa = undefined; salvaSim(); agendaEnvio(0);
  location.hash = "#/simulado"; render();
};

/* ---------- 5. Acesso: login, cadastro e recuperação ---------- */
function verSenha(id, b){
  const i = document.getElementById(id), mostrar = i.type === "password";
  i.type = mostrar ? "text" : "password"; b.textContent = mostrar ? "Ocultar" : "Mostrar"; b.setAttribute("aria-pressed", String(mostrar));
}
function esqueciSenha(){
  modal(`<h3>Recuperar acesso</h3>
    <p>Informe o e-mail da sua conta. Você receberá um link para criar uma senha nova.</p>
    <form onsubmit="return pedeLink(event)"><label class="f" for="re">E-mail</label><input id="re" type="email" required autocomplete="email" inputmode="email">
    <div id="rerr" class="form-erro" aria-live="assertive"></div>
    <div class="row" style="margin-top:16px"><button class="btn" type="submit">Enviar link</button><button class="btn sec" type="button" onclick="fechaModal()">Voltar</button></div></form>`, "sm");
  const l = $("#lg"); if(l && l.value.includes("@")) $("#re").value = l.value.trim();
}
/* Envia um formulário de senha: trava o botão enquanto espera e mostra o erro no próprio formulário. */
async function enviaForm(e, erro, metodo, rota, corpo){
  const b = e.target.querySelector("[type=submit]"); b.disabled = true; $(erro).innerHTML = "";
  try { await api(metodo, rota, corpo); return true; }
  catch(x){ const c = $(erro); if(c) c.innerHTML = `<div class="msg err" role="alert">${esc(x.message)}</div>`; b.disabled = false; return false; }
}
function pedeLink(e){
  e.preventDefault(); const email = $("#re").value.trim();
  enviaForm(e, "#rerr", "POST", "/senha/esqueci", { email }).then(ok => { if(ok) modal(`<h3>Confira seu e-mail</h3>
    <p>Se houver uma conta com <b>${esc(email)}</b>, o link chega em alguns minutos e vale por 1 hora. Veja também a caixa de spam.</p>
    <p class="small muted">Não chegou? Fale com um administrador da plataforma: ele pode definir uma senha nova.</p>
    <div class="row"><button class="btn" type="button" onclick="fechaModal()">Entendi</button></div>`, "sm"); });
  return false;
}
/* Trocar a senha estando dentro da conta (estudante e equipe) */
function trocarSenha(){
  modal(`<h3>Trocar senha</h3><form onsubmit="return salvaSenha(event)">
    <label class="f" for="sa">Senha atual</label>${campoSenha("sa", "current-password")}
    <label class="f" for="sn">Senha nova</label>${campoSenha("sn", "new-password", 'minlength="8" aria-describedby="sn-a"')}
    <p class="ajuda" id="sn-a">Mínimo de 8 caracteres. Os outros aparelhos conectados terão de entrar de novo.</p>
    <label class="f" for="sn2">Confirmar senha nova</label>${campoSenha("sn2", "new-password")}
    <div id="serr" class="form-erro" aria-live="assertive"></div>
    <div class="row" style="margin-top:16px"><button class="btn" type="submit">Salvar</button><button class="btn sec" type="button" onclick="fechaModal()">Cancelar</button></div></form>`, "sm");
}
const naoConfere = (a, b, erro) => { if($(a).value === $(b).value) return false; $(erro).innerHTML = `<div class="msg err" role="alert">As senhas não conferem.</div>`; return true; };
function salvaSenha(e){
  e.preventDefault(); if(naoConfere("#sn", "#sn2", "#serr")) return false;
  enviaForm(e, "#serr", "PUT", "/minha-senha", { atual:$("#sa").value, senha:$("#sn").value }).then(ok => { if(ok){ fechaModal(); toast("Senha trocada."); } });
  return false;
}
/* Tela aberta pelo link do e-mail. O código sai do endereço, para não ficar no histórico do navegador. */
let codigoSenha = "";
function vNovaSenha(codigo){
  if(codigo){ codigoSenha = codigo; history.replaceState(null, "", "#/nova-senha"); }
  return `<div class="auth-pg">
    ${authArte("Aprender.<br>Praticar.<br><span>Evoluir.</span>", "Crie uma senha nova para voltar aos seus simulados.")}
    <section class="auth-form" aria-labelledby="auth-t">
      <p class="kicker">Recuperar acesso</p>
      <h1 id="auth-t" class="auth-titulo">Senha nova</h1>
      <form onsubmit="return gravaNovaSenha(event)">
        <label class="f" for="cs">Senha nova</label>${campoSenha("cs", "new-password", 'minlength="8" aria-describedby="cs-a"')}
        <p class="ajuda" id="cs-a">Mínimo de 8 caracteres.</p>
        <label class="f" for="cs2">Confirmar senha nova</label>${campoSenha("cs2", "new-password")}
        <div id="cerr" class="form-erro" aria-live="assertive"></div>
        <button class="btn grande largo" type="submit">Salvar senha <span class="seta" aria-hidden="true">→</span></button>
      </form>
      <p class="auth-troca"><a href="#/login">Voltar</a></p>
    </section></div>`;
}
function gravaNovaSenha(e){
  e.preventDefault(); if(naoConfere("#cs", "#cs2", "#cerr")) return false;
  enviaForm(e, "#cerr", "POST", "/senha/nova", { token:codigoSenha, senha:$("#cs").value }).then(ok => { if(ok){ codigoSenha = ""; sair("Senha nova salva. Entre com ela."); } });
  return false;
}
const campoSenha = (id, auto, extra = "") => `<div class="senha-campo"><input id="${id}" type="password" required autocomplete="${auto}" ${extra}><button type="button" class="ver-senha" onclick="verSenha('${id}',this)" aria-pressed="false" aria-label="Mostrar ou ocultar a senha">Mostrar</button></div>`;
const authArte = (frase, nota) => `<section class="auth-arte" aria-hidden="true">
    <figure class="auth-foto duotone"><img src="${fotoUrl("biblioteca.jpg")}" alt="" onerror="${semFoto}"></figure>
    <div class="auth-arte-txt"><p class="kicker">IF-ENEM · Matemática e suas Tecnologias</p>
    <p class="auth-assinatura">${frase}</p><p class="auth-nota">${nota}</p></div></section>`;

vLogin = function(){
  const av = sessionStorage.getItem("aviso"); sessionStorage.removeItem("aviso");
  const adm = (vLogin.modo || "aluno") === "admin";
  return `<div class="auth-pg">
    ${authArte("Aprender.<br>Praticar.<br><span>Evoluir.</span>", "Questões reais do ENEM, cronômetro, correção na hora e vídeo-aulas para os assuntos em que você mais erra.")}
    <section class="auth-form" aria-labelledby="auth-t">
      <p class="kicker">${adm ? "Acesso da equipe" : "Acesso do estudante"}</p>
      <h1 id="auth-t" class="auth-titulo">Entrar</h1>
      ${av ? `<div class="msg warn" role="status">${esc(av)}</div>` : ""}
      <div class="tabs" role="group" aria-label="Tipo de acesso">
        <button type="button" class="${adm ? "" : "on"}" aria-pressed="${!adm}" onclick="vLogin.modo='aluno';render()">Estudante</button>
        <button type="button" class="${adm ? "on" : ""}" aria-pressed="${adm}" onclick="vLogin.modo='admin';render()">Administrador</button>
      </div>
      <form onsubmit="return fazLogin(event)">
        <label class="f" for="lg">${adm ? "E-mail ou usuário" : "E-mail"}</label>
        <input id="lg" type="${adm ? "text" : "email"}" required autocomplete="username" ${adm ? 'autocapitalize="off" spellcheck="false"' : 'inputmode="email"'}>
        <label class="f" for="ls">Senha</label>
        ${campoSenha("ls", "current-password")}
        <div id="lerr" class="form-erro" aria-live="assertive"></div>
        <button class="btn grande largo" type="submit">Entrar <span class="seta" aria-hidden="true">→</span></button>
      </form>
      <p class="auth-rodape"><button type="button" class="link-btn" onclick="esqueciSenha()">Esqueci minha senha</button></p>
      ${adm ? `<p class="auth-rodape">O acesso de administrador é criado pela equipe do IF-ENEM.</p>`
            : `<p class="auth-troca">Ainda não tem conta? <a href="#/cadastro">Criar conta</a></p>${linkVideos}`}
    </section></div>`;
};

vCadastro = function(){
  return `<div class="auth-pg">
    ${authArte("Seu primeiro<br>simulado leva<br><span>30 minutos.</span>", "Crie a conta, faça um simulado grátis de 10 questões por dia e veja na hora o que acertou e o que revisar.")}
    <section class="auth-form" aria-labelledby="auth-t">
      <p class="kicker">Novo estudante</p>
      <h1 id="auth-t" class="auth-titulo">Criar conta</h1>
      <form onsubmit="return fazCadastro(event)">
        <label class="f" for="cn">Nome completo</label><input id="cn" type="text" required autocomplete="name">
        <label class="f" for="ce">E-mail</label><input id="ce" type="email" required autocomplete="email" inputmode="email">
        <label class="f" for="cs">Senha</label>${campoSenha("cs", "new-password", 'minlength="8" aria-describedby="cs-a"')}
        <p class="ajuda" id="cs-a">Mínimo de 8 caracteres.</p>
        <label class="f" for="cs2">Confirmar senha</label>${campoSenha("cs2", "new-password")}
        <div id="cerr" class="form-erro" aria-live="assertive"></div>
        <button class="btn grande largo" type="submit">Criar conta <span class="seta" aria-hidden="true">→</span></button>
      </form>
      <p class="auth-troca">Já tem conta? <a href="#/login">Entrar</a></p>
      ${linkVideos}
    </section></div>`;
};

/* ---------- 6. Cabeçalho e navegação ---------- */
const NAV_ALUNO = [["home", "#/home", "Início", "inicio"], ["simulado", "#/simulados", "Simulados", "simulados"],
  ["videos", "#/videos", "Vídeo-aulas", "videos"], ["desempenho", "#/desempenho", "Perfil", "perfil"], ["notificacoes", "#/notificacoes", "Avisos", "avisos"]];
const NAV_ADMIN = [["visao", "Visão geral", "visao"], ["estudantes", "Usuários", "usuarios"], ["questoes", "Questões", "questoes"],
  ["videos", "Vídeo-aulas", "videos"], ["config", "Configurações", "config"]];
const _montaMenu = montaMenu;
montaMenu = function(){
  _montaMenu();
  const m = $("#menu"), chip = $("#user-chip"), h = location.hash || "#/";
  $("#brand").innerHTML = logoHtml(ehAdmin());
  $("#brand").setAttribute("aria-label", ehAdmin() ? "IF-ENEM ADMIN, painel" : "IF-ENEM, página inicial");
  if(!sessao){ chip.innerHTML = ""; return; }
  if(ehAdmin()){ menuAdmin(); return; }
  const u = usuarioAtual(); if(!u) return;
  const n = notifs().filter(x => x.userId === sessao.id && !x.lida).length;
  const ativo = r => r === "simulado" ? /^#\/(simulados?|resultado)/.test(h) : h.startsWith("#/" + r);
  m.innerHTML = NAV_ALUNO.map(([r, href, rot, ic]) => `<a class="${ativo(r) ? "on" : ""}" href="${href}"${ativo(r) ? ' aria-current="page"' : ""}>${ico(ic)}<span class="rot">${rot}</span>${r === "notificacoes" && n ? `<span class="badge">${n}<span class="sr-only"> novos</span></span>` : ""}</a>`).join("");
  chip.innerHTML = `${avatarHtml(u, "", true)}<span class="quem"><small>${saudacao()},</small><b>${esc(u.nome)}</b></span><button class="sair" type="button" onclick="sair()" aria-label="Sair da conta">${ico("sair")}<span>Sair</span></button>`;
};

/* ---------- 7. Início ---------- */
const resumoAndamento = () => `Questão ${sim.idx + 1} de ${sim.ids.length}, ${Object.keys(sim.resp).length} respondida(s).`;
const avisoAndamento = () => sim ? `<div class="retomar bloco-lima" role="status"><p><b>Simulado em andamento.</b> ${resumoAndamento()}</p>
      <div class="row"><a class="btn" href="#/simulado">Continuar <span class="seta" aria-hidden="true">→</span></a><button class="btn sec" type="button" onclick="cancelaSim()">Abandonar</button></div></div>` : "";
const linhaSim = (n, acao, txt, trava) => `<button type="button" class="sim-linha${trava ? " trava" : ""}" onclick="${acao}">
    <span class="sr-only">${trava ? "Indisponível agora: simulado de" : "Começar simulado de"}</span><span class="sim-linha-n">${n}</span>
    <span class="sim-linha-t"><b>${nomeSim(n)}</b><span>${txt}</span></span>
    <span class="sim-linha-m">${n * 3} min<span class="sr-only"> recomendados</span></span>
    <span class="sim-linha-a" aria-hidden="true">${trava ? "+" : "→"}</span></button>`;
/* Plano grátis: um simulado com as questões que restam hoje. Os tamanhos maiores aparecem como parte do plano pago. */
const restantes = () => D.plano.tipo === "pago" ? Infinity : Math.max(0, D.plano.limite - D.plano.usadas);
const menorSim = () => D.plano.tipo === "pago" ? CONFIG.tamanhosSimulado[0] : restantes() || D.plano.limite;
function linhasSimulado(){
  if(D.plano.tipo === "pago") return CONFIG.tamanhosSimulado.map(n => linhaSim(n, `iniciarSimulado(${n})`, `${n} questões sorteadas`)).join("");
  const n = menorSim();
  return (restantes() ? linhaSim(n, `iniciarSimulado(${n})`, `${n} ${n === 1 ? "questão sorteada" : "questões sorteadas"} · grátis`) : linhaSim(n, "semSaldo()", "Volta amanhã: você usou as questões de hoje", true))
    + CONFIG.tamanhosSimulado.map(k => linhaSim(k, "verPlanos()", "Plano pago", true)).join("");
}
/* Confere no servidor antes de negar: o dia pode ter virado ou o plano, mudado. */
async function semSaldo(){
  try { await atualiza(); render(); } catch(e){ return avisaErro(e); }
  if(restantes()) toast("Tudo certo: você já pode começar um simulado."); else verPlanos(true);
}
function verPlanos(limite){
  const l = D.plano.limite || 10, pago = D.plano.tipo === "pago";
  modal(`<h3>${limite ? "Você completou as questões de hoje" : "Planos"}</h3>
    ${limite ? `<p>O plano grátis inclui ${l} questões por dia. Amanhã tem mais ${l}.</p>` : ""}
    <h4>Grátis${pago ? "" : ' <span class="tag ok">Seu plano</span>'}</h4>
    <ul><li>${l} questões por dia</li><li>Correção e gabarito de cada simulado</li><li>Todas as vídeo-aulas</li></ul>
    <h4>Pago${pago ? ' <span class="tag ok">Seu plano</span>' : ""}</h4>
    <ul><li>Questões ilimitadas, com simulados de ${CONFIG.tamanhosSimulado.join(", ").replace(/, (\d+)$/, " e $1")}</li><li>Análise completa: evolução, ritmo, resultado por edição e o que melhorar</li><li>Resoluções comentadas (em preparação)</li></ul>
    ${pago ? (D.plano.ate ? `<p class="small muted">Vale até ${new Date(D.plano.ate).toLocaleDateString("pt-BR")}.</p>` : "") : `<p class="small muted">O pagamento pelo site ainda não está disponível.</p>`}
    <div class="row"><button class="btn" type="button" onclick="fechaModal()">Entendi</button></div>`, "sm planos");
}
const linhaPlano = () => `<p class="plano-linha">${D.plano.tipo === "pago" ? "Plano pago · questões ilimitadas" : `Plano grátis · ${Math.min(D.plano.usadas, D.plano.limite)} de ${D.plano.limite} questões usadas hoje`} <button type="button" class="link-btn" onclick="verPlanos()">Ver planos</button></p>`;

vHome = function(){
  const u = usuarioAtual(); if(!u){ sair(); return ""; }
  const st = statsAluno(u.id), rs = resultados().filter(r => r.userId === u.id), ult = rs[rs.length - 1];
  const dif = topicosDificeis(st.topicos).map(d => d.id), agora = new Date(), ap = pct(st.ac, st.resp), sec = contador();
  const totalVid = BL.reduce((s, b) => s + visiveis(b).length, 0);
  const assunto = (b, i) => {
    const x = st.topicos[b.id], p = x ? pct(x.ac, x.total) : 0;
    const tag = !x ? ["novo", "Novo"] : dif.includes(b.id) && p < 70 ? ["er", "Revisar"] : p >= 70 ? ["ok", "Em dia"] : ["", "Praticar"];
    return `<a class="acard${i === 0 ? " grande" : ""}" href="#/videos/${b.id}">
      <span class="acard-img duotone"><img src="${imgAssunto(b, i)}" alt="" loading="lazy" decoding="async" onerror="${semFoto}"></span>
      <span class="acard-b"><span class="acard-n">${dois(i + 1)}</span><span class="acard-t">${esc(b.nome)}</span>
        <span class="tag ${tag[0]}">${tag[1]}</span>
        <span class="bar${x && p < 40 ? " r" : ""}"><i style="width:${p}%"></i></span>
        <span class="acard-m">${x ? `${x.ac} de ${x.total} acertos` : "Nenhuma questão feita"}</span></span></a>`;
  };
  const resumo = st.simulados
    ? `<div class="numeros home-num">
        <div><b>${dois(st.simulados)}</b><span>simulados feitos</span></div>
        <div><b>${ap}<small>%</small></b><span>de acertos</span></div>
        <div><b>${ult.ac}<small>/${ult.total}</small></b><span>no último · <a href="#/resultado/${ult.id}">ver</a></span></div>
        <div class="home-num-link"><a class="btn sec" href="#/desempenho">Desempenho completo <span class="seta" aria-hidden="true">→</span></a></div></div>`
    : `<div class="primeiro bloco-escuro"><p><b>Você ainda não fez nenhum simulado.</b> Comece pelo de ${menorSim()} questões: leva cerca de ${menorSim() * 3} minutos.</p>
        <button class="btn" type="button" onclick="iniciarSimulado(${menorSim()})">Começar agora <span class="seta" aria-hidden="true">→</span></button></div>`;
  return `<div class="home">
    <header class="home-hero">
      <p class="kicker">Início · ${dataLonga(agora)}</p>
      <h1 class="titulo-pg home-titulo">Pratique como no <span class="destaque">ENEM</span>.</h1>
      <p class="lead">Questões reais de 2024 e 2025, sorteadas a cada simulado, com cronômetro e correção na hora.</p>
    </header>
    <div class="home-main">
      ${avisoAndamento()}
      <section class="secao home-sims" aria-labelledby="h-sim">${secaoT(sec(), "Simulados", "Escolha o tamanho", "h-sim")}
        ${linhaPlano()}
        <div class="sim-lista">${linhasSimulado()}</div></section>
      ${resumo}
      <section class="secao" aria-labelledby="h-vid">${secaoT(sec(), "Vídeo-aulas", `${totalVid} aulas`, "h-vid")}
        <a class="vid-destaque" href="#/videos">
          <figure class="duotone"><img src="${fotoUrl("videoaula.jpg")}" alt="" loading="lazy" decoding="async" onerror="${semFoto}"></figure>
          <span class="vid-destaque-t"><b>Biblioteca de vídeo-aulas</b><span>Os conteúdos mais cobrados, organizados por assunto, com o formulário de fórmulas em PDF.</span><span class="mono">Abrir a biblioteca →</span></span></a></section>
      <section class="secao" aria-labelledby="h-ass">${secaoT(sec(), "Assuntos", "Toque para ver as aulas", "h-ass")}
        <div class="assuntos">${BL.map(assunto).join("")}</div></section>
    </div>
    <aside class="home-lado" aria-label="Hora atual">
      <figure class="aluno-fig duotone"><img class="aluno" src="${fotoUrl("aluno.jpg")}" alt="Estudante concentrado nos estudos" onerror="${semFoto}"></figure>
      <div class="relogio-bloco">
        <span class="mono">Agora</span>
        <div class="relogio" id="relogio" role="timer" aria-label="Hora atual">${agora.toLocaleTimeString("pt-BR")}</div>
        <p class="data-hoje" id="data-hoje">${dataLonga(agora)}</p>
      </div>
    </aside>
  </div>`;
};

/* ---------- 8. Simulados ---------- */
vSimulados = function(){
  const n25 = QS.filter(q => q.ano === 2025).length, n24 = QS.filter(q => q.ano === 2024).length;
  return `${cab("Simulados", "Simulados · Matemática e suas Tecnologias", `Cada simulado sorteia questões reais do ENEM, sem repetir. O cronômetro segue o ritmo da prova: 3 minutos por questão.`)}
  ${avisoAndamento()}
  <div class="sim-pg">
    <figure class="sim-fig duotone"><img src="${fotoUrl("simuladao.webp")}" alt="" loading="lazy" decoding="async" onerror="${semFoto}"></figure>
    <div><div class="sim-lista grande">${linhasSimulado()}</div>${linhaPlano()}</div>
  </div>
  <section class="secao" aria-labelledby="h-como">${secaoT("01", "Como funciona", `Banco: ${QS.length} questões`, "h-como")}
    <ol class="passos">
      <li><span class="passos-n">A</span><b>Sorteio</b><span>As questões saem do banco de ${QS.length}: ${n25} do ENEM 2025 (caderno amarelo) e ${n24} do ENEM 2024 (caderno cinza).</span></li>
      <li><span class="passos-n">B</span><b>Cronômetro</b><span>O tempo corre desde a primeira questão. Ele fica laranja quando passa do recomendado, mas não encerra a prova.</span></li>
      <li><span class="passos-n">C</span><b>Correção</b><span>Ao enviar, você vê o cartão-resposta corrigido, a revisão questão a questão e vídeo-aulas para o que errou.</span></li>
    </ol></section>`;
};

/* ---------- 9. Questão (área de concentração) ---------- */
const cronHtml = (dec, rec) => `<b>${fmtTempo(dec)}</b><span>de ${fmtTempo(rec)}</span>`;
vSimulado = function(){
  if(!sim){ location.hash = "#/simulados"; return ""; }
  const total = sim.ids.length, q = QS.find(x => x.n === sim.ids[sim.idx]), marcada = sim.resp[q.n];
  const resp = Object.keys(sim.resp).length, pos = sim.idx + 1, ultima = sim.idx === total - 1;
  const dec = Math.floor((Date.now() - sim.inicio) / 1000), rec = total * 180;
  const aberto = vSimulado.mapa ?? matchMedia("(min-width:1025px)").matches;
  const prox = QS.find(x => x.n === sim.ids[sim.idx + 1]);
  if(prox) setTimeout(() => { const i = new Image(); i.decoding = "async"; i.src = urlImg(prox); }, 400);   // a próxima já fica pronta
  return `<section class="sim" aria-labelledby="sim-t">
    <h1 id="sim-t" class="sr-only">Simulado de ${total} questões</h1>
    <div class="sim-topo">
      <p class="sim-pos"><span class="mono">Questão</span> <b>${dois(pos)}</b><span class="de">/${dois(total)}</span></p>
      <div class="sim-prog" role="progressbar" aria-label="Questões respondidas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${resp}" aria-valuetext="${resp} de ${total} respondidas"><i style="width:${pct(resp, total)}%"></i></div>
      <div id="cron" class="cron${dec > rec ? " estourou" : ""}" role="timer" aria-label="Tempo de prova">${cronHtml(dec, rec)}</div>
      <button class="btn pq sim-fim" type="button" onclick="confirmaFim()">Finalizar</button>
    </div>
    <div class="sim-corpo">
      <div class="sim-q">
        <div class="q-cab"><p class="q-meta">ENEM ${q.ano} · Caderno ${esc(q.caderno || "")} · Questão ${q.num || q.n}</p>
          <button class="btn sec pq q-ampliar" type="button" onclick="lupaSimulado()" aria-keyshortcuts="Z">${ICONE_LUPA}Ampliar<span class="sr-only"> a questão (zoom)</span></button></div>
        <figure class="doc carregando"><img src="${urlImg(q)}" data-n="${q.n}" alt="Enunciado e alternativas da questão ${pos} (ENEM ${q.ano}, número ${q.num || q.n})" decoding="async" fetchpriority="high" onclick="lupaSimulado()" onload="questaoCarregou(this)" onerror="imgQuestaoFalhou(this)"></figure>
        <fieldset class="cartao">
          <legend>Sua resposta${marcada ? `: <b>${marcada}</b>` : ""}</legend>
          <div class="cartao-alts">${LETRAS.map(L => `<label class="alt${marcada === L ? " sel" : ""}"><input type="radio" name="alt" value="${L}"${marcada === L ? " checked" : ""} onchange="marcar('${L}')"><span aria-hidden="true">${L}</span><span class="sr-only">Alternativa ${L}</span></label>`).join("")}</div>
        </fieldset>
        <div class="q-acoes">
          <button class="btn sec" type="button"${sim.idx === 0 ? " disabled" : ""} onclick="navSim(${sim.idx - 1})"><span aria-hidden="true">←</span> Anterior</button>
          ${marcada ? `<button class="link-btn" type="button" onclick="marcar(null)">Limpar</button>` : "<span></span>"}
          ${ultima ? `<button class="btn" type="button" onclick="confirmaFim()">Finalizar <span class="seta" aria-hidden="true">→</span></button>`
                   : `<button class="btn" type="button" onclick="navSim(${sim.idx + 1})">Próxima <span class="seta" aria-hidden="true">→</span></button>`}
        </div>
        <p class="atalhos">Teclas A–E marcam a resposta · Z amplia a questão · setas ← → mudam de questão</p>
      </div>
      <details class="mapa"${aberto ? " open" : ""} ontoggle="vSimulado.mapa=this.open">
        <summary><span>Mapa das questões</span> <b>${resp}/${total}</b></summary>
        <div class="mapa-c"><div class="qnav">${sim.ids.map((id, i) => `<button type="button" class="${sim.resp[id] ? "done" : ""}${i === sim.idx ? " cur" : ""}"${i === sim.idx ? ' aria-current="step"' : ""} onclick="navSim(${i})" aria-label="Questão ${i + 1}, ${sim.resp[id] ? "respondida: " + sim.resp[id] : "sem resposta"}">${i + 1}</button>`).join("")}</div>
        <p class="legenda"><span class="lgi"><span class="lg done"></span>Respondida</span><span class="lgi"><span class="lg"></span>Em branco</span><span class="lgi"><span class="lg cur"></span>Atual</span></p>
        <button class="btn largo" type="button" onclick="confirmaFim()">Finalizar simulado</button>
        <button class="link-btn abandonar" type="button" onclick="cancelaSim()">Abandonar simulado</button></div>
      </details>
    </div>
  </section>`;
};
function imgQuestaoFalhou(img){
  const f = img.closest("figure"), cam = decodeURI(img.getAttribute("src"));
  console.warn("Imagem de questão não encontrada:", cam);
  f.classList.remove("carregando"); f.classList.add("falhou");
  f.innerHTML = `<div class="qmiss" role="alert"><b>Não encontramos a imagem desta questão.</b><span>O sistema procurou o arquivo:</span><code>${esc(cam)}</code><span>Confira o nome exato (maiúsculas e acento contam) em <a href="diagnostico-imagens.html" target="_blank" rel="noopener">diagnostico-imagens.html</a>.</span></div>`;
}
/* marcar: mantém a rolagem e o foco ao trocar a resposta (antes a página voltava ao topo a cada toque) */
const _marcar = marcar;
marcar = function(L){
  const y = window.scrollY, ae = document.activeElement, foco = !!(ae && ae.name === "alt");
  _marcar(L);
  window.scrollTo(0, y);
  if(foco){ const r = $('input[name="alt"]:checked') || $('input[name="alt"]'); if(r) r.focus({ preventScroll:true }); }
};
/* Setas sobre as alternativas mudam a resposta (comportamento padrão do rádio), sem trocar de questão */
document.addEventListener("keydown", e => { if(e.target && e.target.name === "alt" && /^Arrow/.test(e.key)) e.stopPropagation(); }, true);
function atualizaCron(){
  const el = $("#cron"); if(!el || !sim) return;
  const dec = Math.floor((Date.now() - sim.inicio) / 1000), rec = sim.ids.length * 180, b = el.querySelector("b");
  el.classList.toggle("estourou", dec > rec);
  if(b) b.textContent = fmtTempo(dec);
}
setInterval(atualizaCron, 1000);

/* ---------- 9b. Lupa: zoom nas questões ----------
   A imagem da questão abre em tela cheia, com zoom de verdade:
   · celular: pinça e toque duplo; arrastar com o dedo move a imagem
   · computador: Ctrl + roda do mouse (ou pinça no touchpad), clique duplo e arrastar com o mouse
   · teclado: + e − (zoom), 0 (ajustar à largura), setas (mover), Z abre e Esc fecha; botões − + Ajustar na tela
   No simulado dá para responder (A–E) e trocar de questão sem fechar a lupa.
   O zoom muda a largura da imagem (não usa transform), então o navegador redesenha a partir do arquivo
   original em cada nível e o texto continua nítido.
   Alta resolução: se a mesma imagem existir em PASTA_QUESTOES + "hd/" (mesmo nome de arquivo), a lupa a
   carrega por cima; nas telas de alta densidade ela também substitui a imagem da própria questão.
   A pasta hd é opcional: sem ela, tudo funciona com a imagem normal. */
const PASTA_HD = "hd/";
const anosSemHd = new Set(), hdCache = new Map();
const urlHd = q => encodeURI(CONFIG.pastaQuestoes + PASTA_HD + nomeArq(q));
const ICONE_LUPA = `<svg class="ico-lupa" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l6 6M10 7v6M7 10h6" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const ICONE_MENOS = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14" stroke="currentColor" stroke-width="2.2"/></svg>`;
const ICONE_MAIS = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M12 5v14" stroke="currentColor" stroke-width="2.2"/></svg>`;
function buscaHd(q){
  if(!q || anosSemHd.has(q.ano)) return Promise.resolve(null);
  const u = urlHd(q);
  if(!hdCache.has(u)) hdCache.set(u, new Promise(ok => { const i = new Image(); i.decoding = "async";
    i.onload = () => ok(i); i.onerror = () => { anosSemHd.add(q.ano); ok(null); }; i.src = u; }));
  return hdCache.get(u);
}
/* imagem da questão na página: tira o "carregando" e, se a tela tem mais pixels do que o arquivo, troca pela HD */
function questaoCarregou(img){
  const f = img.closest("figure"); if(f) f.classList.remove("carregando");
  if(img.dataset.hd) return;
  const q = QS.find(x => x.n === +img.dataset.n), larg = img.getBoundingClientRect().width;
  if(!q || !larg || larg * (window.devicePixelRatio || 1) <= img.naturalWidth * 1.15) return;
  buscaHd(q).then(hd => { if(hd && img.isConnected && hd.naturalWidth > img.naturalWidth){ img.dataset.hd = "1"; img.src = hd.src; } });
}

let lupa = null;
function lupaSimulado(){
  if(!sim) return;
  const n = sim.ids.length, itens = sim.ids.map((id, k) => { const q = QS.find(x => x.n === id);
    return { q, titulo:`Questão ${dois(k + 1)} de ${dois(n)}`, detalhe:`ENEM ${q.ano}${q.caderno ? " · " + q.caderno : ""} · nº ${q.num || q.n}`,
      alt:`Enunciado e alternativas da questão ${k + 1} (ENEM ${q.ano}, número ${q.num || q.n})` }; });
  abrirLupa({ itens, i:sim.idx, modo:"sim" });
}
function lupaRevisao(rid, k){
  const r = resultados().find(x => x.id === rid); if(!r) return;
  const n = r.itens.length, itens = r.itens.map((i, j) => { const q = QS.find(z => z.n === i.n) || { n:i.n, ano:i.ano };
    return { q, titulo:`Questão ${dois(j + 1)} de ${dois(n)}`, detalhe:`Sua resposta: ${i.marcada || "–"} · Gabarito: ${i.gab} · ENEM ${i.ano}`,
      alt:`Questão ${j + 1} (ENEM ${i.ano}, número ${q.num || i.n})` }; });
  abrirLupa({ itens, i:k, modo:"rev" });
}
previewQ = function(n){
  const q = QS.find(x => x.n === n); if(!q) return;
  abrirLupa({ itens:[{ q, titulo:nomeArq(q), detalhe:`ENEM ${q.ano} · nº ${q.num || q.n} · gabarito ${q.gab || "–"}`, alt:`Questão ${q.num || q.n} de ${q.ano}` }], i:0, modo:"um" });
};

function abrirLupa({ itens, i = 0, modo = "um" }){
  if(lupa) fecharLupa();
  const toque = matchMedia("(pointer:coarse)").matches, el = document.createElement("div");
  el.id = "lupa"; el.className = "lupa";
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "lupa-t"); el.setAttribute("aria-describedby", "lupa-dica");
  el.innerHTML = `<div class="lupa-barra">
      <div class="lupa-id"><p class="lupa-t" id="lupa-t"></p><p class="lupa-d"></p></div>
      <div class="lupa-zoom" role="group" aria-label="Zoom da imagem">
        <button type="button" class="lupa-b" data-acao="menos" aria-label="Diminuir o zoom" title="Diminuir (tecla −)">${ICONE_MENOS}</button>
        <output class="lupa-nivel" aria-live="polite">100%</output>
        <button type="button" class="lupa-b" data-acao="mais" aria-label="Aumentar o zoom" title="Aumentar (tecla +)">${ICONE_MAIS}</button>
        <button type="button" class="lupa-b txt" data-acao="ajustar" title="Ajustar à largura (tecla 0)">Ajustar</button>
      </div>
      <button type="button" class="lupa-b txt lupa-fechar" data-acao="fechar" title="Fechar (Esc)">Fechar <span aria-hidden="true">✕</span></button>
    </div>
    <div class="lupa-area">
      <div class="lupa-palco" tabindex="0" role="region" aria-label="Imagem ampliada da questão"><div class="lupa-folha"><img alt="" draggable="false"></div></div>
      <div class="lupa-erro" role="alert" hidden><b>Não encontramos a imagem desta questão.</b><code></code></div>
      <p class="lupa-dica" id="lupa-dica">${toque ? "Pinça ou toque duplo para aproximar · arraste para mover" : "Ctrl + roda do mouse, clique duplo ou as teclas + e − · arraste para mover"}</p>
      <span class="lupa-hd" hidden>Alta resolução</span>
    </div>
    ${modo === "sim" || itens.length > 1 ? `<div class="lupa-base">
      ${modo === "sim" ? `<fieldset class="lupa-resp"><legend>Sua resposta</legend><div class="lupa-alts">${LETRAS.map(L => `<label class="alt"><input type="radio" name="lupa-alt" value="${L}"><span aria-hidden="true">${L}</span><span class="sr-only">Alternativa ${L}</span></label>`).join("")}</div></fieldset>` : ""}
      ${itens.length > 1 ? `<div class="lupa-nav"><button type="button" class="lupa-b txt" data-acao="ant"><span aria-hidden="true">←</span> Anterior</button>
        <span class="lupa-pos" aria-hidden="true"></span>
        <button type="button" class="lupa-b txt" data-acao="prox">Próxima <span aria-hidden="true">→</span></button></div>` : ""}
    </div>` : ""}`;
  document.body.appendChild(el);
  const inertes = [...document.body.children].filter(x => x !== el && !x.inert);
  inertes.forEach(x => { x.inert = true; });
  document.documentElement.classList.add("com-lupa");
  const c = window.CampoOrganico, campo = !!(c && c.estado && c.estado().rodando);
  if(campo) c.pausar();                      /* o fundo animado fica escondido: não precisa gastar bateria */
  lupa = { itens, i, modo, antes:document.activeElement, inertes, campo, escala:1, ajuste:1, min:1, max:1, natW:0, natH:0 };
  el.addEventListener("click", e => { const b = e.target.closest("[data-acao]"); if(!b || b.disabled || !lupa) return;
    const a = b.dataset.acao;
    if(a === "fechar") fecharLupa();
    else if(a === "mais") lupaZoom(lupa.escala * 1.25);
    else if(a === "menos") lupaZoom(lupa.escala / 1.25);
    else if(a === "ajustar") lupaZoom(lupa.ajuste);
    else if(a === "ant") lupaIr(lupa.i - 1);
    else if(a === "prox") lupaIr(lupa.i + 1); });
  el.addEventListener("change", e => { if(e.target.name === "lupa-alt") lupaResponder(e.target.value); });
  ligarGestos(el.querySelector(".lupa-palco"));
  setTimeout(() => { const a = el.querySelector(".lupa-area"); if(a) a.classList.add("usou"); }, 7000);   /* a dica sai sozinha */
  lupaCarrega();
  el.querySelector(".lupa-palco").focus({ preventScroll:true });
}
function fecharLupa(){
  const L = lupa; if(!L) return; lupa = null;
  const el = $("#lupa"); if(el) el.remove();
  L.inertes.forEach(x => { x.inert = false; });
  document.documentElement.classList.remove("com-lupa");
  const c = window.CampoOrganico; if(L.campo && c) c.retomar();
  const alvo = L.antes && document.contains(L.antes) && L.antes !== document.body ? L.antes : L.modo === "sim" ? $(".q-ampliar") : null;
  if(alvo) alvo.focus({ preventScroll:true });
}
function lupaCarrega(){
  const L = lupa, el = $("#lupa"), it = L.itens[L.i], q = it.q, img = el.querySelector(".lupa-folha img"), palco = el.querySelector(".lupa-palco");
  el.querySelector("#lupa-t").textContent = it.titulo;
  el.querySelector(".lupa-d").textContent = it.detalhe || "";
  el.querySelector(".lupa-hd").hidden = true;
  el.querySelector(".lupa-erro").hidden = true;
  const ant = el.querySelector('[data-acao="ant"]'), prox = el.querySelector('[data-acao="prox"]');
  if(ant){ ant.disabled = L.i === 0; prox.disabled = L.i === L.itens.length - 1; el.querySelector(".lupa-pos").textContent = `${L.i + 1} de ${L.itens.length}`; }
  if(L.modo === "sim") lupaMarcas();
  if(!el.contains(document.activeElement)) palco.focus({ preventScroll:true });
  img.alt = it.alt || ""; img.hidden = false; img.style.visibility = "hidden";
  const fonte = urlImg(q);
  const pronto = () => {
    if(lupa !== L || L.itens[L.i] !== it) return;
    L.natW = img.naturalWidth; L.natH = img.naturalHeight; L.mexeu = false; lupaLimites(); L.escala = L.ajuste;
    img.style.width = L.natW * L.escala + "px"; img.style.visibility = ""; palco.scrollTo(0, 0); lupaNivel();
    buscaHd(q).then(hd => {
      if(!hd || lupa !== L || L.itens[L.i] !== it || hd.naturalWidth <= L.natW) return;
      const larg = L.natW * L.escala;              /* mesma largura na tela: a troca não mexe na posição */
      img.src = hd.src; L.natW = hd.naturalWidth; L.natH = hd.naturalHeight; L.escala = larg / L.natW; lupaLimites();
      if(!L.mexeu) L.escala = L.ajuste;            /* ainda sem zoom do estudante: volta ao tamanho de 100% */
      img.style.width = L.natW * L.escala + "px"; el.querySelector(".lupa-hd").hidden = false; lupaNivel();
    });
  };
  img.onload = () => { img.onload = null; pronto(); };
  img.onerror = () => { img.onerror = null; if(lupa !== L) return; img.hidden = true;
    const e = el.querySelector(".lupa-erro"); e.hidden = false; e.querySelector("code").textContent = decodeURI(fonte); };
  if(img.getAttribute("src") === fonte && img.complete && img.naturalWidth){ img.onload = null; pronto(); }
  else img.src = fonte;
}
function lupaMarcas(){
  const el = $("#lupa"), q = lupa.itens[lupa.i].q, m = sim && sim.resp[q.n];
  el.querySelectorAll('input[name="lupa-alt"]').forEach(r => { r.checked = r.value === m; r.closest(".alt").classList.toggle("sel", r.checked); });
  el.querySelector(".lupa-resp legend").textContent = m ? `Sua resposta: ${m}` : "Sua resposta";
}
function lupaResponder(L){
  if(!lupa || lupa.modo !== "sim" || !sim) return;
  const q = lupa.itens[lupa.i].q, k = sim.ids.indexOf(q.n); if(k < 0) return;
  if(sim.idx !== k) navSim(k);
  marcar(L); lupaMarcas();
}
function lupaIr(novo){
  const L = lupa; if(!L || novo < 0 || novo >= L.itens.length) return;
  if(L.modo === "sim"){ navSim(novo); L.i = sim.idx; } else L.i = novo;
  lupaCarrega();
  const el = $("#lupa"), b = document.activeElement;
  if(b && b.disabled || !el.contains(document.activeElement)) (el.querySelector('.lupa-nav .lupa-b:not(:disabled)') || el.querySelector(".lupa-palco")).focus({ preventScroll:true });
}
function lupaLimites(){
  const L = lupa, p = $("#lupa .lupa-palco"), cs = getComputedStyle(p);
  const w = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const h = p.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const largura = Math.max(.01, w / L.natW), altura = Math.max(.01, h / L.natH);
  L.ajuste = Math.min(largura, 1.25);                        /* 100% = largura da tela (sem esticar imagem pequena além de 1,25x) */
  L.min = Math.min(L.ajuste, largura, altura);               /* menor zoom: a questão inteira à vista */
  L.max = Math.max(L.ajuste * 2, Math.min(L.ajuste * 6, 2.5)); /* até 6x, sem passar de 2,5 px de tela por pixel do arquivo */
}
function lupaNivel(){ const o = $("#lupa .lupa-nivel"); if(o && lupa) o.textContent = Math.round(lupa.escala / lupa.ajuste * 100) + "%"; }
function lupaZoom(nova, ax, ay, auto){
  const L = lupa; if(!L || !L.natW) return;
  if(!auto){ L.mexeu = true; const a = $("#lupa .lupa-area"); if(a) a.classList.add("usou"); }
  const p = $("#lupa .lupa-palco"), img = $("#lupa .lupa-folha img");
  nova = Math.min(L.max, Math.max(L.min, nova));
  if(ax == null){ const pr = p.getBoundingClientRect(); ax = pr.left + pr.width / 2; ay = pr.top + pr.height / 2; }
  const r = img.getBoundingClientRect(), ix = (ax - r.left) / L.escala, iy = (ay - r.top) / L.escala;   /* ponto da imagem sob o dedo */
  L.escala = nova; img.style.width = L.natW * nova + "px";
  const r2 = img.getBoundingClientRect();
  p.scrollLeft += r2.left + ix * nova - ax; p.scrollTop += r2.top + iy * nova - ay;   /* o ponto continua sob o dedo */
  lupaNivel();
}
function lupaAlterna(x, y){ if(!lupa) return; lupaZoom(lupa.escala > lupa.ajuste * 1.05 ? lupa.ajuste : lupa.ajuste * 2.5, x, y); }
function ligarGestos(p){
  const pts = new Map(); let g = null, toqueAnt = null, inercia = 0, quadro = 0, pendente = null, tipo = "mouse";
  const para = () => { if(inercia) cancelAnimationFrame(inercia); inercia = 0; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const some = () => p.parentNode.classList.add("usou");   /* a dica some no primeiro gesto */
  const zoomNoQuadro = (e, x, y) => { pendente = [e, x, y]; if(!quadro) quadro = requestAnimationFrame(() => { quadro = 0; lupaZoom(...pendente); }); };
  p.addEventListener("pointerdown", e => {
    if(!lupa || e.pointerType === "mouse" && e.button !== 0) return;
    tipo = e.pointerType; para(); some();
    try { p.setPointerCapture(e.pointerId); } catch(err){}
    pts.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if(pts.size === 1) g = { tipo:"arrasto", x:e.clientX, y:e.clientY, sl:p.scrollLeft, st:p.scrollTop, moveu:false, hist:[[e.timeStamp, e.clientX, e.clientY]] };
    else if(pts.size === 2){ const [a, b] = [...pts.values()]; g = { tipo:"pinca", d0:Math.max(dist(a, b), 1), e0:lupa.escala }; }
    if(e.pointerType === "mouse") p.classList.add("arrastando");
  });
  p.addEventListener("pointermove", e => {
    if(!g || !pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if(g.tipo === "pinca"){ if(pts.size < 2) return; const [a, b] = [...pts.values()]; zoomNoQuadro(g.e0 * dist(a, b) / g.d0, (a.x + b.x) / 2, (a.y + b.y) / 2); return; }
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if(!g.moveu && Math.hypot(dx, dy) < 6) return;
    g.moveu = true; p.scrollLeft = g.sl - dx; p.scrollTop = g.st - dy; if(lupa) lupa.mexeu = true;
    g.hist.push([e.timeStamp, e.clientX, e.clientY]); if(g.hist.length > 6) g.hist.shift();
  });
  const solta = e => {
    if(!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId); p.classList.remove("arrastando");
    if(!g) return;
    if(g.tipo === "pinca"){   /* tirou um dedo: o outro continua arrastando */
      if(pts.size === 1){ const [a] = [...pts.values()]; g = { tipo:"arrasto", x:a.x, y:a.y, sl:p.scrollLeft, st:p.scrollTop, moveu:true, hist:[] }; } else g = null;
      return;
    }
    if(!g.moveu && e.type === "pointerup" && e.pointerType !== "mouse"){   /* toque duplo alterna o zoom */
      if(toqueAnt && e.timeStamp - toqueAnt.t < 320 && Math.hypot(e.clientX - toqueAnt.x, e.clientY - toqueAnt.y) < 32){ toqueAnt = null; lupaAlterna(e.clientX, e.clientY); }
      else toqueAnt = { t:e.timeStamp, x:e.clientX, y:e.clientY };
    } else if(g.moveu && g.hist.length > 1 && !matchMedia("(prefers-reduced-motion:reduce)").matches){   /* um pouco de inércia ao soltar */
      const [t0, x0, y0] = g.hist[0], [t1, x1, y1] = g.hist[g.hist.length - 1], dt = Math.max(t1 - t0, 1);
      let vx = (x1 - x0) / dt, vy = (y1 - y0) / dt, ult = performance.now();
      if(Math.hypot(vx, vy) > .3 && e.timeStamp - t1 < 90){
        const passo = agora => { const d = Math.min(agora - ult, 40); ult = agora; p.scrollLeft -= vx * d; p.scrollTop -= vy * d;
          const f = Math.pow(.93, d / 16); vx *= f; vy *= f; inercia = Math.hypot(vx, vy) > .03 ? requestAnimationFrame(passo) : 0; };
        inercia = requestAnimationFrame(passo);
      }
    }
    g = null;
  };
  p.addEventListener("pointerup", solta); p.addEventListener("pointercancel", solta);
  p.addEventListener("dblclick", e => { if(lupa && tipo === "mouse"){ e.preventDefault(); lupaAlterna(e.clientX, e.clientY); } });
  p.addEventListener("wheel", e => {
    if(!lupa) return; para(); some();
    if(!e.ctrlKey) return;                     /* roda sozinha rola; com Ctrl (ou pinça no touchpad) dá zoom */
    e.preventDefault(); lupaZoom(lupa.escala * Math.exp(-e.deltaY * (e.deltaMode ? .06 : .0025)), e.clientX, e.clientY);
  }, { passive:false });
}
window.addEventListener("resize", () => { if(!lupa || !lupa.natW) return; const rel = lupa.escala / lupa.ajuste; lupaLimites(); lupaZoom(rel * lupa.ajuste, null, null, true); });
/* Teclado: com a lupa aberta, as teclas são dela (o simulado não muda de questão por baixo); Z abre no simulado */
document.addEventListener("keydown", e => {
  if(!lupa){
    const t = e.target, digitando = /INPUT|TEXTAREA|SELECT/.test(t.tagName || "") && t.type !== "radio";
    if((e.key === "z" || e.key === "Z") && !e.ctrlKey && !e.metaKey && !e.altKey && !digitando && sim && location.hash === "#/simulado" && !$("#modal")){
      e.preventDefault(); e.stopPropagation(); lupaSimulado(); }
    return;
  }
  e.stopPropagation();
  const el = $("#lupa"), k = e.key;
  if(k === "Escape"){ e.preventDefault(); fecharLupa(); return; }
  if(k === "Tab"){
    const f = [...el.querySelectorAll('button:not(:disabled),input:not(:disabled),[tabindex="0"]')].filter(x => x.offsetParent !== null && !(x.type === "radio" && !x.checked && el.querySelector('input[name="lupa-alt"]:checked')));
    if(!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if(e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); }
    else if(!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); }
    return;
  }
  if(e.altKey || e.metaKey) return;
  if(k === "+" || k === "="){ e.preventDefault(); lupaZoom(lupa.escala * 1.25); }
  else if(k === "-" || k === "_"){ e.preventDefault(); lupaZoom(lupa.escala / 1.25); }
  else if(k === "0"){ e.preventDefault(); lupaZoom(lupa.ajuste); }
  else if(!e.ctrlKey && lupa.modo === "sim" && /^[a-e]$/i.test(k) && !e.repeat){ e.preventDefault(); lupaResponder(k.toUpperCase()); }
}, true);

/* ---------- 10. Resultado ---------- */
vResultado = function(id){
  const u = usuarioAtual(), r = resultados().find(x => x.id === id && u && x.userId === u.id);   // RN16
  if(!r) return `${cab("Resultado", "Resultado")}<div class="msg err">Resultado não encontrado.</div><p><a href="#/simulados">Voltar aos simulados</a></p>`;
  if(!r.itens){   // plano grátis: a correção vem do servidor quando o estudante abre o resultado
    api("GET", "/resultados/" + r.id).then(x => { Object.assign(r, x.resultado); if(location.hash === "#/resultado/" + r.id) render(); },
      e => { avisaErro(e); const c = $("#res-espera"); if(c) c.innerHTML = `Não foi possível abrir a correção. <button type="button" class="link-btn" onclick="render()">Tentar de novo</button>`; });
    return `${cab("Resultado", "Resultado")}<p class="muted" id="res-espera" role="status">Carregando a correção…</p>`;
  }
  const tp = {}; r.itens.forEach(i => { const x = tp[i.assunto] ||= { total:0, ac:0, er:0 }; x.total++; i.ok ? x.ac++ : x.er++; });
  const sg = r.er ? sugestoes(tp, 4) : null, errou = r.er - r.branco, ap = pct(r.ac, r.total), seg = r.seg || 0;
  const qd = n => QS.find(z => z.n === n), sec = contador();
  const estado = i => i.ok ? ["ok", "Acertou"] : i.marcada ? ["er", "Errou"] : ["br", "Em branco"];
  const faixa = [["ok", r.ac], ["er", errou], ["br", r.branco]].filter(x => x[1]).map(([c, v]) => `<i class="${c}" style="flex:${v}"></i>`).join("");
  return `<header class="res-cab">
    <p class="kicker">Resultado · ${fmtData(r.data)} · Simulado ${nomeSim(r.total).toLowerCase()} de ${r.total}</p>
    <div class="res-placar-l">
      <h1 class="res-placar"><span class="sr-only">Você acertou </span>${r.ac}<span class="de">/${r.total}</span><span class="sr-only"> questões</span></h1>
      <p class="res-ap"><b>${ap}%</b> de aproveitamento</p>
    </div>
    <div class="res-faixa" aria-hidden="true">${faixa}</div>
    <div class="numeros">
      <div><b>${dois(r.ac)}</b><span>acertos</span></div><div><b>${dois(errou)}</b><span>erros</span></div><div><b>${dois(r.branco)}</b><span>em branco</span></div>
      <div><b>${fmtTempo(seg)}</b><span>de ${fmtTempo(r.total * 180)} recomendados</span></div><div><b>${fmtTempo(Math.round(seg / r.total))}</b><span>por questão</span></div>
    </div>
    <div class="row noprint res-acoes"><a class="btn" href="#/simulados">Novo simulado <span class="seta" aria-hidden="true">→</span></a><a class="btn sec" href="#/desempenho">Ver desempenho</a></div>
  </header>
  <section class="secao" aria-labelledby="h-cartao">${secaoT(sec(), "Cartão-resposta corrigido", "Toque para revisar", "h-cartao")}
    <ol class="gabarito-grade">${r.itens.map((i, k) => { const [c, t] = estado(i); return `<li><button type="button" class="gc ${c}" onclick="abreQuestao(${k})"><span class="gc-n">${dois(k + 1)}</span><span class="sr-only">: ${t.toLowerCase()}. Sua resposta: </span><span class="gc-m">${i.marcada || "–"}</span><span class="sr-only">. </span><span class="gc-g"><span aria-hidden="true">gab </span><span class="sr-only">Gabarito: </span>${i.gab}</span></button></li>`; }).join("")}</ol>
    <p class="legenda"><span class="lgi"><span class="lg ok"></span>Acertou</span><span class="lgi"><span class="lg er"></span>Errou</span><span class="lgi"><span class="lg br"></span>Em branco</span><span class="lgi">Cada casa: número, sua resposta e gabarito</span></p>
  </section>
  <div class="duas">
    <section class="secao" aria-labelledby="h-ass">${secaoT(sec(), "Por assunto", "", "h-ass")}${barraTopicos(tp)}</section>
    <section class="secao" aria-labelledby="h-rev">${secaoT(sec(), r.er ? "Para revisar" : "Parabéns", "", "h-rev")}
      ${r.er ? (sg.lista.length ? `<div class="vgrid">${sg.lista.map(cardVideo).join("")}</div>` : `<div class="empty">Ainda não há vídeo-aulas cadastradas para esses assuntos.</div>`)
             : `<p class="lead">Você acertou tudo. Continue praticando com um simulado maior.</p>`}</section>
  </div>
  <section class="secao" aria-labelledby="h-qaq">${secaoT(sec(), "Revisão questão a questão", "", "h-qaq")}
    ${r.itens.map((i, k) => { const [c, t] = estado(i), qq = qd(i.n) || { n:i.n, ano:i.ano }; return `<details class="rv ${c}" id="rv-${k}"><summary>
      <span class="rv-n">${dois(k + 1)}</span><span class="pill ${c === "ok" ? "g" : c === "er" ? "r" : ""}">${t}</span>
      <span class="rv-resp">Sua resposta: <b>${i.marcada || "–"}</b> · Gabarito: <b>${i.gab}</b></span><span class="rv-meta">ENEM ${i.ano} · ${esc(nomeAssunto(i.assunto))}</span></summary>
      <div class="in"><div class="q-cab"><span></span><button class="btn sec pq q-ampliar" type="button" onclick="lupaRevisao('${r.id}',${k})">${ICONE_LUPA}Ampliar<span class="sr-only"> a questão ${k + 1} (zoom)</span></button></div>
        <figure class="doc"><img loading="lazy" decoding="async" src="${urlImg(qq)}" data-n="${qq.n}" alt="Questão ${k + 1} (ENEM ${i.ano}, número ${qq.num || i.n})" onclick="lupaRevisao('${r.id}',${k})" onload="questaoCarregou(this)" onerror="imgQuestaoFalhou(this)"></figure></div></details>`; }).join("")}
  </section>`;
};
function abreQuestao(k){ const d = document.getElementById("rv-" + k); if(!d) return; d.open = true; d.scrollIntoView({ behavior:matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block:"start" }); d.querySelector("summary").focus({ preventScroll:true }); }

/* ---------- 11. Perfil (desempenho, foto e sugestões) ---------- */
function fotoDe(id){ return sessao && sessao.id === id ? D.foto : ""; }
function avatarHtml(u, cls = "", decorativo = false){
  const f = fotoDe(u.id);
  return `<span class="avatar ${cls}"${decorativo ? ' aria-hidden="true"' : ""}>${f ? `<img src="${f}" alt="">` : esc(u.nome.trim().charAt(0).toUpperCase())}</span>`;
}
function trocaFoto(inp){
  const f = inp.files[0]; if(!f) return;
  if(!/^image\//.test(f.type)) return toast("Escolha um arquivo de imagem.");
  const im = new Image(), url = URL.createObjectURL(f);
  im.onload = () => {
    const s = 192, c = document.createElement("canvas"), m = Math.min(im.width, im.height); c.width = c.height = s;
    c.getContext("2d").drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, s, s);
    const foto = c.toDataURL("image/jpeg", .85); URL.revokeObjectURL(url);
    api("PUT", "/foto", { foto }).then(() => { D.foto = foto; render(); toast("Foto atualizada."); }, avisaErro);
  };
  im.src = url;
}
const hb = (nome, ac, tt) => { const p = pct(ac, tt); return `<div class="hb"><span>${esc(nome)}</span><div class="bar${p < 50 ? " r" : p < 70 ? " a" : ""}"><i style="width:${p}%"></i></div><b>${p}%</b></div>`; };
function graficosPerfil(u, rs, st, sec){
  if(!rs.length) return `<div class="empty perfil-vazio"><b>Suas estatísticas aparecem aqui.</b> Faça o primeiro simulado para ver evolução, ritmo e o que revisar. <a href="#/simulados">Ir para os simulados</a></div>`;
  if(D.plano.tipo !== "pago") return `<section class="secao" aria-labelledby="h-evo">${secaoT(sec(), "Análise completa", "Plano pago", "h-evo")}
    <div class="primeiro bloco-escuro"><p><b>Veja como você está evoluindo.</b> A análise completa mostra a evolução nos simulados, o seu ritmo por questão, o resultado por edição do ENEM e o que melhorar primeiro.</p>
      <button class="btn" type="button" onclick="verPlanos()">Ver planos <span class="seta" aria-hidden="true">→</span></button></div></section>`;
  const ord = rs.slice().sort((a, b) => String(a.data).localeCompare(String(b.data))), ult = ord.slice(-8), val = r => pct(r.ac, r.total);
  const colunas = `<div class="colunas" role="img" aria-label="Aproveitamento nos últimos ${ult.length} simulados: ${ult.map(val).join("%, ")}%. Meta de 70%.">
      <span class="colunas-meta" style="bottom:70%"><span>meta 70%</span></span>
      ${ult.map((r, i) => `<span class="col${i === ult.length - 1 ? " atual" : ""}" style="--h:${Math.max(val(r), 2)}%"><b>${val(r)}%</b><i></i><span>${new Date(r.data).toLocaleDateString("pt-BR", { day:"2-digit", month:"2-digit" })}</span></span>`).join("")}</div>`;
  const ed = {}; rs.forEach(r => (r.itens || []).forEach(i => { const e = ed[i.ano] = ed[i.ano] || { ac:0, t:0 }; e.t++; if(i.ok) e.ac++; }));
  const seg = rs.reduce((s, r) => s + (r.seg || 0), 0), nq = rs.reduce((s, r) => s + r.total, 0), mq = Math.round(seg / Math.max(nq, 1));
  const br = rs.reduce((s, r) => s + (r.branco || 0), 0), geral = pct(rs.reduce((s, r) => s + r.ac, 0), nq), dicas = [];
  if(geral < 50) dicas.push("Seu aproveitamento geral está abaixo de 50%. Comece pelas vídeo-aulas dos assuntos básicos e refaça os erros.");
  else if(geral >= 70) dicas.push("Bom aproveitamento. Treine as questões mais difíceis para subir sua nota.");
  if(mq > 180) dicas.push(`Você leva em média ${fmtTempo(mq)} por questão, acima dos 3 minutos recomendados. Treine resolver mais rápido e deixe as mais demoradas para o final.`);
  else if(mq && mq < 90 && geral < 60) dicas.push("Você responde rápido demais para o seu nível de acertos. Leia o enunciado com calma.");
  if(pct(br, nq) >= 10) dicas.push(`Você deixou ${pct(br, nq)}% das questões em branco. Tente eliminar alternativas e responder todas.`);
  topicosDificeis(st.topicos).slice(0, 3).forEach(d => dicas.push(`Reforce ${nomeAssunto(d.id)}: veja as vídeo-aulas deste assunto.`));
  if(ult.length > 1){ const d = val(ult[ult.length - 1]) - val(ult[ult.length - 2]); dicas.push(d >= 0 ? `Seu último simulado foi ${d} ponto(s) percentual(is) melhor que o anterior. Continue assim.` : `Seu último simulado ficou ${-d} ponto(s) percentual(is) abaixo do anterior. Revise os erros dele.`); }
  const ritmoP = Math.min(100, Math.round(mq / 180 * 100));
  return `<section class="secao" aria-labelledby="h-evo">${secaoT(sec(), "Evolução", `Últimos ${ult.length} simulados`, "h-evo")}${colunas}</section>
    <div class="duas">
      <section class="secao" aria-labelledby="h-rit">${secaoT(sec(), "Ritmo", "Recomendado: 03:00 por questão", "h-rit")}
        <div class="ritmo"><b class="${mq > 180 ? "er-c" : ""}">${fmtTempo(mq)}</b><span>tempo médio por questão</span>
        <div class="bar${mq > 180 ? " r" : ""}"><i style="width:${ritmoP}%"></i></div>
        <p class="small muted">${rs.length} simulado(s) · ${pct(br, nq)}% das questões em branco</p></div></section>
      <section class="secao" aria-labelledby="h-ed">${secaoT(sec(), "Por edição", "", "h-ed")}${Object.entries(ed).sort((a, b) => b[0] - a[0]).map(([a, e]) => hb("ENEM " + a, e.ac, e.t)).join("")}</section>
    </div>
    <section class="secao" aria-labelledby="h-mel">${secaoT(sec(), "Onde melhorar", "", "h-mel")}<ol class="dicas">${dicas.map(d => `<li>${d}</li>`).join("")}</ol></section>`;
}
vDesempenho = function(){
  const u = usuarioAtual(); if(!u){ sair(); return ""; }
  const st = statsAluno(u.id), rs = resultados().filter(r => r.userId === u.id), hist = rs.slice().reverse();
  const dif = topicosDificeis(st.topicos), sg = sugestoes(st.topicos, 4), sec = contador();
  const desde = u.criado ? new Date(u.criado).toLocaleDateString("pt-BR", { month:"long", year:"numeric" }) : "";
  return `<header class="perfil-cab">
    <label class="perfil-foto" title="Trocar foto">${avatarHtml(u, "g")}<input type="file" accept="image/*" class="sr-only" onchange="trocaFoto(this)"><span>Trocar foto</span></label>
    <div class="perfil-id">
      <p class="kicker">Perfil${desde ? " · desde " + desde : ""}</p>
      <h1 class="titulo-pg perfil-nome">${esc(u.nome)}</h1>
      <p class="perfil-email">${esc(u.email)}</p>
      ${linhaPlano()}
      <div class="row noprint"><button class="btn sec pq" type="button" onclick="window.print()">Imprimir relatório</button><button class="btn sec pq" type="button" onclick="trocarSenha()">Trocar senha</button><button class="btn sec pq" type="button" onclick="sair()">Sair da conta</button></div>
    </div>
  </header>
  <p class="so-impressao">Relatório de ${esc(u.nome)} · gerado em ${fmtData(new Date().toISOString())}</p>
  <div class="numeros perfil-num">
    <div><b>${dois(st.simulados)}</b><span>simulados</span></div><div><b>${st.resp}</b><span>questões respondidas</span></div>
    <div><b>${st.ac}</b><span>acertos</span></div><div><b>${st.er}</b><span>erros e em branco</span></div><div><b>${pct(st.ac, st.resp)}<small>%</small></b><span>aproveitamento</span></div>
  </div>
  ${graficosPerfil(u, rs, st, sec)}
  <div class="duas">
    <section class="secao" aria-labelledby="h-pa">${secaoT(sec(), "Por assunto", "", "h-pa")}${barraTopicos(st.topicos)}</section>
    <section class="secao" aria-labelledby="h-dif">${secaoT(sec(), "Maiores dificuldades", "", "h-dif")}
      ${dif.length ? `<ol class="dificuldades">${dif.slice(0, 5).map(d => `<li><b>${esc(nomeAssunto(d.id))}</b><span>${d.er} erro(s) em ${d.total} · ${pct(d.er, d.total)}% de erro</span></li>`).join("")}</ol>` : `<div class="empty">Nenhuma dificuldade identificada ainda.</div>`}
      <h3 class="sub">Vídeo-aulas sugeridas</h3>
      ${sg.lista.length ? `<div class="vgrid">${sg.lista.slice(0, 4).map(cardVideo).join("")}</div>` : `<p class="muted small">Sem vídeos disponíveis.</p>`}</section>
  </div>
  <section class="secao" aria-labelledby="h-hist">${secaoT(sec(), "Histórico de simulados", `${rs.length} registro(s)`, "h-hist")}
    ${hist.length ? `<ol class="hist">${hist.map(r => `<li><span class="hist-d">${fmtData(r.data)}</span><span class="hist-t">${r.total} questões</span>
      <span class="hist-p"><b>${r.ac}</b>/${r.total} · ${pct(r.ac, r.total)}%</span><span class="bar"><i style="width:${pct(r.ac, r.total)}%"></i></span>
      <a class="noprint" href="#/resultado/${r.id}">Detalhes<span class="sr-only"> do simulado de ${fmtData(r.data)}</span> →</a></li>`).join("")}</ol>`
      : `<div class="empty">Você ainda não realizou simulados. <a href="#/simulados">Começar agora</a></div>`}</section>
  ${sugestoesCard(sec())}`;
};

/* Sugestões dos alunos */
const TIPOS_SUG = ["Aula ou vídeo-aula", "Assunto de matemática", "Questões", "Design ou funcionamento do site", "Outro"];
function sugestoesCard(n = "08"){ return `<section class="secao noprint" id="sugestoes" aria-labelledby="h-sug">${secaoT(n, "Sugestões", "Fale com a equipe", "h-sug")}
  <div class="sug-form"><p class="muted">Sentiu falta de uma aula, de um assunto ou de algum recurso? Conte para a equipe.</p>
  <form onsubmit="return enviaSugestao(event)"><label class="f" for="sg-t">Sobre o quê?</label>
  <select id="sg-t">${TIPOS_SUG.map(t => `<option>${t}</option>`).join("")}</select>
  <label class="f" for="sg-x">Sua sugestão</label><textarea id="sg-x" rows="3" maxlength="600" required></textarea>
  <button class="btn" type="submit" style="margin-top:16px">Enviar sugestão</button></form></div></section>`; }
function enviaSugestao(e){
  e.preventDefault(); const u = usuarioAtual(); if(!u) return false;
  api("POST", "/sugestoes", { tipo:$("#sg-t").value, texto:$("#sg-x").value }).then(() => { e.target.reset(); toast("Sugestão enviada. Obrigado!"); }, avisaErro);
  return false;
}

/* ---------- 12. Biblioteca de vídeo-aulas ---------- */
const FONTES = [
  { nome:"Portal da Matemática OBMEP", url:"https://www.youtube.com/@portalmatematicaobmep", txt:"O canal de todas as aulas desta biblioteca, do IMPA e da OBMEP, do 6º ano ao ensino médio." },
  { nome:"Portal da OBMEP", url:"https://portaldaobmep.impa.br/", txt:"Os mesmos módulos com material teórico, exercícios resolvidos, cadernos de exercícios e testes." },
  { nome:"POTI · Polos Olímpicos de Treinamento Intensivo", url:"http://poti.impa.br/", txt:"Aulas e apostilas do IMPA para quem quer ir além do ENEM." },
  { nome:"Clubes de Matemática da OBMEP", url:"http://clubes.obmep.org.br/", txt:"Desafios, salas de problemas e atividades para estudar em grupo." },
  { nome:"PIC OBMEP no YouTube", url:"https://www.youtube.com/PICOBMEP", txt:"Aulas do Programa de Iniciação Científica da OBMEP." }
];
/* Vídeos que o YouTube indica como inexistentes (miniatura padrão de 120 px) somem da lista dos estudantes.
   A marca fica neste navegador; o admin vê o aviso na página de vídeo-aulas. */
const CHAVE_INDISP = "ifenem_vid_indisponivel";
let INDISP = new Set();
try { INDISP = new Set(JSON.parse(localStorage.getItem(CHAVE_INDISP) || "[]")); } catch(e){}
const visivel = v => v.ok !== false && !!ytId(v.url) && !INDISP.has(ytId(v.url));
const visiveis = b => b.videos.filter(visivel);
const modulosDe = b => (CATALOGO[b.id] || {}).modulos || [];
function vidMini(img){
  if(!(img.naturalWidth > 0 && img.naturalWidth <= 120)) return;
  const c = img.closest("[data-yt]"), id = c && c.dataset.yt; if(!id) return;
  if(!INDISP.has(id)){ INDISP.add(id); try { localStorage.setItem(CHAVE_INDISP, JSON.stringify([...INDISP])); } catch(e){} }
  if(!ehAdmin() && c.classList.contains("vid")) c.hidden = true;
}
function aulaCard(v, rotulo){
  const id = ytId(v.url);
  return `<button class="vid" type="button" data-yt="${id}" onclick="abrirAula(this.dataset.yt)">
    <span class="th"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" decoding="async" onload="vidMini(this)" onerror="this.remove()"></span>
    <span class="t">${rotulo ? `<span class="vid-n">${rotulo}</span>` : ""}<span class="vid-titulo">${esc(v.titulo)}</span>${v.bloco ? `<span class="muted">${esc(v.bloco.nome)}</span>` : ""}</span></button>`;
}
cardVideo = v => aulaCard(v, "");
/* Sugestões: as primeiras aulas (na ordem de estudo) dos assuntos em que o estudante mais erra,
   alternando os assuntos: com um só assunto difícil, vêm as aulas 1, 2, 3...; com dois, 1 de cada, depois 2 de cada */
sugestoes = function(topicos, max = 6){
  const dif = topicosDificeis(topicos).map(d => ({ d, b:bloco(d.id) })).filter(x => x.b), lista = [];
  for(let k = 0; lista.length < max && dif.some(x => visiveis(x.b)[k]); k++)
    dif.forEach(({ d, b }) => { const v = visiveis(b)[k]; if(v && lista.length < max) lista.push({ ...v, bloco:b, motivo:d }); });
  if(lista.length) return { geral:false, lista };
  const g = []; BL.forEach(b => { const v = visiveis(b)[0]; if(v) g.push({ ...v, bloco:b }); });
  return { geral:true, lista:g.slice(0, max) };
};
/* Modal da aula: mostra a posição no assunto e leva à aula anterior ou à próxima sem fechar */
function abrirAula(id, foco){
  const b = BL.find(x => x.videos.some(v => ytId(v.url) === id));
  if(!sessao) return convidaConta(id, b);
  const vs = b ? visiveis(b) : [], i = vs.findIndex(v => ytId(v.url) === id);
  const v = i >= 0 ? vs[i] : (b && b.videos.find(x => ytId(x.url) === id)) || { titulo:"Vídeo-aula" };
  const ant = i > 0 ? vs[i - 1] : null, prox = i >= 0 && i < vs.length - 1 ? vs[i + 1] : null;
  const passo = (x, txt, cls) => x ? `<button class="btn sec pq ${cls}" type="button" onclick="abrirAula('${ytId(x.url)}','${cls}')">${txt}</button>` : `<span class="${cls}"></span>`;
  const navegando = !!foco && !!$("#modal"), origem = modal.antes;
  modal(`<div class="aula-topo"><div><p class="aula-k mono">${b ? `${i >= 0 ? `Aula ${dois(i + 1)} de ${dois(vs.length)} · ` : ""}${esc(b.nome)}` : "Vídeo-aula"}</p>
      <h3 id="aula-t">${esc(v.titulo)}</h3></div><button class="btn sec pq" type="button" onclick="fechaModal()">Fechar <span aria-hidden="true">✕</span></button></div>
    <iframe class="ytf" src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${esc(v.titulo)}" allowfullscreen allow="accelerometer; encrypted-media; picture-in-picture"></iframe>
    <div class="aula-nav">${passo(ant, '<span aria-hidden="true">←</span> Aula anterior', "aula-ant")}
      <a class="small" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${id}">Abrir no YouTube<span class="sr-only"> (abre em nova aba)</span> ↗</a>
      ${passo(prox, 'Próxima aula <span aria-hidden="true">→</span>', "aula-prox")}</div>
    ${v.fonte ? `<p class="aula-fonte small muted">Fonte: ${esc(v.fonte)}</p>` : ""}`, "aula-modal");
  if(navegando){ modal.antes = origem;   /* ao fechar, o foco volta ao cartão que abriu a primeira aula */
    const f = $(`#modal .btn.${foco}`) || $("#modal .aula-nav .btn"); if(f) f.focus({ preventScroll:true }); }
}
abrirVideo = id => abrirAula(id);
/* Visitante vê a lista toda. Para assistir, basta a conta gratuita. */
function convidaConta(id, b){
  const v = b && b.videos.find(x => ytId(x.url) === id); if(!v) return;
  modal(`<h3>Crie sua conta para assistir</h3>
    <p><b>${esc(v.titulo)}</b></p>
    <p>O cadastro é gratuito e as vídeo-aulas não têm custo. Depois de entrar, a aula abre em seguida.</p>
    <div class="row"><button class="btn" type="button" onclick="irParaConta('cadastro','${id}','${b.id}')">Criar conta grátis</button><button class="btn sec" type="button" onclick="irParaConta('login','${id}','${b.id}')">Já tenho conta</button><button class="btn sec" type="button" onclick="fechaModal()">Voltar</button></div>`, "sm");
}
function irParaConta(tela, id, bloco){ aulaPedida = { id, bloco }; vLogin.modo = "aluno"; fechaModal(); location.hash = "#/" + tela; }
const conviteVideos = () => sessao ? "" : `<div class="retomar bloco-lima"><p><b>Dê uma olhada à vontade.</b> Para assistir, crie uma conta grátis.</p>
    <div class="row"><a class="btn" href="#/cadastro">Criar conta grátis</a><a class="btn sec" href="#/login">Entrar</a></div></div>`;
const linkVideos = `<p class="auth-rodape"><a href="#/videos">Ver a lista de vídeo-aulas sem entrar</a></p>`;
const termoBusca = b => b.nome.split("·").pop().split("(")[0].trim();
const buscaObmep = b => "https://www.youtube.com/@portalmatematicaobmep/search?query=" + encodeURIComponent(termoBusca(b));
const FORMULARIO = n => `<section class="secao" aria-labelledby="h-form">${secaoT(n, "Formulário de Matemática", "PDF · 3 páginas", "h-form")}
  <div class="form-grade">
    <div class="form-txt bloco-escuro">
      <p class="form-grande" aria-hidden="true">f(x)</p>
      <p>As principais fórmulas do ENEM por assunto: porcentagem e juros, razão, funções, progressões, geometria plana e espacial, trigonometria, contagem, probabilidade e estatística.</p>
      <div class="row"><a class="btn" href="pdf/formulario-enem.pdf" download>Baixar PDF</a><a class="btn sec" href="pdf/formulario-enem.pdf" target="_blank" rel="noopener">Abrir em nova aba</a></div>
    </div>
    <div class="pdf-box"><iframe src="pdf/formulario-enem.pdf" title="Formulário de Matemática (PDF)" loading="lazy"></iframe></div>
  </div></section>`;
const AULAS_NA_VISAO_GERAL = 4;
vVideos = function(sel){
  const u = usuarioAtual(), st = u ? statsAluno(u.id) : { topicos:{} }, dif = topicosDificeis(st.topicos).map(d => d.id), sg = sugestoes(st.topicos, 4);
  const total = BL.reduce((s, b) => s + visiveis(b).length, 0), sec = contador();
  const blocoHtml = b => { const vs = visiveis(b), idx = BL.indexOf(b), mostra = sel ? vs : vs.slice(0, AULAS_NA_VISAO_GERAL), mods = modulosDe(b);
    return `<section class="bib-bloco prop-${idx % 4}${vs.length ? "" : " vazio"}" id="b-${b.id}" aria-labelledby="bt-${b.id}">
      <figure class="bib-img duotone"><img src="${imgAssunto(b, idx)}" alt="" loading="lazy" decoding="async" onerror="${semFoto}"></figure>
      <div class="bib-conteudo">
        <p class="bib-n">${dois(idx + 1)} · ${vs.length} ${vs.length === 1 ? "aula" : "aulas"}${mods.length ? ` · ${esc(FONTE_OBMEP)}` : ""}</p>
        <h2 id="bt-${b.id}" class="bib-t">${esc(b.nome)}</h2>
        ${dif.includes(b.id) ? `<p><span class="pill r">Recomendado para você</span></p>` : ""}
        ${vs.length ? `${sel ? `<p class="bib-ordem">Siga a ordem: comece pela Aula 01. Com o vídeo aberto, o botão “Próxima aula” leva à seguinte.</p>` : ""}
          <div class="vgrid${sel ? "" : " resumo"}">${mostra.map((v, i) => aulaCard(v, `Aula ${dois(i + 1)}`)).join("")}</div>
          ${!sel && vs.length > mostra.length ? `<a class="btn sec bib-mais" href="#/videos/${b.id}">Ver as ${vs.length} aulas<span class="sr-only"> de ${esc(b.nome)}</span> <span class="seta" aria-hidden="true">→</span></a>` : ""}`
          : `<p class="empty">Vídeo-aulas deste assunto em breve.</p>`}
        ${mods.length
          ? `<p class="bib-portal"><span class="bib-portal-k">No Portal da OBMEP, com teoria e exercícios:</span> ${mods.map(([n, nome]) => `<a href="${URL_MODULO}${n}" target="_blank" rel="noopener">${esc(nome)}<span class="sr-only"> (abre em nova aba)</span></a>`).join('<span class="bib-sep" aria-hidden="true"> · </span>')}</p>`
          : `<a class="link-fonte" href="${buscaObmep(b)}" target="_blank" rel="noopener">Buscar "${esc(termoBusca(b))}" no Portal da Matemática OBMEP <span aria-hidden="true">→</span></a>`}
      </div></section>`; };
  return `${cab("Vídeo-aulas", `Biblioteca · ${total} vídeo-aulas · ${BL.length} assuntos`, "Os conteúdos mais cobrados no ENEM, por assunto e na ordem de estudo. As aulas são do Portal da Matemática OBMEP (IMPA), gratuitas, e abrem aqui mesmo.")}
  ${conviteVideos()}
  <nav class="chips" aria-label="Assuntos">${BL.map(b => `<a class="chip${sel === b.id ? " on" : ""}" href="#/videos/${b.id}"${sel === b.id ? ' aria-current="page"' : ""}>${esc(b.nome)} <span class="mono">${visiveis(b).length}</span></a>`).join("")}${sel ? `<a class="chip" href="#/videos">Ver todos</a>` : ""}</nav>
  ${!sel && sg.lista.length ? `<section class="secao" aria-labelledby="h-sg">${secaoT(sec(), sg.geral ? "Para começar" : "Sugeridas para você", sg.geral ? "Uma aula por assunto" : "Pelos seus erros", "h-sg")}<div class="vgrid">${sg.lista.map(cardVideo).join("")}</div></section>` : ""}
  ${!sel ? FORMULARIO(sec()) : ""}
  ${!sel ? `<section class="secao" aria-labelledby="h-fontes">${secaoT(sec(), "Fontes abertas", "Instituições públicas", "h-fontes")}
    <ul class="fontes">${FONTES.map(f => `<li><a href="${f.url}" target="_blank" rel="noopener"><b>${f.nome}</b><span>${f.txt}</span><span class="fontes-a" aria-hidden="true">→</span></a></li>`).join("")}</ul></section>` : ""}
  <div class="bib">${BL.filter(b => !sel || b.id === sel).map(blocoHtml).join("")}</div>`;
};

/* ---------- 13. Avisos ---------- */
vNotificacoes = function(){
  const u = usuarioAtual(), ns = notifs().filter(n => n.userId === u.id).reverse();
  window.__novas = new Set(ns.filter(n => !n.lida).map(n => n.id));
  const novas = window.__novas.size;
  return `${cab("Avisos", `Avisos · ${novas ? novas + " novo(s)" : "tudo lido"}`)}
  ${ns.length ? `<ol class="avisos">${ns.map(n => `<li class="aviso${n.lida ? "" : " novo"}"><span class="aviso-d">${fmtData(n.data)}</span>
      <div class="aviso-c"><h2 class="aviso-t">${esc(n.titulo)}</h2><p>${esc(n.texto)}</p>${n.link ? `<a href="${esc(n.link)}">Ver mais →</a>` : ""}</div>
      ${n.lida ? "" : '<span class="pill g">Novo</span>'}</li>`).join("")}</ol>`
   : `<div class="empty">Nenhum aviso por enquanto. Conclua um simulado para receber sugestões de estudo.</div>`}`;
};

/* ---------- 14. Administração: perfis de acesso e telas ---------- */
const TIPOS_ADMIN = { geral:"Administrador geral", professor:"Professor (questões e vídeo-aulas)", monitor:"Monitor (somente leitura)" };
const TIPOS_ADMIN_CURTO = { geral:"Admin geral", professor:"Professor", monitor:"Monitor" };
const PERMISSOES = { geral:["visao", "estudantes", "questoes", "videos", "config"], professor:["visao", "estudantes", "questoes", "videos"], monitor:["visao", "estudantes"] };
const tipoAdmin = () => ehAdmin() ? (sessao.tipo || "geral") : null;
const pode = k => !ehAdmin() || PERMISSOES[tipoAdmin()].includes(k);
const negado = () => `<div class="msg err" role="alert">Seu perfil de acesso não permite abrir esta área.</div>`;
function menuAdmin(){
  const t = tipoAdmin(), h = location.hash;
  $("#menu").innerHTML = NAV_ADMIN.filter(([k]) => PERMISSOES[t].includes(k)).map(([k, rot, ic]) => { const on = h.startsWith("#/admin/" + k);
    return `<a class="${on ? "on" : ""}" href="#/admin/${k}"${on ? ' aria-current="page"' : ""}>${ico(ic)}<span class="rot">${rot}</span></a>`; }).join("");
  $("#user-chip").innerHTML = `<span class="quem"><small>${esc(TIPOS_ADMIN_CURTO[t])}</small><b>${esc(sessao.nome)}</b></span><button class="sair" type="button" onclick="sair()" aria-label="Sair">${ico("sair")}<span>Sair</span></button>`;
}
/* troca o primeiro <h1> das telas do app.js pelo cabeçalho editorial */
const comCab = (html, kicker, titulo) => html.replace(/<h1>(.*?)<\/h1>/, (m, t) => cab(titulo || t, kicker));
const kAdmin = () => `Administração · ${TIPOS_ADMIN_CURTO[tipoAdmin()] || ""}`;
const _aQuestoes = aQuestoes, _aVideos = aVideos, _aConfig = aConfig, _aVisao = aVisao, _aEstudantes = aEstudantes;
const minhaConta = () => `<section class="card" aria-labelledby="h-mc"><h2 id="h-mc">Minha conta</h2><p class="muted small">Você entrou como ${esc(sessao.nome)}.</p><button class="btn sec" type="button" onclick="trocarSenha()">Trocar senha</button></section>`;
aVisao = (...a) => comCab(_aVisao(...a), kAdmin(), "Painel") + sugestoesAdmin() + minhaConta();
const thAcoes = h => h.replace(/<th( class="noprint")?><\/th>/g, '<th$1><span class="sr-only">Ações</span></th>');
function removerVideo(bi, vi){
  if(!confirm("Remover este vídeo?")) return;
  const x = BL[bi].videos.splice(vi, 1)[0]; if(x) REMOVIDOS.add(x.url);
  salvarDados(); render();
}
function restaurarVideos(){ REMOVIDOS.clear(); salvarDados().then(ok => { if(ok) toast("Vídeos do catálogo restaurados."); }); render(); }
function conferirVideos(){ INDISP.clear(); try { localStorage.removeItem(CHAVE_INDISP); } catch(e){} render(); toast("As miniaturas serão conferidas de novo."); }
const notaCatalogo = () => {
  const nCat = Object.values(CATALOGO).reduce((s, c) => s + (c.videos || []).length, 0);
  return `<p class="muted small">${nCat ? `${nCat} vídeos vêm do catálogo <code>js/videoaulas.js</code> (${esc(FONTE_OBMEP)}), na ordem de estudo. ` : ""}Os vídeos que você acrescentar aqui aparecem depois dos do catálogo.</p>
    ${REMOVIDOS.size ? `<p class="msg">${REMOVIDOS.size} ${REMOVIDOS.size === 1 ? "vídeo do catálogo foi removido" : "vídeos do catálogo foram removidos"} do site. <button class="btn sec pq" type="button" onclick="restaurarVideos()">Restaurar</button></p>` : ""}
    ${INDISP.size ? `<p class="msg warn">${INDISP.size} ${INDISP.size === 1 ? "vídeo parece" : "vídeos parecem"} não existir mais no YouTube (miniatura padrão) e ${INDISP.size === 1 ? "está escondido" : "estão escondidos"} dos estudantes neste navegador. Confira o link e remova ou substitua. <button class="btn sec pq" type="button" onclick="conferirVideos()">Conferir de novo</button></p>` : ""}`;
};
aVideos = (...a) => !pode("videos") ? negado() : [...INDISP].reduce((h, id) => h.split(`href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">abrir ↗</a>`)
    .join(`href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">abrir ↗</a> <span class="pill r">indisponível no YouTube?</span>`),
  thAcoes(comCab(_aVideos(...a), kAdmin())))
  .replace("(RNF11).</p>", () => "(RNF11).</p>" + notaCatalogo())
  .replace(/onclick="delVid\(/g, 'onclick="removerVideo(')
  .replace(/placeholder="Título da aula"/g, 'placeholder="Título da aula" aria-label="Título da aula"')
  .replace(/placeholder="https:\/\/www\.youtube\.com\/watch\?v=\.\.\."/g, 'placeholder="https://www.youtube.com/watch?v=..." aria-label="Link do YouTube"')
  .replace('placeholder="Ícone (emoji)"', 'placeholder="Ícone (opcional)" aria-label="Ícone (opcional)"')
  .replace('placeholder="Nome do conteúdo (ex.: Logaritmos)"', 'placeholder="Nome do conteúdo (ex.: Logaritmos)" aria-label="Nome do conteúdo"');
aConfig = (...a) => !pode("config") ? negado() : comCab(_aConfig(...a), kAdmin())
  .replace(/Gera o trecho para colar nas constantes[\s\S]*?permanentes no arquivo\./,
    "Gera o código dos blocos de vídeo-aulas (<code>BLOCOS_PADRAO</code>, em <code>js/app.js</code>) para tornar permanentes as aulas cadastradas aqui. Gabaritos, assuntos e dificuldades das questões ficam salvos no servidor e entram no backup (Exportar).");
/* O roteador chama as telas do admin com (página, id): aEstudantes("estudantes", id).
   O app.js original usava o 1º argumento como id, então "Ver" nunca abria os detalhes; aqui passa o id certo. */
aEstudantes = function(_pagina, sel){
  const mon = tipoAdmin() === "monitor"; let h = thAcoes(comCab(_aEstudantes(sel), kAdmin(), "Usuários"));
  if(mon) h = h.replace(/<button[^>]*>.*?<\/button>/gs, "");
  return (mon || sel ? "" : formNovoUsuario()) + h + (tipoAdmin() === "geral" && !sel ? listaAdmins() : "");
};
aQuestoes = function(){
  if(!pode("questoes")) return negado();
  const DIF = { f:"Fácil", m:"Média", d:"Difícil" }, anos = [...new Set(QS.map(q => q.ano))].sort().reverse();
  return `${cab("Questões", kAdmin(), `${QS.length} questões no banco. As imagens ficam em <code>${esc(PASTA_QUESTOES)}</code>, com o nome exato da coluna Arquivo: maiúsculas, minúsculas e acento fazem diferença no servidor. Versões em alta resolução (opcionais) ficam em <code>${esc(PASTA_QUESTOES + PASTA_HD)}</code>, com o mesmo nome: a lupa do estudante usa essas quando existem.`)}
  <div class="conv"><ul>${anos.map(a => `<li><b>ENEM ${a}</b> · caderno ${esc(CADERNO[a] || "")} · exemplo: <code>${esc(arquivoQuestao(a, a === 2024 ? 138 : 136))}</code></li>`).join("")}</ul>
    <a class="btn sec pq" href="diagnostico-imagens.html" target="_blank" rel="noopener">Conferir todas as imagens</a></div>
  <p class="muted small">Ajustes de gabarito, assunto e dificuldade valem para os próximos simulados (resultados já registrados não mudam).</p>
  <div class="card tw"><table class="tabela-q"><thead><tr><th>Questão</th><th>Arquivo</th><th>Gabarito</th><th>Assunto</th><th>Dificuldade</th><th>Imagem</th></tr></thead><tbody>
  ${QS.map(q => { const nome = `questão ${q.num || q.n} de ${q.ano}`; return `<tr class="qrow">
    <td><b>${q.num || q.n}</b> <span class="mono muted">${q.ano}</span></td>
    <td class="arq">${esc(nomeArq(q))}</td>
    <td><select aria-label="Gabarito da ${nome}" onchange="editQ(${q.n},'gab',this.value)">${LETRAS.map(L => `<option${q.gab === L ? " selected" : ""}>${L}</option>`).join("")}</select></td>
    <td><select aria-label="Assunto da ${nome}" onchange="editQ(${q.n},'assunto',this.value)">${BL.map(b => `<option value="${b.id}"${q.assunto === b.id ? " selected" : ""}>${esc(b.nome)}</option>`).join("")}</select></td>
    <td><select aria-label="Dificuldade da ${nome}" onchange="editQ(${q.n},'dif',this.value)">${Object.entries(DIF).map(([k, v]) => `<option value="${k}"${(q.dif || "m") === k ? " selected" : ""}>${v}</option>`).join("")}</select></td>
    <td><button type="button" class="miniatura" onclick="previewQ(${q.n})" aria-label="Ampliar a ${nome}"><img src="${urlImg(q)}" alt="" loading="lazy" decoding="async" onload="resolucaoQ(this)" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'pill r',textContent:'não encontrada'}))"></button><span class="res-q"></span></td>
  </tr>`; }).join("")}</tbody></table></div>`;
};
/* tamanho real de cada imagem: abaixo de 900 px de largura, o zoom fica pobre e vale refazer a captura */
function resolucaoQ(img){
  const s = img.closest("td") && img.closest("td").querySelector(".res-q"); if(!s || s.textContent) return;
  s.textContent = `${img.naturalWidth} × ${img.naturalHeight} px`;
  if(img.naturalWidth < 900) s.insertAdjacentHTML("beforeend", ' <span class="pill r">baixa resolução</span>');
}
function formNovoUsuario(){ return `<section class="card forte" aria-labelledby="h-novo"><h2 id="h-novo">Cadastrar usuário</h2>
  <form onsubmit="return novoUsuario(event)"><div class="form-grid">
  <div><label class="f" for="nu-t">Tipo</label><select id="nu-t"><option value="aluno">Estudante</option>${tipoAdmin() === "geral" ? Object.entries(TIPOS_ADMIN).map(([k, v]) => `<option value="${k}">${v}</option>`).join("") : ""}</select></div>
  <div><label class="f" for="nu-n">Nome completo</label><input id="nu-n" required autocomplete="off"></div>
  <div><label class="f" for="nu-i">E-mail</label><input id="nu-i" required autocomplete="off" aria-describedby="nu-a"><p class="ajuda" id="nu-a">A equipe também pode usar um nome curto, mas só recupera a senha sozinho quem usa e-mail.</p></div>
  <div><label class="f" for="nu-s">Senha (mínimo 8 caracteres)</label><input id="nu-s" type="password" minlength="8" required autocomplete="new-password"></div></div>
  <button class="btn" type="submit" style="margin-top:16px">Cadastrar</button></form></section>`; }
function novoUsuario(e){
  e.preventDefault();
  api("POST", "/usuarios", { tipo:$("#nu-t").value, nome:$("#nu-n").value, login:$("#nu-i").value, senha:$("#nu-s").value })
    .then(atualiza).then(() => { render(); toast("Usuário cadastrado."); }, avisaErro);
  return false;
}
function listaAdmins(){
  return `<section class="card" aria-labelledby="h-adm"><h2 id="h-adm">Administradores</h2><div class="tw"><table><thead><tr><th>Nome</th><th>Usuário</th><th>Perfil</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>
  ${D.admins.map(a => `<tr><td>${esc(a.nome)}</td><td>${esc(a.usuario)}</td><td>${TIPOS_ADMIN[a.tipo]}</td><td>${a.id === sessao.id ? "Você" : `<button class="btn sec pq" type="button" onclick="resetSenha('${a.id}')">Nova senha</button> <button class="btn sec pq" type="button" onclick="removeAdmin('${a.id}')">Remover</button>`}</td></tr>`).join("")}</tbody></table></div></section>`;
}
function removeAdmin(id){ if(!confirm("Remover este administrador?")) return; api("DELETE", "/usuarios/" + id).then(atualiza).then(render, avisaErro); }
function sugestoesAdmin(){
  const s = D.sugestoes.slice().reverse(), novas = s.filter(x => !x.lida).length;
  return `<section class="card" aria-labelledby="h-sga"><h2 id="h-sga">Sugestões dos alunos ${novas ? `<span class="pill y">${novas} nova(s)</span>` : ""}</h2>
  ${s.length ? s.slice(0, 15).map(x => `<div class="sug${x.lida ? " lida" : ""}"><p class="sug-cab"><b>${esc(x.tipo)}</b> <span class="mono muted">${esc(x.nome)} · ${fmtData(x.data)}</span></p><p>${esc(x.texto)}</p>
    ${tipoAdmin() === "monitor" ? "" : `<div class="row"><button class="btn sec pq" type="button" onclick="sugLida(${x.id},${!x.lida})">${x.lida ? "Marcar como nova" : "Marcar como lida"}</button> <button class="btn sec pq" type="button" onclick="sugExcluir(${x.id})">Excluir</button></div>`}</div>`).join("") : `<p class="muted">Nenhuma sugestão ainda.</p>`}</section>`;
}
function sugLida(id, lida){ api("PUT", "/sugestoes/" + id, { lida }).then(atualiza).then(render, avisaErro); }
function sugExcluir(id){ api("DELETE", "/sugestoes/" + id).then(atualiza).then(render, avisaErro); }

/* ---------- 15. Tema claro/escuro (preferência salva em ifenem_tema) ---------- */
const ICO = { escuro:ico("sol"), claro:ico("lua") };
function aplicaTema(t){
  document.documentElement.dataset.tema = t;
  try{ localStorage.setItem("ifenem_tema", t); }catch(e){}
  const b = $("#tema-btn");
  if(b){ b.innerHTML = ICO[t]; b.setAttribute("aria-label", t === "escuro" ? "Ativar modo claro" : "Ativar modo escuro"); b.title = b.getAttribute("aria-label"); }
}
function alternaTema(){ aplicaTema(document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro"); }
aplicaTema(document.documentElement.dataset.tema || "claro");

/* ---------- 16. Relógio digital (hora do próprio aparelho) ---------- */
const tick = () => {
  const r = $("#relogio"), dt = $("#data-hoje"); if(!r) return;
  const d = new Date(), hora = d.toLocaleTimeString("pt-BR"), data = dataLonga(d);
  if(r.textContent !== hora) r.textContent = hora;
  if(dt && dt.textContent !== data) dt.textContent = data;
};
setInterval(tick, 1000);

/* ---------- 17. Modal acessível: foco, Esc e Tab presos no diálogo ---------- */
const _modal = modal, _fechaModal = fechaModal;
modal = function(html, cls = ""){
  const antes = document.activeElement;
  _modal(html, cls);
  const m = $("#modal .modal"); if(!m) return;
  m.setAttribute("tabindex", "-1");
  const t = m.querySelector("h1,h2,h3"); if(t){ t.id = t.id || "modal-t"; m.setAttribute("aria-labelledby", t.id); }
  modal.antes = antes; m.focus();
};
fechaModal = function(){
  const tinha = !!$("#modal"); _fechaModal();
  if(tinha && modal.antes && document.contains(modal.antes)) modal.antes.focus({ preventScroll:true });
};
document.addEventListener("keydown", e => {
  const m = $("#modal .modal"); if(!m) return;
  if(e.key === "Escape"){ e.preventDefault(); fechaModal(); return; }
  if(e.key !== "Tab") return;
  const f = [...m.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,iframe')].filter(x => x.offsetParent !== null);
  if(!f.length) return;
  const a = f[0], z = f[f.length - 1];
  if(e.shiftKey && (document.activeElement === a || document.activeElement === m)){ e.preventDefault(); z.focus(); }
  else if(!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); }
});

/* ---------- 18. Interface sem emojis ---------- */
const reEmoji = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;
function limpaEmojis(){
  const w = document.createTreeWalker($("#app"), NodeFilter.SHOW_TEXT);
  for(let n; n = w.nextNode();){ const v = n.nodeValue.replace(reEmoji, ""); if(v !== n.nodeValue) n.nodeValue = v; }
}

/* ---------- 19. Depois de cada tela: classes do corpo, título, foco e entrada ---------- */
const ROTULOS = { home:"Início", simulados:"Simulados", simulado:"Simulado em andamento", resultado:"Resultado", videos:"Vídeo-aulas", desempenho:"Perfil", notificacoes:"Avisos" };
let ultimoHash = null;
function aposRender(){
  const h = location.hash || "#/", r1 = h.replace(/^#\/?/, "").split("/")[0] || "", b = document.body;
  b.classList.toggle("logado", !!sessao);
  b.classList.toggle("admin", !!ehAdmin());
  b.classList.toggle("modo-foco", r1 === "simulado" && !!sim);
  b.classList.toggle("sem-entrada", h === ultimoHash);
  b.className = b.className.replace(/\brota-\S+/g, "").trim();
  b.classList.add("rota-" + (r1 === "nova-senha" ? "login" : !sessao ? (r1 === "cadastro" || r1 === "videos" ? r1 : "login") : ehAdmin() ? "admin" : (ROTULOS[r1] ? r1 : "home")));
  document.title = `${r1 === "nova-senha" ? "Senha nova" : !sessao ? ({ cadastro:"Criar conta", videos:ROTULOS.videos }[r1] || "Entrar") : ehAdmin() ? "Administração" : (ROTULOS[r1] || "Início")} · IF-ENEM`;
  if(ultimoHash !== null && h !== ultimoHash){ const t = $("#app h1"); if(t){ t.setAttribute("tabindex", "-1"); t.focus({ preventScroll:true }); } }
  ultimoHash = h;
  tick();
}
const appEl = $("#app");
new MutationObserver(ms => { limpaEmojis(); if(ms.some(m => m.target === appEl)) aposRender(); }).observe(appEl, { childList:true, subtree:true });

/* ---------- 20. Diagnóstico: avisa no console qual arquivo de questão não foi encontrado ---------- */
document.addEventListener("error", e => { const i = e.target; if(i && i.tagName === "IMG" && /imgquestoes/.test(i.src)) console.warn("Imagem de questão não encontrada:", decodeURI(i.src)); }, true);

iniciar();   // busca os dados no servidor e desenha a primeira tela
