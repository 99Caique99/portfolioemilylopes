/* Emily Lopes — "Câmara escura"
   Hero: preloader "rolo de filme", linhas de filme persistentes, entrada do
   nome, troca de frases em máscara e scroll de saída. O WebGL (fluido + curvatura
   de página) é carregado à parte, em js/fluido.js, e é opcional: se falhar,
   a <img> do hero continua lá. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import { SplitText } from 'gsap/SplitText.js';

const d = document, h = d.documentElement;
const $ = (s, c = d) => c.querySelector(s);
const reduzido = h.classList.contains('reduzido');
const frases = ['Eternizando Momentos.','Construindo Marcas.','Capturando Emoções.','Estratégia & Arte.'];
const pad = (n) => String(n).padStart(2, '0');

/* ---------- Linhas de filme ---------- */
// Duas linhas finas com perfuração; a perfuração corre com o scroll e o contador marca o progresso.
const faixas = [...d.querySelectorAll('.filme__faixa')];
const contadorFilme = $('.filme__contador');
let ultimoNum = -1;
function filmeNoScroll() {
  const max = h.scrollHeight - innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  const n = Math.round(p * 100);
  if (n !== ultimoNum) { contadorFilme.textContent = n === 100 ? '100' : pad(n); ultimoNum = n; }
  h.style.setProperty('--filme-x', (-(scrollY * .3) % 13).toFixed(1) + 'px');
}

/* ---------- Entrada do hero ---------- */
const nome = $('.hero__nome');
const palavras = [...nome.querySelectorAll('.hero__palavra')];
nome.setAttribute('aria-label', 'Emily Lopes');
let chars = [];
function dividirNome() {
  const s = new SplitText(palavras, { type: 'chars', mask: 'chars', charsClass: 'hero__char', aria: 'none' });
  palavras.forEach((p) => p.setAttribute('aria-hidden', 'true'));
  chars = s.chars;
}
const extras = () => [$('.hero__tag'), $('.hero__digitacao'), $('.hero__botoes'), $('.hero__rolagem')];
const sub = $('.hero__sub'); // sem opacidade na entrada: já pintado conta para o LCP

// Troca de frase: a atual sobe e sai da máscara, a próxima entra por baixo
function frasesTroca() {
  const el = $('#elemento-digitacao');
  let i = 0;
  el.textContent = frases[0];
  const proxima = () => {
    if (d.hidden) return gsap.delayedCall(1, proxima);
    i = (i + 1) % frases.length;
    gsap.timeline({ onComplete: () => gsap.delayedCall(2.8, proxima) })
      .to(el, { yPercent: -105, duration: .55, ease: 'power3.in' })
      .add(() => { el.textContent = frases[i]; })
      .fromTo(el, { yPercent: 105 }, { yPercent: 0, duration: .9, ease: 'expo.out' });
  };
  gsap.delayedCall(2.8, proxima);
}

let fluido = null;
function entrada() {
  h.classList.add('hero-entrou');
  const tl = gsap.timeline();
  tl.fromTo(chars, { yPercent: 112 }, { yPercent: 0, duration: 1.4, ease: 'el-forte', stagger: .04 }, 0)
    .fromTo(extras(), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .08, clearProps: 'transform' }, .55)
    .fromTo(sub, { y: 22 }, { y: 0, duration: 1.2, ease: 'expo.out', clearProps: 'transform' }, .6)
    .add(frasesTroca, .7)
    .add(() => fluido && fluido.desenharLissajous(), .2)
    .add(scrubSaida); // só depois que a entrada termina (sem disputar as mesmas propriedades)
}

function scrubSaida() {
  const hero = $('.hero');
  const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  gsap.to(palavras[0], { xPercent: -34, ease: 'none', scrollTrigger: st });
  gsap.to(palavras[1], { xPercent: 34, ease: 'none', scrollTrigger: st });
  gsap.fromTo([...extras(), sub], { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -36, ease: 'none', immediateRender: false, scrollTrigger: { trigger: hero, start: '12% top', end: '55% top', scrub: true } });
  ScrollTrigger.create({ ...st, onUpdate: (s) => fluido && fluido.progresso(s.progress) });
  ScrollTrigger.sort(); ScrollTrigger.refresh();
}

/* ---------- Preloader: as duas linhas se afastam como um obturador ---------- */
function preloader(img) {
  const pre = $('.preloader');
  const cont = $('.preloader__contador', pre);
  const cortinas = pre.querySelectorAll('.preloader__cortina');
  const meio = () => innerHeight / 2 - faixas[0].offsetHeight - 10;
  gsap.set(faixas[0], { y: meio() });
  gsap.set(faixas[1], { y: -meio() });
  window.__lenis?.stop();

  const t0 = performance.now(), MIN = 900, MAX = 1300; // contagem + obturador ≤ 2 s
  let pronto = img.complete && img.naturalWidth > 0;
  if (!pronto) img.addEventListener('load', () => (pronto = true), { once: true });
  const estado = { v: 0 };
  const tick = () => {
    const dt = performance.now() - t0;
    const alvo = pronto || dt > MAX ? Math.min(1, dt / MIN) : Math.min(.92, dt / MAX);
    estado.v += (alvo - estado.v) * .25;
    const n = Math.min(100, Math.round(estado.v * 100.4));
    cont.textContent = n === 100 ? '100' : pad(n);
    h.style.setProperty('--filme-x', (estado.v * 60).toFixed(1) + 'px');
    if (n < 100) return;
    gsap.ticker.remove(tick);
    const ease = 'expo.inOut', dur = .95;
    gsap.timeline({ onComplete: () => { pre.remove(); h.classList.remove('com-preloader'); window.__lenis?.start(); } })
      .to(cont, { autoAlpha: 0, duration: .25 }, .1)
      .to(cortinas[0], { yPercent: -100, duration: dur, ease }, .12)
      .to(cortinas[1], { yPercent: 100, duration: dur, ease }, .12)
      .to(faixas, { y: 0, duration: dur, ease }, .12)
      .add(() => { h.classList.add('filme-pronto'); entrada(); }, .45);
  };
  gsap.ticker.add(tick);
}

/* ---------- WebGL (opcional) ---------- */
function carregarFluido(img) {
  if (reduzido) return;
  const ir = () => import('./fluido.js')
    .then((m) => m.iniciar({ img, midia: $('.hero__midia'), hero: $('.hero') }))
    .then((api) => { fluido = api; if (h.classList.contains('hero-entrou')) api.desenharLissajous(); })
    .catch((e) => { console.info('[hero] WebGL indisponível, usando a imagem:', e && e.message); });
  // depois da primeira pintura da imagem (não disputa com o LCP)
  const depois = () => (window.requestIdleCallback || setTimeout)(ir, { timeout: 900 });
  if (img.complete) depois(); else img.addEventListener('load', depois, { once: true });
}

/* ---------- Início ---------- */
function iniciar() {
  if (reduzido) return; // script.js cuida da versão sem movimento
  const img = $('.hero__img');
  dividirNome();
  gsap.set(extras(), { autoAlpha: 0 });
  gsap.ticker.add(filmeNoScroll);
  carregarFluido(img);
  if (h.classList.contains('com-preloader')) preloader(img);
  else {
    $('.preloader')?.remove();
    gsap.fromTo(faixas, { autoAlpha: 0 }, { autoAlpha: 1, duration: .8, onComplete: () => h.classList.add('filme-pronto') });
    entrada();
  }
}

try { iniciar(); }
catch (e) { // qualquer falha: mostra o hero como está
  console.error(e);
  $('.preloader')?.remove();
  h.classList.remove('com-preloader', 'motion');
  h.classList.add('hero-entrou', 'sem-gsap');
  const el = $('#elemento-digitacao'); if (el && !el.textContent) el.textContent = frases[0];
}
