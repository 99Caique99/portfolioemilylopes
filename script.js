window.__emily = true;
const reduzMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ponteiroFino = matchMedia('(pointer: fine)').matches;

/* ---------- Entrada do hero ---------- */
requestAnimationFrame(() => requestAnimationFrame(() => {
  document.body.classList.add('carregado');
  document.querySelectorAll('.hero .linha__in').forEach((l, i) => {
    l.style.transition = `filter 1.2s var(--ease) ${.15 + i * .12}s, opacity 1.2s var(--ease) ${.15 + i * .12}s`;
    l.style.setProperty('--b', 0);
  });
}));

/* ---------- Cabeçalho: troca de cor sobre seções claras ---------- */
const cabecalho = document.getElementById('cabecalho-principal');
const blocosClaros = [...document.querySelectorAll('.claro')];
function atualizarCabecalho() {
  const y = 30;
  cabecalho.classList.toggle('sobre-claro', blocosClaros.some(b => { const r = b.getBoundingClientRect(); return r.top <= y && r.bottom >= y; }));
}
addEventListener('scroll', atualizarCabecalho, { passive: true });
atualizarCabecalho();

/* ---------- Menu em tela cheia ---------- */
const botaoMenu = document.getElementById('botao-menu-hamburguer');
const menuMobile = document.getElementById('navegacao-mobile');
const linksMenu = [...menuMobile.querySelectorAll('a')];
let fecharTimer;
const menuAberto = () => botaoMenu.getAttribute('aria-expanded') === 'true';
function abrirMenu() {
  clearTimeout(fecharTimer);
  menuMobile.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => menuMobile.classList.add('aberto')));
  botaoMenu.setAttribute('aria-expanded', 'true');
  document.body.classList.add('menu-aberto');
  setTimeout(() => linksMenu[0].focus(), 60);
}
function fecharMenu(devolverFoco = true) {
  menuMobile.classList.remove('aberto');
  botaoMenu.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('menu-aberto');
  fecharTimer = setTimeout(() => { menuMobile.hidden = true; }, 460);
  if (devolverFoco) botaoMenu.focus();
}
botaoMenu.addEventListener('click', () => menuAberto() ? fecharMenu() : abrirMenu());
linksMenu.forEach(a => a.addEventListener('click', () => fecharMenu(false)));
document.addEventListener('keydown', e => {
  if (!menuAberto()) return;
  if (e.key === 'Escape') fecharMenu();
  if (e.key === 'Tab') {
    const focaveis = [botaoMenu, ...linksMenu];
    const i = focaveis.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); focaveis[focaveis.length - 1].focus(); }
    else if (!e.shiftKey && i === focaveis.length - 1) { e.preventDefault(); focaveis[0].focus(); }
  }
});
addEventListener('resize', () => { if (innerWidth >= 1024 && menuAberto()) fecharMenu(false); });

/* ---------- Digitação ---------- */
const frases = ['Eternizando Momentos.', 'Construindo Marcas.', 'Capturando Emoções.', 'Estratégia & Arte.'];
const elementoTexto = document.getElementById('elemento-digitacao');
let indiceFrase = 0, indiceCaractere = 0, deletando = false;
function animarTexto() {
  const fraseAtual = frases[indiceFrase];
  if (!deletando) {
    elementoTexto.textContent = fraseAtual.slice(0, ++indiceCaractere);
    if (indiceCaractere === fraseAtual.length) { deletando = true; return setTimeout(animarTexto, 2600); }
  } else {
    elementoTexto.textContent = fraseAtual.slice(0, --indiceCaractere);
    if (!indiceCaractere) { deletando = false; indiceFrase = (indiceFrase + 1) % frases.length; return setTimeout(animarTexto, 450); }
  }
  setTimeout(animarTexto, deletando ? 45 : 85);
}
if (reduzMovimento) elementoTexto.textContent = frases[0];
else setTimeout(animarTexto, 1000);

/* ---------- Hero: montagem com cortes secos (camada decorativa sobre a foto real) ---------- */
const montagem = document.querySelector('.hero__montagem');
const hero = document.getElementById('inicio');
if (montagem && !reduzMovimento) {
  const fotoHero = 'https://i.ibb.co/27YJ6GXZ/fotoherosombra.jpg';
  const fotos = [...document.querySelectorAll('.projeto__foto img')].map(i => i.getAttribute('src'));
  const cortes = [[fotoHero, '50% 30%', 1], ...fotos.map(f => [f, '50% 40%', 1]), [fotoHero, '50% 25%', 1.45], [fotoHero, '50% 20%', 1.7]];
  const ordem = [0, 1, 7, 2, 3, 8, 4, 5, 6];
  addEventListener('load', () => {
    cortes.forEach(([u]) => { const im = new Image(); im.src = u; });
    let i = 0, ativo = true;
    new IntersectionObserver(([e]) => { ativo = e.isIntersecting; }).observe(hero);
    setTimeout(function cortar() {
      if (ativo && !document.hidden) {
        const [u, pos, zoom] = cortes[ordem[i++ % ordem.length]];
        montagem.style.setProperty('--corte', `url("${u}")`);
        montagem.style.setProperty('--pos', pos);
        montagem.style.setProperty('--zoom', zoom);
      }
      setTimeout(cortar, 380 + Math.random() * 220);
    }, 1400);
  });
}

/* ---------- Hero fixo: some quando a frase já cobriu a tela (as seções seguintes são transparentes) ---------- */
const declaracao = document.querySelector('.declaracao');
function esconderHero() {
  hero.style.visibility = declaracao.getBoundingClientRect().bottom <= innerHeight ? 'hidden' : 'visible';
}
addEventListener('scroll', esconderHero, { passive: true }); esconderHero();

/* ---------- Letreiro (faixa toda aria-hidden; conteúdo repetido para o loop) ---------- */
const palavrasLetreiro = ['Fotografia', 'Social Media', 'Retratos', 'Estratégia', 'Momentos', 'Conteúdo', 'Arte'];
let htmlLetreiro = '';
for (let i = 0; i < 4; i++) palavrasLetreiro.forEach(p => { htmlLetreiro += `<span>${p}</span><span class="letreiro__sep">◆</span>`; });
document.getElementById('letreiro-animado').innerHTML = htmlLetreiro;

/* ---------- Revelação: títulos saem do desfoque linha a linha ---------- */
const observador = new IntersectionObserver(entradas => entradas.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('visivel');
  observador.unobserve(e.target);
}), { rootMargin: '0px 0px -15% 0px' });
document.querySelectorAll('.revela').forEach(el => observador.observe(el));

/* ---------- Títulos: cada linha sai do desfoque conforme sobe na tela (como na referência) ---------- */
const linhasTitulo = [...document.querySelectorAll('main .linha__in')].filter(l => !l.closest('.hero'));
function desfocarLinhas() {
  const vh = innerHeight;
  linhasTitulo.forEach(l => {
    const t = l.getBoundingClientRect().top;
    const b = reduzMovimento ? 0 : Math.min(1, Math.max(0, (t - vh * .6) / (vh * .3)));
    l.style.setProperty('--b', b.toFixed(3));
  });
}
addEventListener('scroll', desfocarLinhas, { passive: true });
addEventListener('resize', desfocarLinhas);
desfocarLinhas();

/* ---------- Parallax da foto atrás da frase ---------- */
const fotoFrase = document.querySelector('.declaracao__foto');
if (fotoFrase && !reduzMovimento) {
  const mover = () => {
    const r = fotoFrase.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    fotoFrase.style.transform = `translate3d(0, ${((r.top + r.height / 2 - innerHeight / 2) * -.12).toFixed(1)}px, 0)`;
  };
  addEventListener('scroll', mover, { passive: true }); mover();
}

/* ---------- Frase de posicionamento: palavras espalhadas que se juntam com a rolagem ---------- */
const frase = document.querySelector('[data-espalhar]');
if (frase && !reduzMovimento) {
  const atualizarFrase = () => {
    const r = frase.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .75)));
    frase.style.wordSpacing = `${((1 - p) * 2.2).toFixed(3)}em`;
  };
  addEventListener('scroll', atualizarFrase, { passive: true });
  addEventListener('resize', atualizarFrase);
  atualizarFrase();
}

/* ---------- Carrosséis das obras: troca automática + swipe ---------- */
document.querySelectorAll('.carrossel').forEach((carrossel, n) => {
  const slides = carrossel.querySelectorAll('.carrossel__slide');
  const pontos = carrossel.querySelectorAll('.carrossel__pontos i');
  let atual = 0, timer, x0 = null;
  const ir = i => {
    slides[atual].classList.remove('ativo'); pontos[atual]?.classList.remove('ativo');
    atual = (i + slides.length) % slides.length;
    slides[atual].classList.add('ativo'); pontos[atual]?.classList.add('ativo');
  };
  const iniciar = () => { if (reduzMovimento) return; clearInterval(timer); timer = setInterval(() => ir(atual + 1), 3600 + n * 350); };
  carrossel.addEventListener('pointerdown', e => { x0 = e.clientX; });
  carrossel.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40 && e.pointerType !== 'mouse') { ir(atual + (dx < 0 ? 1 : -1)); iniciar(); }
  });
  iniciar();
});

/* ---------- Vídeo toca só quando visível ---------- */
const obsVideo = new IntersectionObserver(entradas => entradas.forEach(e => {
  if (e.isIntersecting && !reduzMovimento) e.target.play().catch(() => {});
  else e.target.pause();
}), { threshold: .25 });
document.querySelectorAll('video[data-auto]').forEach(v => obsVideo.observe(v));

/* ---------- Slider das obras: arrastar com mouse + barra de progresso ---------- */
document.querySelectorAll('[data-arrastar]').forEach(area => {
  const barra = area.parentElement.querySelector('.obras__progresso i');
  const progresso = () => {
    const max = area.scrollWidth - area.clientWidth;
    const vis = area.clientWidth / area.scrollWidth;
    barra?.style.setProperty('--p', max > 0 ? (vis + (1 - vis) * area.scrollLeft / max).toFixed(3) : 1);
  };
  area.addEventListener('scroll', progresso, { passive: true });
  addEventListener('resize', progresso); progresso();
  let ativo = false, x0 = 0, s0 = 0;
  area.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; ativo = true; x0 = e.clientX; s0 = area.scrollLeft; });
  addEventListener('pointermove', e => {
    if (!ativo) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 4) area.classList.add('arrastando');
    area.scrollLeft = s0 - dx;
  });
  addEventListener('pointerup', () => { if (!ativo) return; ativo = false; area.classList.remove('arrastando'); });
});

/* ---------- Portfólio: galeria cilíndrica 3D (cópias aria-hidden completam o anel) ---------- */
const cilindro = document.querySelector('[data-cilindro]');
if (cilindro && !reduzMovimento) {
  const anel = cilindro.querySelector('.cilindro__anel');
  const originais = [...anel.children];
  // cópias decorativas (aria-hidden) usando também as fotos das obras, para o anel ficar cheio como na referência
  const fotosExtras = [...document.querySelectorAll('.carrossel__slide')].map(img => img.getAttribute('src'));
  const totalCards = innerWidth < 768 ? 18 : 26;
  for (let i = originais.length, k = 0; i < totalCards; i++, k++) {
    const base = originais[k % originais.length];
    const copia = base.cloneNode(true);
    copia.setAttribute('aria-hidden', 'true');
    const img = copia.querySelector('img');
    img.alt = '';
    if (k % 2 === 0 && fotosExtras.length) img.src = fotosExtras[(k / 2) % fotosExtras.length];
    anel.appendChild(copia);
  }
  const cards = [...anel.children];
  const N = cards.length, passoAng = 360 / N;
  // variação de tamanho, proporção e altura, como as fotos soltas da referência
  const formas = [[1.15, '3/4', -.05], [.7, '4/5', .28], [.95, '3/4', -.3], [.62, '1/1', .05], [1, '4/5', .24], [.78, '3/4', -.2], [.66, '3/4', .32], [1.05, '3/4', .1], [.72, '1/1', -.32], [.85, '4/5', .02], [.6, '3/4', -.12]];
  let raio = 0, alturaArea = 0;
  const medir = () => {
    const P = parseFloat(getComputedStyle(cilindro).perspective) || 1000;
    raio = Math.max(340, Math.min(1000, innerWidth * .46));
    alturaArea = cilindro.clientHeight;
    // câmera dentro do anel: o card da frente fica um pouco atrás do plano da tela e os laterais "passam" pela câmera
    anel.style.transform = `translateZ(${(raio - P * .12).toFixed(0)}px)`;
  };
  cards.forEach((c, i) => {
    const [esc, ar] = formas[i % formas.length];
    c.style.setProperty('--w', `calc(var(--w-base) * ${esc})`);
    c.style.setProperty('--ar', ar);
  });
  const posicionar = giro => {
    cards.forEach((c, i) => {
      const dy = formas[i % formas.length][2] * alturaArea * .62;
      let ang = ((i * passoAng + giro) % 360 + 540) % 360 - 180;
      c.style.visibility = Math.abs(ang) > 80 ? 'hidden' : 'visible';
      c.style.transform = `translateY(calc(-50% + ${dy.toFixed(1)}px)) rotateY(${ang.toFixed(2)}deg) translateZ(${-raio}px)`;
    });
  };
  medir(); addEventListener('resize', medir);

  let giro = 0, vel = .06, extra = 0, arrastando = false, xAnt = 0, ultimoScroll = scrollY, visivel = false;
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(cilindro);
  addEventListener('scroll', () => { extra += (scrollY - ultimoScroll) * .02; ultimoScroll = scrollY; }, { passive: true });
  cilindro.addEventListener('pointerdown', e => { arrastando = true; xAnt = e.clientX; cilindro.classList.add('arrastando'); cilindro.setPointerCapture(e.pointerId); });
  cilindro.addEventListener('pointermove', e => { if (!arrastando) return; const dx = e.clientX - xAnt; giro -= dx * .08; extra = -dx * .02; xAnt = e.clientX; });
  const soltar = () => { arrastando = false; cilindro.classList.remove('arrastando'); };
  cilindro.addEventListener('pointerup', soltar); cilindro.addEventListener('pointercancel', soltar);
  const quadro = () => {
    if (visivel) {
      if (!arrastando) giro += vel + extra;
      extra *= .93;
      posicionar(giro);
    }
    requestAnimationFrame(quadro);
  };
  posicionar(0);
  requestAnimationFrame(quadro);
}

/* ---------- Rastro térmico do cursor (canvas em baixa resolução + mapa de cores) ---------- */
const tela = document.getElementById('calor');
if (tela && ponteiroFino && !reduzMovimento) {
  const ctx = tela.getContext('2d');
  const ESC = 10;
  let w = 0, h = 0, calor, img, ativo = false, ultimo = null;
  const redimensionar = () => {
    w = Math.ceil(innerWidth / ESC); h = Math.ceil(innerHeight / ESC);
    tela.width = w; tela.height = h;
    calor = new Float32Array(w * h); img = ctx.createImageData(w, h);
  };
  redimensionar(); addEventListener('resize', redimensionar);
  // paleta térmica: azul → ciano → verde → amarelo → laranja-vermelho
  const paradas = [[0, 0, 60, 200, 0], [.12, 0, 120, 210, .55], [.28, 0, 172, 190, .8], [.42, 0, 177, 110, .9], [.58, 230, 200, 42, .92], [.74, 255, 90, 0, .95], [1, 225, 40, 10, .95]];
  const LUT = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0; while (k < paradas.length - 2 && t > paradas[k + 1][0]) k++;
    const a = paradas[k], b = paradas[k + 1], f = (t - a[0]) / (b[0] - a[0]);
    for (let c = 1; c <= 4; c++) LUT[i * 4 + c - 1] = (a[c] + (b[c] - a[c]) * f) * (c === 4 ? 255 : 1);
  }
  const R = 10;
  const pingar = (cx, cy, forca) => {
    const x0 = Math.max(0, cx - R | 0), x1 = Math.min(w - 1, cx + R | 0), y0 = Math.max(0, cy - R | 0), y1 = Math.min(h - 1, cy + R | 0);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R);
      if (d2 < 1) { const i = y * w + x; calor[i] = Math.min(1, calor[i] + forca * (1 - d2) ** 2); }
    }
  };
  addEventListener('pointermove', e => {
    const x = e.clientX / ESC, y = e.clientY / ESC;
    if (ultimo) {
      const dist = Math.hypot(x - ultimo[0], y - ultimo[1]);
      const passos = Math.min(24, Math.ceil(dist / 1.5));
      for (let s = 1; s <= passos; s++) pingar(ultimo[0] + (x - ultimo[0]) * s / passos, ultimo[1] + (y - ultimo[1]) * s / passos, .16);
    }
    ultimo = [x, y];
    if (!ativo) { ativo = true; requestAnimationFrame(desenhar); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { ultimo = null; });
  function desenhar() {
    let soma = 0;
    const d = img.data;
    for (let i = 0; i < calor.length; i++) {
      const v = calor[i] *= .988;
      soma += v;
      const j = i * 4;
      if (v < .02) { d[j + 3] = 0; continue; }
      const k = Math.min(255, v * 255 | 0) * 4;
      d[j] = LUT[k]; d[j + 1] = LUT[k + 1]; d[j + 2] = LUT[k + 2]; d[j + 3] = LUT[k + 3];
    }
    ctx.putImageData(img, 0, 0);
    if (soma > .5) requestAnimationFrame(desenhar); else { ativo = false; ctx.clearRect(0, 0, w, h); }
  }
}

/* ---------- Âncoras ---------- */
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const alvo = document.querySelector(a.getAttribute('href'));
  if (!alvo) return;
  e.preventDefault();
  scrollTo({ top: a.getAttribute('href') === '#inicio' ? 0 : alvo.getBoundingClientRect().top + scrollY, behavior: reduzMovimento ? 'auto' : 'smooth' });
  history.replaceState(null, '', a.getAttribute('href'));
}));
