/* servidor.js · conversa com o servidor. Carregar ANTES do app.js.
   "D" é a cópia, em memória, do que o servidor mandou para a conta que entrou. As telas leem daqui.
   No navegador fica só o simulado em andamento, para não perder respostas se a internet cair. */
const semDados = () => ({ usuarios:[], resultados:[], avisos:[], sugestoes:[], admins:[], stats:{}, geral:{ simulados:0, media:0 },
  conteudo:{ versao:0, dados:{} }, foto:"", plano:{ tipo:"gratis", limite:10, usadas:0 }, topicos:null });
let D = semDados(), pronto = false, saindo = null;

const novoId = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join(""); };

/* Erros chegam com .message pronta para mostrar e .status (0 = sem conexão). */
async function api(metodo, rota, corpo, quem = sessao ? sessao.id : ""){
  let r, j;
  try {
    r = await fetch("/api" + rota, { method:metodo, headers:{ "Content-Type":"application/json", "X-Usuario":quem },
      body:metodo === "GET" ? undefined : JSON.stringify(corpo || {}), keepalive:rota.startsWith("/andamento") || rota === "/sair" });
    j = await r.json();
  } catch(e){ throw Object.assign(new Error("Sem conexão com o servidor. Verifique a internet e tente de novo."), { status:0 }); }
  if(r.ok) return j;
  if(r.status === 401 && sessao && sessao.id === quem) sair(j.erro + (sim ? " Seu simulado foi salvo neste aparelho." : ""), false, true);
  throw Object.assign(new Error(j.erro || "Erro no servidor."), { status:r.status, atual:j.atual });
}
const avisaErro = e => { if(e.status !== 401) toast(e.message); };

function recebe(d){
  sessao = d.sessao; D = { ...semDados(), ...d }; recebe.em = Date.now();
  carregarDados();
  if(!usuarioAtual()){ sim = null; return; }
  escolheSim(d.andamento);
}
const atualiza = async () => recebe(await api("GET", "/eu"));

/* A versão antiga pedia "Matrícula ou CPF". O dado não é mais usado: sai do que ficou salvo neste navegador. */
function apagaDocumentos(){
  const us = Store.get("usuarios", null);
  if(Array.isArray(us) && us.some(u => u && "doc" in u)) Store.set("usuarios", us.map(({ doc, ...u }) => u));
}
async function iniciar(){
  apagaDocumentos();
  try {
    const pendente = Store.get("sair", null);   // saiu sem internet: encerra a sessão antes de tudo
    if(pendente) await encerra(pendente);
    await atualiza(); pronto = true; render();
  } catch(e){
    $("#app").innerHTML = `<div class="msg err" role="alert">${esc(e.message)}</div><button class="btn" type="button" onclick="iniciar()">Tentar de novo</button>`;
  }
}
async function encerra(id){ Store.set("sair", id); await api("POST", "/sair", {}, id); Store.set("sair", null); }

/* ---------- Simulado em andamento ----------
   sim.base = versão do servidor que este aparelho conhece (null = ainda não enviado).
   sim.mud  = questões mudadas aqui e ainda não confirmadas pelo servidor. */
let enviando = null, timerEnvio = 0;
const agendaEnvio = (ms = 800) => { clearTimeout(timerEnvio); timerEnvio = setTimeout(() => enviaSim(), ms); };
const doServidor = a => ({ ...a.dados, base:a.versao, mud:{}, inicio:Date.now() - a.dados.seg * 1000 });

/* Ao entrar: vale o do servidor, somado ao que este aparelho não conseguiu enviar. */
function escolheSim(atual){
  const aqui = restauraSim();
  if(aqui && (aqui.forca || aqui.base == null && !atual)) sim = aqui;               // começou aqui e o servidor ainda não sabe
  else if(aqui && atual && aqui.id === atual.dados.id){ sim = aqui; somaRespostas(atual); }
  else sim = atual ? doServidor(atual) : null;                                     // enviado, abandonado ou trocado em outro aparelho
  if(sim){ salvaSim(); if(sim.base == null || Object.keys(sim.mud).length) agendaEnvio(); } else apagaSim(sessao.id);
}
function somaRespostas({ versao, dados }){
  const resp = { ...dados.resp };
  Object.keys(sim.mud).forEach(n => { if(sim.resp[n]) resp[n] = sim.resp[n]; else delete resp[n]; });
  sim.resp = resp; sim.base = versao; sim.inicio = Math.min(sim.inicio, Date.now() - dados.seg * 1000);
}
async function enviaSim(ate){
  clearTimeout(timerEnvio);
  if(enviando) await enviando;
  if(!sim || !usuarioAtual() || enviando) return;
  const s = dadosSim(ate), corpo = { sim:s, base:sim.base ?? null, forca:!!sim.forca }, mesmo = () => sim && sim.id === s.id;
  enviando = api("PUT", "/andamento", corpo).then(r => {
    if(!mesmo()) return;
    sim.base = r.versao; sim.forca = false;
    Object.keys(sim.mud).forEach(n => { if(sim.resp[n] === s.resp[n]) delete sim.mud[n]; });
    salvaSim(); if(Object.keys(sim.mud).length) agendaEnvio();
  }, e => {
    if(e.status === 402 && mesmo()){               // limite do plano grátis: o servidor não aceitou este simulado
      if(typeof fecharLupa === "function") fecharLupa(); fechaModal();
      apagaSim(sessao.id); sim = null; toast(e.message); location.hash = "#/simulados";
      return atualiza().catch(() => {}).then(render);
    }
    if(e.status !== 409 || !mesmo()) return;       // sem conexão: a próxima tentativa vem em até 30 s
    if(e.atual && e.atual.dados.id === s.id){ somaRespostas(e.atual); salvaSim(); render(); return agendaEnvio(); }
    if(typeof fecharLupa === "function") fecharLupa(); fechaModal();
    sim = e.atual ? doServidor(e.atual) : null;
    if(sim) salvaSim(); else apagaSim(sessao.id);
    toast(sim ? "Você começou outro simulado em outro aparelho." : "Este simulado já foi enviado ou abandonado em outro aparelho.");
    return atualiza().catch(() => {}).then(render);
  }).finally(() => { enviando = null; });
  await enviando;
}
setInterval(() => {   // computador que voltou da suspensão: quem salva é a saída por inatividade, sem contar o tempo parado
  if(!document.hidden && sim && Date.now() - ultimaAtividade < CONFIG.sessaoMinutos * 60000) enviaSim();
}, 30000);

/* ---------- Questões e vídeo-aulas (equipe) ---------- */
let filaConteudo = Promise.resolve(true), rodada = 0;
/* Uma gravação por vez. Se uma falhar, as que esperavam são descartadas, porque partiam do mesmo conteúdo antigo. */
function enviaConteudo(){
  const dados = JSON.parse(JSON.stringify(D.conteudo.dados)), minha = rodada;
  return filaConteudo = filaConteudo.then(async () => {
    if(minha !== rodada) return false;
    try { D.conteudo.versao = (await api("PUT", "/conteudo", { base:D.conteudo.versao, dados })).versao; return true; }
    catch(e){ rodada++; avisaErro(e); if(sessao) await atualiza().then(render, () => {}); return false; }
  });
}
