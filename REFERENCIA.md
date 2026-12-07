# REFERENCIA.md — Fase 0 (gallery-play.be)

## Fonte das medidas

O gallery-play.be é bloqueado no ambiente de build e o Chrome não estava conectado, então os snippets de console do prompt **não foram executados**. As medidas abaixo vêm de:

1. **Gravação de tela da home** enviada pelo Caíque (55 s, 1344×580). Analisei frames extraídos a cada 0,5 a 2,5 s (só os stills, sem áudio).
2. Leitura do HTML renderizado (estrutura, metadados, paleta).

Valores em px foram medidos no vídeo e convertidos em vw, com base em 1344 px de largura (`px / 13,44`). Como a escala do vídeo pode não ser 1:1 com o viewport, as proporções são mais confiáveis que os valores absolutos.

## Confirmado

- WordPress + Elementor 4.4.2, fontes locais (Google Fonts desligado), `theme-color` #1E1E1E.
- Paleta: #213DED, #00ACD7, #00B181, #E6C82A, #FF3700.

## Visual medido no vídeo

| Item | Referência | Implementado |
|---|---|---|
| Fundo | #1E1E1E com **6 linhas verticais finas** (5 colunas entre margens) e mapa-múndi em linhas muito fracas | Linhas fixas `rgba(255,255,255,.09)`; mapa omitido (é arte deles) |
| Margem lateral | ≈ 4,5vw | `--margem: clamp(1.25rem, 4.5vw, 5rem)` |
| Display | Grotesca **larga/estendida**, bold, caixa alta, entrelinha ≈ 0,9 | Archivo (Google Fonts, livre) `wdth 118`, peso 700 |
| Corpo | Grotesca pequena (≈ 13 px), parágrafos **justificados** | Manrope 13 a 16 px, justificado nos blocos laterais |
| Títulos gigantes ("WORK THAT SPEAKS…", "CREATIVE PRECISION…") | ≈ 9,7vw, centralizados, uma palavra ou linha por vez | `--fs-gigante: 9.7vw` |
| Revelação dos títulos | Linhas saem de **desfoque** (blur + opacidade), uma após a outra | blur 16 px → 0, stagger 0,12 s |
| Frase de posicionamento | ≈ 2,4vw, caixa alta, justificada; as palavras começam **espalhadas e se juntam** com a rolagem | `word-spacing` 1,6em → 0 controlado pelo scroll |
| Header | Logo de 2 linhas à esquerda, "Menu" à direita, sem fundo; **inverte para escuro sobre seções brancas** | Igual; no desktop, os 4 links no lugar do rótulo "Menu" (texto inexistente no inventário) |
| Botões | Retângulo branco com texto escuro e variante contorno, raio ≈ 2 px, largos (≈ 27vw), altura ≈ 50 px | `.botao` / `.botao--contorno` |
| Faixa de logos | Linha de logos brancos sobre degradê escuro, rolando para a esquerda | Letreiro com as 7 palavras, máscara nas pontas, pausa no hover |
| Projetos | Título gigante empilhado; **galeria cilíndrica 3D** (câmera dentro do anel, cards laterais maiores e girando), card em hover com véu fosco | Anel 3D em CSS (`perspective` + `rotateY/translateZ`), giro contínuo, reage ao scroll e ao arraste; título sticky com cards passando por cima |
| Serviços | Seção **branca**, título gigante escuro, 3 cards com raio ≈ 12 px que **expandem no hover** | 4 cards escuros (a Emily não tem fotos extras) com brilho na cor de cada serviço |
| Atletas | Título médio (≈ 2,4vw) centralizado, slider de retratos 3:4 com nome abaixo, paginação | Obras de Social Media: slider arrastável de retratos 3:4, nome + tipo abaixo, barra de progresso |
| Time | Foto P&B, nome à esquerda e função colorida à direita | Card da Emily em P&B (cor no hover), função em verde |
| Plataforma | Parágrafo grande (≈ 1,75vw) justificado | Parágrafos do "Sobre mim" |
| Contato | Título enorme à esquerda; formulário num card fosco (raio 12, campos sublinhados) | Card fosco com WhatsApp e Instagram no formato de campo |
| Cursor | **Rastro térmico** (azul → verde → amarelo → vermelho) seguindo o mouse nas seções escuras | Canvas de baixa resolução com mapa de cores, só com `pointer: fine` |
| FAQ | Seção branca, "FAQ" à esquerda e acordeão | Omitido (sem conteúdo) |

## Revisão 2 (após o Caíque reprovar a v1)

Comparando quadro a quadro com o vídeo:

- **Hero**: a foto da Emily agora aparece inteira, como a mídia do hero da referência (sem o escurecimento que a deixava quase preta). Título cinza claro à esquerda, texto justificado à direita.
- **Frase de posicionamento sobre foto P&B em tela cheia**, com parallax, como o bloco "Rooted in top-level football…".
- **Títulos**: o desfoque agora depende da posição da linha na tela (linhas perto do rodapé da janela ficam borradas e ficam nítidas ao subir), igual à referência.
- **Serviços**: cards altos com **foto desfocada** de fundo, título centralizado; no hover o card cresce, a foto fica mais nítida e o texto aparece.
- **Galeria 3D**: mais cheia (até 26 cards), cards maiores, legenda pequena dentro da foto; no hover, véu fosco com a categoria.
- **Contato**: bloco dividido (foto P&B à esquerda, painel branco à direita com o degradê térmico no canto), como o "Ready to play at the highest level?".
- **Rastro térmico**: manchas maiores e mais saturadas, rastro mais longo, como no vídeo.
- Logo com a 2ª linha em itálico e deslocada, como o logo da referência.

Fotos de fundo (frase, serviços, contato) e as cópias da galeria 3D reaproveitam fotos da própria Emily como **decoração** (CSS `background-image` ou clones `aria-hidden` criados pelo JS). O HTML continua com as mesmas 19 imagens, na mesma ordem e com os mesmos `alt`.

## Revisão 3: hero

- Hero **fixo (sticky)**: a faixa do letreiro (#232323) e a frase sobem por cima dele, como na referência.
- Fundo em **montagem com cortes secos** (~0,4–0,6 s): a `<img>` real do hero fica por baixo e uma camada decorativa alterna entre a foto do hero (3 enquadramentos) e as 6 fotos do portfólio (CSS background). Para com `prefers-reduced-motion`.
- Título cinza #A9A9A9 em 3 linhas (a digitação faz o papel da 3ª linha); parágrafo #BDBDBD justificado à direita, com ~26,8vw, alinhado ao topo do título; botões empilhados embaixo dele; "Veja mais" centralizado na base.

## Desvios e motivos

- **FAQ, formulário, cookie banner, links legais, mosaico de 10 imagens**: omitidos, porque não há conteúdo da Emily (o mosaico exigiria duplicar imagens no HTML e mudar a contagem do contrato).
- **Abas de filtro** (atletas): removidas; o tipo ("Carrossel (Post)" / "Vídeo / Reels") aparece como legenda no card, já que não existe o texto "Todos".
- **Rótulo "Menu"**: só como `aria-label` (não está no inventário como texto visível). No celular, o botão é um ícone de duas linhas.
- **Fonte**: a família original não pôde ser lida (fontes locais). Archivo largo foi a alternativa livre mais próxima do desenho visto no vídeo.
- **Lightbox**: não implementado (exigiria um rótulo "Fechar" que não existe no inventário).
- **Preloader com logo**: não implementado para não atrasar o primeiro paint.

## Pendente de medição real (se o Chrome for conectado)

Família tipográfica exata, tamanhos em px nos 4 breakpoints, curvas de easing e o comportamento do menu aberto (o vídeo não mostra o menu).

## v4 — PROMPT v2 + ajustes do Caíque (07/12)

- Implementado o PROMPT v2 seção por seção (preloader, header, hero fixo com montagem, manifesto montado pela rolagem, perfil, serviços em acordeão em bloco branco, obras com filtros e paginação, cilindro 3D, contato dividido + card de vidro, rodapé com logo gigante, menu em tela cheia).
- **Rastro do cursor:** paleta trocada de azul→vermelho para bronze/cobre/âmbar/champanhe/marfim (`--heat-1..5` = #3A2A22, #7A4A30, #B87A4B, #D9B27C, #F3E3C3), a pedido do Caíque. O brilho do contato usa as mesmas cores.
- **Letreiro removido** a pedido do Caíque ("tá feio"). Única divergência do verify: `palavras do letreiro` (0/7), intencional.
- **Entradas mais dinâmicas** (pedido do Caíque): foto do hero abre de baixo com zoom e as linhas do título sobem girando; títulos de seção sobem/giram/saem do desfoque pela rolagem; blocos sobem 60px em cascata; cards com foto abrem a moldura de baixo com a foto saindo do zoom; números da ficha crescem; serviços sobem em sequência; o cilindro entra de longe girando rápido e desacelera; foto do contato abre lateralmente.
- Desvios do prompt: links do header ficam visíveis no desktop (ícone só ≤1023px); sem GSAP (rolagem nativa + Lenis); rastro em canvas 2D em vez de WebGL; FAQ/formulário/"Let's get started" não existem no conteúdo da Emily.

## v5 — mais efeitos e menos desfoque (07/12, branch redesign/mais-efeitos)

- Menos desfoque, como o Caíque pediu: fotos dos serviços agora nítidas (só escurecidas para o título ler); hover dos cards aproxima a foto em vez de borrar; foto do perfil ganha cor no hover; desfoque das entradas reduzido (títulos 8px, blocos 4px).
- Efeitos novos: cursor próprio (anel cresce com seta sobre fotos), botões magnéticos, inclinação 3D nas fotos das obras e do perfil, foto dos serviços desliza com o mouse, hero acompanha o mouse, faixa das obras entorta com a velocidade da rolagem, números da ficha contam ao entrar (texto final igual), linha do rodapé se desenha.
- Fundo em parallax: a foto P&B do manifesto agora é um plano de fundo que desliza devagar (fixa e recortada pela seção, ~18% da velocidade). O mesmo recurso foi aplicado ao bloco "Social Media", que passou de branco para escuro sobre a foto Fotoensaio1 em P&B.
- Galeria 3D: 10 cards (6 originais + 4 decorativos) no desktop, 8 no celular, giro ~3× mais lento, menos variação de tamanho e altura, sem sobreposição.
- **Book de fotos** (pedido do Caíque): livro que folheia depois do portfólio, com todas as 19 fotos do site (montado no JS a partir das <img> existentes, alts copiados). Desktop em página dupla; celular em página única. Setas, teclado, clique e arrastar. Desvio aprovado: novo título "Book de" / "Fotos" (2 textos novos no verify).

## v6 — botão de WhatsApp (07/12)
- No contato, o número "+55 21 99047-5681" virou o botão "Chamar no WhatsApp" (mesmo link wa.me, nova aba), a pedido do Caíque. Desvio aprovado no verify.
- Botões de WhatsApp e Instagram (07/12): preto #0E0E0E com dourado #D4AF6A, hover inverte. Instagram virou botão com ícone mantendo o texto "@emilylopes_q".
- Book de fotos v7: capa de couro com logo em dourado e moldura, guarda com monograma, páginas de papel com fotos emolduradas, espessura das páginas, sombreado ao virar, brilho dourado; entrada: o livro chega de longe girando, pousa fechado e a capa abre sozinha.
- Alinhamento: card de contato e botões centralizados, manifesto centralizado, ficha centralizada, texto do portfólio centralizado; no celular, painel do contato e cards das obras centralizados.
- Galeria 3D: giro desacoplado da rolagem da página; arrastar com inércia e encaixe na foto mais próxima; setas visíveis (desktop), teclado, clique na foto lateral traz para a frente; gira sozinho devagar só após 3,5 s sem interação.
- Fundo em parallax atrás do book: fotoensaio4 em sépia escuro, com vinheta, para combinar com o couro e o dourado.
- Correção da animação do book (desktop): cada folha ganha profundidade própria (translateZ de 1px por folha) para não haver páginas coplanares piscando/atravessando na GPU; a opacidade da entrada saiu do elemento 3D (opacity < 1 achata o preserve-3d) e foi para o palco; hover do canto só em dispositivos com hover.
- Fluidez: fundos em parallax agora são absolutos dentro da seção (sem position:fixed + clip-path) e a foto é pré-filtrada num canvas (sem filtro CSS a cada quadro); no book só as folhas vizinhas ficam visíveis/compostas, sem box-shadow nem texturas por página, brilho sem blur. Virada passou de ~20 para ~60 quadros/s no teste.
- Galeria 3D: cards esmaecem antes de ficar de lado (sumiu a "linha" na borda da tela).
- Hero (07/12): no lugar dos cortes secos rápidos, sequência lenta (6,5 s por foto) desenhada em canvas já filtrado, com transições alternadas (cortina de baixo, círculo a partir do rosto, cortina lateral, fusão, diagonal) e Ken Burns ancorado no rosto; enquadramento com foco em 18% da altura para não cortar cabeças.
- Fotos flutuantes acima de "Olá, eu sou Emily" ~70% maiores e mais espaçadas.
- Galeria 3D: 12 cards no desktop, fotos carregadas de imediato, cards visíveis até ~86° (5 fotos na tela desde o início).
- Galeria 3D: gira sozinha só após 5 s parado na seção (acelera suave); rolar a página ou mexer desacelera e encaixa numa foto.
- 2026-12-07: hero só com a foto principal (fotoherosombra), fixa; removida a montagem que trocava fotos (pedido do Caíque).
- 2026-12-07: galeria gira sozinha após 2,5 s parada; entradas refeitas só com máscaras/cortinas, stagger e transform/opacity (sem skew, giro ou escala desproporcional); removido o skew da faixa das obras.
