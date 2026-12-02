/* Núcleo: carrega GSAP + plugins + Lenis (ES modules via import map) e
   publica em window para a camada de interações (script.js).
   Se o CDN falhar, este módulo não executa e o site segue sem motion. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import { SplitText } from 'gsap/SplitText.js';
import { CustomEase } from 'gsap/CustomEase.js';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin.js';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, ScrambleTextPlugin);
CustomEase.create('el-forte', 'M0,0 C0.7,0 0.1,1 1,1');
Object.assign(window, { gsap, ScrollTrigger, SplitText, CustomEase, Lenis });
