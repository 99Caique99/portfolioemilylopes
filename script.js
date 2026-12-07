window.__emily = true;
const raiz = document.documentElement;
const reduzMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ponteiroFino = matchMedia('(pointer: fine)').matches;
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- Rolagem suave (Lenis) ---------- */
let lenis = null;
if (window.Lenis && !reduzMovimento) {
  lenis = new Lenis({ lerp: .1, smoothWheel: true });
  const rodar = t => { lenis.raf(t); requestAnimationFrame(rodar); };
  requestAnimationFrame(rodar);
}

/* ---------- Funções de rolagem num único laço ---------- */
const aoRolar = [];
let pedido = false;
const rodarRolagem = () => { pedido = false; aoRolar.forEach(f => f()); };
const agendar = () => { if (!pedido) { pedido = true; requestAnimationFrame(rodarRolagem); } };
addEventListener('scroll', agendar, { passive: true });
addEventListener('resize', agendar);

/* ---------- Preloader (uma vez por sessão) e entrada do hero ---------- */
const preloader = document.querySelector('.preloader');
function entrar() { document.body.classList.add('carregado'); }
if (raiz.classList.contains('sem-preloader') || reduzMovimento) {
  requestAnimationFrame(() => requestAnimationFrame(entrar));
} else {
  setTimeout(() => {
    preloader.classList.add('fora');
    try { sessionStorage.setItem('emily-preloader', '1'); } catch (e) {}
    entrar();
    setTimeout(() => preloader.remove(), 400);
  }, 1500);
}

/* ---------- Cabeçalho: escuro sobre blocos claros ---------- */
const cabecalho = document.getElementById('cabecalho-principal');
const blocosClaros = [...document.querySelectorAll('.claro')];
aoRolar.push(() => {
  cabecalho.classList.toggle('sobre-claro', blocosClaros.some(b => { const r = b.getBoundingClientRect(); return r.top <= 35 && r.bottom >= 35; }));
});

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
  lenis?.stop();
  setTimeout(() => linksMenu[0].focus(), 60);
}
function fecharMenu(devolverFoco = true) {
  menuMobile.classList.remove('aberto');
  botaoMenu.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('menu-aberto');
  lenis?.start();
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
else setTimeout(animarTexto, raiz.classList.contains('sem-preloader') ? 1300 : 2700);

/* ---------- Hero: montagem em cortes secos + some quando o manifesto cobre ---------- */
const hero = document.getElementById('inicio');
const montagem = document.querySelector('.hero__montagem');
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
    }, 2600);
  });
}
const manifesto = document.querySelector('.manifesto');
aoRolar.push(() => { hero.style.visibility = manifesto.getBoundingClientRect().top <= 0 ? 'hidden' : 'visible'; });

/* ---------- Entradas: blocos aparecem em cascata ---------- */
const observador = new IntersectionObserver(entradas => {
  entradas.filter(e => e.isIntersecting).forEach((e, n) => {
    e.target.style.setProperty('--d', `${(n * .09).toFixed(2)}s`);
    e.target.classList.add('visivel');
    observador.unobserve(e.target);
  });
}, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.revela, .servicos, .rodape__marca, .contato__foto').forEach(el => observador.observe(el));

/* ---------- Títulos: cada linha sai do desfoque conforme sobe na tela ---------- */
const linhasTitulo = [...document.querySelectorAll('main .linha__in')].filter(l => !l.closest('.hero'));
aoRolar.push(() => {
  const vh = innerHeight;
  linhasTitulo.forEach((l, i) => {
    const t = l.parentElement.getBoundingClientRect().top;
    const b = reduzMovimento ? 0 : limitar((t - vh * .62) / (vh * .3));
    l.style.setProperty('--b', b.toFixed(3));
  });
});

/* ---------- Manifesto: palavras espalhadas se juntam e acendem com a rolagem ---------- */
const frase = document.getElementById('manifesto-frase');
if (frase && !reduzMovimento) {
  const palavras = frase.textContent.trim().split(/\s+/);
  frase.textContent = '';
  const spans = palavras.map((p, i) => {
    const s = document.createElement('span');
    s.className = 'p'; s.textContent = p;
    frase.append(s, i < palavras.length - 1 ? ' ' : '');
    return s;
  });
  const foto = document.querySelector('.manifesto__foto');
  aoRolar.push(() => {
    const r = manifesto.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = limitar(-r.top / (r.height - innerHeight));
    const junta = limitar(p / .45);
    frase.style.wordSpacing = `${((1 - junta) * 1.6).toFixed(3)}em`;
    frase.classList.toggle('montado', junta >= 1);
    const luz = limitar((p - .1) / .6) * spans.length;
    spans.forEach((s, i) => { s.style.color = `rgba(255,255,255,${(.28 + .72 * limitar(luz - i)).toFixed(2)})`; });
    foto.style.transform = `translate3d(0, ${(p * -40).toFixed(1)}px, 0) scale(${(1.08 - p * .08).toFixed(3)})`;
  });
}

/* ---------- Perfil: fotos decorativas em parallax ---------- */
const decor = [...document.querySelectorAll('.perfil__decor i')];
if (decor.length && !reduzMovimento) {
  const vel = [-.14, -.07, -.2];
  aoRolar.push(() => {
    const r = decor[0].parentElement.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    decor.forEach((d, i) => { d.style.transform = `translate3d(0, ${((r.top + innerHeight * .2) * vel[i]).toFixed(1)}px, 0)`; });
  });
}

/* ---------- Serviços: acordeão (abre no hover, foco ou toque) ---------- */
const servicos = [...document.querySelectorAll('.servico')];
const abrirServico = s => servicos.forEach(x => x.classList.toggle('aberto', x === s));
servicos.forEach(s => {
  s.addEventListener('mouseenter', () => abrirServico(s));
  s.addEventListener('focus', () => abrirServico(s));
  s.addEventListener('click', () => abrirServico(s));
});
document.querySelector('.servicos')?.addEventListener('mouseleave', () => abrirServico(servicos[0]));
abrirServico(servicos[0]);

/* ---------- Obras: filtros, slides automáticos, arrastar e paginação ---------- */
const obras = [...document.querySelectorAll('.obra')];
const filtros = [...document.querySelectorAll('.filtro')];
const areaObras = document.querySelector('[data-arrastar]');
const paginacao = document.getElementById('paginacao-obras');
function montarPaginacao() {
  const visiveis = obras.filter(o => !o.classList.contains('oculta'));
  const paginas = areaObras.scrollWidth - areaObras.clientWidth > 4 ? visiveis.length : 0;
  paginacao.innerHTML = '<i></i>'.repeat(paginas);
  marcarPagina();
}
function marcarPagina() {
  const pontos = paginacao.children;
  if (!pontos.length) return;
  const max = areaObras.scrollWidth - areaObras.clientWidth;
  const i = Math.round(limitar(areaObras.scrollLeft / max) * (pontos.length - 1));
  [...pontos].forEach((p, k) => p.classList.toggle('ativo', k === i));
}
filtros.forEach(f => f.addEventListener('click', () => {
  const ligar = f.getAttribute('aria-pressed') !== 'true';
  filtros.forEach(x => x.setAttribute('aria-pressed', String(x === f && ligar)));
  obras.forEach(o => o.classList.toggle('oculta', ligar && o.dataset.tipo !== f.dataset.tipo));
  areaObras.scrollLeft = 0;
  montarPaginacao();
}));
areaObras.addEventListener('scroll', marcarPagina, { passive: true });
addEventListener('resize', montarPaginacao);
montarPaginacao();

document.querySelectorAll('.carrossel').forEach(carrossel => {
  const slides = carrossel.querySelectorAll('.carrossel__slide');
  let atual = 0, timer;
  const ir = i => { slides[atual].classList.remove('ativo'); atual = (i + slides.length) % slides.length; slides[atual].classList.add('ativo'); };
  const tocar = () => { if (reduzMovimento) return; clearInterval(timer); timer = setInterval(() => ir(atual + 1), 2500); };
  const parar = () => clearInterval(timer);
  if (ponteiroFino) { carrossel.addEventListener('mouseenter', () => { ir(atual + 1); tocar(); }); carrossel.addEventListener('mouseleave', parar); }
  else new IntersectionObserver(([e]) => e.isIntersecting ? tocar() : parar(), { threshold: .5 }).observe(carrossel);
});

const obsVideo = new IntersectionObserver(entradas => entradas.forEach(e => {
  if (e.isIntersecting && !reduzMovimento) e.target.play().catch(() => {});
  else e.target.pause();
}), { threshold: .25 });
document.querySelectorAll('video[data-auto]').forEach(v => obsVideo.observe(v));

{
  let ativo = false, x0 = 0, s0 = 0;
  areaObras.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; ativo = true; x0 = e.clientX; s0 = areaObras.scrollLeft; });
  addEventListener('pointermove', e => {
    if (!ativo) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 4) areaObras.classList.add('arrastando');
    areaObras.scrollLeft = s0 - dx;
  });
  addEventListener('pointerup', () => { if (!ativo) return; ativo = false; areaObras.classList.remove('arrastando'); });
}

/* ---------- Portfólio: galeria cilíndrica 3D (cópias só com fundo completam o anel) ---------- */
const cilindro = document.querySelector('[data-cilindro]');
if (cilindro && !reduzMovimento) {
  const anel = cilindro.querySelector('.cilindro__anel');
  const originais = [...anel.children];
  const fotosExtras = [...document.querySelectorAll('.projeto__foto img, .carrossel__slide')].map(img => img.getAttribute('src'));
  const total = innerWidth < 768 ? 14 : 18;
  for (let k = 0; originais.length + k < total; k++) {
    const d = document.createElement('div');
    d.className = 'projeto-decor';
    d.setAttribute('aria-hidden', 'true');
    d.style.backgroundImage = `url("${fotosExtras[(k * 5 + 6) % fotosExtras.length]}")`;
    anel.appendChild(d);
  }
  // intercala: original, cópia, original...
  const cards = [];
  const copias = [...anel.querySelectorAll('.projeto-decor')];
  for (let i = 0; cards.length < total; i++) { if (originais[i]) cards.push(originais[i]); if (copias[i * 2]) cards.push(copias[i * 2]); if (copias[i * 2 + 1]) cards.push(copias[i * 2 + 1]); }
  const N = cards.length, passo = 360 / N;
  const formas = [[1.1, '28/30', -.04], [.75, '4/5', .26], [.95, '3/4', -.28], [.68, '1/1', .08], [1, '4/5', .22], [.8, '3/4', -.18]];
  const fase = cards.map((_, i) => i * 1.7);
  let raio = 0, alturaArea = 0;
  const medir = () => {
    const P = parseFloat(getComputedStyle(cilindro).perspective) || 1200;
    raio = Math.max(320, Math.min(980, innerWidth * .46));
    alturaArea = cilindro.clientHeight;
    anel.style.transform = `translateZ(${(raio - P * .1).toFixed(0)}px)`;
  };
  cards.forEach((c, i) => {
    const [esc, ar] = formas[i % formas.length];
    c.style.setProperty('--w', `calc(var(--w-base) * ${esc})`);
    c.style.setProperty('--ar', ar);
  });
  const posicionar = (giro, t) => {
    cards.forEach((c, i) => {
      const dy = formas[i % formas.length][2] * alturaArea * .6 + Math.sin(t / 1400 + fase[i]) * 20;
      const ang = ((i * passo + giro) % 360 + 540) % 360 - 180;
      c.style.visibility = Math.abs(ang) > 80 ? 'hidden' : 'visible';
      c.style.transform = `translateY(calc(-50% + ${dy.toFixed(1)}px)) rotateY(${ang.toFixed(2)}deg) translateZ(${-raio}px)`;
    });
  };
  medir(); addEventListener('resize', medir);

  let giro = 0, extra = 0, arrastando = false, xAnt = 0, ultimoY = scrollY, visivel = false, entrou = false;
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && !entrou) { entrou = true; cilindro.classList.add('visivel'); extra = 4; } // entra girando rápido e desacelera
  }, { threshold: .15 }).observe(cilindro);
  aoRolar.push(() => { extra += (scrollY - ultimoY) * .015; ultimoY = scrollY; });
  cilindro.addEventListener('pointerdown', e => { arrastando = true; xAnt = e.clientX; cilindro.classList.add('arrastando'); cilindro.setPointerCapture(e.pointerId); });
  cilindro.addEventListener('pointermove', e => { if (!arrastando) return; const dx = e.clientX - xAnt; giro += dx * .09; extra = dx * .03; xAnt = e.clientX; });
  const soltar = () => { arrastando = false; cilindro.classList.remove('arrastando'); };
  cilindro.addEventListener('pointerup', soltar); cilindro.addEventListener('pointercancel', soltar);
  const quadro = t => {
    if (visivel) {
      if (!arrastando) giro += .05 + extra;
      extra *= .94;
      posicionar(giro, t);
    }
    requestAnimationFrame(quadro);
  };
  posicionar(0, 0);
  requestAnimationFrame(quadro);
} else if (cilindro) cilindro.classList.add('visivel');

/* ---------- Contato: foto em parallax ---------- */
const fotoContato = document.querySelector('.contato__foto i');
if (fotoContato && !reduzMovimento) {
  aoRolar.push(() => {
    const r = fotoContato.closest('.contato__dividido').getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = limitar(-r.top / Math.max(1, r.height - innerHeight));
    fotoContato.style.transform = `translate3d(0, ${(p * -8).toFixed(2)}%, 0)`;
  });
}

/* ---------- Rastro do cursor: bronze → cobre → âmbar → champanhe → marfim ---------- */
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
  const css = getComputedStyle(raiz);
  const hex = n => { const v = css.getPropertyValue(`--heat-${n}`).trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16)); };
  const [c1, c2, c3, c4, c5] = [1, 2, 3, 4, 5].map(hex);
  const paradas = [[0, ...c1, 0], [.18, ...c1, .45], [.38, ...c2, .7], [.6, ...c3, .85], [.8, ...c4, .9], [1, ...c5, .95]];
  const LUT = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0; while (k < paradas.length - 2 && t > paradas[k + 1][0]) k++;
    const a = paradas[k], b = paradas[k + 1], f = (t - a[0]) / (b[0] - a[0]);
    for (let c = 1; c <= 4; c++) LUT[i * 4 + c - 1] = (a[c] + (b[c] - a[c]) * f) * (c === 4 ? 255 : 1);
  }
  const R = 11;
  const pingar = (cx, cy, forca) => {
    const x0 = Math.max(0, cx - R | 0), x1 = Math.min(w - 1, cx + R | 0), y0 = Math.max(0, cy - R | 0), y1 = Math.min(h - 1, cy + R | 0);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R);
      if (d2 < 1) { const i = y * w + x; calor[i] = Math.min(1, calor[i] + forca * (1 - d2) ** 2); }
    }
  };
  // some sobre os blocos brancos, como na referência
  const sobreClaro = (x, y) => blocosClaros.some(b => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  addEventListener('pointermove', e => {
    tela.classList.toggle('apagado', sobreClaro(e.clientX, e.clientY));
    const x = e.clientX / ESC, y = e.clientY / ESC;
    if (ultimo) {
      const dist = Math.hypot(x - ultimo[0], y - ultimo[1]);
      const passos = Math.min(24, Math.ceil(dist / 1.5));
      for (let s = 1; s <= passos; s++) pingar(ultimo[0] + (x - ultimo[0]) * s / passos, ultimo[1] + (y - ultimo[1]) * s / passos, .14);
    }
    ultimo = [x, y];
    if (!ativo) { ativo = true; requestAnimationFrame(desenhar); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { ultimo = null; });
  function desenhar() {
    let soma = 0;
    const d = img.data;
    for (let i = 0; i < calor.length; i++) {
      const v = calor[i] *= .965;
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


/* ---------- Efeitos extras (v5) ---------- */
if (ponteiroFino && !reduzMovimento) {
  // Cursor próprio (decorativo)
  const cursor = document.createElement('div');
  cursor.className = 'cursor oculto';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<div class="cursor__anel"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></div><div class="cursor__ponto"></div>';
  document.body.appendChild(cursor);
  raiz.classList.add('cursor-ativo');
  const ponto = cursor.querySelector('.cursor__ponto'), anel = cursor.querySelector('.cursor__anel');
  let mx = innerWidth / 2, my = innerHeight / 2, ax = mx, ay = my;
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    cursor.classList.remove('oculto');
    const alvo = e.target.closest ? e.target : null;
    const foto = alvo && alvo.closest('.card-foto, .servico, .projeto-decor');
    const link = alvo && alvo.closest('a, button');
    cursor.classList.toggle('cursor--foto', !!foto && !link);
    cursor.classList.toggle('cursor--link', !!link);
    cursor.classList.toggle('sobre-claro', !!(alvo && alvo.closest('.claro')) && !foto);
  }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.add('oculto'));
  (function seguir() {
    ax += (mx - ax) * .18; ay += (my - ay) * .18;
    ponto.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    anel.style.transform = `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0)`;
    requestAnimationFrame(seguir);
  })();

  // Botões magnéticos
  document.querySelectorAll('.botao, .filtro, .cabecalho__nav a, .campo__valor').forEach(b => {
    b.classList.add('magnetico');
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.style.transform = `translate(${(dx * .25).toFixed(1)}px, ${(dy * .35).toFixed(1)}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  // Inclinação 3D nas fotos dos cards
  document.querySelectorAll('.obra__midia, .membro__foto').forEach(m => {
    m.classList.add('inclina');
    m.addEventListener('pointermove', e => {
      const r = m.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      m.classList.add('movendo');
      m.style.setProperty('--ry', `${(px * 14).toFixed(2)}deg`);
      m.style.setProperty('--rx', `${(-py * 14).toFixed(2)}deg`);
    });
    m.addEventListener('pointerleave', () => { m.classList.remove('movendo'); m.style.setProperty('--rx', '0deg'); m.style.setProperty('--ry', '0deg'); });
  });

  // Foto dos serviços desliza com o mouse
  servicos.forEach(s => {
    const f = s.querySelector('.servico__foto');
    s.addEventListener('pointermove', e => {
      const r = s.getBoundingClientRect();
      f.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width - .5) * -24).toFixed(1)}px`);
      f.style.setProperty('--my', `${(((e.clientY - r.top) / r.height - .5) * -24).toFixed(1)}px`);
    });
    s.addEventListener('pointerleave', () => { f.style.setProperty('--mx', '0px'); f.style.setProperty('--my', '0px'); });
  });

  // Hero acompanha o mouse
  hero.addEventListener('pointermove', e => {
    hero.style.setProperty('--hx', `${((e.clientX / innerWidth - .5) * -24).toFixed(1)}px`);
    hero.style.setProperty('--hy', `${((e.clientY / innerHeight - .5) * -16).toFixed(1)}px`);
  });
}

if (!reduzMovimento) {
  // Faixa das obras entorta com a velocidade da rolagem
  const trilho = document.querySelector('.obras__trilho');
  let yAnt = scrollY, tSkew;
  aoRolar.push(() => {
    const v = scrollY - yAnt; yAnt = scrollY;
    trilho.style.setProperty('--skew', `${limitar(v * -.12, -6, 6).toFixed(2)}deg`);
    clearTimeout(tSkew); tSkew = setTimeout(() => trilho.style.setProperty('--skew', '0deg'), 120);
  });

  // Números da ficha contam ao entrar (o texto final é o mesmo do original)
  const obsNum = new IntersectionObserver(entradas => entradas.forEach(e => {
    if (!e.isIntersecting) return;
    obsNum.unobserve(e.target);
    const dd = e.target, original = dd.textContent, m = original.match(/^(\d+)(.*)$/);
    if (!m) return;
    const fim = +m[1], t0 = performance.now();
    (function passo(t) {
      const p = limitar((t - t0) / 1400);
      dd.textContent = Math.round(fim * (1 - Math.pow(1 - p, 3))) + m[2];
      if (p < 1) requestAnimationFrame(passo); else dd.textContent = original;
    })(t0);
  }), { threshold: .6 });
  document.querySelectorAll('.ficha dd').forEach(dd => obsNum.observe(dd));
}

/* ---------- Âncoras ---------- */
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const href = a.getAttribute('href');
  const alvo = document.querySelector(href);
  if (!alvo) return;
  e.preventDefault();
  const topo = href === '#inicio' ? 0 : alvo.getBoundingClientRect().top + scrollY;
  if (lenis) lenis.scrollTo(topo, { duration: 1.4 });
  else scrollTo({ top: topo, behavior: reduzMovimento ? 'auto' : 'smooth' });
  history.replaceState(null, '', href);
}));

rodarRolagem();
