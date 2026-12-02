/* Emily Lopes — "Revelação"
   Camada 1 (vanilla): conteúdo e interações funcionam sem bibliotecas.
   Camada 2 (GSAP + ScrollTrigger + SplitText + Lenis): motion. */
(() => {
'use strict';
const d = document, h = d.documentElement, body = d.body;
const $ = (s, c = d) => c.querySelector(s);
const $$ = (s, c = d) => [...c.querySelectorAll(s)];
const reduzido = h.classList.contains('reduzido');
const mqFino = matchMedia('(hover:hover) and (pointer:fine)');
const mqDesk = matchMedia('(min-width:1024px)');
const G = window.gsap, ST = window.ScrollTrigger, Split = window.SplitText;
const comMotion = !!(G && ST) && !reduzido;
if (!G) { h.classList.add('sem-gsap'); h.classList.remove('motion'); }
let lenis = null;

/* Divide um texto em letras mascaradas, preservando a leitura (aria-label) */
function letras(el, { mascara = true, inicio = 0, rotulo = true } = {}) {
  const txt = el.textContent;
  if (rotulo) el.setAttribute('aria-label', txt.trim());
  el.textContent = '';
  [...txt].forEach((ch, i) => {
    const l = d.createElement('span');
    l.className = 'letra';
    l.style.setProperty('--i', i + inicio);
    l.textContent = ch === ' ' ? ' ' : ch;
    l.setAttribute('aria-hidden', 'true');
    if (mascara) {
      const m = d.createElement('span');
      m.className = 'letra-mascara';
      m.setAttribute('aria-hidden', 'true');
      m.append(l); el.append(m);
    } else el.append(l);
  });
  return txt.length;
}

/* ---------------- Letreiro ---------------- */
const palavrasLetreiro = ['Fotografia','Social Media','Retratos','Estratégia','Momentos','Conteúdo','Arte'];
const trilho = $('#letreiro-animado');
const grupo = () => {
  const g = d.createElement('div');
  g.className = 'letreiro__grupo';
  palavrasLetreiro.forEach((p, i) => {
    const s = d.createElement('span');
    s.className = 'letreiro__palavra letreiro__palavra--' + (i % 2 ? 'sans' : 'serif');
    s.textContent = p;
    const pt = d.createElement('span');
    pt.className = 'letreiro__ponto';
    g.append(s, pt);
  });
  return g;
};
trilho.append(grupo(), grupo());

/* ---------------- Digitação ---------------- */
const frases = ['Eternizando Momentos.','Construindo Marcas.','Capturando Emoções.','Estratégia & Arte.'];
const elDigitacao = $('#elemento-digitacao');
function digitacao() {
  let f = 0, c = 0, apagando = false;
  if (reduzido) { // sem digitação: troca simples a cada 3,5s
    const troca = () => { elDigitacao.textContent = frases[f]; f = (f + 1) % frases.length; };
    troca(); setInterval(() => { if (!d.hidden) troca(); }, 3500);
    return;
  }
  const passo = () => {
    if (d.hidden) return setTimeout(passo, 500);
    const atual = frases[f];
    if (!apagando) {
      elDigitacao.textContent = atual.slice(0, ++c);
      if (c === atual.length) { apagando = true; return setTimeout(passo, 2600); }
    } else {
      elDigitacao.textContent = atual.slice(0, --c);
      if (!c) { apagando = false; f = (f + 1) % frases.length; return setTimeout(passo, 500); }
    }
    setTimeout(passo, apagando ? 48 : 90);
  };
  passo();
}

/* ---------------- Hero: preloader + intro ---------------- */
const nomeEmily = $('.hero__palavra--emily'), nomeLopes = $('.hero__palavra--lopes');
const n1 = letras(nomeEmily, { rotulo: false });
letras(nomeLopes, { inicio: n1, rotulo: false });
$('.hero__nome').setAttribute('aria-label', 'Emily Lopes');

function introHero() {
  h.classList.add('hero-entrou');
  setTimeout(digitacao, reduzido ? 0 : 900);
  setTimeout(() => { h.classList.add('hero-pronto'); if (comMotion) scrubHero(); }, 2100);
}

function preloader() {
  const pre = $('.preloader');
  if (!h.classList.contains('com-preloader') || !G) { pre.remove(); h.classList.remove('com-preloader'); introHero(); return; }
  const cont = $('.preloader__contador', pre);
  const img = $('.hero__img');
  const t0 = performance.now(), MIN = 1000, MAX = 1300;
  let pronto = img.complete;
  if (!pronto) img.addEventListener('load', () => (pronto = true), { once: true });
  const tick = (t) => {
    const dt = t - t0;
    const alvo = pronto || dt > MAX ? Math.min(1, dt / MIN) : Math.min(.9, dt / MAX);
    const v = Math.round(alvo * 100), e = 1 - Math.pow(1 - alvo, 3);
    cont.textContent = String(v).padStart(3, '0');
    pre.style.setProperty('--p', e.toFixed(3));
    pre.style.setProperty('--desfoque', (18 * (1 - e)).toFixed(2) + 'px'); // o nome entra em foco
    if (v < 100) return requestAnimationFrame(tick);
    setTimeout(() => { pre.classList.add('saindo'); setTimeout(introHero, 120); }, 180);
    setTimeout(() => { pre.remove(); h.classList.remove('com-preloader'); }, 1100);
  };
  requestAnimationFrame(tick);
}

/* ---------------- Header: some ao descer, volta ao subir ---------------- */
const cab = $('#cabecalho-principal');
let ultimoY = scrollY;
function aoRolar(y) {
  if (body.classList.contains('menu-aberto')) return;
  const desce = y > ultimoY + 4, sobe = y < ultimoY - 4;
  if (desce && y > 120) cab.classList.add('oculto');
  else if (sobe || y < 120) cab.classList.remove('oculto');
  if (desce || sobe) ultimoY = y;
}
cab.addEventListener('focusin', () => cab.classList.remove('oculto'));

/* Tema do header segue a seção que está por baixo */
const secoesTema = $$('main [data-tema], .rodape');
function temaHeader() {
  const y = (cab.offsetHeight || 64) / 2;
  for (const s of secoesTema) {
    const r = s.getBoundingClientRect();
    if (r.top <= y && r.bottom > y) { cab.dataset.tema = s.dataset.tema; break; }
  }
}

/* ---------------- Menu mobile ---------------- */
const botaoMenu = $('#botao-menu-hamburguer'), menu = $('#navegacao-mobile');
const miniatura = $('.menu__miniatura', menu), linksMenu = $$('.menu__link', menu);
function mostrarMiniatura(link) {
  if (!link) return;
  miniatura.classList.remove('visivel');
  miniatura.style.backgroundImage = `url("${link.dataset.miniatura}")`;
  requestAnimationFrame(() => miniatura.classList.add('visivel'));
}
function abrirMenu(abrir) {
  botaoMenu.setAttribute('aria-expanded', String(abrir));
  menu.classList.toggle('aberto', abrir);
  body.classList.toggle('menu-aberto', abrir);
  cab.classList.remove('oculto');
  if (abrir) {
    menu.inert = false;
    lenis && lenis.stop();
    const atual = linksMenu.find((l) => l.getAttribute('aria-current') === 'true') || linksMenu[0];
    mostrarMiniatura(atual);
    setTimeout(() => linksMenu[0].focus({ preventScroll: true }), 320);
  } else {
    menu.inert = true;
    lenis && lenis.start();
    miniatura.classList.remove('visivel');
  }
}
botaoMenu.addEventListener('click', () => abrirMenu(botaoMenu.getAttribute('aria-expanded') !== 'true'));
linksMenu.forEach((l) => {
  l.addEventListener('focus', () => mostrarMiniatura(l));
  l.addEventListener('pointerenter', () => mostrarMiniatura(l));
  l.addEventListener('click', () => abrirMenu(false));
});
d.addEventListener('keydown', (e) => {
  if (!menu.classList.contains('aberto')) return;
  if (e.key === 'Escape') { abrirMenu(false); botaoMenu.focus(); }
  if (e.key === 'Tab') { // foco preso entre botão e links
    const foco = [botaoMenu, ...linksMenu], i = foco.indexOf(d.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); foco[foco.length - 1].focus(); }
    else if (!e.shiftKey && i === foco.length - 1) { e.preventDefault(); foco[0].focus(); }
  }
});
mqDesk.addEventListener('change', (e) => e.matches && abrirMenu(false));

/* Item ativo do menu segue a seção visível */
const mapaSecoes = linksMenu.map((l) => [l, $(l.getAttribute('href'))]);
const ordemSecoes = ['inicio', 'secao-sobre', 'secao-social-media', 'secao-portfolio', 'secao-contato'].map((id) => d.getElementById(id));
const numFrame = $('.contador-frames__num'), barraFrame = $('.contador-frames__barra');
let frameAtual = -1;
const ioSecao = new IntersectionObserver((ents) => ents.forEach((en) => {
  if (!en.isIntersecting) return;
  mapaSecoes.forEach(([l, s]) => l.setAttribute('aria-current', String(s === en.target)));
  const k = ordemSecoes.indexOf(en.target);
  if (k < 0 || k === frameAtual) return;
  const novo = d.createElement('span'); novo.textContent = String(k).padStart(2, '0');
  const dir = k > frameAtual ? 1 : -1, velho = numFrame.firstElementChild;
  frameAtual = k; barraFrame.style.setProperty('--progresso', k / 4);
  if (reduzido) { velho.replaceWith(novo); return; }
  novo.style.transform = `translateY(${dir * 100}%)`; numFrame.style.position = 'relative';
  novo.style.position = 'absolute'; novo.style.top = '0';
  numFrame.append(novo);
  requestAnimationFrame(() => requestAnimationFrame(() => { velho.style.transform = `translateY(${-dir * 100}%)`; novo.style.transform = 'none'; }));
  setTimeout(() => { velho.remove(); novo.style.position = ''; }, 800);
}), { rootMargin: '-45% 0px -50% 0px' });
ordemSecoes.forEach((s) => ioSecao.observe(s));

/* Navegação desktop: roll vertical de letras (só ponteiro fino) */
if (mqFino.matches) $$('.link-roll').forEach((a) => {
  const t = a.textContent;
  a.setAttribute('aria-label', t);
  a.textContent = '';
  const roll = d.createElement('span'); roll.className = 'roll'; roll.setAttribute('aria-hidden', 'true');
  const um = d.createElement('span'); um.textContent = t; letras(um, { mascara: false, rotulo: false });
  const dois = d.createElement('span'); dois.className = 'roll__copia'; dois.textContent = t; letras(dois, { mascara: false, rotulo: false });
  roll.append(um, dois); a.append(roll);
});

/* Âncoras com Lenis + foco acessível no destino */
d.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const alvo = a.getAttribute('href') === '#conteudo' ? $('#conteudo') : $(a.getAttribute('href'));
  if (!alvo) return;
  e.preventDefault();
  const ir = () => {
    if (lenis) lenis.scrollTo(alvo, { duration: 1.4 });
    else alvo.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth' });
    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
    alvo.focus({ preventScroll: true });
    history.replaceState(null, '', a.getAttribute('href'));
  };
  body.classList.contains('menu-aberto') ? setTimeout(ir, 10) : ir();
});
$('.voltar-topo').addEventListener('click', () => {
  if (lenis) lenis.scrollTo(0, { duration: 1.8 });
  else scrollTo({ top: 0, behavior: reduzido ? 'auto' : 'smooth' });
  $('.logotipo-marca').focus({ preventScroll: true });
});

/* ---------------- Serviços: accordion (toque) / lista (desktop) ---------------- */
const servicos = $$('.servico');
function modoServicos() {
  const lista = mqDesk.matches && mqFino.matches;
  servicos.forEach((s, i) => {
    const b = $('.servico__gatilho', s);
    if (lista) { s.classList.add('aberto'); b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-disabled', 'true'); }
    else {
      b.removeAttribute('aria-disabled');
      const aberto = s.dataset.aberto ? s.dataset.aberto === '1' : i === 0;
      s.classList.toggle('aberto', aberto); b.setAttribute('aria-expanded', String(aberto));
    }
  });
}
servicos.forEach((s) => $('.servico__gatilho', s).addEventListener('click', (e) => {
  const b = e.currentTarget;
  if (b.getAttribute('aria-disabled') === 'true') return;
  const abrir = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(abrir)); s.classList.toggle('aberto', abrir); s.dataset.aberto = abrir ? '1' : '0';
  ST && setTimeout(() => ST.refresh(), 850);
}));
modoServicos();
mqDesk.addEventListener('change', modoServicos);

/* ---------------- Carrosséis no estilo Stories ---------------- */
const visivel = new WeakMap();
const ioVis = new IntersectionObserver((ents) => ents.forEach((en) => {
  visivel.set(en.target, en.isIntersecting);
  en.target.dispatchEvent(new CustomEvent('visibilidade'));
}), { threshold: .35 });

$$('.carrossel').forEach((car) => {
  const slides = $$('.slide-imagem', car), barras = $$('.carrossel__progresso span', car);
  const vivo = $('.carrossel__slides', car), trilhoObras = car.closest('.obras__trilho');
  let i = 0, segurando = false, foco = false, hover = false, autoplay = !reduzido;
  const ir = (n, manual) => {
    // passar do último/primeiro leva ao próximo trabalho (como nos Stories)
    if (manual && trilhoObras && !mqDesk.matches && (n >= slides.length || n < 0)) {
      const obra = car.closest('.obra'), vizinha = n < 0 ? obra.previousElementSibling : obra.nextElementSibling;
      if (vizinha && vizinha.classList.contains('obra')) {
        trilhoObras.scrollTo({ left: vizinha.offsetLeft - parseFloat(getComputedStyle(trilhoObras).scrollPaddingLeft || 0), behavior: reduzido ? 'auto' : 'smooth' });
        return;
      }
    }
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle('slide-ativo', k === i); s.setAttribute('aria-hidden', String(k !== i)); });
    barras.forEach((b, k) => { b.classList.toggle('feito', k < i); b.classList.remove('atual'); });
    void car.offsetWidth; // reinicia a animação da barra
    barras[i].classList.add('atual');
    if (manual) vivo.setAttribute('aria-live', 'polite');
  };
  const estado = () => car.classList.toggle('pausado', !autoplay || segurando || foco || hover || !visivel.get(car) || d.hidden);
  barras.forEach((b) => b.addEventListener('animationend', () => { if (autoplay) ir(i + 1); }));
  car.addEventListener('visibilidade', estado);
  d.addEventListener('visibilitychange', estado);
  $('.carrossel__botao--ant', car).addEventListener('click', () => ir(i - 1, true));
  $('.carrossel__botao--prox', car).addEventListener('click', () => ir(i + 1, true));
  car.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1, true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1, true); }
  });
  car.addEventListener('focusin', () => { foco = true; estado(); });
  car.addEventListener('focusout', () => { foco = false; vivo.setAttribute('aria-live', 'off'); estado(); });
  if (mqFino.matches) {
    car.addEventListener('pointerenter', () => { hover = true; estado(); });
    car.addEventListener('pointerleave', () => { hover = false; estado(); });
  }
  // gestos: toque à esquerda/direita, swipe, segurar para pausar
  let x0 = 0, y0 = 0, t0 = 0, timerSegurar = 0, ativo = false;
  car.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button > 0) return;
    ativo = true; x0 = e.clientX; y0 = e.clientY; t0 = performance.now();
    timerSegurar = setTimeout(() => { segurando = true; estado(); }, 220);
  });
  const fim = (e) => {
    if (!ativo) return;
    ativo = false; clearTimeout(timerSegurar);
    const dx = e.clientX - x0, dy = e.clientY - y0, dt = performance.now() - t0, eraSegurar = segurando;
    segurando = false; estado();
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) ir(i + (dx < 0 ? 1 : -1), true);
    else if (!eraSegurar && dt < 300 && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      const r = car.getBoundingClientRect();
      ir(i + (e.clientX - r.left < r.width * .3 ? -1 : 1), true);
    }
  };
  car.addEventListener('pointerup', fim);
  car.addEventListener('pointercancel', () => { ativo = false; clearTimeout(timerSegurar); segurando = false; estado(); });
  car.addEventListener('contextmenu', (e) => e.pointerType !== 'mouse' && e.preventDefault());
  ir(0); ioVis.observe(car); estado();
});

/* ---------------- Vídeo: só toca quando visível ---------------- */
const video = $('.obra__midia--video video'), botaoVideo = $('.video__alternar');
let videoPausadoPeloUsuario = reduzido;
const sincVideo = () => {
  const deveTocar = visivel.get(video) && !videoPausadoPeloUsuario && !d.hidden;
  if (deveTocar && video.paused) video.play().catch(() => {});
  else if (!deveTocar && !video.paused) video.pause();
  botaoVideo.setAttribute('aria-pressed', String(videoPausadoPeloUsuario));
};
video.addEventListener('visibilidade', sincVideo);
d.addEventListener('visibilitychange', sincVideo);
botaoVideo.addEventListener('click', () => { videoPausadoPeloUsuario = !videoPausadoPeloUsuario; sincVideo(); });
new IntersectionObserver((ents) => ents.forEach((en) => en.isIntersecting && (video.preload = 'auto')), { rootMargin: '600px 0px' }).observe(video);
ioVis.observe(video); sincVideo();

/* ---------------- Copiar telefone e @ ---------------- */
$$('.copiar').forEach((b) => b.addEventListener('click', async () => {
  const v = b.dataset.copiar;
  try { await navigator.clipboard.writeText(v); }
  catch (_) {
    const t = d.createElement('textarea'); t.value = v; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    body.append(t); t.select(); try { d.execCommand('copy'); } catch (__) {} t.remove();
  }
  b.classList.add('copiado'); b.setAttribute('aria-pressed', 'true');
  clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('copiado'); b.removeAttribute('aria-pressed'); }, 1800);
}));

/* ---------------- Lightbox com FLIP ---------------- */
const botoesFoto = $$('.foto__abrir');
const svg = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="${p}"/></svg>`;
const lb = d.createElement('dialog');
lb.className = 'lightbox';
lb.innerHTML = `<div class="lightbox__fundo"></div><img class="lightbox__img" alt="" draggable="false">
<span class="lightbox__contador" aria-hidden="true"></span>
<p class="sr-only" aria-live="polite"></p>
<button class="lightbox__botao lightbox__fechar" type="button" aria-label="Fechar">${svg('M6 6l12 12M18 6L6 18')}</button>
<button class="lightbox__botao lightbox__ant" type="button" aria-label="Foto anterior">${svg('M15 5l-7 7 7 7')}</button>
<button class="lightbox__botao lightbox__prox" type="button" aria-label="Próxima foto">${svg('M9 5l7 7-7 7')}</button>`;
body.append(lb);
const lbImg = $('.lightbox__img', lb), lbFundo = $('.lightbox__fundo', lb), lbCont = $('.lightbox__contador', lb), lbVivo = $('[aria-live]', lb);
let lbI = 0, lbAnimando = false;

function encaixe(img) { // retângulo "contain" na viewport
  const vw = innerWidth, vh = innerHeight, m = vw < 768 ? 0 : 48, topo = 64, base = vw < 768 ? 80 : 48;
  const nw = img.naturalWidth || 4, nh = img.naturalHeight || 5;
  const aw = vw - m * 2, ah = vh - topo - base, s = Math.min(aw / nw, ah / nh);
  const w = nw * s, hh = nh * s;
  return { x: (vw - w) / 2, y: topo + (ah - hh) / 2, w, h: hh };
}
function posicionar(r) { Object.assign(lbImg.style, { width: r.w + 'px', height: r.h + 'px', left: r.x + 'px', top: r.y + 'px' }); }
function carregar(n) {
  lbI = (n + botoesFoto.length) % botoesFoto.length;
  const orig = $('img', botoesFoto[lbI]);
  lbImg.src = orig.currentSrc || orig.src; lbImg.alt = orig.alt;
  lb.setAttribute('aria-label', orig.alt);
  lbCont.textContent = String(lbI + 1).padStart(2, '0') + ' / ' + String(botoesFoto.length).padStart(2, '0');
  lbVivo.textContent = orig.alt;
  posicionar(encaixe(orig));
  return orig;
}
function flipDe(orig) { // transform + clip-path entre o recorte da miniatura e a foto inteira
  const T = orig.getBoundingClientRect(), F = encaixe(orig);
  const s = Math.max(T.width / F.w, T.height / F.h);
  const cx = (F.w * s - T.width) / 2 / s, cy = (F.h * s - T.height) / 2 / s;
  return {
    x: T.left - F.x - cx * s, y: T.top - F.y - cy * s, scale: s,
    clipPath: `inset(${cy}px ${cx}px ${cy}px ${cx}px)`
  };
}
function abrirLB(n) {
  if (lbAnimando) return;
  const orig = carregar(n);
  lb.showModal();
  if (lenis) lenis.stop();
  if (!comMotion) { G && G.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: .3 }); return; }
  lbAnimando = true;
  const f = flipDe(orig);
  G.set(lbImg, { x: f.x, y: f.y, scale: f.scale, clipPath: f.clipPath });
  G.fromTo(lbFundo, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power2.out' });
  G.fromTo($$('.lightbox__botao, .lightbox__contador', lb), { opacity: 0 }, { opacity: 1, duration: .4, delay: .5 });
  G.to(lbImg, { x: 0, y: 0, scale: 1, clipPath: 'inset(0px 0px 0px 0px)', duration: 1, ease: 'expo.inOut', onComplete: () => (lbAnimando = false) });
}
function fecharLB() {
  if (lbAnimando || !lb.open) return;
  const fim = () => { lb.close(); lbAnimando = false; G && G.set([lbImg, lbFundo, lb], { clearProps: 'all' }); lenis && lenis.start(); };
  if (!comMotion) return fim();
  lbAnimando = true;
  const orig = $('img', botoesFoto[lbI]);
  const r = orig.getBoundingClientRect();
  const dentro = r.bottom > 0 && r.top < innerHeight;
  G.to($$('.lightbox__botao, .lightbox__contador', lb), { opacity: 0, duration: .2 });
  G.to(lbFundo, { opacity: 0, duration: .6, delay: .2 });
  if (dentro) { const f = flipDe(orig); G.to(lbImg, { x: f.x, y: f.y, scale: f.scale, clipPath: f.clipPath, duration: .8, ease: 'expo.inOut', onComplete: fim }); }
  else G.to(lbImg, { opacity: 0, y: '+=40', duration: .4, onComplete: fim });
}
function trocarLB(dir) {
  if (lbAnimando) return;
  if (!comMotion) return carregar(lbI + dir);
  lbAnimando = true;
  G.to(lbImg, { x: -dir * 60, opacity: 0, duration: .25, ease: 'power2.in', onComplete: () => {
    carregar(lbI + dir);
    G.fromTo(lbImg, { x: dir * 60, opacity: 0, y: 0, scale: 1, clipPath: 'inset(0px 0px 0px 0px)' }, { x: 0, opacity: 1, duration: .5, ease: 'expo.out', onComplete: () => (lbAnimando = false) });
  } });
}
botoesFoto.forEach((b, k) => b.addEventListener('click', () => abrirLB(k)));
$('.lightbox__fechar', lb).addEventListener('click', fecharLB);
$('.lightbox__ant', lb).addEventListener('click', () => trocarLB(-1));
$('.lightbox__prox', lb).addEventListener('click', () => trocarLB(1));
lb.addEventListener('cancel', (e) => { e.preventDefault(); fecharLB(); });
lb.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') trocarLB(1);
  if (e.key === 'ArrowLeft') trocarLB(-1);
});
addEventListener('resize', () => lb.open && !lbAnimando && posicionar(encaixe($('img', botoesFoto[lbI]))));
// swipe lateral navega; arrastar para baixo fecha
let lx = 0, ly = 0, arrastando = false;
lbImg.addEventListener('pointerdown', (e) => { if (lbAnimando) return; arrastando = true; lx = e.clientX; ly = e.clientY; lbImg.setPointerCapture(e.pointerId); });
lbImg.addEventListener('pointermove', (e) => {
  if (!arrastando) return;
  const dy = e.clientY - ly, dx = e.clientX - lx;
  if (dy > 0 && Math.abs(dy) > Math.abs(dx)) {
    lbImg.style.transform = `translate3d(0,${dy}px,0) scale(${1 - Math.min(dy / 2000, .15)})`;
    lbFundo.style.opacity = String(1 - Math.min(dy / 400, .8));
  }
});
const soltar = (e) => {
  if (!arrastando) return;
  arrastando = false;
  const dx = e.clientX - lx, dy = e.clientY - ly;
  if (dy > 110 && dy > Math.abs(dx)) {
    lbImg.style.transform = ''; lbFundo.style.opacity = '';
    if (comMotion) { G.set(lbImg, { y: dy }); fecharLB(); } else fecharLB();
    return;
  }
  lbImg.style.transform = ''; lbFundo.style.opacity = '';
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) trocarLB(dx < 0 ? 1 : -1);
};
lbImg.addEventListener('pointerup', soltar);
lbImg.addEventListener('pointercancel', soltar);

/* ---------------- Rodapé: nome gigante ---------------- */
letras($('.titulo-rodape'));

/* ---------------- Assinatura e ∞ (CSS, ativados por visibilidade) ---------------- */
const assinatura = $('.assinatura'), infinito = $('.estatistica__infinito');
new IntersectionObserver((ents, io) => ents.forEach((en) => {
  if (en.isIntersecting) { assinatura.classList.add('desenhada'); io.unobserve(assinatura); }
}), { threshold: .4 }).observe(assinatura);
new IntersectionObserver((ents) => ents.forEach((en) => infinito.classList.toggle('ativo', en.isIntersecting && !reduzido))).observe(infinito);

/* ---------------- Íris de diafragma (SVG) ---------------- */
const laminas = $('.iris__laminas'), NL = 9;
for (let k = 0; k < NL; k++) {
  const g = d.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('transform', `rotate(${k * 360 / NL})`);
  const p = d.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('class', 'iris__lamina');
  p.setAttribute('d', 'M0 -96 A96 96 0 0 1 83 -48 L18 8 Q-2 -40 0 -96Z');
  g.append(p); laminas.append(g);
}
const lams = $$('.iris__lamina');
const abertura = (v) => lams.forEach((p) => p.setAttribute('transform', `rotate(${-v * 38} 0 -96)`));
abertura(reduzido || !G ? .7 : 0);

/* =========================================================================
   Camada de motion (GSAP) — "Foco"
   ========================================================================= */
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

function scrubHero() {
  const hero = $('.hero'), st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  // ao sair, a foto recua para um quadro e perde o foco
  G.fromTo('.hero__midia', { clipPath: 'inset(0% 0% 0% 0% round 0px)', filter: 'blur(0px)', scale: 1 }, { clipPath: 'inset(9% 7% 9% 7% round 18px)', filter: 'blur(10px)', scale: .96, ease: 'none',
    scrollTrigger: { ...st, onLeaveBack: () => G.set('.hero__midia', { filter: 'none' }) } });
  G.to(nomeEmily, { xPercent: -30, ease: 'none', scrollTrigger: st });
  G.to(nomeLopes, { xPercent: 30, ease: 'none', scrollTrigger: st });
  G.to('.hero__mira', { scale: 1.6, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '40% top', scrub: true } });
  G.to('.hero__conteudo > :not(.hero__nome), .hero__rolagem', { opacity: 0, y: -40, ease: 'none', scrollTrigger: { trigger: hero, start: '15% top', end: '60% top', scrub: true } });
}

/* Puxar foco: a imagem entra desfocada e fica nítida (sem filtro no repouso) */
function puxarFoco(el, { inicio = 'top bottom', fim = 'top 55%', blur = 16, escala = 1.12, gatilho } = {}) {
  G.fromTo(el, { filter: `blur(${blur}px)`, scale: escala }, { filter: 'blur(0px)', scale: 1, ease: 'none',
    scrollTrigger: { trigger: gatilho || el, start: inicio, end: fim, scrub: true,
      onLeave: () => (el.style.filter = 'none'), onEnterBack: () => {} } });
}

/* Palavras que acendem conforme o scroll */
function palavrasScroll(el) {
  const txt = el.textContent;
  el.textContent = '';
  const ps = txt.split(/(\s+)/).map((w) => {
    if (/^\s+$/.test(w)) { el.append(w); return null; }
    const sp = d.createElement('span'); sp.className = 'palavra-scroll'; sp.textContent = w; el.append(sp); return sp;
  }).filter(Boolean);
  ST.create({ trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true, onUpdate: (s) => {
    const n = ps.length, p = s.progress * (n + 4);
    ps.forEach((sp, i) => sp.style.setProperty('--o', limitar(p - i, 0, 1).toFixed(2)));
  } });
  ps.forEach((sp) => sp.style.setProperty('--o', 0));
}

/* Portfólio no desktop: película arrastável com foco no centro */
function pelicula() {
  const secao = $('#secao-portfolio'), lista = $('.fotos', secao), itens = $$('.foto', secao);
  const janela = d.createElement('div'); janela.className = 'pelicula-janela';
  lista.before(janela); janela.append(lista); secao.classList.add('pelicula');
  let x = 0, alvo = 0, arraste = null, moveu = false, vel = 0, deriva = 0, min = 0;
  const medir = () => { min = Math.min(0, innerWidth - lista.scrollWidth); alvo = limitar(alvo, min, 0); };
  medir();
  const pos = () => limitar(alvo + deriva, min, 0);
  const skew = G.quickTo($$('.foto__moldura', secao), 'skewX', { duration: .5, ease: 'power3' });
  const passo = () => {
    const anterior = x;
    x += (pos() - x) * .085;
    vel = x - anterior;
    lista.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    skew(limitar(vel * -.35, -8, 8));
    // desfoque só em movimento, proporcional à distância do centro: em repouso, tudo nítido
    const cx = innerWidth / 2, forca = Math.min(1, Math.abs(vel) / 18);
    itens.forEach((it) => {
      const r = it.getBoundingClientRect(), dist = Math.abs(r.left + r.width / 2 - cx) / innerWidth;
      const b = forca * dist * 14;
      it.style.filter = b > .3 ? `blur(${b.toFixed(1)}px)` : '';
    });
  };
  ST.create({ trigger: secao, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? G.ticker.add(passo) : G.ticker.remove(passo)) });
  // o scroll vertical também faz a película derivar
  ST.create({ trigger: janela, start: 'top bottom', end: 'bottom top', scrub: true, onUpdate: (s) => (deriva = -s.progress * innerWidth * .35) });
  lista.addEventListener('pointerdown', (e) => { if (e.button > 0) return; arraste = { x: e.clientX, a: alvo }; moveu = false; lista.setPointerCapture(e.pointerId); lista.classList.add('arrastando'); });
  lista.addEventListener('pointermove', (e) => { if (!arraste) return; const dx = e.clientX - arraste.x; if (Math.abs(dx) > 6) moveu = true; alvo = limitar(arraste.a + dx * 1.4, min - deriva, -deriva); });
  const soltar = () => { if (!arraste) return; arraste = null; lista.classList.remove('arrastando'); alvo = limitar(alvo + vel * 12, min - deriva, -deriva); };
  lista.addEventListener('pointerup', soltar); lista.addEventListener('pointercancel', soltar);
  lista.addEventListener('click', (e) => { if (moveu) { e.preventDefault(); e.stopPropagation(); moveu = false; } }, true);
  janela.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); alvo = limitar(alvo - e.deltaX, min - deriva, -deriva); } }, { passive: false });
  lista.addEventListener('focusin', (e) => { // teclado: item focado vai para o centro
    const it = e.target.closest('.foto'); if (!it) return;
    alvo = limitar(innerWidth / 2 - (it.offsetLeft + it.offsetWidth / 2) - deriva, min - deriva, -deriva);
  });
  addEventListener('resize', medir);
  return () => { G.ticker.remove(passo); secao.classList.remove('pelicula'); janela.before(lista); janela.remove(); lista.style.transform = ''; itens.forEach((it) => (it.style.filter = '')); };
}

const pausa = () => new Promise((r) => setTimeout(r, 0)); // divide a montagem em tarefas curtas
async function motion() {
  G.registerPlugin(ST);
  Split && G.registerPlugin(Split);
  G.defaults({ ease: 'expo.out', duration: .8 });

  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: .1, syncTouch: false, smoothWheel: true });
    lenis.on('scroll', ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
    h.classList.add('lenis');
  }

  // Letreiro: velocidade, direção e inclinação ligadas ao scroll
  const grupoL = $('.letreiro__grupo');
  let largura = grupoL.offsetWidth, x = 0, dir = -1, extra = 0;
  addEventListener('resize', () => (largura = grupoL.offsetWidth));
  const moverLetreiro = (_, dtMs) => {
    const dt = Math.min(dtMs, 50) / 1000;
    extra *= .92;
    x += (dir * 70 + dir * extra) * dt;
    if (x <= -largura) x += largura; if (x > 0) x -= largura;
    trilho.style.transform = `translate3d(${x}px,0,0) skewX(${(-dir * extra / 90).toFixed(2)}deg)`;
  };
  ST.create({ trigger: '.letreiro', start: 'top bottom', end: 'bottom top',
    onToggle: (s) => (s.isActive ? G.ticker.add(moverLetreiro) : G.ticker.remove(moverLetreiro)) });
  ST.create({ onUpdate: (s) => { dir = s.direction === 1 ? -1 : 1; extra = Math.min(Math.abs(s.getVelocity()) / 4, 900); } });

  await pausa();
  // Revelações (SplitText só divide quando o texto se aproxima da tela)
  const tardio = (el, f) => ST.create({ trigger: el, start: 'top bottom+=400', once: true, onEnter: f });
  const titulos = (sel) => $$(sel).forEach((el) => {
    if (!Split) return G.from(el, { opacity: 0, y: 30, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    tardio(el, () => Split.create(el, { type: 'words,chars', mask: 'chars', aria: 'auto', autoSplit: true,
      onSplit: (s) => G.from(s.chars, { yPercent: 115, rotate: 6, duration: 1.2, stagger: .035,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true } }) }));
  });
  const linhasFade = (sel) => $$(sel).forEach((el) => {
    if (!Split) return G.from(el, { opacity: 0, y: 24, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    tardio(el, () => Split.create(el, { type: 'lines', aria: 'none', autoSplit: true,
      onSplit: (s) => G.from(s.lines, { opacity: 0, y: 18, stagger: .1, duration: .8, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } }) }));
  });
  const surgir = (sel, v = {}) => $$(sel).forEach((el) => G.from(el, { opacity: 0, y: 30, ...v, scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));

  titulos('.sobre__titulo, .social .titulo-secao, .portfolio .titulo-secao, .titulo-obras');
  linhasFade('.sobre__paragrafo:not(:first-of-type), .texto-apoio, .servico__nome');
  palavrasScroll($('.sobre__paragrafo'));
  palavrasScroll($('.citacao__texto'));
  surgir('.rotulo, .estatisticas, .chamada-contato, .contato__dados, .obra__legenda, .area-direitos-rodape, .menu-rodape');

  await pausa();
  // Sobre: revelação química + foco
  const imgSobre = $('.sobre__img');
  G.fromTo(imgSobre, { filter: 'invert(1) blur(14px) grayscale(.4)', opacity: .4, scale: 1.15 }, { filter: 'invert(0) blur(0px) grayscale(0)', opacity: 1, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.sobre__moldura', start: 'top 95%', end: 'top 30%', scrub: true, onLeave: () => (imgSobre.style.filter = 'none') } });
  G.fromTo('.sobre__moldura', { clipPath: 'inset(14% 10% 14% 10% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 6px)', ease: 'none',
    scrollTrigger: { trigger: '.sobre__moldura', start: 'top 95%', end: 'top 40%', scrub: true } });
  G.to('.selo--a', { yPercent: -80, rotate: -10, ease: 'none', scrollTrigger: { trigger: '.sobre__foto', start: 'top bottom', end: 'bottom top', scrub: true } });
  G.to('.selo--b', { yPercent: -160, rotate: 8, ease: 'none', scrollTrigger: { trigger: '.sobre__foto', start: 'top bottom', end: 'bottom top', scrub: true } });
  G.from('.citacao__aspa', { yPercent: 70, opacity: 0, duration: 1.2, scrollTrigger: { trigger: '.citacao', start: 'top 85%', once: true } });

  G.from('.servico', { opacity: 0, y: 24, stagger: .1, scrollTrigger: { trigger: '.servicos', start: 'top 85%', once: true } });

  await pausa();
  const mm = G.matchMedia();
  // Galeria social: faixa fixada no desktop, com inclinação e desfoque por velocidade
  mm.add('(min-width:1024px)', () => {
    const obras = $('.obras'), tr = $('.obras__trilho'), midias = $$('.obra__midia');
    obras.classList.add('obras--fixada');
    const dist = () => Math.max(0, tr.scrollWidth - innerWidth);
    const anim = G.to(tr, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: obras, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
    const st = anim.scrollTrigger;
    const aoFoco = (e) => {
      const item = e.target.closest('.obra'); if (!item) return;
      const p = limitar((item.offsetLeft - innerWidth * .3) / dist(), 0, 1);
      const y = st.start + p * (st.end - st.start);
      lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
    };
    tr.addEventListener('focusin', aoFoco);
    const inclinar = G.quickTo(midias, 'skewX', { duration: .5, ease: 'power3' });
    const stVel = ST.create({ trigger: obras, start: 'top top', end: () => '+=' + dist(),
      onUpdate: (s) => { const v = s.getVelocity(); inclinar(limitar(v / -300, -7, 7)); const b = Math.min(6, Math.abs(v) / 400); midias.forEach((m) => (m.style.filter = b > .4 ? `blur(${b.toFixed(1)}px)` : '')); },
      onLeave: () => { inclinar(0); midias.forEach((m) => (m.style.filter = '')); }, onLeaveBack: () => { inclinar(0); midias.forEach((m) => (m.style.filter = '')); } });
    // quando a rolagem para, o foco volta
    let parada; const nitido = () => { clearTimeout(parada); parada = setTimeout(() => { inclinar(0); midias.forEach((m) => (m.style.filter = '')); }, 140); };
    ST.addEventListener('scrollEnd', nitido);
    return () => { obras.classList.remove('obras--fixada'); tr.removeEventListener('focusin', aoFoco); stVel.kill(); ST.removeEventListener('scrollEnd', nitido); };
  });
  mm.add('(max-width:1023px)', () => {
    $$('.obra__midia').forEach((m) => puxarFoco(m, { gatilho: '.obras__trilho', inicio: 'top bottom', fim: 'top 45%', blur: 12, escala: 1.06 }));
  });

  await pausa();
  // Portfólio
  mm.add('(min-width:1024px)', () => {
    const desfazer = pelicula();
    $$('.foto__moldura').forEach((m, k) => G.fromTo(m, { clipPath: 'inset(100% 0% 0% 0% round 8px)' }, { clipPath: 'inset(0% 0% 0% 0% round 8px)', duration: 1.4, ease: 'expo.inOut', delay: k * .08,
      scrollTrigger: { trigger: '.pelicula-janela', start: 'top 80%', once: true } }));
    $$('.foto__moldura img').forEach((img, k) => G.fromTo(img, { scale: 1.2, filter: 'blur(14px)' }, { scale: 1, filter: 'blur(0px)', duration: 1.8, delay: k * .08 + .2, clearProps: 'filter',
      scrollTrigger: { trigger: '.pelicula-janela', start: 'top 80%', once: true } }));
    return desfazer;
  });
  mm.add('(max-width:1023px)', () => {
    const fotos = $$('.foto');
    fotos.forEach((f, k) => {
      const mold = $('.foto__moldura', f), img = $('img', mold);
      G.timeline({ scrollTrigger: { trigger: f, start: 'top 70%', once: true } })
        .fromTo(mold, { clipPath: 'inset(100% 0% 0% 0% round 8px)' }, { clipPath: 'inset(0% 0% 0% 0% round 8px)', duration: 1.2, ease: 'expo.inOut' })
        .fromTo(img, { scale: 1.2, filter: 'blur(12px)' }, { scale: 1, filter: 'blur(0px)', duration: 1.6, ease: 'expo.out', clearProps: 'filter' }, .1);
      // a foto de baixo recua e sai de foco quando a próxima a cobre
      const prox = fotos[k + 1];
      if (prox) G.to(f.children, { scale: .9, opacity: .25, filter: 'blur(6px)', ease: 'none',
        scrollTrigger: { trigger: prox, start: 'top bottom', end: 'top top', scrub: true } });
    });
  });

  await pausa();
  // Hero: parallax do mouse
  mm.add('(min-width:1024px) and (pointer:fine)', () => {
    const mx = G.quickTo('.hero__midia', 'x', { duration: 1.2, ease: 'power3' }), my = G.quickTo('.hero__midia', 'y', { duration: 1.2, ease: 'power3' });
    const mira = G.quickTo('.hero__mira', 'x', { duration: 1.6, ease: 'power3' }), miraY = G.quickTo('.hero__mira', 'y', { duration: 1.6, ease: 'power3' });
    const hero = $('.hero');
    const mover = (e) => { const px = e.clientX / innerWidth - .5, py = e.clientY / innerHeight - .5; mx(px * -24); my(py * -16); mira(px * 60); miraY(py * 40); };
    hero.addEventListener('pointermove', mover);
    return () => hero.removeEventListener('pointermove', mover);
  });

  await pausa();
  // Contato: letras ligadas ao scroll + íris abrindo
  const titulo = $('.contato__titulo');
  if (Split) Split.create(titulo, { type: 'words,chars', mask: 'chars', aria: 'auto', autoSplit: true,
    onSplit: (s) => G.from(s.chars, { yPercent: 115, rotate: 8, stagger: .06, ease: 'none',
      scrollTrigger: { trigger: titulo, start: 'top 95%', end: 'bottom 70%', scrub: true } }) });
  const ab = { v: 0 };
  G.to(ab, { v: 1, ease: 'none', onUpdate: () => abertura(ab.v), scrollTrigger: { trigger: '.contato', start: 'top 85%', end: 'center center', scrub: true } });
  G.to('.iris', { rotate: 50, ease: 'none', scrollTrigger: { trigger: '.contato', start: 'top bottom', end: 'bottom top', scrub: true } });
  surgir('.contato__apoio, .botao-contato', { stagger: .1 });

  G.from('.titulo-rodape .letra', { yPercent: 130, stagger: .06, duration: 1.2, scrollTrigger: { trigger: '.rodape', start: 'top 85%', once: true } });

  ST.create({ onUpdate: () => aoRolar(scrollY) });

  await pausa();
  const reordenar = () => { ST.sort(); ST.refresh(); };
  reordenar();
  d.fonts && d.fonts.ready.then(reordenar);
  addEventListener('load', reordenar);
}

/* Reduced motion: revelações viram fade simples de 0,3s */
function motionReduzido() {
  const alvos = $$('.sobre__titulo, .sobre__paragrafo, .citacao, .servico, .obra, .foto, .contato__titulo, .texto-apoio');
  alvos.forEach((el) => (el.style.opacity = 0));
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.style.transition = 'opacity .3s linear'; en.target.style.opacity = 1; io.unobserve(en.target);
  }), { rootMargin: '0px 0px -5% 0px' });
  alvos.forEach((el) => io.observe(el));
}

/* ---------------- Cursor-mira + botões magnéticos (ponteiro fino) ---------------- */
function ponteiro() {
  if (!mqFino.matches || reduzido || !G) return;
  const c = d.createElement('div');
  c.className = 'cursor'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = '<span class="cursor__mira"><i></i><i></i><i></i><i></i></span><span class="cursor__ponto"></span><span class="cursor__rotulo">Ver</span>';
  body.append(c); h.classList.add('cursor-ativo');
  const qx = G.quickTo(c, 'x', { duration: .35, ease: 'power3' }), qy = G.quickTo(c, 'y', { duration: .35, ease: 'power3' });
  addEventListener('pointermove', (e) => { qx(e.clientX); qy(e.clientY); c.classList.remove('oculto'); }, { passive: true });
  d.addEventListener('pointerleave', () => c.classList.add('oculto'));
  d.addEventListener('pointerover', (e) => {
    const t = e.target, foto = !!t.closest('.foto__abrir');
    c.classList.toggle('ver', foto);
    c.classList.toggle('link', !foto && !!t.closest('a, button, .carrossel'));
  });
  $$('.botao-contato, .botao-pill, .voltar-topo').forEach((b) => {
    const mx = G.quickTo(b, 'x', { duration: .6, ease: 'power3' }), my = G.quickTo(b, 'y', { duration: .6, ease: 'power3' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * .25); my((e.clientY - r.top - r.height / 2) * .35);
    });
    b.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
}

/* ---------------- Início ---------------- */
// o motion é montado fora da tarefa crítica (não bloqueia a primeira pintura)
const quandoOcioso = window.requestIdleCallback || ((f) => setTimeout(f, 1));
if (comMotion) quandoOcioso(motion, { timeout: 1200 });
else {
  if (reduzido) motionReduzido();
  let pendente = false;
  addEventListener('scroll', () => {
    if (pendente) return; pendente = true;
    requestAnimationFrame(() => { aoRolar(scrollY); temaHeader(); pendente = false; });
  }, { passive: true });
}
temaHeader();
ponteiro();
preloader();
})();
