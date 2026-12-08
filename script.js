/* =====================================================================
   Studio Rubia Carneiro. JavaScript puro + Lenis (rolagem suave, lenis.min.js)
   ===================================================================== */
'use strict';

/* ---------- CONFIGURAÇÃO ----------
   Para trocar o número do WhatsApp, altere SÓ esta linha
   (DDI 55 + DDD + número, apenas dígitos). Todos os botões do site usam ela. */
const CONFIG = {
  whatsapp: '5541988129097',
  mensagemGeral: 'Olá! Vim pelo site e gostaria de agendar um horário.',
};

document.documentElement.classList.add('js');

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- ROLAGEM SUAVE (Lenis) ----------
   Desligada para quem pede menos movimento ou se o lenis.min.js não carregar. */
const lenis = (!menosMovimento && window.Lenis) ? new Lenis({ autoRaf: true, lerp: 0.1 }) : null;

/* ---------- MENU ENCOLHE AO ROLAR ---------- */
{
  const topo = $('#topo');
  let ultimoY = scrollY;
  const ajustar = () => {
    const y = scrollY;
    topo.classList.toggle('encolhido', y > 120);
    // some ao descer, volta ao subir (fica visível com o menu do celular aberto ou com foco de teclado dentro dele)
    const ocupado = $('#menu-principal').classList.contains('aberto') || topo.querySelector(':focus-visible');
    if (y <= 120 || y < ultimoY - 4 || ocupado) topo.classList.remove('escondido');
    else if (y > ultimoY + 4) topo.classList.add('escondido');
    if (Math.abs(y - ultimoY) > 4) ultimoY = y;
  };
  addEventListener('scroll', ajustar, { passive: true });
  ajustar();
}

function rolarAte(el, centro = false) {
  // altura do menu já encolhido (no computador ele é fixo e diminui ao rolar)
  const topo = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-altura'));
  const offset = centro ? -(innerHeight - el.offsetHeight) / 2 : -(topo + 12);
  // resize(): abrir um dropdown muda a altura da página e o Lenis pode estar com o limite antigo
  if (lenis) { lenis.resize(); lenis.scrollTo(el, { offset }); }
  else el.scrollIntoView({ behavior: menosMovimento ? 'auto' : 'smooth', block: centro ? 'center' : 'start' });
}

// Links internos (#servicos, #agendar...) passam pelo Lenis; o "Pular para o conteúdo" segue nativo para mover o foco
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!lenis || !a || e.defaultPrevented || a.matches('.pular-link')) return;
  const href = a.getAttribute('href');
  const alvo = href.length > 1 && document.getElementById(href.slice(1));
  if (!alvo) return;
  e.preventDefault();
  rolarAte(alvo);
  history.replaceState(null, '', href);
});

function linkWhatsApp(texto) {
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
}

function abrirWhatsApp(texto) {
  // Um <a> clicado dentro do gesto do usuário não é bloqueado como pop-up
  const a = document.createElement('a');
  a.href = linkWhatsApp(texto);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function criarIcone(id) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', `icone icone-${id}`);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', `#i-${id}`);
  svg.appendChild(use);
  return svg;
}

/* ---------- SPLASH ----------
   A animação e o fim dela são feitos no CSS (some sozinha mesmo sem JS).
   Aqui: pular com clique/tecla, lembrar na visita e tirar do DOM ao terminar. */
(function splash() {
  const primeira = $('#splash');
  if (!primeira) return;
  const molde = primeira.cloneNode(true); // cópia limpa para repetir a abertura
  const raiz = document.documentElement;

  function rodar(el) {
    const remover = () => { if (el.isConnected) el.remove(); };
    const pular = () => el.classList.add('saindo');
    el.addEventListener('animationend', (e) => {
      if (e.target === el && e.animationName === 'splash-sai') remover();
    });
    el.addEventListener('click', pular);
    window.addEventListener('keydown', pular, { once: true });
    setTimeout(remover, 6000); // garantia extra
  }

  if (raiz.classList.contains('sem-splash')) primeira.remove();
  else {
    try { sessionStorage.setItem('rc-splash-vista', '1'); } catch (e) { /* navegação privada */ }
    rodar(primeira);
  }

  // Logo do menu: volta ao topo e mostra a abertura de novo
  $('.topo-marca').addEventListener('click', (e) => {
    e.preventDefault();
    $('#splash')?.remove();
    raiz.classList.remove('sem-splash');
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
    history.replaceState(null, '', location.pathname + location.search);
    const el = molde.cloneNode(true);
    document.body.prepend(el);
    rodar(el);
  });
})();

/* ---------- LINKS DO WHATSAPP (todos a partir da constante) ---------- */
$$('[data-wa]').forEach((a) => {
  const tipo = a.dataset.wa;
  let texto = CONFIG.mensagemGeral;
  if (tipo === 'categoria') texto = `Olá! Vim pelo site e gostaria de agendar um serviço de ${a.dataset.categoriaNome}.`;
  if (tipo === 'duvida') texto = 'Olá! Vim pelo site e tenho uma dúvida.';
  a.href = linkWhatsApp(texto);
});

/* ---------- MENU (celular) ---------- */
(function menu() {
  const botao = $('.menu-botao');
  const nav = $('#menu-principal');
  if (!botao || !nav) return;

  const definir = (aberto) => {
    botao.setAttribute('aria-expanded', String(aberto));
    nav.classList.toggle('aberto', aberto);
  };
  botao.addEventListener('click', () => definir(botao.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) definir(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('aberto')) { definir(false); botao.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('aberto') && !e.target.closest('.topo')) definir(false);
  });
  window.matchMedia('(min-width: 761px)').addEventListener('change', () => definir(false));

  // Marca no menu a seção que está na tela
  const links = $$('.menu ul a');
  const secoes = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => {
        if (a.getAttribute('href') === `#${en.target.id}`) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secoes.forEach((s) => obs.observe(s));
})();

/* =====================================================================
   SERVIÇOS + PEDIDO DE HORÁRIO
   O catálogo (HTML) é a fonte única: o seletor do formulário é gerado a
   partir dele, e escolher em um lugar marca no outro.
   ===================================================================== */
const selecionados = new Set();     // ids dos serviços escolhidos, na ordem
const servicos = new Map();         // id -> { id, nome, categoria, botao, checkbox }

$$('.servico[data-servico]').forEach((li) => {
  const id = li.dataset.servico;
  const nome = $('.servico-nome', li).textContent.trim();
  const categoria = li.closest('[data-categoria]').dataset.categoria;

  const acoes = document.createElement('div');
  acoes.className = 'servico-acoes';

  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'adicionar';
  botao.setAttribute('aria-pressed', 'false');
  botao.append(criarIcone('mais'), criarIcone('check'));
  botao.addEventListener('click', () => alternar(id));
  acoes.appendChild(botao);
  li.appendChild(acoes);

  servicos.set(id, { id, nome, categoria, botao, checkbox: null });
});

/* --- Seletor do formulário: abas por categoria + chips --- */
(function montarSeletor() {
  const abas = $('#abas');
  const paineis = $('#paineis');
  const categorias = [...new Set([...servicos.values()].map((s) => s.categoria))];

  categorias.forEach((cat, i) => {
    const slug = `cat-${i}`;
    const aba = document.createElement('button');
    aba.type = 'button';
    aba.className = 'aba';
    aba.id = `aba-${slug}`;
    aba.setAttribute('role', 'tab');
    aba.setAttribute('aria-controls', `painel-${slug}`);
    aba.setAttribute('aria-selected', String(i === 0));
    aba.tabIndex = i === 0 ? 0 : -1;
    aba.dataset.categoria = cat;
    const rotulo = document.createElement('span');
    rotulo.textContent = cat;
    const qtd = document.createElement('span');
    qtd.className = 'aba-qtd';
    qtd.hidden = true;
    aba.append(rotulo, qtd);
    abas.appendChild(aba);

    const painel = document.createElement('div');
    painel.className = 'painel-opcoes';
    painel.id = `painel-${slug}`;
    painel.setAttribute('role', 'tabpanel');
    painel.setAttribute('aria-labelledby', aba.id);
    painel.hidden = i !== 0;

    [...servicos.values()].filter((s) => s.categoria === cat).forEach((s) => {
      const label = document.createElement('label');
      label.className = 'opcao opcao--servico';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'servicos';
      input.value = s.id;
      input.addEventListener('change', () => alternar(s.id, input.checked));
      const span = document.createElement('span');
      span.textContent = s.nome;
      label.append(input, span);
      painel.appendChild(label);
      s.checkbox = input;
    });
    paineis.appendChild(painel);
  });

  const listaAbas = $$('.aba', abas);
  const ativar = (aba, focar) => {
    listaAbas.forEach((a) => {
      const ativa = a === aba;
      a.setAttribute('aria-selected', String(ativa));
      a.tabIndex = ativa ? 0 : -1;
      $(`#${a.getAttribute('aria-controls')}`).hidden = !ativa;
    });
    if (focar) aba.focus();
  };
  abas.addEventListener('click', (e) => {
    const aba = e.target.closest('.aba');
    if (aba) ativar(aba);
  });
  abas.addEventListener('keydown', (e) => {
    const i = listaAbas.indexOf(document.activeElement);
    if (i < 0) return;
    let novo = null;
    if (e.key === 'ArrowRight') novo = listaAbas[(i + 1) % listaAbas.length];
    if (e.key === 'ArrowLeft') novo = listaAbas[(i - 1 + listaAbas.length) % listaAbas.length];
    if (e.key === 'Home') novo = listaAbas[0];
    if (e.key === 'End') novo = listaAbas[listaAbas.length - 1];
    if (novo) { e.preventDefault(); ativar(novo, true); }
  });
})();

const anuncio = $('#anuncio');

function alternar(id, ligar) {
  const s = servicos.get(id);
  if (!s) return;
  const vaiLigar = ligar ?? !selecionados.has(id);
  if (vaiLigar) selecionados.add(id); else selecionados.delete(id);
  anuncio.textContent = vaiLigar ? `${s.nome} adicionado ao pedido.` : `${s.nome} removido do pedido.`;
  renderizar();
  if (selecionados.size) limparErro('campo-servicos');
}

function renderizar() {
  // Catálogo e checkboxes
  servicos.forEach((s) => {
    const ativo = selecionados.has(s.id);
    s.botao.setAttribute('aria-pressed', String(ativo));
    s.botao.setAttribute('aria-label', ativo ? `Remover ${s.nome} do pedido` : `Adicionar ${s.nome} ao pedido`);
    if (s.checkbox) s.checkbox.checked = ativo;
  });

  // Lista de selecionados (com remover)
  const lista = $('#selecionados-lista');
  lista.replaceChildren(...[...selecionados].map((id) => {
    const s = servicos.get(id);
    const li = document.createElement('li');
    li.className = 'etiqueta';
    const nome = document.createElement('span');
    nome.textContent = s.nome;
    const remover = document.createElement('button');
    remover.type = 'button';
    remover.setAttribute('aria-label', `Remover ${s.nome}`);
    remover.appendChild(criarIcone('x'));
    remover.addEventListener('click', () => {
      alternar(id, false);
      (lista.querySelector('button') || s.checkbox).focus(); // não perde o foco
    });
    li.append(nome, remover);
    return li;
  }));
  const n = selecionados.size;
  $('#contador').textContent = n;
  $('#selecionados-vazio').hidden = n > 0;
  $('#selecionados').classList.toggle('tem-itens', n > 0);

  // Contagem por aba
  $$('.aba').forEach((aba) => {
    const qtd = [...selecionados].filter((id) => servicos.get(id).categoria === aba.dataset.categoria).length;
    const badge = $('.aba-qtd', aba);
    badge.textContent = qtd;
    badge.hidden = qtd === 0;
  });

  // Atalho flutuante
  const pill = $('#pedido-flutuante');
  pill.hidden = n === 0;
  $('#pedido-contador').textContent = n;
  $('#pedido-texto').textContent = n === 1 ? 'serviço no seu pedido · continuar' : 'serviços no seu pedido · continuar';
}

/* O atalho flutuante some quando o formulário já está na tela */
new IntersectionObserver(([en]) => {
  $('#pedido-flutuante').classList.toggle('oculto', en.isIntersecting);
}, { threshold: 0.15 }).observe($('#agendar'));

/* ---------- VALIDAÇÃO E ENVIO ---------- */
const form = $('#form-agendamento');
const caixaErros = $('#form-erros');

const CAMPOS = {
  'campo-nome': { erro: '#nome-erro', foco: () => $('#nome') },
  'campo-servicos': { erro: '#servicos-erro', foco: () => $('.aba[aria-selected="true"]') },
  'campo-dia': { erro: '#dia-erro', foco: () => $('input[name="dia"]') },
  'campo-turno': { erro: '#turno-erro', foco: () => $('input[name="turno"]') },
};

function mostrarErro(campoId, msg) {
  const campo = $(`#${campoId}`);
  const p = $(CAMPOS[campoId].erro);
  campo.classList.remove('com-erro');
  void campo.offsetWidth; // reinicia a animação
  campo.classList.add('com-erro');
  p.textContent = msg;
  p.hidden = false;
  if (campoId === 'campo-nome') $('#nome').setAttribute('aria-invalid', 'true');
}

function limparErro(campoId) {
  const campo = $(`#${campoId}`);
  if (!campo.classList.contains('com-erro')) return;
  campo.classList.remove('com-erro');
  const p = $(CAMPOS[campoId].erro);
  p.textContent = '';
  p.hidden = true;
  if (campoId === 'campo-nome') $('#nome').removeAttribute('aria-invalid');
  // Atualiza o resumo
  const item = caixaErros.querySelector(`[data-campo="${campoId}"]`);
  if (item) item.remove();
  if (!caixaErros.querySelector('li')) caixaErros.hidden = true;
}

$('#nome').addEventListener('input', (e) => { if (e.target.value.trim().length >= 2) limparErro('campo-nome'); });
$$('input[name="dia"]').forEach((r) => r.addEventListener('change', () => limparErro('campo-dia')));
$$('input[name="turno"]').forEach((r) => r.addEventListener('change', () => limparErro('campo-turno')));

caixaErros.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-campo]');
  if (!a) return;
  e.preventDefault();
  const alvo = CAMPOS[a.dataset.campo].foco();
  alvo.focus({ preventScroll: true });
  rolarAte($(`#${a.dataset.campo}`), true);
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  $('#form-sucesso').textContent = '';

  const nome = $('#nome').value.trim().replace(/\s+/g, ' ');
  const dia = form.elements.dia.value;
  const turno = form.elements.turno.value;
  const obs = $('#obs').value.trim();

  const erros = [];
  if (nome.length < 2) erros.push(['campo-nome', 'Informe seu nome.']);
  if (!selecionados.size) erros.push(['campo-servicos', 'Escolha pelo menos um serviço.']);
  if (!dia) erros.push(['campo-dia', 'Escolha o dia de preferência.']);
  if (!turno) erros.push(['campo-turno', 'Escolha o turno de preferência.']);

  Object.keys(CAMPOS).forEach(limparErro);

  if (erros.length) {
    const ul = $('ul', caixaErros);
    ul.replaceChildren(...erros.map(([campoId, msg]) => {
      mostrarErro(campoId, msg);
      const li = document.createElement('li');
      li.dataset.campo = campoId;
      const a = document.createElement('a');
      a.href = `#${campoId}`;
      a.dataset.campo = campoId;
      a.textContent = msg;
      li.appendChild(a);
      return li;
    }));
    caixaErros.hidden = false;
    caixaErros.setAttribute('role', 'alert');
    caixaErros.focus({ preventScroll: true });
    rolarAte(caixaErros, true);
    return;
  }

  caixaErros.hidden = true;

  const linhas = [
    'Olá! Vim pelo site e gostaria de agendar um horário.',
    '',
    `*Nome:* ${nome}`,
    '',
    '*Serviços:*',
    ...[...selecionados].map((id) => `• ${servicos.get(id).nome}`),
    '',
    `*Dia de preferência:* ${dia}`,
    `*Turno de preferência:* ${turno}`,
  ];
  if (obs) linhas.push(`*Observações:* ${obs.replace(/\s+/g, ' ')}`);
  linhas.push('', 'Quais horários vocês têm disponíveis?');

  abrirWhatsApp(linhas.join('\n'));
  $('#form-sucesso').textContent = 'O WhatsApp abriu com o seu pedido. Revise e envie por lá.';
});

/* ---------- GALERIA: REEL CURVO + FOTO AMPLIADA ----------
   Os cards correm sozinhos em loop; dá para arrastar (mouse ou dedo) e usar as setas.
   Os das pontas giram e crescem, como se estivessem por dentro de um cilindro. */
(function galeria() {
  const reel = $('.reel');
  if (!reel) return;
  const trilho = $('.reel-trilho', reel);
  const originais = [...trilho.children];
  const total = originais.length;

  originais.forEach((card, i) => {
    card.dataset.indice = i;
    card.setAttribute('aria-label', `Ampliar foto: ${$('img', card).alt}`);
  });

  // Cópias antes e depois, para o loop não ter fim visível (escondidas de leitores de tela)
  const duplicar = () => originais.map((c) => {
    const k = c.cloneNode(true);
    k.setAttribute('aria-hidden', 'true');
    k.tabIndex = -1;
    $('img', k).loading = 'eager';
    return k;
  });
  trilho.prepend(...duplicar());
  trilho.append(...duplicar());
  const cards = [...trilho.children];

  let larguraSet = 0, passo = 0, pos = 0, alvo = 0, pausado = false;
  const velocidade = 0.035; // px por ms (gira mesmo com animações reduzidas: pedido do cliente)
  // Abertura: 1 = todos os cards empilhados no centro, 0 = abertos no reel
  let junta = 1;
  let abrindo = true;
  let cardCentral = null, menorD = Infinity;

  function medir() {
    const gap = parseFloat(getComputedStyle(trilho).columnGap) || 0;
    passo = originais[0].offsetWidth + gap;
    larguraSet = passo * total;
  }

  function desenhar() {
    if (!larguraSet) return;
    const x = ((pos % larguraSet) + larguraSet) % larguraSet;
    trilho.style.transform = `translate3d(${-(larguraSet + x)}px,0,0)`;
    const r = reel.getBoundingClientRect();
    const meio = r.left + r.width / 2;
    const meia = r.width / 2;
    menorD = Infinity;
    cards.forEach((c, i) => {
      const centro = r.left + i * passo + passo / 2 - (larguraSet + x);
      const d = Math.max(-1.3, Math.min(1.3, (centro - meio) / meia));
      c.style.setProperty('--rot', `${(-d * 24 * (1 - junta)).toFixed(2)}deg`);
      c.style.setProperty('--esc', (1 + d * d * 0.13 * (1 - junta)).toFixed(3));
      c.style.setProperty('--junta', `${((meio - centro) * junta).toFixed(1)}px`);
      // durante a abertura, o card do meio fica por cima e os de fora aparecem aos poucos
      c.style.opacity = junta ? Math.max(0, 1 - junta * Math.min(1, Math.abs(d) * 4)).toFixed(3) : '';
      // em 3D o z-index não vale: o card do meio vem para a frente no eixo Z
      c.style.setProperty('--z', `${(junta * (1 - Math.min(1, Math.abs(d))) * 60).toFixed(1)}px`);
      if (Math.abs(d) < menorD) { menorD = Math.abs(d); cardCentral = c; }
    });
  }

  let arrastando = false, inicioX = 0, inicioAlvo = 0, moveu = false;
  let visivel = false;
  let ultimo = performance.now();
  function animar(t) {
    const dt = Math.min(50, t - ultimo);
    ultimo = t;
    if (!pausado && !arrastando && !abrindo) alvo += velocidade * dt;
    pos += (alvo - pos) * 0.12;
    desenhar();
    if (visivel) requestAnimationFrame(animar);
  }
  // Só anima quando a galeria está na tela (economiza bateria)
  new IntersectionObserver(([en]) => {
    const antes = visivel;
    visivel = en.isIntersecting;
    if (visivel && !antes) { ultimo = performance.now(); requestAnimationFrame(animar); }
  }).observe(reel);

  // Arrastar
  reel.addEventListener('pointerdown', (e) => {
    arrastando = true; moveu = false;
    inicioX = e.clientX; inicioAlvo = alvo;
  });
  reel.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    const dx = e.clientX - inicioX;
    if (!moveu && Math.abs(dx) > 6) {
      moveu = true;
      reel.classList.add('arrastando');
      reel.setPointerCapture(e.pointerId); // só captura quando vira arrasto, para o clique abrir a foto
    }
    if (moveu) { alvo = inicioAlvo - dx; pos = alvo; }
  });
  const soltar = () => { arrastando = false; reel.classList.remove('arrastando'); };
  reel.addEventListener('pointerup', soltar);
  reel.addEventListener('pointercancel', soltar);

  // Pausa com o mouse em cima ou com foco do teclado
  reel.addEventListener('mouseenter', () => { pausado = true; });
  reel.addEventListener('mouseleave', () => { pausado = false; });
  reel.addEventListener('focusin', (e) => {
    pausado = true;
    // traz para o centro o card focado pelo teclado
    const i = cards.indexOf(e.target.closest('.reel-card'));
    if (i >= 0) {
      const r = reel.getBoundingClientRect();
      alvo = i * passo + passo / 2 - larguraSet - r.width / 2;
    }
  });
  reel.addEventListener('focusout', () => { pausado = false; });

  // Setas: anda um card, encaixado
  $$('.reel-seta').forEach((b) => {
    b.addEventListener('click', () => {
      alvo = Math.round(alvo / passo) * passo + Number(b.dataset.dir) * passo;
    });
  });

  medir();
  window.addEventListener('resize', medir);
  window.addEventListener('load', medir);

  /* Abertura (uma vez, quando a galeria aparece): um card no centro embaralha as fotos,
     cresce e os outros se abrem para os lados; depois o reel segue girando. */
  {
    const fotos = originais.map((c) => $('img', c).src);
    fotos.forEach((src) => { const pre = new Image(); pre.src = src; });
    let capa = null, rodando = false;

    // Deixa tudo pronto (cards empilhados e escondidos, capa pequena) para a próxima vez que a galeria aparecer
    const preparar = () => {
      capa?.remove();
      capa = document.createElement('div');
      capa.className = 'reel-abertura';
      capa.setAttribute('aria-hidden', 'true');
      capa.appendChild(Object.assign(document.createElement('img'), { alt: '', src: fotos[0] }));
      reel.appendChild(capa);
      reel.classList.add('fechado');
      junta = 1; abrindo = true;
      desenhar();
    };

    const abrir = () => {
      rodando = true;
      const capaImg = $('img', capa);
      reel.classList.add('abrindo');
      let n = 0;
      const troca = setInterval(() => { capaImg.src = fotos[++n % fotos.length]; }, 110);
      setTimeout(() => {
        clearInterval(troca);
        desenhar();
        if (cardCentral) capaImg.src = $('img', cardCentral).src; // termina na foto que fica no centro
      }, 1300);
      setTimeout(() => {
        capa.classList.add('some');
        reel.classList.remove('fechado');
        const t0 = performance.now(), dur = 1300;
        const passo2 = (t) => {
          const k = Math.min(1, (t - t0) / dur);
          junta = (1 - k) ** 3; // ease-out
          if (!visivel) desenhar();
          if (k < 1) requestAnimationFrame(passo2);
          else {
            junta = 0; abrindo = false; rodando = false;
            reel.classList.remove('abrindo'); desenhar();
            capa.remove(); capa = null;
          }
        };
        requestAnimationFrame(passo2);
      }, 1700);
    };

    preparar();
    // Roda toda vez que a galeria entra na tela; ao sair por completo, se arma de novo
    new IntersectionObserver(([en]) => {
      if (rodando) return;
      if (en.intersectionRatio >= 0.5 && capa) abrir();
      else if (!en.isIntersecting && !capa) preparar();
    }, { threshold: [0, 0.5] }).observe(reel);
  }

  // Foto ampliada
  const zoom = $('#zoom');
  const img = $('#zoom-img');
  const legenda = $('#zoom-legenda');
  let atual = 0;

  const mostrar = (i) => {
    atual = (i + total) % total;
    const origem = $('img', originais[atual]);
    img.src = origem.currentSrc || origem.src;
    img.alt = origem.alt;
    legenda.textContent = `${origem.alt} · ${atual + 1} de ${total}`;
  };

  trilho.addEventListener('click', (e) => {
    const card = e.target.closest('.reel-card');
    if (!card || moveu) return; // foi arrasto, não clique
    mostrar(Number(card.dataset.indice));
    zoom.showModal();
    document.documentElement.style.overflow = 'hidden';
    lenis?.stop();
  });

  zoom.addEventListener('click', (e) => {
    const acao = e.target.closest('[data-acao]')?.dataset.acao;
    if (acao === 'fechar' || e.target === zoom) zoom.close();
    if (acao === 'anterior') mostrar(atual - 1);
    if (acao === 'proxima') mostrar(atual + 1);
  });
  zoom.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(atual - 1);
    if (e.key === 'ArrowRight') mostrar(atual + 1);
  });
  zoom.addEventListener('close', () => { document.documentElement.style.overflow = ''; lenis?.start(); });
})();

/* ---------- BRILHOS DOURADOS NO HERO ----------
   Pontinhos dourados subindo devagar. Só anima quando o hero está na tela. */
function iniciarBrilhos(canvas) {
  const ctx = canvas.getContext('2d');
  let brilhos = [];
  let larg = 0, alt = 0, ativo = false;

  const novo = (qualquerLugar) => ({
    x: Math.random() * larg,
    y: qualquerLugar ? Math.random() * alt : alt + 10,
    raio: Math.random() * 2.2 + 0.6,
    vel: Math.random() * 0.35 + 0.1,
    fase: Math.random() * Math.PI * 2,
    cor: Math.random() > 0.5 ? '239,227,191' : '214,186,120',
  });

  function ajustar() {
    const r = canvas.getBoundingClientRect();
    larg = r.width; alt = r.height;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = larg * dpr;
    canvas.height = alt * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const qtd = Math.min(70, Math.round(larg / 18));
    brilhos = Array.from({ length: qtd }, () => novo(true));
  }

  function desenhar(t) {
    if (!ativo) return;
    ctx.clearRect(0, 0, larg, alt);
    brilhos.forEach((b, i) => {
      b.y -= b.vel;
      b.x += Math.sin(t / 1500 + b.fase) * 0.25;
      if (b.y < -10) brilhos[i] = novo(false);
      const alfa = 0.4 + Math.sin(t / 500 + b.fase) * 0.3;
      ctx.beginPath();
      ctx.fillStyle = `rgba(${b.cor},${alfa})`;
      ctx.shadowColor = `rgba(${b.cor},.9)`;
      ctx.shadowBlur = 8;
      ctx.arc(b.x, b.y, b.raio, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(desenhar);
  }

  ajustar();
  new ResizeObserver(ajustar).observe(canvas.parentElement);
  new IntersectionObserver(([en]) => {
    const antes = ativo;
    ativo = en.isIntersecting;
    if (ativo && !antes) requestAnimationFrame(desenhar);
  }).observe(canvas);
}
if (!menosMovimento) $$('.brilhos').forEach(iniciarBrilhos);


/* ---------- APARECER AO ROLAR ---------- */
(function revelar() {
  const alvos = $$('.secao-cabeca, .categoria, .convenio, .agendar-texto, .formulario, .contato-info, .contato-mapa');
  if (menosMovimento || !('IntersectionObserver' in window)) return;
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('visivel');
      obs.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  alvos.forEach((el, i) => {
    el.classList.add('revelar');
    obs.observe(el);
  });
})();

$('#ano').textContent = new Date().getFullYear();
renderizar();
