/* =====================================================================
   campo-organico.js · IF-ENEM 2.0 · Campo Orgânico
   Fundo vivo da plataforma: massas de verde que se deslocam devagar,
   se deformam como uma superfície líquida e reagem ao clique e ao toque.

   Como funciona
   - Um único shader WebGL desenha o fundo inteiro, sem bibliotecas.
   - O fundo é macio, então é desenhado em baixa resolução (metade da tela
     no computador, 38% no celular) e ampliado pelo navegador, a no máximo
     30 quadros por segundo.
   - Máscara de leitura: o script marca onde há texto e controles sobre o
     fundo (fora de cartões e superfícies). Ali o shader segura a luminância
     nos limites de tokens.css e não acende o lima no tema escuro; longe do
     texto, as massas, as sombras e as luzes aparecem com toda a força.
   - Para sozinho quando a aba fica oculta; fica parado quando o sistema
     pede menos movimento ou quando o estudante pausa pelo botão do topo.
   - Sem WebGL, ou com WebGL só por software, nada é desenhado aqui e fica o
     fundo estático em CSS (body::before). Se o aparelho não acompanhar, a
     resolução baixa sozinha; no limite, o fundo fica parado.
   - O canvas tem pointer-events:none e os ouvintes são passivos: cliques,
     seleção de texto, formulários e rolagem continuam iguais.

   Configuração (tudo no CSS)
   - Cores e limites de luminância por tema: --org-* em css/tokens.css.
   - Intensidade, velocidade, opacidade, interação e movimento por página:
     --org-intensidade, --org-velocidade, --org-opacidade, --org-interacao e
     --org-movimento, nas classes body.rota-* de css/tema.css.

   API: CampoOrganico.configurar({ intensidade, velocidade, opacidade, interacao, movimento })
        CampoOrganico.pausar(), CampoOrganico.retomar(), CampoOrganico.estado()
   ===================================================================== */
(function(){
  "use strict";
  const doc = document, html = doc.documentElement, body = doc.body;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)");
  const toque = matchMedia("(pointer: coarse)");
  const CHAVE = "ifenem_fundo";             /* "parado" quando o estudante pausa o fundo */
  const MAX_ONDAS = 4, FPS = 30, MAX_PIXELS = 900000;
  const TESTE = window.__campoTeste || {};  /* ganchos usados só pelos testes automatizados */
  let retangulos = [], mascaraSuja = true, mascAlt = 1;   /* máscara de leitura (ver mais abaixo) */

  /* ---------- composição: massas de cor (posição em fração da tela, raios em fração da altura) ----------
     cor: índice de --org-1 … --org-6 · el: elevação usada no relevo e na luz */
  const COMPOSICAO = {
    paisagem: [                            /* massas grandes e alongadas que saem da tela: o que se vê são curvas amplas */
      { x:.00, y:.34, rx:.92, ry:.48, cor:0, el:.60 },
      { x:.88, y:.04, rx:.96, ry:.40, cor:1, el:.75 },
      { x:.40, y:1.04, rx:.98, ry:.36, cor:2, el:.90 },
      { x:1.04, y:.82, rx:.58, ry:.40, cor:3, el:1.0 },
      { x:-.02, y:1.06, rx:.62, ry:.30, cor:4, el:.45 },
      { x:.66, y:.44, rx:.30, ry:.14, cor:5, el:.80 }
    ],
    retrato: [                             /* celular: massas empilhadas no sentido vertical */
      { x:.00, y:.15, rx:.50, ry:.28, cor:0, el:.60 },
      { x:1.0, y:.37, rx:.54, ry:.24, cor:1, el:.75 },
      { x:.08, y:.66, rx:.56, ry:.26, cor:2, el:.90 },
      { x:1.04, y:.92, rx:.42, ry:.26, cor:3, el:1.0 },
      { x:-.02, y:1.05, rx:.40, ry:.20, cor:4, el:.45 },
      { x:.72, y:.21, rx:.22, ry:.10, cor:5, el:.80 }
    ]
  };
  /* deriva de cada massa: frequências (rad/s) e fases, todas diferentes, para o movimento nunca se repetir à vista */
  const DERIVA = [
    [.055, .071, .049, 1.3, .6], [.046, .063, .058, 4.1, 2.2], [.061, .044, .052, 2.7, 5.0],
    [.068, .057, .039, .4, 3.3], [.042, .066, .061, 5.6, 1.1], [.073, .052, .067, 3.9, 4.4]
  ];

  /* ---------- canvas e WebGL ---------- */
  const btn = doc.getElementById("fundo-btn");
  const semCampo = () => { html.classList.add("sem-campo"); if(btn) btn.hidden = true; };
  let ativo = true;                         /* vira false se o aparelho não der conta: fica o fundo estático em CSS */
  const cv = doc.createElement("canvas");
  cv.id = "campo-organico"; cv.setAttribute("aria-hidden", "true");
  body.prepend(cv);
  const OPC = { alpha:false, antialias:false, depth:false, stencil:false, preserveDrawingBuffer:!!TESTE.preservar, powerPreference:"low-power" };
  let gl = null;
  try{ gl = cv.getContext("webgl", { ...OPC, failIfMajorPerformanceCaveat:!TESTE.software }); }catch(e){}
  if(!gl){ cv.remove(); semCampo(); return; }
  /* WebGL desenhado pela CPU (SwiftShader, llvmpipe…) gastaria um núcleo inteiro: fica o fundo estático */
  let renderizador = String(gl.getParameter(gl.RENDERER) || "");
  if(/^webkit webgl$/i.test(renderizador)){ const ext = gl.getExtension("WEBGL_debug_renderer_info"); if(ext) renderizador = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || ""); }
  if(!TESTE.software && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderizador)){ cv.remove(); semCampo(); return; }

  const VERT = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
  const FRAG = `
precision highp float;
varying vec2 v;
uniform vec2 uRes;
uniform float uT, uInt, uEscuro, uParalaxe;
uniform vec3 uBase, uLuz, uRato, uMascY;
uniform vec3 uCor[6];
uniform vec4 uM[6];
uniform float uAng[6], uEl[6];
uniform vec4 uOnda[${MAX_ONDAS}];
uniform vec4 uLum;
uniform sampler2D uMasc;

float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), u.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 3; i++){ s += a * ruido(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }

void main(){
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(v.x * asp, v.y + uParalaxe);

  /* há texto ou controle por perto? (1 = sim); a borda da máscara é irregular para não desenhar retângulos */
  float m0 = texture2D(uMasc, vec2(v.x, (v.y * uMascY.y + uMascY.x) / uMascY.z)).r;
  float txt = smoothstep(.18, .62, m0 + (ruido(p * 9. + uT * .05) - .5) * .22 * (1. - m0));

  /* ondas: gota no ponto de contato, frente que se propaga e retorno gradual */
  vec2 d = vec2(0.), gOnda = vec2(0.); float brilho = 0., crista = 0.;
  for(int i = 0; i < ${MAX_ONDAS}; i++){
    vec4 o = uOnda[i];
    if(o.w <= 0.) continue;
    vec2 r = p - o.xy; float dist = length(r) + 1e-4; vec2 dir = r / dist;
    float meio = ruido(p * 1.6 + o.xy * 3.);                 /* o "meio" não é uniforme: a frente avança desigual */
    float frente = o.z * .34 * (1. + (meio - .5) * .9), larg = .06 + o.z * .08;
    float env = o.w * exp(-o.z * 1.05);
    float z = (dist - frente) / larg;                          /* z*z, não pow(z, 2.): pow com base negativa é indefinido em GLSL */
    float anel = exp(-z * z) * env;
    float fase = (dist - frente) * 15.;
    d += dir * sin(fase) * anel * .05;
    gOnda += dir * cos(fase) * anel;
    crista += pow(max(sin(fase + 1.2), 0.), 10.) * anel * (.3 + .7 * ruido(p * 9. + o.z * 2.));
    float gota = exp(-dist * dist / .012) * exp(-o.z * 3.) * o.w;
    d -= r * gota * 1.2;
    gOnda -= dir * gota * 1.1 * smoothstep(0., .1, dist);
    brilho += anel * .35 + gota * .3;
  }
  /* cursor (computador): uma lente discreta que puxa as massas próximas */
  vec2 rm = p - uRato.xy; float km = exp(-dot(rm, rm) / .04) * uRato.z;
  d -= rm * km * .12; brilho += km * .12;
  float dl = length(d); if(dl > .075) d *= .075 / dl;
  p += d;

  /* deformação líquida lenta das bordas */
  vec2 w = vec2(fbm(p * .85 + vec2(0., uT * .016)), fbm(p * .85 + vec2(5.2, -uT * .013)));
  vec2 w2 = vec2(fbm(p * 2.3 + vec2(uT * .021, 0.)), fbm(p * 2.3 + vec2(-uT * .017, 3.1)));
  vec2 q = p + (w - .44) * (.26 + .30 * uInt) + (w2 - .44) * .07;

  /* luz que passeia devagar (direção no plano) */
  vec2 dirLuz = normalize(vec2(.62 + .25 * cos(uT * .041), .78 + .25 * sin(uT * .033)));

  /* massas em camadas, de trás para a frente: borda macia, sombra projetada e luz na borda */
  vec3 cor = uBase;
  float aro = 0., aroSombra = 0.;
  float sombraF = mix(.10, .42, uEscuro);
  for(int i = 0; i < 6; i++){
    vec4 m = uM[i]; float a = uAng[i], c = cos(a), s = sin(a);
    vec2 r = q - m.xy;
    vec2 g = vec2(c * r.x + s * r.y, -s * r.x + c * r.y) / m.zw;
    float f = exp(-dot(g, g) * 1.4);
    float borda = .07 + .05 * uEl[i];
    float cov = smoothstep(.42 - borda, .42 + borda, f);
    float fora = smoothstep(.16, .42, f) * (1. - cov);
    cor *= 1. - fora * sombraF;
    float miolo = smoothstep(.42, 1., f);
    vec3 ci = uCor[i] * (.95 + .10 * miolo);
    cor = mix(cor, ci, cov * (i == 5 ? .8 : 1.));
    vec2 gs = g / m.zw;
    vec2 gf = vec2(c * gs.x - s * gs.y, s * gs.x + c * gs.y);
    float faixa = pow(cov * (1. - cov) * 4., 1.6);
    float lado = dot(normalize(-gf + 1e-5), dirLuz);
    aro = max(aro * (1. - cov), faixa * max(lado, 0.) * uEl[i]);
    aroSombra = max(aroSombra * (1. - cov), faixa * max(-lado, 0.));
  }

  /* regiões de luz difusa, grandes e lentas */
  float poca = smoothstep(.35, .75, fbm(p * .55 + vec2(uT * .010, -uT * .008)));
  vec3 corPoca = mix(mix(vec3(1.), uLuz, .18), mix(uCor[5], uLuz, .10), uEscuro);
  cor = mix(cor, corPoca, poca * mix(.16, .22, uEscuro) * uInt);

  /* luz e sombra nas bordas das camadas; ondulação iluminada como superfície líquida */
  float ondaLuz = dot(gOnda, dirLuz);
  cor *= 1. - aroSombra * mix(.08, .25, uEscuro) + ondaLuz * mix(.24, .30, uEscuro);
  cor += cor * brilho * mix(.16, .30, uEscuro);
  vec3 corAro = mix(mix(vec3(1.), uLuz, .45), mix(uCor[5], uLuz, (1. - txt) * .85), uEscuro);
  cor = mix(cor, corAro, clamp(aro * mix(.34, .46, uEscuro) * uInt, 0., .55));

  /* cristas finas de luz na frente da onda (como reflexo num líquido) e leve mudança de tom */
  vec3 corOnda = mix(mix(vec3(1.), uLuz, .45), mix(uCor[5], uLuz, 1. - txt), uEscuro);
  cor = mix(cor, corOnda, clamp(crista * mix(.30, .13, uEscuro) + brilho * mix(.10, .06, uEscuro), 0., .3));

  /* intensidade da página: aproxima do chão */
  cor = mix(uBase, cor, uInt);

  /* limites de luminância: estritos sob o texto, folgados longe dele */
  float lmin = mix(uLum.z, uLum.x, txt), lmax = mix(uLum.w, uLum.y, txt);
  float Y = dot(cor, vec3(.2126, .7152, .0722));
  if(Y < lmin) cor += (1. - cor) * ((lmin - Y) / max(1. - Y, 1e-3));
  if(Y > lmax) cor *= lmax / Y;

  /* sRGB + pontilhado leve contra faixas */
  cor = clamp(cor, 0., 1.);
  vec3 srgb = mix(cor * 12.92, 1.055 * pow(cor, vec3(1. / 2.4)) - .055, step(.0031308, cor));
  srgb += (h(gl_FragCoord.xy + fract(uT * .37) * 97.) - .5) / 255.;
  gl_FragColor = vec4(srgb, 1.);
}`;

  let prog, U = {}, tex;
  function iniciarGL(){
    /* os comentários saem antes de compilar: navegadores antigos recusam acentos mesmo dentro deles */
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src.replace(/\/\*[\s\S]*?\*\//g, " ")); gl.compileShader(s);
      if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, "a"); gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ["uRes", "uT", "uInt", "uEscuro", "uParalaxe", "uBase", "uLuz", "uRato", "uMascY", "uCor", "uM", "uAng", "uEl", "uOnda", "uLum", "uMasc"]
      .forEach(n => U[n] = gl.getUniformLocation(prog, n));
    tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));  /* até medir: tudo estrito */
    gl.uniform1i(U.uMasc, 0);
  }
  try{ iniciarGL(); }
  catch(e){ console.warn("Campo Orgânico: usando o fundo estático.", e); cv.remove(); semCampo(); return; }

  /* ---------- cores e configuração lidas do CSS ---------- */
  const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
  function corCSS(estilo, nome, reserva){
    const t = estilo.getPropertyValue(nome).trim();
    const m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(t);
    if(!m) return reserva;
    const hx = m[1].length === 3 ? m[1].replace(/./g, x => x + x) : m[1];
    return [0, 2, 4].map(i => lin(parseInt(hx.slice(i, i + 2), 16)));
  }
  const num = (estilo, nome, reserva) => { const v = parseFloat(estilo.getPropertyValue(nome)); return isFinite(v) ? v : reserva; };

  const NOMES_COR = ["--org-1", "--org-2", "--org-3", "--org-4", "--org-5", "--org-6"];
  const alvo = { base:[.78, .82, .70], cores:NOMES_COR.map(() => [.6, .7, .5]), luz:[.56, .87, .07], lum:[0, 1, 0, 1], escuro:0,
                 intensidade:.8, velocidade:1, opacidade:1, interacao:1, movimento:1 };
  const atual = JSON.parse(JSON.stringify(alvo));
  const manual = {};                        /* valores definidos por CampoOrganico.configurar() */
  const copiar = chaves => chaves.forEach(k => atual[k] = JSON.parse(JSON.stringify(alvo[k])));
  const TODAS = ["base", "cores", "luz", "lum", "escuro", "intensidade", "velocidade", "interacao"];

  function lerTema(){
    const e = getComputedStyle(html);
    alvo.base = corCSS(e, "--org-base", alvo.base);
    alvo.cores = NOMES_COR.map((k, i) => corCSS(e, k, alvo.cores[i]));
    alvo.luz = corCSS(e, "--org-luz", alvo.luz);
    alvo.lum = [num(e, "--org-lum-min", 0), num(e, "--org-lum-max", 1), num(e, "--org-lum-min-livre", 0), num(e, "--org-lum-max-livre", 1)];
    alvo.escuro = html.dataset.tema === "escuro" ? 1 : 0;
    if(!rodando) copiar(TODAS);              /* parado: troca na hora; em movimento: transição suave */
    pedirQuadro();
  }
  function lerPagina(){
    const e = getComputedStyle(body);
    alvo.intensidade = manual.intensidade ?? num(e, "--org-intensidade", .8);
    alvo.velocidade = manual.velocidade ?? num(e, "--org-velocidade", 1);
    alvo.opacidade = manual.opacidade ?? num(e, "--org-opacidade", 1);
    alvo.interacao = manual.interacao ?? num(e, "--org-interacao", 1);
    alvo.movimento = manual.movimento ?? num(e, "--org-movimento", 1);
    cv.style.opacity = manual.opacidade != null ? String(manual.opacidade) : "";
    if(!rodando) copiar(TODAS);
    medirDepois(); aplicarMovimento(); pedirQuadro();
  }

  /* ---------- tamanho e rolagem ---------- */
  let W = 1, H = 1, escala = toque.matches ? .38 : .5, paralaxe = 0;
  function ajustar(){
    if(!ativo) return;
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
    let px = Math.max(1, Math.round(W * escala)), py = Math.max(1, Math.round(H * escala));
    if(px * py > MAX_PIXELS){ const f = Math.sqrt(MAX_PIXELS / (px * py)); px = Math.round(px * f); py = Math.round(py * f); }
    if(cv.width !== px || cv.height !== py){ cv.width = px; cv.height = py; gl.viewport(0, 0, px, py); }
    medirDepois(); pedirQuadro();
  }
  let pedidoAjuste = 0;
  addEventListener("resize", () => { if(!pedidoAjuste) pedidoAjuste = requestAnimationFrame(() => { pedidoAjuste = 0; ajustar(); }); }, { passive:true });
  let ultimoRolar = 0, timerRolar = 0;
  addEventListener("scroll", () => {
    paralaxe = Math.min(scrollY / Math.max(H, 1), 1.5) * .05;
    if(rodando || !ativo) return;           /* em movimento, o próximo quadro já acompanha */
    const agora = performance.now();        /* parado: redesenha no máximo ~12 vezes por segundo */
    if(agora - ultimoRolar > 80){ ultimoRolar = agora; pedirQuadro(); }
    else if(!timerRolar) timerRolar = setTimeout(() => { timerRolar = 0; ultimoRolar = performance.now(); pedirQuadro(); }, 90);
  }, { passive:true });

  /* ---------- máscara de leitura ----------
     Retângulos (em coordenadas do documento) de todo texto e controle que fica direto sobre o fundo,
     isto é, sem cartão ou superfície com cor própria por baixo. Vira uma textura pequena; o shader
     usa os limites estritos de luminância onde ela é branca. Recalculada só quando a tela muda. */
  const mc = doc.createElement("canvas"), mx = mc.getContext("2d");
  let timerMedir = 0;
  const FOLGA = 16;                         /* margem de segurança ao redor do texto, em px */
  function medirDepois(ms = 120){ clearTimeout(timerMedir); timerMedir = setTimeout(medir, ms); }
  function medir(){
    const app = doc.getElementById("app"); if(!app || !ativo) return;
    const proprio = new Map();              /* elemento -> tem fundo próprio opaco? */
    const alfa = c => {                     /* "rgb(…)", "rgba(…, a)", "color(srgb … / a)", "transparent" */
      if(!c || c === "transparent") return 0;
      let m = /\/\s*([\d.]+)(%?)\s*\)\s*$/.exec(c); if(m) return parseFloat(m[1]) / (m[2] ? 100 : 1);
      m = /^rgba\(([^)]+)\)$/.exec(c); if(m) return parseFloat(m[1].split(",")[3] ?? "1");
      return 1; };
    const temFundo = el => { if(!proprio.has(el)) proprio.set(el, alfa(getComputedStyle(el).backgroundColor) > .5); return proprio.get(el); };
    const sobreOCampo = el => { for(let e = el; e && e !== body; e = e.parentElement) if(temFundo(e)) return false; return true; };
    const alvos = new Set();
    const tw = doc.createTreeWalker(app, NodeFilter.SHOW_TEXT, { acceptNode:n => /\S/.test(n.data) ? 1 : 3 });
    for(let n = tw.nextNode(); n; n = tw.nextNode()) if(n.parentElement) alvos.add(n.parentElement);
    app.querySelectorAll("input,select,textarea,button,svg").forEach(el => alvos.add(el));
    const lista = [], y0 = scrollY;
    alvos.forEach(el => {
      if(!sobreOCampo(el)) return;
      for(const r of el.getClientRects()) if(r.width > 2 && r.height > 2) lista.push([r.left, r.top + y0, r.width, r.height]);
    });
    retangulos = lista; mascaraSuja = true; pedirQuadro();
  }
  function rasterizar(){
    const colunas = W < 700 ? 52 : 96, sx = W / colunas;
    const alturaDoc = Math.max(doc.documentElement.scrollHeight, H);
    const linhas = Math.min(2048, Math.ceil(alturaDoc / sx)), sy = alturaDoc / linhas;
    if(mc.width !== colunas || mc.height !== linhas){ mc.width = colunas; mc.height = linhas; }
    mx.filter = "none"; mx.fillStyle = "#000"; mx.fillRect(0, 0, colunas, linhas); mx.fillStyle = "#fff";
    mx.filter = W < 700 ? "blur(2px)" : "blur(1px)";   /* borda macia (onde o navegador suporta filtro no canvas) */
    const fx = FOLGA + sx * .9, fy = FOLGA * .7 + sy * .9;
    retangulos.forEach(([x, y, w, h]) => mx.fillRect((x - fx) / sx, (y - fy) / sy, (w + 2 * fx) / sx, (h + 2 * fy) / sy));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc);
    mascAlt = linhas * sy; mascaraSuja = false;
  }
  const appEl = doc.getElementById("app");
  if(appEl){
    new MutationObserver(ms => {
      /* relógio e cronômetro mudam a cada segundo dentro de superfícies opacas: não pedem nova medida */
      if(ms.every(m => { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; return el && el.closest && el.closest("#relogio,#data-hoje,#cron,.relogio-bloco,.sim-topo"); })) return;
      medirDepois();
    }).observe(appEl, { childList:true, subtree:true, characterData:true });
    appEl.addEventListener("toggle", () => medirDepois(60), true);
    appEl.addEventListener("load", () => medirDepois(), true);
    appEl.addEventListener("animationend", () => medirDepois(60), true);
  }
  if(doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => medirDepois(0));
  addEventListener("load", () => medirDepois(0));

  /* ---------- ondas (clique e toque) e cursor ---------- */
  const ondas = [];                         /* { x, y, idade, forca } em coordenadas do campo */
  let ultimaOnda = 0;
  const rato = { x:0, y:0, ax:0, ay:0, presenca:0, alvo:0, visto:0 };
  const interativo = () => movimentoLigado() && alvo.interacao > .01;
  function onda(cx, cy){
    const asp = W / H, x = cx / W * asp, y = cy / H + paralaxe, agora = performance.now();
    const perto = ondas.find(o => o.idade < .35 && Math.hypot(o.x - x, o.y - y) < .06);
    if(perto){ perto.forca = Math.min(1, perto.forca + .15); return; }     /* cliques repetidos no mesmo lugar não se somam */
    if(agora - ultimaOnda < 90) return;                                     /* nem disparam ondas em rajada */
    ultimaOnda = agora;
    if(ondas.length >= MAX_ONDAS){ ondas.sort((a, b) => b.idade - a.idade); ondas.shift(); }
    ondas.push({ x, y, idade:0, forca:.55 + .45 * Math.min(1, alvo.interacao) });
    iniciar();
  }
  addEventListener("pointerdown", e => { if(e.isPrimary !== false && interativo()) onda(e.clientX, e.clientY); }, { passive:true });
  addEventListener("pointermove", e => {
    if(e.pointerType !== "mouse" || !interativo()) return;
    const asp = W / H; rato.ax = e.clientX / W * asp; rato.ay = e.clientY / H + paralaxe; rato.alvo = 1; rato.visto = performance.now();
    if(rato.presenca < .01){ rato.x = rato.ax; rato.y = rato.ay; }
  }, { passive:true });
  doc.addEventListener("mouseout", e => { if(!e.relatedTarget) rato.alvo = 0; }, { passive:true });

  /* ---------- movimento: sistema, botão de pausa, página e fôlego do aparelho ---------- */
  let pausado = false, lento = false;
  try{ pausado = localStorage.getItem(CHAVE) === "parado"; }catch(e){}
  const movimentoLigado = () => !reduzir.matches && !pausado && !lento && alvo.movimento > .5;
  function aplicarMovimento(){
    if(movimentoLigado()) iniciar();
    else { parar(); ondas.length = 0; rato.alvo = rato.presenca = 0; copiar(TODAS); pedirQuadro(); }
    atualizarBotao();
  }
  if(reduzir.addEventListener) reduzir.addEventListener("change", aplicarMovimento);

  const ICO_PAUSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  const ICO_ANIMAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';
  function atualizarBotao(){
    if(!btn) return;
    btn.hidden = reduzir.matches || lento;
    btn.setAttribute("aria-pressed", String(!pausado));
    btn.innerHTML = pausado ? ICO_ANIMAR : ICO_PAUSA;
    btn.title = pausado ? "Animar o fundo" : "Pausar o fundo animado";
  }
  if(btn) btn.addEventListener("click", () => {
    pausado = !pausado;
    try{ localStorage.setItem(CHAVE, pausado ? "parado" : "vivo"); }catch(e){}
    aplicarMovimento();
  });

  /* ---------- laço de desenho ---------- */
  let rodando = false, raf = 0, anterior = 0, tempo = 0, pedido = 0, quadros = 0;
  const inicio = performance.now(), passos = [];
  function iniciar(){ if(!ativo || rodando || doc.hidden || !movimentoLigado()) return; rodando = true; anterior = performance.now(); raf = requestAnimationFrame(quadro); }
  function parar(){ rodando = false; cancelAnimationFrame(raf); }
  function pedirQuadro(){ if(!ativo || rodando || pedido) return; pedido = requestAnimationFrame(() => { pedido = 0; desenhar(0); }); }
  function desistir(){ ativo = false; lento = true; parar(); cv.remove(); semCampo(); }
  function quadro(agora){
    if(!rodando) return;
    raf = requestAnimationFrame(quadro);
    const passo = agora - anterior;
    if(passo < 1000 / FPS - 2) return;
    anterior = agora;
    vigiar(passo, agora);
    desenhar(Math.min(passo, 100) / 1000);
  }
  /* se o intervalo médio entre quadros passar de 55 ms, baixa a resolução; no limite, deixa o fundo parado */
  function vigiar(passo, agora){
    if(TESTE.semVigia || agora - inicio < 4000) return;
    passos.push(passo); if(passos.length < 60) return;
    const media = passos.reduce((a, b) => a + b, 0) / passos.length; passos.length = 0;
    if(media < 55) return;
    if(escala > .3){ escala = Math.max(.25, escala - .12); ajustar(); }
    else desistir();
  }
  const mistura = (a, b, k) => a + (b - a) * k;
  const M = new Float32Array(24), A = new Float32Array(6), E = new Float32Array(6), C = new Float32Array(18), O = new Float32Array(MAX_ONDAS * 4);
  function desenhar(dt){
    if(dt){
      const k = 1 - Math.exp(-dt * 2.4);
      ["intensidade", "velocidade", "interacao", "escuro"].forEach(c => atual[c] = mistura(atual[c], alvo[c], k));
      ["base", "luz", "lum"].forEach(c => atual[c] = atual[c].map((v, i) => mistura(v, alvo[c][i], k)));
      atual.cores = atual.cores.map((c, j) => c.map((v, i) => mistura(v, alvo.cores[j][i], k)));
    }
    if(mascaraSuja) rasterizar();
    const mov = movimentoLigado();
    if(mov) tempo += dt * atual.velocidade;
    for(let i = ondas.length - 1; i >= 0; i--){ ondas[i].idade += dt; if(ondas[i].idade > 4.2) ondas.splice(i, 1); }
    if(rato.alvo && performance.now() - rato.visto > 1400) rato.alvo = 0;
    const kr = dt ? 1 - Math.exp(-dt * 6) : 1;
    rato.x = mistura(rato.x, rato.ax, kr); rato.y = mistura(rato.y, rato.ay, kr);
    rato.presenca = mistura(rato.presenca, mov ? rato.alvo * Math.min(1, alvo.interacao) : 0, dt ? 1 - Math.exp(-dt * 3) : 1);

    const asp = W / H, comp = asp < 1 ? COMPOSICAO.retrato : COMPOSICAO.paisagem, t = tempo;
    comp.forEach((m, i) => {
      const [f1, f2, f3, p1, p2] = DERIVA[i];
      M[i * 4] = (m.x + .060 * Math.sin(t * f1 + p1) + .030 * Math.sin(t * f2 * 1.7 + p2)) * asp;
      M[i * 4 + 1] = m.y + .050 * Math.sin(t * f2 + p2) + .025 * Math.sin(t * f3 * 1.9 + p1);
      M[i * 4 + 2] = m.rx * (1 + .12 * Math.sin(t * f3 + p1));
      M[i * 4 + 3] = m.ry * (1 + .12 * Math.sin(t * f1 * 1.3 + p2));
      A[i] = .55 * Math.sin(t * f3 * .8 + p2) + i * .5; E[i] = m.el;
      C.set(atual.cores[m.cor], i * 3);
    });
    O.fill(0); ondas.forEach((o, i) => O.set([o.x, o.y, o.idade, o.forca], i * 4));

    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uInt, atual.intensidade); gl.uniform1f(U.uEscuro, atual.escuro); gl.uniform1f(U.uParalaxe, paralaxe);
    gl.uniform3fv(U.uBase, atual.base); gl.uniform3fv(U.uLuz, atual.luz);
    gl.uniform3f(U.uRato, rato.x, rato.y, rato.presenca);
    gl.uniform3f(U.uMascY, scrollY, H, Math.max(mascAlt, 1));
    gl.uniform3fv(U.uCor, C); gl.uniform4fv(U.uM, M); gl.uniform1fv(U.uAng, A); gl.uniform1fv(U.uEl, E);
    gl.uniform4fv(U.uOnda, O); gl.uniform4fv(U.uLum, atual.lum);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    quadros++;
    if(!cv.classList.contains("visivel")) cv.classList.add("visivel");
  }

  /* ---------- aba oculta e perda de contexto ---------- */
  doc.addEventListener("visibilitychange", () => { if(doc.hidden) parar(); else iniciar(); });
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); parar(); });
  cv.addEventListener("webglcontextrestored", () => {
    try{ iniciarGL(); mascaraSuja = true; ajustar(); aplicarMovimento(); }catch(e){ cv.remove(); semCampo(); }
  });

  /* ---------- tema e página ---------- */
  new MutationObserver(lerTema).observe(html, { attributes:true, attributeFilter:["data-tema"] });
  let ultimaClasse = "";
  new MutationObserver(() => { if(body.className !== ultimaClasse){ ultimaClasse = body.className; lerPagina(); medirDepois(650); } })
    .observe(body, { attributes:true, attributeFilter:["class"] });

  /* ---------- API ---------- */
  window.CampoOrganico = {
    configurar(o = {}){ Object.keys(o).forEach(k => { if(o[k] == null) delete manual[k]; else manual[k] = o[k]; }); lerPagina(); },
    pausar(){ pausado = true; aplicarMovimento(); },
    retomar(){ pausado = false; try{ localStorage.setItem(CHAVE, "vivo"); }catch(e){} aplicarMovimento(); },
    estado: () => ({ rodando, movimento:movimentoLigado(), pausado, lento, escala, quadros, tempo,
                     resolucao:[cv.width, cv.height], ondas:ondas.map(o => ({ ...o })), retangulos:retangulos.length,
                     intensidade:+atual.intensidade.toFixed(3), interacao:+alvo.interacao, velocidade:+alvo.velocidade }),
    _tempo(t){ tempo = t; desenhar(0); },   /* só para testes: fixa o instante da animação */
    _medir(){ medir(); if(mascaraSuja) rasterizar(); return retangulos.length; },
    _mascara: () => mc
  };

  /* teste rápido da placa de vídeo: se um quadro custar mais de 10 ms, baixa a resolução; se continuar caro, o fundo fica parado */
  function custoQuadro(){
    const px = new Uint8Array(4), espera = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);   /* ler um pixel obriga a placa a terminar */
    desenhar(0); espera();
    const t = performance.now(); for(let i = 0; i < 3; i++){ gl.drawArrays(gl.TRIANGLES, 0, 3); espera(); }
    return (performance.now() - t) / 3;
  }
  lerTema(); ajustar(); lerPagina(); copiar(TODAS);
  if(!TESTE.semVigia && custoQuadro() > 10){ escala = .3; ajustar(); if(custoQuadro() > 10){ desistir(); return; } }
  aplicarMovimento(); medir(); desenhar(0);
})();
