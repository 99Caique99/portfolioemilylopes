/* Hero em WebGL (OGL): fluido barato + curvatura de página.
   - Uma única canvas fixa em tela cheia, aria-hidden, atrás do conteúdo.
   - O plano do hero espelha a posição da <img> real (técnica DOM → WebGL).
   - Fluido "stable fluids" em ¼ da resolução: velocidade, divergência,
     pressão (Jacobi) e tinta. Onde a tinta está, aparece a versão P&B de
     alto contraste da MESMA foto; a tinta some em ~1,5 s.
   - Em repouso (sem tinta e sem scroll) a foto sai idêntica à original. */
import { Renderer } from 'ogl/core/Renderer.js';
import { Camera } from 'ogl/core/Camera.js';
import { Program } from 'ogl/core/Program.js';
import { Mesh } from 'ogl/core/Mesh.js';
import { Texture } from 'ogl/core/Texture.js';
import { RenderTarget } from 'ogl/core/RenderTarget.js';
import { Plane } from 'ogl/extras/Plane.js';
import { Triangle } from 'ogl/extras/Triangle.js';

const h = document.documentElement;
const MAX_TEX = 1600;

/* ---------- Shaders ---------- */
const vTela = /* glsl */ `
attribute vec2 uv; attribute vec2 position;
uniform vec2 uTexel;
varying vec2 vUv, vL, vR, vT, vB;
void main(){
  vUv = uv;
  vL = uv - vec2(uTexel.x, 0.); vR = uv + vec2(uTexel.x, 0.);
  vT = uv + vec2(0., uTexel.y); vB = uv - vec2(0., uTexel.y);
  gl_Position = vec4(position, 0., 1.);
}`;
const P = 'precision highp float; precision highp sampler2D;\nvarying vec2 vUv, vL, vR, vT, vB;\n';

const fSplat = P + `
uniform sampler2D tAlvo; uniform float uAspecto, uRaio; uniform vec3 uCor; uniform vec2 uPonto, uPonto0;
// segmento entre o ponto anterior e o atual: o rastro fica contínuo mesmo com o dedo rápido
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.); return length(pa - ba * t); }
void main(){
  vec2 p = vUv, a = uPonto0, b = uPonto;
  p.x *= uAspecto; a.x *= uAspecto; b.x *= uAspecto;
  float dd = seg(p, a, b);
  vec3 s = exp(-dd * dd / uRaio) * uCor;
  gl_FragColor = vec4(texture2D(tAlvo, vUv).xyz + s, 1.);
}`;
const fAdvec = P + `
uniform sampler2D tVel, tFonte; uniform vec2 uTexel; uniform float uDt, uDiss;
void main(){
  vec2 coord = vUv - uDt * texture2D(tVel, vUv).xy * uTexel;
  gl_FragColor = vec4(uDiss * texture2D(tFonte, coord).xyz, 1.);
}`;
const fDiv = P + `
uniform sampler2D tVel;
void main(){
  float L = texture2D(tVel, vL).x, R = texture2D(tVel, vR).x, T = texture2D(tVel, vT).y, B = texture2D(tVel, vB).y;
  vec2 C = texture2D(tVel, vUv).xy;
  if (vL.x < 0.) L = -C.x; if (vR.x > 1.) R = -C.x; if (vT.y > 1.) T = -C.y; if (vB.y < 0.) B = -C.y;
  gl_FragColor = vec4(.5 * (R - L + T - B), 0., 0., 1.);
}`;
const fPressao = P + `
uniform sampler2D tPressao, tDiv;
void main(){
  float L = texture2D(tPressao, vL).x, R = texture2D(tPressao, vR).x, T = texture2D(tPressao, vT).x, B = texture2D(tPressao, vB).x;
  gl_FragColor = vec4((L + R + B + T - texture2D(tDiv, vUv).x) * .25, 0., 0., 1.);
}`;
const fGrad = P + `
uniform sampler2D tPressao, tVel;
void main(){
  float L = texture2D(tPressao, vL).x, R = texture2D(tPressao, vR).x, T = texture2D(tPressao, vT).x, B = texture2D(tPressao, vB).x;
  vec2 v = texture2D(tVel, vUv).xy - vec2(R - L, T - B);
  gl_FragColor = vec4(v, 0., 1.);
}`;
const fMult = P + `
uniform sampler2D tFonte; uniform float uFator;
void main(){ gl_FragColor = vec4(uFator * texture2D(tFonte, vUv).xyz, 1.); }`;

// Plano do hero: curvatura de página proporcional ao scroll (vertex shader)
const vFoto = /* glsl */ `
attribute vec3 position; attribute vec2 uv;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform float uCurva;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec3 p = position;
  float b = 1. - uv.y;                     // 0 no topo, 1 na base
  float k = uCurva * b * b;
  p.z += k * .55;                          // a base da página levanta em direção à câmera
  p.y += k * .12;                          // e enrola um pouco para cima
  p.x *= 1. - uCurva * .06 * sin(uv.y * 3.1416);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const fFoto = /* glsl */ `
precision highp float;
uniform sampler2D tMapa, tTinta;
uniform vec2 uRes, uTam, uImg;
uniform float uCurva;
varying vec2 vUv;
// object-fit: cover + object-position: 50% 25% (igual ao CSS da <img>)
vec2 cobrir(vec2 uv){
  float rp = uTam.x / uTam.y, ri = uImg.x / uImg.y;
  vec2 s = rp > ri ? vec2(1., ri / rp) : vec2(rp / ri, 1.);
  vec2 o = vec2((1. - s.x) * .5, (1. - s.y) * .75);
  return uv * s + o;
}
void main(){
  vec2 su = gl_FragCoord.xy / uRes;
  float m = texture2D(tTinta, su).x;
  vec2 e = vec2(2.5) / uRes;
  vec2 g = vec2(texture2D(tTinta, su + vec2(e.x, 0.)).x - texture2D(tTinta, su - vec2(e.x, 0.)).x,
                texture2D(tTinta, su + vec2(0., e.y)).x - texture2D(tTinta, su - vec2(0., e.y)).x);
  vec2 uv = cobrir(vUv) - g * .035;        // a borda da tinta refrata um pouco
  vec3 c = texture2D(tMapa, uv).rgb;
  float l = dot(c, vec3(.2126, .7152, .0722));
  // monocromia quente (marrom → off-white), no tom da identidade
  vec3 pb = mix(vec3(.18, .12, .09), vec3(.95, .93, .89), smoothstep(.12, .72, l));
  float k = smoothstep(.03, .5, m);
  vec3 cor = mix(c, pb, k);
  cor *= 1. - uCurva * .35 * (1. - vUv.y);   // sombra da dobra só durante o scroll
  gl_FragColor = vec4(cor, 1.);
}`;

/* ---------- Utilidades ---------- */
function carregarImagem(src) {
  return new Promise((ok, falha) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.decoding = 'async';
    im.onload = () => ok(im);
    im.onerror = () => falha(new Error('imagem sem CORS ou indisponível'));
    im.src = src;
  });
}
// Reduz para ≤ 1600 px e confirma que a imagem pode ir para a GPU (CORS)
function prepararTextura(im) {
  const esc = Math.min(1, MAX_TEX / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(im.naturalWidth * esc); c.height = Math.round(im.naturalHeight * esc);
  const ctx = c.getContext('2d');
  ctx.drawImage(im, 0, 0, c.width, c.height);
  ctx.getImageData(0, 0, 1, 1); // lança SecurityError se a imagem não liberar CORS
  return c;
}

export async function iniciar({ img, midia, hero }) {
  const im = await carregarImagem(img.currentSrc || img.src);
  const fonte = prepararTextura(im);

  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const renderer = new Renderer({ dpr, alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  const gl = renderer.gl;
  if (!gl) throw new Error('sem contexto WebGL');
  // Sem GPU (renderização por software) o fluido travaria a página: fica a <img>.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (/swiftshader|llvmpipe|softpipe|software/i.test(gpu) && !/[?&]gl=forcar/.test(location.search)) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw new Error('renderização por software (' + gpu + ')');
  }
  const canvas = gl.canvas;
  canvas.className = 'gl';
  canvas.setAttribute('aria-hidden', 'true');
  gl.clearColor(242 / 255, 237 / 255, 228 / 255, 1); // off-white do fundo

  /* --- formato das texturas do fluido --- */
  let tipo = gl.UNSIGNED_BYTE, interno = gl.RGBA, simples = true;
  if (renderer.isWebgl2) {
    if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) { tipo = gl.HALF_FLOAT; interno = gl.RGBA16F; simples = false; }
  } else {
    const hf = gl.getExtension('OES_texture_half_float');
    if (hf && gl.getExtension('OES_texture_half_float_linear') && gl.getExtension('EXT_color_buffer_half_float')) { tipo = hf.HALF_FLOAT_OES; simples = false; }
  }

  const camera = new Camera(gl, { fov: 35, near: 1, far: 10000 });
  const tri = new Triangle(gl);
  let W = 0, H = 0, simW = 0, simH = 0;
  const texel = { value: [0, 0] };
  const rts = {};
  const criarRT = () => new RenderTarget(gl, { width: simW, height: simH, type: tipo, internalFormat: interno, format: gl.RGBA, depth: false, minFilter: gl.LINEAR });
  const duplo = () => { const p = { a: criarRT(), b: criarRT(), get leitura() { return this.a.texture; }, troca() { [this.a, this.b] = [this.b, this.a]; } }; return p; };

  function testarAlvo() { // alguns aparelhos aceitam a extensão mas não o framebuffer
    const rt = criarRT();
    renderer.bindFramebuffer(rt);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    renderer.bindFramebuffer();
    return ok;
  }

  function dimensionar() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H);
    camera.perspective({ aspect: W / H });
    camera.position.z = (H / 2) / Math.tan((35 * Math.PI) / 360); // 1 unidade = 1 px no plano z = 0
    simW = Math.max(32, Math.round(W / 4)); simH = Math.max(32, Math.round(H / 4)); // ¼ da tela
    texel.value = [1 / simW, 1 / simH];
    if (!simples && !testarAlvo()) { tipo = gl.UNSIGNED_BYTE; interno = gl.RGBA; simples = true; }
    rts.tinta = duplo();
    if (!simples) { rts.vel = duplo(); rts.pressao = duplo(); rts.div = criarRT(); }
  }
  dimensionar();

  const prog = (fragment, uniforms) => new Mesh(gl, { geometry: tri, program: new Program(gl, { vertex: vTela, fragment, uniforms: { uTexel: texel, ...uniforms }, depthTest: false, depthWrite: false }) });
  const splat = prog(fSplat, { tAlvo: { value: null }, uAspecto: { value: 1 }, uRaio: { value: .0009 }, uCor: { value: [0, 0, 0] }, uPonto: { value: [0, 0] }, uPonto0: { value: [0, 0] } });
  const advec = prog(fAdvec, { tVel: { value: null }, tFonte: { value: null }, uDt: { value: .016 }, uDiss: { value: 1 } });
  const mult = prog(fMult, { tFonte: { value: null }, uFator: { value: 1 } });
  const div = !simples && prog(fDiv, { tVel: { value: null } });
  const pressao = !simples && prog(fPressao, { tPressao: { value: null }, tDiv: { value: null } });
  const grad = !simples && prog(fGrad, { tPressao: { value: null }, tVel: { value: null } });
  const velZero = new Texture(gl, { image: new Uint8Array([0, 0, 0, 255]), width: 1, height: 1, generateMipmaps: false });

  const passar = (mesh, alvo) => renderer.render({ scene: mesh, target: alvo, clear: false });

  /* --- plano do hero --- */
  const tMapa = new Texture(gl, { image: fonte, generateMipmaps: false, minFilter: gl.LINEAR });
  const foto = new Mesh(gl, {
    geometry: new Plane(gl, { width: 1, height: 1, widthSegments: 32, heightSegments: 32 }),
    program: new Program(gl, {
      vertex: vFoto, fragment: fFoto,
      uniforms: { tMapa: { value: tMapa }, tTinta: { value: rts.tinta.leitura }, uRes: { value: [1, 1] }, uTam: { value: [1, 1] }, uImg: { value: [fonte.width, fonte.height] }, uCurva: { value: 0 } },
    }),
  });

  /* --- entrada de toque/cursor --- */
  const pontos = []; // fila de movimentos desde o último quadro
  let ultimo = null;
  const registrar = (x, y) => {
    const p = [x / W, 1 - y / H];
    if (ultimo) pontos.push([ultimo, p]);
    ultimo = p; ultimaEntrada = performance.now();
  };
  const soltar = () => (ultimo = null);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') registrar(e.clientX, e.clientY); }, { passive: true });
  hero.addEventListener('touchstart', (e) => { ultimo = null; registrar(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  hero.addEventListener('touchmove', (e) => registrar(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  hero.addEventListener('touchend', soltar, { passive: true });
  hero.addEventListener('pointerleave', soltar);

  // Lissajous lento: desenha a máscara sozinho no carregamento (celular sem cursor)
  let lis = 0;
  const desenharLissajous = () => { lis = 3.6; ultimo = null; };

  /* --- laço --- */
  let curva = 0, curvaDesenhada = -1, ativo = true, primeiro = true, t = 0, ultimoT = performance.now();
  let ultimaEntrada = performance.now(), rectAnt = '';
  function simular(dt) {
    const asp = W / H;
    splat.program.uniforms.uAspecto.value = asp;
    if (lis > 0) {
      lis -= dt; t += dt;
      const a = Math.min(1, lis / .8), q = t * .9;
      const r = midia.getBoundingClientRect();
      const x = r.left + r.width * (.5 + .32 * Math.sin(q * 1.3 + .4)), y = r.top + r.height * (.42 + .22 * Math.sin(q * 2.1));
      if (a > 0) registrar(x, y); else ultimo = null;
      if (lis <= 0) ultimo = null;
    }
    for (const [a, b] of pontos.splice(0, 6)) {
      if (!simples) {
        const fx = (b[0] - a[0]) * simW / dt, fy = (b[1] - a[1]) * simH / dt;
        splat.program.uniforms.tAlvo.value = rts.vel.leitura;
        splat.program.uniforms.uPonto.value = b; splat.program.uniforms.uPonto0.value = a;
        splat.program.uniforms.uRaio.value = .0012;
        splat.program.uniforms.uCor.value = [Math.max(-900, Math.min(900, fx)) * .35, Math.max(-900, Math.min(900, fy)) * .35, 0];
        passar(splat, rts.vel.b); rts.vel.troca();
      }
      splat.program.uniforms.tAlvo.value = rts.tinta.leitura;
      splat.program.uniforms.uPonto.value = b; splat.program.uniforms.uPonto0.value = a;
      splat.program.uniforms.uRaio.value = .0016;
      splat.program.uniforms.uCor.value = [.55, 0, 0];
      passar(splat, rts.tinta.b); rts.tinta.troca();
    }
    const dissTinta = Math.pow(.025, dt / 1.5); // ~1,5 s até sumir
    if (!simples) {
      const u = advec.program.uniforms;
      // velocidade se transporta e perde força
      u.tVel.value = rts.vel.leitura; u.tFonte.value = rts.vel.leitura; u.uDt.value = dt; u.uDiss.value = Math.pow(.2, dt);
      passar(advec, rts.vel.b); rts.vel.troca();
      div.program.uniforms.tVel.value = rts.vel.leitura; passar(div, rts.div);
      mult.program.uniforms.tFonte.value = rts.pressao.leitura; mult.program.uniforms.uFator.value = .8;
      passar(mult, rts.pressao.b); rts.pressao.troca();
      pressao.program.uniforms.tDiv.value = rts.div.texture;
      for (let i = 0; i < 8; i++) { pressao.program.uniforms.tPressao.value = rts.pressao.leitura; passar(pressao, rts.pressao.b); rts.pressao.troca(); }
      grad.program.uniforms.tPressao.value = rts.pressao.leitura; grad.program.uniforms.tVel.value = rts.vel.leitura;
      passar(grad, rts.vel.b); rts.vel.troca();
      u.tVel.value = rts.vel.leitura; u.tFonte.value = rts.tinta.leitura; u.uDiss.value = dissTinta;
      passar(advec, rts.tinta.b); rts.tinta.troca();
    } else {
      const u = advec.program.uniforms;
      u.tVel.value = velZero; u.tFonte.value = rts.tinta.leitura; u.uDt.value = dt; u.uDiss.value = dissTinta;
      passar(advec, rts.tinta.b); rts.tinta.troca();
    }
  }

  function quadro() {
    if (!ativo) return;
    const agora = performance.now(), dt = Math.min(.033, (agora - ultimoT) / 1000) || .016;
    ultimoT = agora;
    const r = midia.getBoundingClientRect();
    // ocioso: sem tinta (some em ~1,5 s), sem Lissajous e nada mudou de lugar → não desenha nada
    const chave = r.top.toFixed(1) + r.width + r.height;
    const ocioso = !primeiro && lis <= 0 && !pontos.length && agora - ultimaEntrada > 2600 && curva === curvaDesenhada && chave === rectAnt;
    if (ocioso) return;
    rectAnt = chave; curvaDesenhada = curva;
    simular(dt);
    const esc = 1 - curva * .14; // afunda em escala ao rolar
    foto.scale.set(r.width * esc, r.height * esc, r.height * esc);
    foto.position.set(r.left + r.width / 2 - W / 2, H / 2 - (r.top + r.height / 2), 0);
    const u = foto.program.uniforms;
    u.tTinta.value = rts.tinta.leitura;
    u.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    u.uTam.value = [r.width, r.height];
    u.uCurva.value = curva;
    renderer.render({ scene: foto, camera, clear: true });
    if (primeiro) { // a canvas só aparece quando já desenha a foto igual à <img>: sem flash
      primeiro = false;
      requestAnimationFrame(() => h.classList.add('gl-hero'));
    }
  }

  document.body.prepend(canvas);
  let redim = 0;
  addEventListener('resize', () => { clearTimeout(redim); redim = setTimeout(dimensionar, 150); });

  // pausa quando o hero sai da tela ou a aba fica oculta
  let visivel = true;
  const atualizar = () => {
    const deve = visivel && !document.hidden;
    if (deve && !ativo) { ativo = true; ultimoT = performance.now(); window.gsap.ticker.add(quadro); }
    if (!deve && ativo) { ativo = false; window.gsap.ticker.remove(quadro); }
    canvas.style.visibility = visivel ? '' : 'hidden';
  };
  new IntersectionObserver(([en]) => { visivel = en.isIntersecting; atualizar(); }).observe(hero);
  document.addEventListener('visibilitychange', atualizar);
  window.gsap.ticker.add(quadro);

  return {
    desenharLissajous,
    progresso(p) { curva = p; },
  };
}
