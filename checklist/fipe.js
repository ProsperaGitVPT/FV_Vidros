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

function montarFipe(form, reg) {
  const sel = { marca: $('#fpMarca'), modelo: $('#fpModelo'), ano: $('#fpAno') };
  const filtro = $('#fpFiltro'), msg = $('#fpMsg'), manual = $('#vManual'), btnManual = $('#fpManual'), resumo = $('#fpResumo');
  const campo = k => form.querySelector(`[data-k="veiculo.${k}"]`);
  let modelos = [], codigos = { ...(reg.veiculo?.fipe || {}) };
  const opt = (lista, rot) => `<option value="">${rot}</option>` + lista.map(x => `<option value="${esc(x.codigo)}">${esc(x.nome)}</option>`).join('');
  const mostrarManual = on => { manual.hidden = !on; btnManual.textContent = on ? 'Usar a lista da Tabela FIPE' : 'Não encontrou? Preencher manualmente'; };
  const atualizarResumo = () => {
    const v = [campo('montadora').value, campo('modelo').value, campo('ano').value].filter(Boolean).join(' · ');
    resumo.textContent = v ? 'Selecionado: ' + v : '';
  };
  const erro = () => {
    msg.textContent = 'Não foi possível consultar a Tabela FIPE agora (sem internet?). Preencha os dados manualmente.';
    mostrarManual(true);
  };
  const desenharModelos = () => {
    const q = filtro.value.trim().toLowerCase();
    const lista = q ? modelos.filter(m => m.nome.toLowerCase().includes(q)) : modelos;
    sel.modelo.innerHTML = opt(lista, lista.length ? `Escolha o modelo (${lista.length})` : 'Nenhum modelo encontrado');
    if (codigos.modelo && lista.some(m => String(m.codigo) === String(codigos.modelo))) sel.modelo.value = codigos.modelo;
  };
  async function carregarModelos() {
    sel.modelo.disabled = sel.ano.disabled = true; filtro.disabled = true;
    sel.ano.innerHTML = opt([], 'Escolha o modelo primeiro');
    if (!sel.marca.value) { sel.modelo.innerHTML = opt([], 'Escolha o fabricante primeiro'); return; }
    sel.modelo.innerHTML = opt([], 'Carregando modelos…');
    try { modelos = (await fipe(`/marcas/${sel.marca.value}/modelos`)).modelos || []; } catch { return erro(); }
    filtro.disabled = sel.modelo.disabled = false;
    desenharModelos();
  }
  async function carregarAnos() {
    sel.ano.disabled = true;
    if (!sel.modelo.value) { sel.ano.innerHTML = opt([], 'Escolha o modelo primeiro'); return; }
    sel.ano.innerHTML = opt([], 'Carregando anos…');
    let anos;
    try { anos = await fipe(`/marcas/${sel.marca.value}/modelos/${sel.modelo.value}/anos`); } catch { return erro(); }
    sel.ano.innerHTML = opt(anos.map(a => ({ codigo: a.codigo, nome: a.nome.replace(/^32000/, 'Zero km') })), `Escolha o ano (${anos.length})`);
    sel.ano.disabled = false;
    if (codigos.ano && anos.some(a => a.codigo === codigos.ano)) sel.ano.value = codigos.ano;
  }
  const mudou = () => form.dispatchEvent(new Event('input', { bubbles: true }));

  sel.marca.addEventListener('change', async () => {
    const o = sel.marca.selectedOptions[0];
    campo('montadora').value = sel.marca.value ? o.textContent : '';
    campo('modelo').value = ''; campo('ano').value = ''; filtro.value = '';
    codigos = { marca: sel.marca.value }; guardar(); mudou(); atualizarResumo();
    sel.marca.classList.remove('erro');
    await carregarModelos();
  });
  filtro.addEventListener('input', desenharModelos);
  sel.modelo.addEventListener('change', async () => {
    const o = sel.modelo.selectedOptions[0];
    campo('modelo').value = sel.modelo.value ? o.textContent : ''; campo('ano').value = '';
    codigos = { marca: sel.marca.value, modelo: sel.modelo.value }; guardar(); mudou(); atualizarResumo();
    sel.modelo.classList.remove('erro');
    await carregarAnos();
  });
  sel.ano.addEventListener('change', () => {
    const o = sel.ano.selectedOptions[0];
    campo('ano').value = sel.ano.value ? anoFipe(o.textContent.replace('Zero km', '32000')) : '';
    codigos.ano = sel.ano.value; guardar(); mudou(); atualizarResumo();
  });
  btnManual.addEventListener('click', () => mostrarManual(manual.hidden));
  ['montadora', 'modelo', 'ano'].forEach(k => campo(k).addEventListener('input', atualizarResumo));
  function guardar() { $('#fpCodigos').value = JSON.stringify(codigos); }

  async function iniciar() {
    const temValor = !!campo('montadora').value;
    mostrarManual(temValor && !codigos.marca);
    atualizarResumo(); guardar();
    sel.marca.innerHTML = opt([], 'Carregando fabricantes…');
    let marcas;
    try { marcas = await fipe('/marcas'); } catch { sel.marca.innerHTML = opt([], 'Tabela FIPE indisponível'); return erro(); }
    sel.marca.innerHTML = opt(marcas, 'Escolha o fabricante');
    sel.marca.disabled = false;
    if (codigos.marca) { sel.marca.value = codigos.marca; await carregarModelos(); if (codigos.modelo) await carregarAnos(); }
  }
  iniciar();
  return {
    // usado quando a placa encontra uma vistoria anterior
    restaurar(fp) { codigos = { ...(fp || {}) }; sel.marca.value = codigos.marca || ''; if (codigos.marca) carregarModelos().then(() => codigos.modelo && carregarAnos()); else mostrarManual(true); atualizarResumo(); guardar(); },
    primeiroCampo: () => (manual.hidden ? sel.marca : campo('montadora')),
    manualVisivel: () => !manual.hidden,
  };
}
