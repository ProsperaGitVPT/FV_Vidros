'use strict';
/* =========================================================
   IDENTIFICAÇÃO DO VEÍCULO
   - Placa: procura vistorias anteriores do mesmo veículo neste aparelho.
   - Fabricante → Modelo → Ano pela Tabela FIPE (API pública parallelum.com.br,
     sem cadastro). As respostas ficam guardadas por 30 dias.
   - Sem internet ou se a FIPE falhar: preenchimento manual (campos de texto).
   Os valores continuam gravados nos mesmos campos de antes
   (veiculo.montadora, veiculo.modelo, veiculo.ano) + veiculo.fipe com os códigos.
   ========================================================= */
const FIPE_URL = 'https://parallelum.com.br/fipe/api/v1/carros';

async function fipe(caminho) {
  const k = 'fipe:' + caminho;
  try { const c = JSON.parse(localStorage.getItem(k)); if (c && Date.now() - c.t < 30 * 864e5) return c.d; } catch { /* cache inválido */ }
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(FIPE_URL + caminho, { signal: ctl.signal });
    if (!r.ok) throw new Error('FIPE ' + r.status);
    const d = await r.json();
    try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch { /* sem espaço: segue sem cache */ }
    return d;
  } finally { clearTimeout(t); }
}
const anoFipe = nome => { const a = String(nome || '').split(' ')[0]; return a === '32000' ? '0 km' : a; };

/* ---------- pesquisa inteligente (estilo Google) ---------- */
// normaliza: minúsculas, sem acentos, só letras/números
const normBusca = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// distância de edição pequena (tolera 1 letra trocada/faltando/sobrando)
function quase(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, dif = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++dif > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return dif + (a.length - i) + (b.length - j) <= 1;
}
// pontua um nome para a pesquisa; 0 = não combina
function pontuar(nome, q) {
  const n = normBusca(nome);
  if (!q) return 1;
  if (n === q) return 100;
  if (n.startsWith(q)) return 80;
  const palavras = n.split(' '), termos = q.split(' ');
  if (termos.every(t => n.includes(t))) return termos.every(t => palavras.some(p => p.startsWith(t))) ? 60 : 40;
  // pequenas variações de digitação (só com termos de 3+ letras)
  if (termos.every(t => n.includes(t) || (t.length >= 3 && palavras.some(p => quase(p.slice(0, t.length + 1), t) || quase(p.slice(0, t.length), t))))) return 20;
  return 0;
}
// destaca os trechos encontrados (ignorando acentos)
function destacar(nome, q) {
  if (!q) return esc(nome);
  const termos = q.split(' ').filter(Boolean);
  const chars = [...nome], base = chars.map(c => normBusca(c) || ' ');
  const marca = new Array(chars.length).fill(false);
  const plano = base.join('');
  termos.forEach(t => { let i = plano.indexOf(t); while (i >= 0) { for (let k = i; k < i + t.length; k++) marca[k] = true; i = plano.indexOf(t, i + t.length); } });
  let out = '', aberto = false;
  chars.forEach((c, i) => {
    if (marca[i] && !aberto) { out += '<mark>'; aberto = true; }
    if (!marca[i] && aberto) { out += '</mark>'; aberto = false; }
    out += esc(c);
  });
  return out + (aberto ? '</mark>' : '');
}

/* caixa de pesquisa com sugestões
   o: { id, rotulo, ph, vazioMsg, aoEscolher(item), aoLimpar() } — item = { codigo, nome } */
function caixaBusca(alvo, o) {
  const LIMITE = 40;
  alvo.innerHTML = `<label class="campo cb" for="${o.id}"><span>${o.rotulo}</span>
    <span class="cb__caixa">
      <svg class="ic cb__lupa" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
      <input id="${o.id}" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${o.id}Lista" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${esc(o.ph)}">
      <button type="button" class="cb__limpar" aria-label="Limpar pesquisa" hidden>×</button>
    </span></label>
    <ul class="cb__lista" id="${o.id}Lista" role="listbox" hidden></ul>`;
  const input = $('input', alvo), lista = $('ul', alvo), limpar = $('.cb__limpar', alvo);
  let itens = [], vis = [], ativo = -1, escolhido = null, aberta = false;

  const fechar = () => { aberta = false; lista.hidden = true; input.setAttribute('aria-expanded', 'false'); ativo = -1; };
  const marcarAtivo = () => {
    $$('li[data-i]', lista).forEach((li, k) => { const on = k === ativo; li.classList.toggle('ativo', on); li.setAttribute('aria-selected', on); if (on) li.scrollIntoView({ block: 'nearest' }); });
    input.setAttribute('aria-activedescendant', ativo >= 0 ? `${o.id}-op${ativo}` : '');
  };
  function desenhar() {
    if (input.disabled) return fechar();
    const q = normBusca(input.value === (escolhido?.nome || '\u0000') ? '' : input.value);
    const pont = itens.map(it => [it, pontuar(it.nome, q)]).filter(x => x[1] > 0);
    if (q) pont.sort((a, b) => b[1] - a[1]);
    vis = pont.slice(0, LIMITE).map(x => x[0]);
    const resto = pont.length - vis.length;
    lista.innerHTML = vis.length
      ? vis.map((it, k) => `<li role="option" id="${o.id}-op${k}" data-i="${k}" class="${escolhido && it.codigo === escolhido.codigo ? 'sel' : ''}">${destacar(it.nome, q)}</li>`).join('') +
        (resto > 0 ? `<li class="cb__info">Mais ${resto} resultado${resto > 1 ? 's' : ''}. Continue digitando para filtrar.</li>` : '')
      : `<li class="cb__info cb__vazio">${q ? `Nada encontrado para “${esc(input.value.trim())}”.` : esc(o.vazioMsg || 'Sem opções.')}</li>`;
    ativo = vis.length && q ? 0 : -1;
    aberta = true; lista.hidden = false; input.setAttribute('aria-expanded', 'true');
    marcarAtivo();
  }
  function escolher(it, avisar = true) {
    escolhido = it;
    input.value = it ? it.nome : '';
    limpar.hidden = !input.value;
    input.classList.remove('erro');
    fechar();
    if (avisar) it ? o.aoEscolher(it) : o.aoLimpar();
  }

  input.addEventListener('focus', () => { if (!input.disabled) desenhar(); });
  input.addEventListener('input', e => {
    e.stopPropagation(); // não marca o formulário a cada letra
    limpar.hidden = !input.value;
    if (escolhido && input.value !== escolhido.nome) { escolhido = null; o.aoLimpar(); }
    desenhar();
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!aberta) return desenhar();
      if (!vis.length) return;
      ativo = e.key === 'ArrowDown' ? (ativo + 1) % vis.length : (ativo <= 0 ? vis.length - 1 : ativo - 1);
      marcarAtivo();
    } else if (e.key === 'Enter') {
      if (aberta && ativo >= 0) { e.preventDefault(); escolher(vis[ativo]); }
    } else if (e.key === 'Escape') { if (aberta) { e.preventDefault(); fechar(); } }
    else if (e.key === 'Tab' && aberta && ativo >= 0 && !escolhido && input.value.trim()) escolher(vis[ativo]);
  });
  input.addEventListener('blur', () => setTimeout(() => {
    if (!alvo.isConnected || alvo.contains(document.activeElement)) return; // tela já trocada ou foco ainda na caixa
    // ao sair: escolhe sozinho se o texto bate com uma única opção
    if (!escolhido && input.value.trim()) {
      const q = normBusca(input.value), exato = itens.find(it => normBusca(it.nome) === q);
      const unico = itens.filter(it => pontuar(it.nome, q) > 0);
      if (exato) escolher(exato); else if (unico.length === 1) escolher(unico[0]);
    }
    fechar();
  }, 150));
  lista.addEventListener('mousedown', e => e.preventDefault()); // mantém o foco no campo
  lista.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) escolher(vis[+li.dataset.i]); });
  limpar.addEventListener('click', () => { escolher(null); input.focus(); });

  return {
    input,
    carregar(novos, selecionarCodigo) {
      itens = novos || [];
      const it = selecionarCodigo != null ? itens.find(x => String(x.codigo) === String(selecionarCodigo)) : null;
      if (it) escolher(it, false);
      if (document.activeElement === input) desenhar();
    },
    habilitar(on, ph) { input.disabled = !on; if (ph) input.placeholder = ph; if (!on) { escolher(null, false); fechar(); } },
    limpar: () => escolher(null, false),
    escolhido: () => escolhido,
  };
}

function montarFipe(form, reg) {
  const msg = $('#fpMsg'), manual = $('#vManual'), btnManual = $('#fpManual'), resumo = $('#fpResumo');
  const campo = k => form.querySelector(`[data-k="veiculo.${k}"]`);
  let codigos = { ...(reg.veiculo?.fipe || {}) };
  const mudou = () => form.dispatchEvent(new Event('input', { bubbles: true }));
  const guardar = () => { const el = $('#fpCodigos'); if (el) el.value = JSON.stringify(codigos); };
  const mostrarManual = on => { manual.hidden = !on; btnManual.textContent = on ? 'Usar a pesquisa da Tabela FIPE' : 'Não encontrou? Preencher manualmente'; };
  const atualizarResumo = () => {
    const v = [campo('montadora').value, campo('modelo').value, campo('ano').value].filter(Boolean).join(' · ');
    resumo.textContent = v ? 'Selecionado: ' + v : '';
  };
  const erro = () => { msg.textContent = 'Não foi possível consultar a Tabela FIPE agora (sem internet?). Preencha os dados manualmente.'; mostrarManual(true); };

  const cbMarca = caixaBusca($('#cbMarca'), {
    id: 'fpMarca', rotulo: 'Fabricante *', ph: 'Digite o fabricante (ex.: Fiat)', vazioMsg: 'Carregando fabricantes…',
    aoEscolher: it => {
      campo('montadora').value = it.nome; campo('modelo').value = ''; campo('ano').value = '';
      codigos = { marca: it.codigo }; guardar(); mudou(); atualizarResumo();
      carregarModelos().then(() => cbModelo.input.focus());
    },
    aoLimpar: () => {
      campo('montadora').value = ''; campo('modelo').value = ''; campo('ano').value = '';
      codigos = {}; guardar(); mudou(); atualizarResumo();
      cbModelo.habilitar(false, 'Escolha o fabricante primeiro'); cbAno.habilitar(false, 'Escolha o modelo primeiro');
    },
  });
  const cbModelo = caixaBusca($('#cbModelo'), {
    id: 'fpModelo', rotulo: 'Modelo *', ph: 'Escolha o fabricante primeiro', vazioMsg: 'Nenhum modelo para este fabricante.',
    aoEscolher: it => {
      campo('modelo').value = it.nome; campo('ano').value = '';
      codigos = { marca: codigos.marca, modelo: it.codigo }; guardar(); mudou(); atualizarResumo();
      carregarAnos().then(() => cbAno.input.focus());
    },
    aoLimpar: () => {
      campo('modelo').value = ''; campo('ano').value = '';
      codigos = { marca: codigos.marca }; guardar(); mudou(); atualizarResumo();
      cbAno.habilitar(false, 'Escolha o modelo primeiro');
    },
  });
  const cbAno = caixaBusca($('#cbAno'), {
    id: 'fpAno', rotulo: 'Ano (modelo)', ph: 'Escolha o modelo primeiro', vazioMsg: 'Nenhum ano disponível.',
    aoEscolher: it => { campo('ano').value = anoFipe(it.nome.replace('Zero km', '32000')); codigos.ano = it.codigo; guardar(); mudou(); atualizarResumo(); },
    aoLimpar: () => { campo('ano').value = ''; delete codigos.ano; guardar(); mudou(); atualizarResumo(); },
  });
  cbModelo.habilitar(false); cbAno.habilitar(false);

  async function carregarModelos() {
    cbAno.habilitar(false, 'Escolha o modelo primeiro');
    if (!codigos.marca) return cbModelo.habilitar(false, 'Escolha o fabricante primeiro');
    cbModelo.habilitar(false, 'Carregando modelos…');
    let modelos;
    try { modelos = (await fipe(`/marcas/${codigos.marca}/modelos`)).modelos || []; } catch { return erro(); }
    cbModelo.habilitar(true, `Digite o modelo (${modelos.length} opções)`);
    cbModelo.carregar(modelos, codigos.modelo);
  }
  async function carregarAnos() {
    if (!codigos.modelo) return cbAno.habilitar(false, 'Escolha o modelo primeiro');
    cbAno.habilitar(false, 'Carregando anos…');
    let anos;
    try { anos = await fipe(`/marcas/${codigos.marca}/modelos/${codigos.modelo}/anos`); } catch { return erro(); }
    cbAno.habilitar(true, `Digite ou escolha o ano (${anos.length})`);
    cbAno.carregar(anos.map(a => ({ codigo: a.codigo, nome: a.nome.replace(/^32000/, 'Zero km') })), codigos.ano);
  }

  btnManual.addEventListener('click', () => mostrarManual(manual.hidden));
  ['montadora', 'modelo', 'ano'].forEach(k => campo(k).addEventListener('input', atualizarResumo));

  async function iniciar() {
    mostrarManual(!!campo('montadora').value && !codigos.marca);
    atualizarResumo(); guardar();
    cbMarca.habilitar(false, 'Carregando fabricantes…');
    let marcas;
    try { marcas = await fipe('/marcas'); } catch { cbMarca.habilitar(false, 'Tabela FIPE indisponível'); return erro(); }
    cbMarca.habilitar(true, 'Digite o fabricante (ex.: Fiat)');
    cbMarca.carregar(marcas, codigos.marca);
    if (codigos.marca) { await carregarModelos(); if (codigos.modelo) await carregarAnos(); }
  }
  iniciar();
  return {
    // usado quando a placa encontra uma vistoria anterior
    restaurar(fp) {
      codigos = { ...(fp || {}) }; guardar(); atualizarResumo();
      if (!codigos.marca) { cbMarca.limpar(); cbModelo.habilitar(false, 'Escolha o fabricante primeiro'); cbAno.habilitar(false, 'Escolha o modelo primeiro'); mostrarManual(true); return; }
      fipe('/marcas').then(m => { cbMarca.carregar(m, codigos.marca); return carregarModelos(); }).then(() => codigos.modelo && carregarAnos()).catch(erro);
    },
    primeiroCampo: () => (manual.hidden ? cbMarca.input : campo('montadora')),
    manualVisivel: () => !manual.hidden,
  };
}
