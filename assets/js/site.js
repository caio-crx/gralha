/* =========================================================
   GRALHA · site institucional · comportamento
   Regra de movimento do manual: tudo cai na batida de 0,48 s.
   Corte seco, sem fusão, sem cortina. Entra, bate e sai.
   ========================================================= */
(function () {
  'use strict';

  var d = document;
  var root = d.documentElement;
  var BATIDA = 0.48;
  var MEIA = 0.24;
  var QUARTO = 0.12;

  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var anima = !!(gsap && ST) && !reduz;

  window.__gralha = true;
  if (!anima) root.classList.remove('motion');
  if (gsap && ST) gsap.registerPlugin(ST);

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  /* ---------- 1. topo: cada peça pega a cor do que está embaixo dela ---------- */
  /* Sem mix-blend (o laranja viraria ciano). Para cada peça do topo, olha o que está
     sob o centro dela: foto ou vídeo pede off; senão vale o data-topo do trecho
     (ex.: a tarja laranja sobre a foto) ou o data-fundo da seção. */
  var topo = $('.topo');
  var secoes = $$('[data-fundo]');
  var linksTopo = $$('.topo__nav a');
  var pecasTopo = $$('.topo__marca, .topo__nav a, .topo__cta, .topo__menu');
  var menuAberto = false;

  /* Cada foto traz no HTML um mapa de luz 16×16 (data-luz, um dígito hex por célula,
     medido da própria imagem). Dá para saber se o pedaço da foto sob a peça é claro
     ou escuro sem ler pixels (canvas não funciona em file://). */
  function luzEm(img, x, y) {
    var m = img.getAttribute('data-luz');
    var r = img.getBoundingClientRect();
    var nw = img.naturalWidth, nh = img.naturalHeight;
    if (!m || !nw || !r.width) return -1;
    var esc = getComputedStyle(img).objectFit === 'cover' ? Math.max(r.width / nw, r.height / nh) : r.width / nw;
    var u = (x - r.left - (r.width - nw * esc) / 2) / (nw * esc);
    var v = (y - r.top - (r.height - nh * esc) / 2) / (nh * esc);
    var cx = Math.min(15, Math.max(0, Math.floor(u * 16)));
    var cy = Math.min(15, Math.max(0, Math.floor(v * 16)));
    return parseInt(m.charAt(cy * 16 + cx), 16) / 15;
  }
  function tomEm(x, y) {
    var pilha = d.elementsFromPoint(x, y);
    for (var i = 0; i < pilha.length; i++) {
      var el = pilha[i];
      if (topo.contains(el)) continue;
      if (el.tagName === 'IMG' && el.hasAttribute('data-luz')) return el;
      var trecho = el.closest('[data-topo], [data-fundo]');
      if (trecho && trecho.hasAttribute('data-topo')) return trecho.getAttribute('data-topo');
      if (el.tagName === 'IMG' || el.tagName === 'VIDEO') return 'foto';
      return trecho ? trecho.getAttribute('data-fundo') : null;
    }
    return null;
  }
  /* olha cinco pontos ao longo da peça; sobre foto, decide pela luz média do trecho */
  function tomDaPeca(r, y) {
    var tom = null, soma = 0, n = 0;
    for (var k = 0; k < 5; k++) {
      var x = r.left + r.width * (k + .5) / 5;
      var t = tomEm(x, y);
      if (t && t.tagName) { var l = luzEm(t, x, y); if (l >= 0) { soma += l; n++; } t = 'foto'; }
      if (k === 2 || !tom) tom = t;
    }
    if (tom === 'foto' && n) return soma / n > .45 ? 'claro' : 'foto';
    return tom;
  }

  function atualizaTopo() {
    var y = topo.offsetHeight / 2;
    pecasTopo.forEach(function (p) {
      if (menuAberto) { p.setAttribute('data-tema', 'laranja'); return; }
      var r = p.getBoundingClientRect();
      if (!r.width) return;
      var tom = tomDaPeca(r, y);
      if (tom) p.setAttribute('data-tema', tom);
    });
    var atual = null;
    for (var i = 0; i < secoes.length; i++) {
      var s = secoes[i].getBoundingClientRect();
      if (s.top <= y && s.bottom > y) { atual = secoes[i]; break; }
    }
    if (!atual) return;
    var id = atual.id ? '#' + atual.id : '';
    linksTopo.forEach(function (a) {
      if (id && a.getAttribute('href') === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  /* no máximo uma conta por quadro */
  var pedidoTopo = 0;
  window.addEventListener('scroll', function () {
    if (!pedidoTopo) pedidoTopo = requestAnimationFrame(function () { pedidoTopo = 0; atualizaTopo(); });
  }, { passive: true });
  window.addEventListener('resize', atualizaTopo);
  atualizaTopo();

  /* ---------- 2. menu (celular) ---------- */
  var botaoMenu = $('.topo__menu');
  var menu = $('#menu');
  var textoMenu = $('.topo__menu-texto');

  function abreMenu() {
    menuAberto = true;
    menu.hidden = false;
    botaoMenu.setAttribute('aria-expanded', 'true');
    textoMenu.textContent = 'Fechar';
    atualizaTopo();
    d.body.style.overflow = 'hidden';
    var itens = $$('nav li, .menu__rodape', menu);
    if (anima) {
      gsap.fromTo(itens, { autoAlpha: 0, y: 24 }, {
        autoAlpha: 1, y: 0, duration: MEIA, ease: 'expo.out', stagger: QUARTO / 2
      });
    }
    var primeiro = $('a', menu);
    if (primeiro) primeiro.focus();
  }
  function fechaMenu(devolveFoco) {
    menuAberto = false;
    menu.hidden = true;
    botaoMenu.setAttribute('aria-expanded', 'false');
    textoMenu.textContent = 'Menu';
    d.body.style.overflow = '';
    atualizaTopo();
    if (devolveFoco) botaoMenu.focus();
  }
  botaoMenu.addEventListener('click', function () {
    if (menuAberto) fechaMenu(true); else abreMenu();
  });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { fechaMenu(false); }); });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuAberto) fechaMenu(true);
  });
  window.addEventListener('resize', function () {
    if (menuAberto && window.innerWidth >= 1100) fechaMenu(false);
  });

  /* ---------- 3. abertura: match cut ---------- */
  /* O símbolo não sai do lugar; as fotos trocam em volta dele, uma por batida.
     Depois o fundo corta para o laranja e as palavras batem uma a uma. */
  var abertura = $('.abertura');
  var fotos = $$('.abertura__fotos img');
  var palavras = $$('.abertura .palavra');
  var pe = $('.abertura__pe');
  var simbolo = $('.abertura__simbolo');
  var abre = null;

  function mostraFoto(i) {
    fotos.forEach(function (f, j) { f.classList.toggle('is-on', j === i); });
    atualizaTopo();
  }

  function montaAbertura() {
    var tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
    tl.call(function () { abertura.classList.add('is-mundo'); mostraFoto(0); }, null, 0);
    tl.set(palavras.concat(pe), { autoAlpha: 0 }, 0);
    fotos.forEach(function (f, i) {
      tl.call(mostraFoto, [i], i * BATIDA);
    });
    var t = fotos.length * BATIDA;
    tl.call(function () { mostraFoto(-1); abertura.classList.remove('is-mundo'); }, null, t);
    palavras.forEach(function (p, i) {
      var at = t + i * MEIA;
      tl.set(p, { autoAlpha: 1, scale: 1.14, transformOrigin: '0% 100%' }, at);
      tl.to(p, { scale: 1, duration: MEIA }, at);
    });
    var tp = t + palavras.length * MEIA + QUARTO;
    tl.set(pe, { autoAlpha: 1, y: 20 }, tp);
    tl.to(pe, { y: 0, duration: MEIA }, tp);
    return tl;
  }

  function esperaFotos(limite) {
    var promessas = fotos.map(function (f) {
      if (f.complete && f.naturalWidth) return Promise.resolve();
      return (f.decode ? f.decode() : Promise.resolve()).catch(function () {});
    });
    var tempo = new Promise(function (ok) { setTimeout(ok, limite); });
    return Promise.race([Promise.all(promessas), tempo]);
  }

  if (anima) {
    abre = montaAbertura();
    abertura.classList.add('is-mundo');
    mostraFoto(0);
    esperaFotos(2600).then(function () { abre.play(0); });
    simbolo.addEventListener('click', function () {
      if (!abre.isActive()) abre.play(0);
    });
  } else {
    /* sem animação, o símbolo é só desenho */
    simbolo.disabled = true;
    simbolo.setAttribute('aria-hidden', 'true');
    simbolo.style.cursor = 'default';
  }

  /* ---------- 4. barra de progresso dos trabalhos (modo arrastar) ---------- */
  var trabalhos = $('.trabalhos');
  var trilho = $('.trabalhos__trilho');
  var barra = $('.trabalhos__barra span');
  function barraPeloTrilho() {
    var max = trilho.scrollWidth - trilho.clientWidth;
    barra.style.transform = 'scaleX(' + (max > 0 ? trilho.scrollLeft / max : 0) + ')';
  }
  trilho.addEventListener('scroll', barraPeloTrilho, { passive: true });

  /* ---------- 4b. detalhe do case (dialog nativo: Esc e foco vêm do navegador) ---------- */
  var detalhe = $('#detalhe-giraffas');
  var abreCase = $('.case__abrir');
  if (detalhe && abreCase && typeof detalhe.showModal === 'function') {
    abreCase.addEventListener('click', function () {
      root.classList.add('tem-detalhe');
      detalhe.showModal();
      detalhe.scrollTop = 0;
      if (anima) {
        /* o painel entra inteiro; o conteúdo bate um quarto de batida depois */
        gsap.fromTo($('.detalhe__corpo', detalhe), { autoAlpha: 0, y: 28 },
          { autoAlpha: 1, y: 0, duration: BATIDA, ease: 'expo.out', delay: QUARTO, clearProps: 'all' });
      }
    });
    $$('.detalhe__fechar', detalhe).forEach(function (b) {
      b.addEventListener('click', function () { detalhe.close(); });
    });
    detalhe.addEventListener('close', function () {
      root.classList.remove('tem-detalhe');
      abreCase.focus({ preventScroll: true });
    });
  } else if (abreCase) {
    abreCase.hidden = true;
  }

  /* ---------- 5. animações de scroll (criadas na ordem da página) ---------- */
  if (anima) {
    var mm = gsap.matchMedia();
    ST.config({ ignoreMobileResize: true });

    var unidades = $$('[data-bate], [data-tarja], .pilares dl, .servicos__lista, .trabalhos, .eco, .equipe__lista');

    unidades.forEach(function (el) {
      /* títulos: linha a linha, na batida */
      if (el.hasAttribute('data-bate')) {
        gsap.fromTo($$('.linha > span', el), { yPercent: 108, y: 0 }, {
          yPercent: 0, duration: BATIDA, ease: 'expo.out', stagger: QUARTO,
          scrollTrigger: { trigger: el, start: 'top 86%', once: true }
        });
        return;
      }

      /* tarja: a faixa corta seco, a frase bate meia batida depois */
      if (el.hasAttribute('data-tarja')) {
        var frase = el.firstElementChild;
        ST.create({
          trigger: el.parentElement,
          start: el.classList.contains('tarja--canto') ? 'top 55%' : 'top 35%',
          once: true,
          onEnter: function () {
            var tl = gsap.timeline();
            tl.set(el, { autoAlpha: 1 }, 0)
              .set(frase, { autoAlpha: 0 }, 0)
              .set(frase, { autoAlpha: 1, x: -28 }, MEIA)
              .to(frase, { x: 0, duration: MEIA, ease: 'expo.out' }, MEIA);
          }
        });
        return;
      }

      /* trabalhos: no desktop, o palco da campanha fica preso e corre na horizontal */
      if (el === trabalhos) {
        mm.add('(min-width: 960px)', function () {
          var palco = $('.trabalhos__palco');
          trabalhos.classList.add('is-preso');
          trilho.scrollLeft = 0;
          var distancia = function () {
            var ultimo = trilho.lastElementChild;
            var pad = parseFloat(getComputedStyle(trilho).paddingLeft) || 0;
            /* o trilho cresce com o conteúdo; a régua é a largura visível da página */
            var intro = $('.trabalhos__intro');
            return Math.max(0, ultimo.offsetLeft + ultimo.offsetWidth + pad - (root.clientWidth - intro.offsetWidth));
          };
          gsap.to(trilho, {
            x: function () { return -distancia(); },
            ease: 'none',
            scrollTrigger: {
              trigger: palco,
              start: 'top top',
              end: function () { return '+=' + Math.round(distancia() * 0.7); },
              pin: true,
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: function (self) { barra.style.transform = 'scaleX(' + self.progress + ')'; }
            }
          });
          return function () {
            trabalhos.classList.remove('is-preso');
            barra.style.transform = 'scaleX(0)';
          };
        });
        return;
      }

      /* eco: o letreiro se repete em degraus, sem deslizar */
      if (el.classList.contains('eco')) {
        var linhas = $$('.eco__linha', el);
        var fraseEco = $('.eco__frase', el);
        mm.add('(min-width: 960px)', function () {
          var tl = gsap.timeline({
            scrollTrigger: { trigger: el, start: 'top top', end: '+=120%', pin: true, scrub: true }
          });
          linhas.forEach(function (l, i) { tl.set(l, { autoAlpha: 1 }, i * 0.5); });
          tl.set(fraseEco, { autoAlpha: 1 }, linhas.length * 0.5);
          tl.to({}, { duration: 0.8 });
        });
        mm.add('(max-width: 959px)', function () {
          ST.create({
            trigger: el, start: 'top 65%', once: true,
            onEnter: function () {
              var tl = gsap.timeline();
              linhas.forEach(function (l, i) { tl.set(l, { autoAlpha: 1 }, i * QUARTO); });
              tl.set(fraseEco, { autoAlpha: 1 }, linhas.length * QUARTO + QUARTO);
            }
          });
        });
        return;
      }

      /* listas: cada item entra e bate, um quarto de batida depois do outro */
      var itens = $$('[data-bate-item]', el);
      if (itens.length) {
        ST.create({
          trigger: el, start: 'top 84%', once: true,
          onEnter: function () {
            gsap.fromTo(itens, { autoAlpha: 1, y: 28 }, {
              y: 0, duration: MEIA, ease: 'expo.out', stagger: QUARTO, overwrite: true
            });
          }
        });
      }
    });

    /* fontes e imagens mudam alturas: recalcula os gatilhos */
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ST.refresh(); });
    window.addEventListener('load', function () { ST.refresh(); });
  }

  /* ---------- 6. filme ---------- */
  var video = $('.filme__video');
  var botaoPlay = $('.filme__play');
  var botaoSom = $('.filme__som');
  var pausadoPeloUsuario = false;

  function rotulos() {
    botaoPlay.textContent = video.paused ? 'Assistir' : 'Pausar';
    botaoSom.textContent = video.muted ? 'Ligar som' : 'Desligar som';
  }
  function toca() {
    if (video.preload !== 'auto') video.preload = 'auto';
    var p = video.play();
    if (p && p.catch) p.catch(function () { rotulos(); });
  }
  botaoPlay.addEventListener('click', function () {
    if (video.paused) { pausadoPeloUsuario = false; toca(); }
    else { pausadoPeloUsuario = true; video.pause(); }
  });
  botaoSom.addEventListener('click', function () {
    video.muted = !video.muted;
    if (!video.muted && video.paused) { pausadoPeloUsuario = false; toca(); }
    rotulos();
  });
  video.addEventListener('play', rotulos);
  video.addEventListener('pause', rotulos);
  video.addEventListener('volumechange', rotulos);

  /* com movimento liberado: toca mudo quando está na tela, pausa quando sai */
  if (anima && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting && e.intersectionRatio >= 0.5) {
          if (!pausadoPeloUsuario && video.paused) toca();
        } else if (!video.paused) {
          video.pause();
        }
      });
    }, { threshold: [0, 0.5] }).observe(video);
  }

  /* cliques de atalho: a capa do case abre o case, a tela do filme toca e pausa */
  var abreCaseBotao = $('.case__abrir');
  $$('.case [data-cursor]').forEach(function (el) {
    el.addEventListener('click', function () { if (abreCaseBotao && !abreCaseBotao.hidden) abreCaseBotao.click(); });
  });
  var telaFilme = $('.filme__tela');
  telaFilme.addEventListener('click', function () { botaoPlay.click(); });
  function rotuloTela() { telaFilme.setAttribute('data-cursor', video.paused ? 'Assistir' : 'Pausar'); }
  video.addEventListener('play', rotuloTela);
  video.addEventListener('pause', rotuloTela);

  /* ---------- 7. formulário (demonstrativo, não envia) ---------- */
  var form = $('.formulario');
  var status = $('.formulario__status');
  var regras = [
    { campo: $('#f-nome'), erro: $('#f-nome-erro'), ok: function (v) { return v.trim().length > 1; } },
    { campo: $('#f-email'), erro: $('#f-email-erro'), ok: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); } },
    { campo: $('#f-msg'), erro: $('#f-msg-erro'), ok: function (v) { return v.trim().length > 4; } }
  ];
  function marca(r, valido) {
    r.erro.hidden = valido;
    if (valido) {
      r.campo.removeAttribute('aria-invalid');
      r.campo.removeAttribute('aria-describedby');
    } else {
      r.campo.setAttribute('aria-invalid', 'true');
      r.campo.setAttribute('aria-describedby', r.erro.id);
    }
  }
  regras.forEach(function (r) {
    r.campo.addEventListener('input', function () {
      if (r.campo.getAttribute('aria-invalid') === 'true' && r.ok(r.campo.value)) marca(r, true);
    });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var primeiroErro = null;
    regras.forEach(function (r) {
      var valido = r.ok(r.campo.value);
      marca(r, valido);
      if (!valido && !primeiroErro) primeiroErro = r.campo;
    });
    if (primeiroErro) {
      status.textContent = '';
      primeiroErro.focus();
      return;
    }
    /* o painel recebe o foco e o leitor de tela lê "Recebido. A gente já ouviu." */
    form.reset();
    mostraRecebido();
  });

  /* recebido: o formulário sai num corte seco, o pássaro entra voando e as duas frases batem */
  var recebido = $('.recebido');
  function mostraRecebido() {
    form.hidden = true;
    recebido.hidden = false;
    var titulo = $('.recebido__titulo', recebido);
    titulo.focus({ preventScroll: true });
    if (anima) {
      var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.fromTo($('.recebido__passaro', recebido), { x: -120, y: 60, rotation: -12, autoAlpha: 0 },
        { x: 0, y: 0, rotation: 0, autoAlpha: 1, duration: BATIDA }, 0);
      $$('span', titulo).forEach(function (sp, i) {
        tl.fromTo(sp, { autoAlpha: 0, scale: 1.14, transformOrigin: '0% 100%' }, { autoAlpha: 1, scale: 1, duration: MEIA }, BATIDA * (i + 1));
      });
      tl.fromTo($$('.recebido__texto, .recebido__outra', recebido), { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, duration: MEIA, stagger: QUARTO }, BATIDA * 3);
    }
  }
  $('.recebido__outra', recebido).addEventListener('click', function () {
    recebido.hidden = true;
    form.hidden = false;
    status.textContent = '';
    $('#f-nome').focus();
  });

  /* ---------- 7b. faixa corrida: só anda quando a pessoa rola a página, no sentido do scroll ---------- */
  /* Nada se move sozinho (sem pausa obrigatória, WCAG 2.2.2): o scroll empurra, a faixa desliza
     e freia aos poucos. Os pássaros incham com a velocidade. */
  var trilhoFaixa = $('.faixa__trilho');
  if (trilhoFaixa && anima) {
    var grupoFaixa = $('.faixa__grupo', trilhoFaixa);
    var passarosFaixa = $$('.faixa__simbolo', trilhoFaixa);
    var posFaixa = 0, sentido = 1, empurrao = 0, ultimoY = window.scrollY, visivel = false;
    new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; }).observe(trilhoFaixa);
    gsap.ticker.add(function (t, delta) {
      var y = window.scrollY, dy = y - ultimoY; ultimoY = y;
      if (dy) { sentido = dy > 0 ? 1 : -1; empurrao = Math.min(empurrao + Math.abs(dy) * 1.6, 1600); }
      empurrao *= Math.pow(0.9, delta / 16.7);
      if (empurrao < 0.5) empurrao = 0;
      if (!visivel || !empurrao) return;
      var largura = grupoFaixa.offsetWidth;
      posFaixa = gsap.utils.wrap(0 - largura, 0, posFaixa - sentido * empurrao * delta / 1000);
      trilhoFaixa.style.transform = 'translate3d(' + posFaixa + 'px,0,0)';
      var esc = 1 + Math.min(empurrao / 900, 1) * 0.14;
      passarosFaixa.forEach(function (pb) { pb.style.transform = 'scale(' + esc + ')'; });
    });
  }

  /* ---------- 8. cursor da marca ---------- */
  /* Um ponto laranja segue o mouse; sobre link ele encolhe; sobre case e filme vira um círculo
     com o rótulo da ação. Só com mouse e movimento liberado. O cursor do sistema continua lá. */
  if (anima && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cursor = d.createElement('div');
    cursor.className = 'cursor is-fora';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<span class="cursor__ponto"></span><span class="cursor__bola"><span class="cursor__rotulo"></span></span>';
    d.body.appendChild(cursor);
    var rotuloCursor = $('.cursor__rotulo', cursor);
    var vaiX = gsap.quickTo(cursor, 'x', { duration: QUARTO, ease: 'power3.out' });
    var vaiY = gsap.quickTo(cursor, 'y', { duration: QUARTO, ease: 'power3.out' });
    var ultimoAlvo = null, mx = -1, my = -1, conferindo = false;

    function estadoCursor(alvo) {
      if (!alvo || !alvo.closest) return;
      /* o dialog aberto fica acima de tudo: o cursor entra nele enquanto estiver aberto */
      var aberto = d.querySelector('dialog[open]');
      var casa = aberto || d.body;
      if (cursor.parentNode !== casa) casa.appendChild(cursor);
      var comRotulo = alvo.closest('[data-cursor]');
      cursor.classList.toggle('is-rotulo', !!comRotulo && !aberto);
      if (comRotulo) {
        rotuloCursor.textContent = comRotulo.getAttribute('data-cursor');
        cursor.setAttribute('data-tom', comRotulo.getAttribute('data-cursor-tom') || '');
      }
      cursor.classList.toggle('is-link', !comRotulo && !!alvo.closest('a, button, input, textarea, select, label, [role="button"]'));
      var fundo = 'preto';
      if (aberto) fundo = 'preto';
      else if (alvo.closest('.menu:not([hidden])')) fundo = 'laranja';
      else if (alvo.closest('.topo [data-tema]')) fundo = alvo.closest('.topo [data-tema]').getAttribute('data-tema');
      else { var sec = alvo.closest('[data-fundo]'); if (sec) fundo = sec.getAttribute('data-fundo'); }
      cursor.setAttribute('data-fundo', fundo);
    }
    d.addEventListener('mousemove', function (e) {
      cursor.classList.remove('is-fora');
      mx = e.clientX; my = e.clientY;
      vaiX(mx); vaiY(my);
      if (e.target !== ultimoAlvo) { ultimoAlvo = e.target; estadoCursor(e.target); }
    }, { passive: true });
    /* o rótulo do filme muda sem o mouse se mexer */
    video.addEventListener('play', function () { if (ultimoAlvo) estadoCursor(ultimoAlvo); });
    video.addEventListener('pause', function () { if (ultimoAlvo) estadoCursor(ultimoAlvo); });
    /* o fundo troca embaixo do ponto quando a página rola */
    window.addEventListener('scroll', function () {
      if (mx < 0 || conferindo) return;
      conferindo = true;
      requestAnimationFrame(function () {
        conferindo = false;
        var el = d.elementFromPoint(mx, my);
        if (el && el !== cursor && !cursor.contains(el)) { ultimoAlvo = el; estadoCursor(el); }
      });
    }, { passive: true });
    d.documentElement.addEventListener('mouseleave', function () { cursor.classList.add('is-fora'); });
  }
})();
