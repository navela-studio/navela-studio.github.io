/* Demo estática do template de corretor (V8.2) — reproduz no navegador o que o SSR da Wix fazia
   com ?paleta= e ?abertura=, e os filtros de /imoveis. Gerado para hospedagem estática externa. */
(function () {
  'use strict';
  var D = window.__DEMO_ESTATICO__ || {};
  var PALETAS = D.paletas || {};
  var ABERTURAS = D.aberturas || {};
  var q = new URLSearchParams(location.search);
  var paleta = q.get('paleta');
  if (!paleta || !Object.prototype.hasOwnProperty.call(PALETAS, paleta)) paleta = null;

  function ehInterno(href) {
    return href && href.charAt(0) === '/' && href.charAt(1) !== '/';
  }

  function comPaleta(href) {
    if (!paleta || !ehInterno(href)) return href;
    var hash = '';
    var i = href.indexOf('#');
    if (i >= 0) { hash = href.slice(i); href = href.slice(0, i); }
    var qi = href.indexOf('?');
    var path = qi >= 0 ? href.slice(0, qi) : href;
    var p = new URLSearchParams(qi >= 0 ? href.slice(qi + 1) : '');
    p.set('paleta', paleta);
    return path + '?' + p.toString().replace(/%26/g, '&') + hash;
  }

  function aplicarPaleta() {
    if (!paleta) return;
    var p = PALETAS[paleta];
    var html = document.documentElement;
    html.setAttribute('style', '--destaque:' + p.destaque + ';--destaque-hover:' + p.destaqueHover + ';--escuro:' + p.escuro);
    html.setAttribute('data-paleta', paleta);
    var ico = document.querySelector('link[rel="icon"]');
    if (ico) {
      ico.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="' + p.destaque + '"/><g fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"><path d="M6.5 15.5 16 7.5l9.5 8"/><path d="M9.5 13.5V24.5h13V13.5"/><path d="M14 24.5v-5.5h4v5.5"/></g></svg>'
      ));
    }
  }

  function propagarPaleta() {
    if (!paleta) return;
    document.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (ehInterno(h)) a.setAttribute('href', comPaleta(h));
    });
    document.querySelectorAll('form[method="get" i]').forEach(function (f) {
      var action = f.getAttribute('action') || '';
      if (!ehInterno(action)) return;
      if (!f.querySelector('input[type="hidden"][name="paleta"]')) {
        var inp = document.createElement('input');
        inp.type = 'hidden';
        inp.name = 'paleta';
        inp.value = paleta;
        var acoes = f.querySelector('.filtro-acoes');
        if (acoes) f.insertBefore(inp, acoes); else f.appendChild(inp);
      }
    });
    // Link de compartilhar do imóvel: a URL atual inclui ?paleta= no SSR.
    document.querySelectorAll('a[href^="https://wa.me/?text="]').forEach(function (a) {
      var href = a.getAttribute('href');
      var txt = new URL(href).searchParams.get('text') || '';
      if (txt.indexOf('paleta=') < 0) {
        var novo = txt + (txt.indexOf('?') >= 0 ? '&' : '?') + 'paleta=' + paleta;
        a.setAttribute('href', 'https://wa.me/?text=' + encodeURIComponent(novo));
      }
    });
  }

  function aplicarAbertura() {
    var nome = q.get('abertura');
    if (!nome || !Object.prototype.hasOwnProperty.call(ABERTURAS, nome)) return;
    var a = ABERTURAS[nome];
    var hero = document.querySelector('[data-abertura-video]');
    if (!hero) return;
    hero.setAttribute('data-video-src', a.video);
    hero.setAttribute('data-video-mobile-src', a.videoMobile);
    hero.setAttribute('data-poster-src', a.primeiroQuadro);
    var img = hero.querySelector('img.hero-fundo-img');
    if (img) { img.setAttribute('src', a.primeiroQuadro); img.setAttribute('alt', a.alt); }
    var video = hero.querySelector('video[data-abertura-el]');
    if (video) video.setAttribute('poster', a.primeiroQuadro);
    var pre = document.querySelector('link[rel="preload"][as="image"]');
    if (pre) pre.setAttribute('href', a.primeiroQuadro);
  }

  // ---- /imoveis: filtros ---------------------------------------------------------------------------
  var INTENCOES = ['destaques', 'lancamentos', 'frente-mar', 'alugar'];
  function casaIntencao(im, it) {
    if (it === 'destaques') return im.destaque;
    if (it === 'lancamentos') return im.lancamento;
    if (it === 'frente-mar') return im.frenteMar;
    return im.aluguel;
  }
  function normalizar(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function filtrar(lista, f) {
    var termo = f.busca ? normalizar(f.busca.trim()) : '';
    var r = lista.filter(function (im) {
      if (f.bairro && im.bairro !== f.bairro) return false;
      if (f.tipo && im.tipo !== f.tipo) return false;
      if (f.finalidade && im.finalidade.toLowerCase() !== f.finalidade.toLowerCase()) return false;
      if (f.intencao && !casaIntencao(im, f.intencao)) return false;
      if (f.precoMax !== undefined && f.precoMax > 0 && (im.preco === undefined || im.preco > f.precoMax)) return false;
      if (f.quartosMin !== undefined && f.quartosMin > 0 && (im.quartos === undefined || im.quartos < f.quartosMin)) return false;
      if (termo) {
        var alvo = normalizar([im.titulo, im.bairro, im.tipo, im.codigo, im.descricao].filter(Boolean).join(' '));
        if (alvo.indexOf(termo) < 0) return false;
      }
      return true;
    });
    if (f.ordem === 'menor-preco') return r.slice().sort(function (a, b) { return (a.preco === undefined ? Number.MAX_SAFE_INTEGER : a.preco) - (b.preco === undefined ? Number.MAX_SAFE_INTEGER : b.preco); });
    if (f.ordem === 'maior-preco') return r.slice().sort(function (a, b) { return (b.preco === undefined ? -1 : b.preco) - (a.preco === undefined ? -1 : a.preco); });
    if (f.ordem === 'recentes') return r.slice().sort(function (a, b) { return b.criado - a.criado; });
    return r;
  }

  function aplicarFiltros() {
    var form = document.querySelector('form.filtro');
    var dados = D.imoveis || [];
    if (!form || !document.querySelector('section.pg-lista')) return;
    var bairro = (q.get('bairro') || '').trim();
    var tipo = (q.get('tipo') || '').trim();
    var intencaoQ = (q.get('intencao') || '').trim();
    var finalidade = (q.get('finalidade') || '').trim();
    var busca = (q.get('busca') || '').trim();
    var precoMaxNum = Number(q.get('precoMax') || '');
    var precoMax = isFinite(precoMaxNum) && precoMaxNum > 0 ? precoMaxNum : undefined;
    var quartosMinNum = Number(q.get('quartosMin') || '');
    var quartosMin = isFinite(quartosMinNum) && quartosMinNum > 0 ? quartosMinNum : undefined;
    var ordemQ = (q.get('ordem') || '').trim();
    var ordem = ['menor-preco', 'maior-preco', 'recentes'].indexOf(ordemQ) >= 0 ? ordemQ : 'relevancia';
    var intencao = INTENCOES.indexOf(intencaoQ) >= 0 ? intencaoQ : undefined;
    var filtrando = Boolean(bairro || tipo || intencao || finalidade || precoMax || quartosMin || busca || ordem !== 'relevancia');
    var lista = filtrar(dados, { bairro: bairro, tipo: tipo, intencao: intencao, finalidade: finalidade, precoMax: precoMax, quartosMin: quartosMin, ordem: ordem, busca: busca });
    var limparHref = comPaleta('/imoveis');

    // selects
    function setSel(nome, valor) {
      var s = form.querySelector('select[name="' + nome + '"]');
      if (!s) return;
      Array.prototype.forEach.call(s.options, function (o) { o.selected = o.value === valor; if (o.value === valor) o.setAttribute('selected', ''); else o.removeAttribute('selected'); });
      s.value = valor;
    }
    setSel('bairro', bairro);
    setSel('tipo', tipo);
    setSel('quartosMin', quartosMin ? String(quartosMin) : '');
    setSel('ordem', ordem);
    var buscaEl = form.querySelector('input[name="busca"]');
    if (buscaEl) { buscaEl.value = busca; if (busca) buscaEl.setAttribute('value', busca); else buscaEl.removeAttribute('value'); }

    // faixas de preço (aluguel x venda)
    var alugar = finalidade.toLowerCase().indexOf('alug') === 0 || intencao === 'alugar';
    var faixas = alugar
      ? [[3000, 'Até R$ 3.000/mês'], [5000, 'Até R$ 5.000/mês'], [8000, 'Até R$ 8.000/mês'], [15000, 'Até R$ 15.000/mês']]
      : [[500000, 'Até R$ 500 mil'], [900000, 'Até R$ 900 mil'], [1500000, 'Até R$ 1,5 mi'], [2500000, 'Até R$ 2,5 mi'], [4000000, 'Até R$ 4 mi']];
    var sp = form.querySelector('select[name="precoMax"]');
    if (sp) {
      sp.innerHTML = '<option value="">Qualquer valor</option>' + faixas.map(function (f) { return '<option value="' + f[0] + '">' + f[1] + '</option>'; }).join('');
      setSel('precoMax', precoMax ? String(precoMax) : '');
    }

    // hidden finalidade / intencao (antes do hidden paleta, como no SSR)
    Array.prototype.forEach.call(form.querySelectorAll('input[type="hidden"][name="finalidade"], input[type="hidden"][name="intencao"]'), function (n) { n.remove(); });
    var antes = form.querySelector('input[type="hidden"][name="paleta"]') || form.querySelector('label.campo');
    if (finalidade) { var hf = document.createElement('input'); hf.type = 'hidden'; hf.name = 'finalidade'; hf.value = finalidade; form.insertBefore(hf, antes); }
    if (intencao) { var hi = document.createElement('input'); hi.type = 'hidden'; hi.name = 'intencao'; hi.value = intencao; form.insertBefore(hi, antes); }

    // botão limpar
    var acoes = form.querySelector('.filtro-acoes');
    if (acoes) {
      var limpar = acoes.querySelector('a.btn-contorno');
      if (filtrando && !limpar) {
        limpar = document.createElement('a');
        limpar.className = 'btn btn-contorno';
        limpar.textContent = 'Limpar';
        acoes.appendChild(document.createTextNode(' '));
        acoes.appendChild(limpar);
      }
      if (limpar) { if (filtrando) limpar.setAttribute('href', limparHref); else limpar.remove(); }
    }

    // abas
    function hrefAba(opts) {
      var p = new URLSearchParams();
      if (bairro) p.set('bairro', bairro);
      if (tipo) p.set('tipo', tipo);
      if (quartosMin) p.set('quartosMin', String(quartosMin));
      if (ordem !== 'relevancia') p.set('ordem', ordem);
      if (opts.finalidade) p.set('finalidade', opts.finalidade);
      if (opts.intencao) p.set('intencao', opts.intencao);
      if (paleta) p.set('paleta', paleta);
      var s = p.toString();
      return s ? '/imoveis?' + s : '/imoveis';
    }
    document.querySelectorAll('nav.atalhos a').forEach(function (a) {
      var base = new URL(a.getAttribute('href'), location.origin);
      var fin = base.searchParams.get('finalidade') || '';
      var it = base.searchParams.get('intencao') || '';
      var ativo;
      if (!fin && !it) ativo = !finalidade && !intencao;
      else if (fin) ativo = finalidade.toLowerCase() === fin.toLowerCase() && !intencao && !(fin.toLowerCase() === 'aluguel' && intencao === 'alugar');
      else ativo = intencao === it;
      if (fin.toLowerCase() === 'venda') ativo = finalidade.toLowerCase() === 'venda' && !intencao;
      a.setAttribute('href', hrefAba({ finalidade: fin || undefined, intencao: it || undefined }));
      if (ativo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });

    // contagem
    var cont = document.querySelector('p.pg-contagem');
    if (cont) cont.textContent = lista.length + ' ' + (lista.length === 1 ? 'imóvel' : 'imóveis') + (filtrando ? ' com os filtros atuais' : '');

    // lista
    var sec = document.querySelector('section.pg-lista .wrap');
    var grade = sec.querySelector('.im-grade');
    var vazio = sec.querySelector('.vazio');
    var cards = {};
    (grade ? Array.prototype.slice.call(grade.querySelectorAll('article.im')) : []).forEach(function (c) {
      var l = c.querySelector('a.im-link');
      var slug = l ? (l.getAttribute('href') || '').split('?')[0].split('#')[0].replace(/\/$/, '').split('/').pop() : '';
      cards[slug] = c;
    });
    if (!grade) {
      grade = document.createElement('div');
      grade.className = 'im-grade';
    }
    if (lista.length === 0) {
      if (grade.parentNode) grade.parentNode.removeChild(grade);
      if (!vazio) {
        vazio = document.createElement('div');
        vazio.className = 'vazio';
        var wa = 'https://wa.me/' + (D.waNumero || '') + '?text=' + encodeURIComponent('Olá, ' + (D.primeiroNome || '') + '! Estou procurando imóvel e gostaria de passar o perfil do que preciso.');
        vazio.innerHTML = '<p class="aviso">' + (filtrando ? 'Nenhum imóvel encontrado com esses filtros. Tente ampliar a busca ou me diga o que precisa.' : 'Nenhum imóvel publicado no momento. Fale comigo pelo WhatsApp.') + '</p>' +
          '<div class="vazio-acoes">' + (filtrando ? '<a class="btn btn-contorno" href="' + limparHref + '">Ver todos</a>' : '') +
          '<a class="btn btn-principal" href="' + wa + '" target="_blank" rel="noopener" data-evento="clique_whatsapp" data-origem="imoveis_vazio">Pedir opções no WhatsApp</a></div>';
        sec.insertBefore(vazio, sec.querySelector('.imoveis-recuperacao'));
      }
    } else {
      if (vazio) vazio.remove();
      lista.forEach(function (im) { if (cards[im.slug]) grade.appendChild(cards[im.slug]); });
      Object.keys(cards).forEach(function (s) {
        if (!lista.some(function (im) { return im.slug === s; })) cards[s].remove();
      });
      if (!grade.parentNode) sec.insertBefore(grade, sec.querySelector('.imoveis-recuperacao'));
    }
  }

  aplicarPaleta();
  function pronto() {
    aplicarAbertura();
    propagarPaleta();
    try { aplicarFiltros(); } catch (e) { console.error('[demo-estatico]', e); }
  }
  // Roda assim que o HTML terminar de ser lido, antes dos scripts de módulo (defer), para a abertura
  // certa já estar nos data-attributes quando aberturaVideo.ts iniciar.
  // Este script é incluído sem defer/module logo antes de </body>: o DOM acima já existe e os
  // scripts type=module (defer) ainda não rodaram.
  pronto();
})();
