/* =========================================================
   FV Vidros — Check-list de entrada de veículos
   Tudo fica salvo no próprio aparelho (IndexedDB), funciona offline.
   ========================================================= */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------------- Dados fixos do formulário ---------------- */
const EMPRESA = { nome: 'F. V. Vidros Automotivos e Acessórios LTDA', cnpj: '31.911.270/0001-88' };

const ITENS = [
  ['antena', 'Antena'], ['documentos', 'Documentos'],
  ['calotas', 'Calotas'], ['manual', 'Manual'],
  ['tapetes', 'Tapetes'], ['chaveRoda', 'Chave de roda'],
  ['radio', 'Rádio'], ['macaco', 'Macaco'],
  ['extintor', 'Extintor'], ['triangulo', 'Triângulo'],
];
const N_EXTRAS = 5; // linhas em branco do formulário de papel

const PNEUS = [['DD', 'Diant. direito'], ['DE', 'Diant. esquerdo'], ['TD', 'Tras. direito'], ['TE', 'Tras. esquerdo'], ['EST', 'Estepe']];
const COMBUSTIVEL = [['1', '100%'], ['3/4', '75%'], ['1/2', '50%'], ['1/4', '25%'], ['0', '0%']];

const SERVICOS = ['Para-Brisa', 'Vigia', 'Vidro de Porta', 'Rep. Para-Brisa', 'Borracha', 'Máq. de Vidro', 'Mão de Obra',
  'Palheta', 'Chassi', 'Farol', 'Lanterna', 'Retrov', 'Rem. e Inst.', 'Película', 'Acessórios', 'Polimento'];

const TIPOS_AVARIA = { A: 'Amassado', R: 'Riscado', Q: 'Quebrado', T: 'Trincado', F: 'Faltando' };
const PAGAMENTOS = { pix: 'PIX', dinheiro: 'Dinheiro', debito: 'Débito', credito: 'Crédito' };
const STATUS_TXT = { aberto: 'Em andamento', enviado: 'Aguardando cliente', finalizado: 'Finalizado' };
const URL_PADRAO = 'https://prosperagitvpt.github.io/FV_Vidros/checklist/';
const TERMO_PADRAO = `Declaro que deixei o veículo acima na FV Vidros nas condições registradas neste check-list, com as avarias, os itens e os pertences aqui descritos, e que estou de acordo com o serviço e o valor informados.
• Trincas e lascas que já existiam podem aumentar durante a remoção ou o reparo do vidro, sem responsabilidade da empresa.
• O reparo de trinca ou lasca serve para impedir que o dano aumente e pode deixar uma pequena marca visível.
• Após a troca de vidro colado, siga a orientação do técnico sobre o tempo de cura da cola antes de lavar o veículo ou bater as portas com os vidros fechados.
• A empresa não se responsabiliza por objetos de valor deixados no veículo que não estejam listados em "Pertences".`;

const MONTADORAS = ['Fiat', 'Volkswagen', 'Chevrolet', 'Ford', 'Toyota', 'Honda', 'Hyundai', 'Renault', 'Nissan', 'Jeep',
  'Peugeot', 'Citroën', 'Mitsubishi', 'Kia', 'BYD', 'Caoa Chery', 'BMW', 'Mercedes-Benz', 'Audi', 'Volvo', 'Land Rover', 'RAM', 'Suzuki', 'JAC', 'GWM'];

/* ---------------- Desenhos do veículo (SVG) ---------------- */
const VISTAS = {
  frente: { nome: 'Frente', vb: '0 0 220 150', svg: `
    <path class="corpo" d="M30 98 Q30 72 50 64 L70 30 Q75 22 90 22 L130 22 Q145 22 150 30 L170 64 Q190 72 190 98 L190 118 L30 118 Z"/>
    <path class="vidro" d="M76 34 Q80 28 92 28 L128 28 Q140 28 144 34 L158 60 L62 60 Z"/>
    <path class="det" d="M62 60 L50 56 L48 64 L60 64 M158 60 L170 56 L172 64 L160 64"/>
    <ellipse class="luz" cx="54" cy="80" rx="15" ry="7"/><ellipse class="luz" cx="166" cy="80" rx="15" ry="7"/>
    <rect class="det" x="84" y="74" width="52" height="16" rx="4"/>
    <rect class="det" x="36" y="98" width="148" height="13" rx="5"/>
    <rect class="det" x="94" y="100" width="32" height="9" rx="1"/>
    <rect class="roda" x="38" y="118" width="26" height="18" rx="4"/><rect class="roda" x="156" y="118" width="26" height="18" rx="4"/>` },
  traseira: { nome: 'Traseira', vb: '0 0 220 150', svg: `
    <path class="corpo" d="M30 98 Q30 72 48 64 L68 30 Q73 22 88 22 L132 22 Q147 22 152 30 L172 64 Q190 72 190 98 L190 118 L30 118 Z"/>
    <path class="vidro" d="M78 34 Q82 28 94 28 L126 28 Q138 28 142 34 L152 58 L68 58 Z"/>
    <rect class="luz" x="36" y="70" width="34" height="14" rx="4"/><rect class="luz" x="150" y="70" width="34" height="14" rx="4"/>
    <rect class="det" x="90" y="76" width="40" height="12" rx="2"/>
    <path class="det" d="M70 66 L150 66"/>
    <rect class="det" x="36" y="98" width="148" height="13" rx="5"/>
    <rect class="roda" x="38" y="118" width="26" height="18" rx="4"/><rect class="roda" x="156" y="118" width="26" height="18" rx="4"/>` },
  esquerda: { nome: 'Lateral esquerda', vb: '0 0 360 150', largo: true, svg: ladoSvg() },
  teto: { nome: 'Teto / capô', vb: '0 0 360 150', largo: true, svg: `
    <path class="corpo" d="M28 75 Q28 28 82 24 L290 24 Q338 28 338 75 Q338 122 290 126 L82 126 Q28 122 28 75Z"/>
    <path class="vidro" d="M108 34 L148 42 L148 108 L108 116 Q98 75 108 34Z"/>
    <rect class="det" x="152" y="42" width="106" height="66" rx="8"/>
    <path class="vidro" d="M262 42 L292 36 Q300 75 292 114 L262 108Z"/>
    <path class="det" d="M40 50 Q60 75 40 100 M100 40 L60 34 M100 110 L60 116"/>
    <path class="det" d="M118 30 L112 18 L124 24 M118 120 L112 132 L124 126"/>` },
  direita: { nome: 'Lateral direita', vb: '0 0 360 150', largo: true, svg: `<g transform="translate(360 0) scale(-1 1)">${ladoSvg()}</g>` },
};
function ladoSvg() {
  return `
    <path class="corpo" d="M18 102 Q18 82 40 78 L96 70 Q122 40 152 34 L232 34 Q262 36 287 68 L330 76 Q346 80 346 102 L346 114 L18 114 Z"/>
    <path class="vidro" d="M110 70 Q130 46 154 42 L186 42 L186 70 Z"/>
    <path class="vidro" d="M194 42 L230 42 Q254 44 274 70 L194 70 Z"/>
    <path class="det" d="M190 40 L190 112 M110 72 L110 112 M276 72 L276 108"/>
    <path class="det" d="M150 82 L166 82 M232 82 L248 82"/>
    <path class="luz" d="M22 86 L38 82 L38 94 L20 96Z"/><path class="luz" d="M342 86 L330 82 L330 96 L344 96Z"/>
    <path class="det" d="M100 66 L92 60 L102 58"/>
    <circle class="roda" cx="78" cy="114" r="22"/><circle cx="78" cy="114" r="9" fill="#cfd8dc"/>
    <circle class="roda" cx="286" cy="114" r="22"/><circle cx="286" cy="114" r="9" fill="#cfd8dc"/>`;
}

/* ---------------- Banco de dados (IndexedDB) ---------------- */
const DB = {
  db: null,
  abrir() {
    return new Promise((ok, erro) => {
      const r = indexedDB.open('fv-checklist', 1);
      r.onupgradeneeded = () => {
        const s = r.result.createObjectStore('checklists', { keyPath: 'id' });
        s.createIndex('criadoEm', 'criadoEm');
      };
      r.onsuccess = () => { this.db = r.result; ok(); };
      r.onerror = () => erro(r.error);
    });
  },
  tx(modo, fn) {
    return new Promise((ok, erro) => {
      const t = this.db.transaction('checklists', modo);
      const req = fn(t.objectStore('checklists'));
      t.oncomplete = () => ok(req && req.result);
      t.onerror = () => erro(t.error);
    });
  },
  todos() { return this.tx('readonly', s => s.getAll()); },
  pegar(id) { return this.tx('readonly', s => s.get(id)); },
  salvar(o) { return this.tx('readwrite', s => s.put(o)); },
  excluir(id) { return this.tx('readwrite', s => s.delete(id)); },
};

/* ---------------- Configurações ---------------- */
const CFG_PADRAO = { proxCodigo: 1, proxVenda: 1, vendedores: [], tecnicos: [], pix: [], whatsapp: '(14) 99687-1708', appUrl: '', termo: '' };
const cfg = () => ({ ...CFG_PADRAO, ...JSON.parse(localStorage.getItem('fv-cfg') || '{}') });
const salvarCfg = c => localStorage.setItem('fv-cfg', JSON.stringify(c));
const termoAtual = () => cfg().termo || TERMO_PADRAO;
const termoDe = r => r.termoTexto || r._termo || termoAtual();
// endereço público do app (vai no link que o cliente recebe)
function urlApp() {
  const c = cfg();
  if (c.appUrl) return c.appUrl.replace(/[#?].*$/, '');
  if (location.protocol === 'https:') return location.origin + location.pathname;
  return URL_PADRAO;
}

/* ---------------- Utilidades ---------------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const hojeISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const horaAgora = () => new Date().toTimeString().slice(0, 5);
const dataBR = iso => iso ? iso.split('-').reverse().join('/') : '';
const dataHora = t => t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às') : '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const soDig = s => String(s || '').replace(/\D/g, '');
const valorNum = s => Number(soDig(s)) / 100 || 0;
const moeda = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function getP(o, p) { return p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o); }
function setP(o, p, v) {
  const ks = p.split('.'); let a = o;
  ks.slice(0, -1).forEach(k => { if (typeof a[k] !== 'object' || a[k] === null) a[k] = {}; a = a[k]; });
  a[ks[ks.length - 1]] = v;
}

function toast(msg, erro = false) {
  const t = $('#toast');
  t.textContent = msg; t.classList.toggle('erro', erro); t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600);
}

/* máscaras */
const MASCARAS = {
  tel(v) { v = soDig(v).slice(0, 11); if (v.length <= 2) return v; if (v.length <= 6) return `(${v.slice(0, 2)}) ${v.slice(2)}`; if (v.length <= 10) return `(${v.slice(0, 2)}) ${v.slice(2, 6)}-${v.slice(6)}`; return `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`; },
  doc(v) {
    v = soDig(v).slice(0, 14);
    if (v.length <= 11) return v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    return v.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
  },
  cep(v) { v = soDig(v).slice(0, 8); return v.length > 5 ? v.slice(0, 5) + '-' + v.slice(5) : v; },
  placa(v) { v = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7); return v.length > 3 ? v.slice(0, 3) + '-' + v.slice(3) : v; },
  km(v) { v = soDig(v).slice(0, 7); return v ? Number(v).toLocaleString('pt-BR') : ''; },
  moeda(v) { v = soDig(v).slice(0, 10); return v ? (Number(v) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''; },
};

/* ---------------- Roteador ---------------- */
const app = $('#app');
let limparTela = null;

async function rota() {
  if (limparTela) { limparTela(); limparTela = null; }
  if (location.hash.startsWith('#c=')) return telaCliente(location.hash.slice(3));
  if (location.hash.startsWith('#r=')) return receberRetorno(location.hash.slice(3));
  document.body.classList.remove('modo-cliente');
  const [, tela, id] = location.hash.split('/');
  const voltar = $('#btnVoltar');
  voltar.hidden = !tela;
  window.scrollTo(0, 0);
  try {
    if (!tela) return telaLista();
    if (tela === 'novo') return telaForm(null, id);
    if (tela === 'editar') return telaForm(id);
    if (tela === 'ver') return telaVer(id);
    if (tela === 'config') return telaConfig();
    location.hash = '#/';
  } catch (e) { console.error(e); toast('Erro: ' + e.message, true); }
}
function montar(tplId, titulo) {
  app.innerHTML = '';
  app.appendChild($(tplId).content.cloneNode(true));
  $('#tituloTela').textContent = titulo;
}
$('#btnVoltar').addEventListener('click', () => {
  if (location.hash.startsWith('#/editar') || location.hash.startsWith('#/novo')) {
    if (window._sujo && !confirm('Sair sem salvar as alterações?')) return;
  }
  history.length > 1 ? history.back() : (location.hash = '#/');
});

/* =========================================================
   TELA: LISTA
   ========================================================= */
async function telaLista() {
  montar('#tpl-lista', 'Check-list');
  const todos = (await DB.todos()).sort((a, b) => b.criadoEm - a.criadoEm);
  const hoje = hojeISO(), mes = hoje.slice(0, 7);

  $('#stHoje').textContent = todos.filter(c => c.data === hoje).length;
  $('#stAbertos').textContent = todos.filter(c => c.status !== 'finalizado').length;
  const doMes = todos.filter(c => (c.data || '').startsWith(mes));
  $('#stMes').textContent = doMes.length;
  $('#stValor').textContent = moeda(doMes.reduce((s, c) => s + valorNum(c.valor), 0));

  let filtro = 'todos';
  const desenhar = () => {
    const q = $('#busca').value.trim().toLowerCase();
    const qd = soDig(q);
    const lista = todos.filter(c => {
      if (filtro !== 'todos' && (c.status || 'aberto') !== filtro) return false;
      if (!q) return true;
      const txt = [c.codigo, c.cliente?.nome, c.veiculo?.placa, c.veiculo?.modelo, c.veiculo?.montadora, c.numVenda].join(' ').toLowerCase();
      return txt.includes(q) || txt.replace(/-/g, '').includes(q.replace(/-/g, '')) || (qd.length >= 4 && soDig(c.cliente?.tel + c.cliente?.doc).includes(qd));
    });
    $('#vazio').hidden = lista.length > 0;
    $('#vazio').innerHTML = todos.length ? 'Nenhum resultado para a busca.' : 'Nenhum check-list ainda.<br>Toque em <b>Novo check-list</b> para começar.';
    $('#lista').innerHTML = lista.map(c => {
      const st = c.status || 'aberto', fin = st === 'finalizado';
      return `<li><a class="item ${fin ? '' : 'item--aberto'}" href="#/${st === 'aberto' ? 'editar' : 'ver'}/${c.id}">
        <span class="item__placa">${esc(c.veiculo?.placa || '———')}</span>
        <span class="item__info"><b>${esc(c.cliente?.nome || 'Sem nome')}</b>
          <small>${esc([c.veiculo?.montadora, c.veiculo?.modelo, c.veiculo?.ano].filter(Boolean).join(' · '))}</small>
          <span class="badge ${fin ? 'badge--ok' : st === 'enviado' ? 'badge--env' : ''}">${STATUS_TXT[st]}${c.assinado ? ' · assinado' : ''}</span></span>
        <span class="item__lado">Cód. ${esc(c.codigo)}<br>${dataBR(c.data)}<b>${c.valor ? 'R$ ' + esc(c.valor) : ''}</b></span>
      </a></li>`;
    }).join('');
  };
  $('#busca').addEventListener('input', desenhar);
  $('#filtros').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    $$('.chip', $('#filtros')).forEach(x => x.classList.toggle('ativo', x === b));
    filtro = b.dataset.f; desenhar();
  });
  desenhar();
}

/* =========================================================
   TELA: FORMULÁRIO
   ========================================================= */
async function telaForm(id, baseId) {
  let reg;
  const c = cfg();
  if (id) {
    reg = await DB.pegar(id);
    if (!reg) { toast('Check-list não encontrado', true); location.hash = '#/'; return; }
  } else {
    reg = { id: uid(), novo: true, codigo: String(c.proxCodigo), data: hojeISO(), numVenda: String(c.proxVenda), horaEntrada: horaAgora(), avaria: { marcas: [] }, fotos: [], modoAceite: 'whats' };
    if (baseId) { // novo check-list aproveitando cliente/veículo
      const b = await DB.pegar(baseId);
      if (b) { reg.cliente = { ...b.cliente }; reg.veiculo = { ...b.veiculo }; }
    }
  }
  montar('#tpl-form', id ? `Editar · Cód. ${reg.codigo}` : 'Novo check-list');
  const form = $('#form');
  window._sujo = false;

  /* --- gerar partes dinâmicas --- */
  $('#itens').innerHTML = ITENS.map(([k, n]) => itemHtml(`itens.${k}`, `<span>${n}</span>`)).join('') +
    Array.from({ length: N_EXTRAS }, (_, i) => itemHtml(`extras.${i}.estado`, `<input data-k="extras.${i}.nome" placeholder="Outro item...">`)).join('');
  $('#pneus').innerHTML = PNEUS.map(([k, n]) => `<div class="pn"><b>${k} <small>· ${n}</small></b><div class="seg">
    ${['bom', 'regular', 'ruim'].map(v => `<label><input type="radio" name="pneus.${k}" value="${v}" data-k="pneus.${k}"><span>${v[0].toUpperCase() + v.slice(1)}</span></label>`).join('')}</div></div>`).join('');
  $('#comb').innerHTML = COMBUSTIVEL.map(([v, p]) => `<label><input type="radio" name="combustivel" value="${v}" data-k="combustivel"><span><i style="--n:${p}"></i>${v}</span></label>`).join('');
  $('#servicos').innerHTML = SERVICOS.map(s => `<label class="sv"><input type="checkbox" value="${s}" data-k="servicos" data-multi><span>${s}</span></label>`).join('');
  $('#carros').innerHTML = Object.entries(VISTAS).map(([k, v]) =>
    `<div class="carro ${v.largo ? 'carro--largo' : ''}"><svg viewBox="${v.vb}" data-vista="${k}">${v.svg}<g class="marcas"></g></svg><small>${v.nome}</small></div>`).join('');

  $('#dlMontadoras').innerHTML = MONTADORAS.map(m => `<option value="${m}">`).join('');
  $('#dlVendedores').innerHTML = c.vendedores.map(m => `<option value="${esc(m)}">`).join('');
  $('#dlTecnicos').innerHTML = c.tecnicos.map(m => `<option value="${esc(m)}">`).join('');
  const pixInput = $('[data-k="pagamento.pixConta"]');
  if (c.pix.length) { pixInput.setAttribute('list', 'dlPix'); form.insertAdjacentHTML('beforeend', `<datalist id="dlPix">${c.pix.map(p => `<option value="${esc(p)}">`).join('')}</datalist>`); }
  // clientes anteriores para autocompletar
  const anteriores = await DB.todos();
  const clientes = new Map();
  anteriores.forEach(r => { if (r.cliente?.nome) clientes.set(r.cliente.nome, r); });
  $('#dlClientes').innerHTML = [...clientes.keys()].map(n => `<option value="${esc(n)}">`).join('');

  /* --- preencher valores --- */
  if (!reg.modoAceite) reg.modoAceite = reg.assinaturaCliente ? 'loja' : 'whats';
  $('#termoTxt').textContent = termoDe(reg);
  preencher(form, reg);
  let marcas = [...(reg.avaria?.marcas || [])];
  let fotos = [...(reg.fotos || [])];
  desenharMarcas(); desenharFotos(); atualizarCond();

  /* --- assinaturas --- */
  const pads = $$('canvas[data-sig]').map(cv => criarAssinatura(cv, reg[cv.dataset.sig], () => (window._sujo = true)));
  const onResize = () => pads.forEach(p => p.ajustar());
  window.addEventListener('resize', onResize);
  limparTela = () => window.removeEventListener('resize', onResize);
  $$('[data-limpar]').forEach(b => b.addEventListener('click', () => pads.find(p => p.chave === b.dataset.limpar).limpar()));
  const modoAtual = () => form.querySelector('input[name="modoAceite"]:checked')?.value || 'whats';
  const atualizarModo = () => {
    $('#btnFinalizar').textContent = modoAtual() === 'loja' || reg.assinado ? 'Finalizar check-list' : 'Finalizar e enviar ao cliente';
    requestAnimationFrame(() => pads.forEach(p => p.ajustar()));
  };
  atualizarModo();
  form.addEventListener('change', e => { if (e.target.name === 'modoAceite') atualizarModo(); });

  /* --- eventos --- */
  form.addEventListener('input', e => {
    window._sujo = true;
    const m = e.target.dataset.mask;
    if (m) { e.target.value = MASCARAS[m](e.target.value); e.target.classList.remove('erro'); }
    if (e.target.required) e.target.classList.remove('erro');
  });
  form.addEventListener('change', atualizarCond);
  // atalhos das seções (sem mudar a rota)
  $('#passos').addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault(); $(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth' });
  });

  // autocompletar cliente já atendido
  $('[data-k="cliente.nome"]').addEventListener('change', e => {
    const r = clientes.get(e.target.value);
    if (!r || $('[data-k="cliente.tel"]').value) return;
    ['doc', 'tel', 'endereco', 'bairro', 'cep'].forEach(k => { $(`[data-k="cliente.${k}"]`).value = r.cliente[k] || ''; });
    ['montadora', 'modelo', 'ano', 'placa'].forEach(k => { $(`[data-k="veiculo.${k}"]`).value = r.veiculo?.[k] || ''; });
    toast('Dados do cliente preenchidos');
  });

  // busca de CEP (ViaCEP) quando há internet
  $('#cep').addEventListener('blur', async e => {
    const cep = soDig(e.target.value);
    if (cep.length !== 8 || !navigator.onLine) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then(r => r.json());
      if (r.erro) return toast('CEP não encontrado', true);
      if (!$('#endereco').value) $('#endereco').value = [r.logradouro, r.localidade + '/' + r.uf].filter(Boolean).join(' - ');
      if (!$('#bairro').value) $('#bairro').value = r.bairro || '';
    } catch { /* sem internet: ignora */ }
  });

  $$('[data-agora]').forEach(b => b.addEventListener('click', () => { $(`[data-k="${b.dataset.agora}"]`).value = horaAgora(); window._sujo = true; }));
  $('#marcarTodos').addEventListener('click', () => { ITENS.forEach(([k]) => { $(`input[name="itens.${k}"][value="ok"]`).checked = true; }); window._sujo = true; });

  // avarias
  let tipo = 'A';
  $('#tiposAvaria').addEventListener('click', e => {
    const b = e.target.closest('.tipo'); if (!b) return;
    tipo = b.dataset.t; $$('.tipo').forEach(x => x.classList.toggle('ativo', x === b));
  });
  $('#carros').addEventListener('click', e => {
    const svg = e.target.closest('svg[data-vista]'); if (!svg) return;
    const mk = e.target.closest('.marca');
    if (mk) { marcas.splice(Number(mk.dataset.i), 1); }
    else {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      marcas.push({ v: svg.dataset.vista, x: Math.round(p.x), y: Math.round(p.y), t: tipo });
    }
    window._sujo = true; desenharMarcas();
  });
  $('#limparMarcas').addEventListener('click', () => { if (marcas.length && confirm('Remover todas as marcas de avaria?')) { marcas = []; desenharMarcas(); } });

  // fotos
  $('#inFotos').addEventListener('change', async e => {
    for (const f of e.target.files) { try { fotos.push(await reduzirImagem(f)); } catch { toast('Não foi possível ler uma foto', true); } }
    e.target.value = ''; window._sujo = true; desenharFotos();
  });
  $('#fotos').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    fotos.splice(Number(b.dataset.i), 1); window._sujo = true; desenharFotos();
  });

  // salvar
  const salvar = async finalizar => {
    const dados = coletar(form);
    if (finalizar) {
      const faltando = $$('[required]', form).filter(i => !i.value.trim());
      faltando.forEach(i => i.classList.add('erro'));
      if (faltando.length) {
        faltando[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); faltando[0].focus({ preventScroll: true });
        return toast('Preencha os campos obrigatórios (*)', true);
      }
      if (modoAtual() === 'loja' && !pads.find(p => p.chave === 'assinaturaCliente').temDesenho()) {
        if (!confirm('O cliente ainda não assinou. Finalizar mesmo assim?')) { $('#s-assin').scrollIntoView({ behavior: 'smooth' }); return; }
      }
    }
    const loja = modoAtual() === 'loja';
    let status = reg.status || 'aberto';
    if (finalizar) status = loja || reg.assinado ? 'finalizado' : 'enviado';
    const final = {
      ...reg, ...dados,
      avaria: { ...dados.avaria, marcas }, fotos,
      assinaturaCliente: pads[0].valor(), assinaturaLoja: pads[1].valor(),
      status, atualizadoEm: Date.now(), criadoEm: reg.criadoEm || Date.now(),
    };
    if (finalizar && loja) {
      if (!final.horaSaida) final.horaSaida = horaAgora();
      final.termoTexto = termoAtual();
      if (pads[0].temDesenho() && !reg.assinado) final.assinado = { nome: final.cliente?.nome || '', doc: final.cliente?.doc || '', em: Date.now(), via: 'presencial' };
    }
    const eraNovo = final.novo; delete final.novo;
    await DB.salvar(final);
    if (eraNovo) { // avança a numeração
      const cc = cfg();
      cc.proxCodigo = Math.max(cc.proxCodigo, (parseInt(final.codigo) || 0) + 1);
      if (final.numVenda) cc.proxVenda = Math.max(cc.proxVenda, (parseInt(final.numVenda) || 0) + 1);
      // guarda nomes da equipe para autocompletar
      [['vendedores', final.vendedor], ['vendedores', final.vistoriador], ['tecnicos', final.tecnico]].forEach(([l, n]) => { if (n && !cc[l].includes(n)) cc[l].push(n); });
      salvarCfg(cc);
    }
    reg = final; window._sujo = false;
    toast(finalizar ? (status === 'enviado' ? 'Pronto! Agora envie ao cliente.' : 'Check-list finalizado!') : 'Salvo');
    if (finalizar && status === 'enviado') window._abrirEnvio = final.id;
    location.replace(finalizar ? `#/ver/${final.id}` : `#/editar/${final.id}`);
  };
  $('#btnRascunho').addEventListener('click', () => salvar(false));
  form.addEventListener('submit', e => { e.preventDefault(); salvar(true); });

  /* --- funções internas --- */
  function desenharMarcas() {
    $$('svg[data-vista]').forEach(svg => {
      svg.querySelector('.marcas').innerHTML = marcas.map((m, i) => m.v !== svg.dataset.vista ? '' :
        `<g class="marca" data-i="${i}"><circle cx="${m.x}" cy="${m.y}" r="9"/><text x="${m.x}" y="${m.y}">${m.t}</text></g>`).join('');
    });
  }
  function desenharFotos() {
    $('#fotos').innerHTML = fotos.map((f, i) => `<div class="foto"><img src="${f}" alt="Foto ${i + 1}"><button type="button" data-i="${i}" aria-label="Remover">×</button></div>`).join('');
  }
  function atualizarCond() {
    $$('.cond', form).forEach(el => {
      const [k, v] = el.dataset.show.split('=');
      const sel = form.querySelector(`input[name="${k}"]:checked`);
      el.classList.toggle('mostrar', !!sel && sel.value === v);
    });
  }
}

function itemHtml(k, nome) {
  return `<div class="it"><span class="it__nome">${nome}</span><div class="tri">
    <label title="Existente"><input type="radio" name="${k}" value="ok" data-k="${k}"><span>✓</span></label>
    <label title="Inexistente"><input type="radio" name="${k}" value="x" data-k="${k}"><span>X</span></label>
    <label title="Avariado"><input type="radio" name="${k}" value="a" data-k="${k}"><span>A</span></label></div></div>`;
}

/* lê todos os campos [data-k] do formulário em um objeto */
function coletar(form) {
  const o = {};
  $$('[data-k]', form).forEach(el => {
    const k = el.dataset.k;
    if (el.type === 'radio') { if (el.checked) setP(o, k, el.value); else if (getP(o, k) === undefined) setP(o, k, ''); }
    else if (el.type === 'checkbox' && el.hasAttribute('data-multi')) { const a = getP(o, k) || []; if (el.checked) a.push(el.value); setP(o, k, a); }
    else if (el.type === 'checkbox') setP(o, k, el.checked);
    else setP(o, k, el.value.trim());
  });
  if (o.extras) o.extras = Object.keys(o.extras).sort().map(i => o.extras[i]);
  return o;
}
function preencher(form, reg) {
  $$('[data-k]', form).forEach(el => {
    const v = getP(reg, el.dataset.k);
    if (el.type === 'radio') el.checked = v === el.value;
    else if (el.type === 'checkbox' && el.hasAttribute('data-multi')) el.checked = Array.isArray(v) && v.includes(el.value);
    else if (el.type === 'checkbox') el.checked = !!v;
    else if (v != null) el.value = v;
  });
}

/* reduz a foto para economizar espaço no aparelho */
function reduzirImagem(file, max = 1280) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      ok(cv.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = erro;
    img.src = URL.createObjectURL(file);
  });
}

/* área de assinatura com o dedo / caneta / mouse */
function criarAssinatura(cv, inicial, aoMudar) {
  const ctx = cv.getContext('2d');
  let desenhando = false, sujo = !!inicial, atual = inicial || '', tracos = [], traco = null;
  const ref = () => PAD_W / (cv.getBoundingClientRect().width || PAD_W);
  const ajustar = () => {
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (!r.width) return;
    const img = sujo ? atual || cv.toDataURL() : '';
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0a2a5c';
    if (img) { const i = new Image(); i.onload = () => ctx.drawImage(i, 0, 0, r.width, r.height); i.src = img; }
  };
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); desenhando = true; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + .1, y + .1); ctx.stroke();
    const k = ref(); traco = [Math.round(x * k), Math.round(y * k)]; tracos.push(traco);
  });
  cv.addEventListener('pointermove', e => {
    if (!desenhando) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke();
    const k = ref(), px = Math.round(x * k), py = Math.round(y * k);
    if (Math.abs(px - traco[traco.length - 2]) + Math.abs(py - traco[traco.length - 1]) >= 3) traco.push(px, py);
  });
  const fim = () => { if (!desenhando) return; desenhando = false; sujo = true; atual = cv.toDataURL('image/png'); aoMudar(); };
  cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
  requestAnimationFrame(ajustar);
  return {
    chave: cv.dataset.sig, ajustar,
    limpar() { ctx.clearRect(0, 0, cv.width, cv.height); sujo = false; atual = ''; tracos = []; aoMudar(); },
    temDesenho: () => sujo,
    tracos: () => tracos,
    prop: () => { const b = cv.getBoundingClientRect(); return b.width ? Math.round(b.height / b.width * 1000) / 1000 : 0.3; },
    valor: () => (sujo ? atual : ''),
  };
}

/* =========================================================
   TELA: VISUALIZAR / IMPRIMIR
   ========================================================= */
async function telaVer(id) {
  const r = await DB.pegar(id);
  if (!r) { toast('Check-list não encontrado', true); location.hash = '#/'; return; }
  montar('#tpl-ver', `Cód. ${r.codigo} · ${r.veiculo?.placa || ''}`);
  const html = folhaHtml(r);
  $('#folha').innerHTML = html;
  ajustarFolha();
  window.addEventListener('resize', ajustarFolha);
  limparTela = () => window.removeEventListener('resize', ajustarFolha);

  // etapas
  $('#trilha').innerHTML = trilhaHtml(r);
  const assinado = !!r.assinado;
  $('#vEnviar').hidden = assinado;
  $('#vEnviar span').textContent = r.envio ? 'Enviar de novo ao cliente' : 'Enviar ao cliente para assinar';
  $('#vColar').hidden = assinado || !r.envio;
  const alerta = r.assinado?.alterado ? 'O check-list foi alterado depois de enviado. O cliente assinou a versão anterior: confira com ele ou envie de novo.'
    : r.envio && !assinado && hashReg(r) !== r.envio.h ? 'Você alterou o check-list depois de enviar. Envie de novo para o cliente assinar a versão atual.' : '';
  $('#vAlerta').hidden = !alerta; $('#vAlerta').textContent = alerta;
  $('#vEnviar').addEventListener('click', () => abrirEnvio(r));
  $('#colarOk').addEventListener('click', () => {
    const m = $('#colarLink').value.match(/#r=([A-Za-z0-9_-]+)/);
    if (!m) return toast('Cole o link completo que o cliente enviou.', true);
    receberRetorno(m[1]);
  });

  // PDF
  const pdfAtual = async () => gerarPDF(r, { link: !assinado && r.envio ? await linkCliente(r) : null });
  $('#vBaixar').addEventListener('click', async () => {
    toast('Gerando PDF…');
    try { baixar(await pdfAtual(), nomePdf(r)); } catch (e) { console.error(e); toast('Não foi possível gerar o PDF', true); }
  });
  $('#vCompart').addEventListener('click', async () => {
    toast('Gerando PDF…');
    try { compartilharPdf(await pdfAtual(), nomePdf(r), `Check-list Cód. ${r.codigo} — ${r.veiculo?.placa || ''}`); } catch (e) { console.error(e); toast('Não foi possível gerar o PDF', true); }
  });
  $('#vPdf').addEventListener('click', () => imprimir(html, r));
  $('#vEditar').href = `#/editar/${r.id}`;
  $('#vDuplicar').addEventListener('click', () => { location.hash = `#/novo/${r.id}`; });
  $('#vExcluir').addEventListener('click', async () => {
    if (!confirm(`Excluir o check-list Cód. ${r.codigo} de ${r.cliente?.nome || ''}? Essa ação não pode ser desfeita.`)) return;
    await DB.excluir(r.id); toast('Check-list excluído'); location.replace('#/');
  });
  if (window._abrirEnvio === r.id) { window._abrirEnvio = null; abrirEnvio(r); }
}

function imprimir(html, r) {
  $('#impressao').innerHTML = html;
  const tituloOrig = document.title;
  document.title = `Checklist ${r.codigo} - ${r.veiculo?.placa || ''} - ${r.cliente?.nome || ''}`;
  const imgs = $$('#impressao img');
  Promise.all(imgs.map(i => i.complete ? 1 : new Promise(ok => { i.onload = i.onerror = ok; }))).then(() => {
    window.print();
    setTimeout(() => { document.title = tituloOrig; $('#impressao').innerHTML = ''; }, 500);
  });
}

function folhaHtml(r) {
  const g = p => esc(getP(r, p) || '');
  const c = (rot, v) => `<div class="f-c"><b>${rot}</b><span>${v}</span></div>`;
  const op = (marcado, txt) => `<span class="op"><span class="mk">${marcado ? '✓' : ''}</span>${txt}</span>`;
  const mk = v => `<span class="mk mk--${v || ''}">${v === 'ok' ? '✓' : v === 'x' ? 'X' : v === 'a' ? 'A' : ''}</span>`;
  const marcas = r.avaria?.marcas || [];
  const usados = [...new Set(marcas.map(m => m.t))];

  const carros = Object.entries(VISTAS).map(([k, v]) => `<div class="carro"><svg viewBox="${v.vb}">${v.svg}
    ${marcas.filter(m => m.v === k).map(m => `<g class="marca"><circle cx="${m.x}" cy="${m.y}" r="9"/><text x="${m.x}" y="${m.y}">${m.t}</text></g>`).join('')}</svg><small>${v.nome}</small></div>`).join('');

  const itens = ITENS.map(([k, n]) => `<div>${mk(r.itens?.[k])}${n}</div>`).join('') +
    (r.extras || []).filter(e => e && (e.nome || e.estado)).map(e => `<div>${mk(e.estado)}${esc(e.nome || '—')}</div>`).join('');
  const pneus = PNEUS.map(([k]) => `<div><b style="display:inline-block;width:30px">${k}</b>${['bom', 'regular', 'ruim'].map(v => op(r.pneus?.[k] === v, v[0].toUpperCase() + v.slice(1))).join('')}</div>`).join('');
  const comb = COMBUSTIVEL.map(([v]) => `<div>${op(r.combustivel === v, v)}</div>`).join('');
  const sv = SERVICOS.map(s => op((r.servicos || []).includes(s), s)).join('');
  const pg = r.pagamento || {};
  const assin = (src, rot) => `<div>${src ? `<img src="${src}" alt="">` : '<div class="ph"></div>'}<div class="lin">${rot}</div></div>`;

  return `<div class="folha">
    <div class="f-cab"><img src="img/logo-fv-redondo.png" alt="FV Vidros"><h1>CHECK-LIST</h1>
      <div class="f-data"><b>Data:</b> ${dataBR(r.data)}<br><b>Cód.:</b> ${g('codigo')}</div></div>
    <div class="f-box f-emp"><b>Razão Social da Empresa:</b> ${EMPRESA.nome} &nbsp; <b>CNPJ:</b> ${EMPRESA.cnpj}</div>

    <div class="f-box"><div class="f-tit">DADOS CLIENTE</div>
      <div class="f-lin">${c('Cód.:', g('codigo'))}${c('Cliente:', g('cliente.nome'))}</div>
      <div class="f-lin">${c('CPF/CNPJ:', g('cliente.doc'))}${c('Tel.:', g('cliente.tel'))}</div>
      <div class="f-lin">${c('Endereço:', g('cliente.endereco'))}${c('Bairro:', g('cliente.bairro'))}${c('CEP:', g('cliente.cep'))}</div>
      <div class="f-lin">${c('Montadora:', g('veiculo.montadora'))}${c('Veículo:', g('veiculo.modelo'))}${c('Ano:', g('veiculo.ano'))}${c('Placa:', g('veiculo.placa'))}</div>
    </div>

    <div class="f-box"><div class="f-tit">AVARIA — CHECK LIST ENTRADA DE VEÍCULOS</div>
      <div class="f-lin">${op(r.avaria?.sujo, 'Veículo sujo/molhado, prejudicando a avaliação')}${op(r.avaria?.guincho, 'Veículo entregue por guincho')}</div>
      <div class="f-carros">${carros}</div>
      ${usados.length ? `<div class="f-leg"><b>Legenda:</b> ${usados.map(t => `${t} = ${TIPOS_AVARIA[t]}`).join(' · ')}</div>` : ''}
      <div class="f-3col">
        <div class="f-sub"><h4>✓ Existente / X Inexistente / A Avariado</h4><div class="f-it">${itens}</div></div>
        <div class="f-sub"><h4>Estado dos Pneus</h4>${pneus}</div>
        <div class="f-sub"><h4>Combustível</h4>${comb}</div>
      </div>
      <div class="f-assin">${assin(r.assinaturaCliente, 'Assinatura Cliente ou Condutor')}${assin(r.assinaturaLoja, 'Assinatura Loja')}</div>
      <div class="f-lin">${c('Observações:', g('obs'))}</div>
      <div class="f-lin">${c('Há pertences no interior do veículo? Quais?', g('pertences'))}</div>
    </div>

    <div class="f-box"><div class="f-tit">PROBLEMAS / AVARIAS</div>
      <div class="f-lin"><b>Existe alguma luz acesa indicativa de falha no painel?</b> ${op(r.luzPainel?.v === 'sim', 'Sim')}${op(r.luzPainel?.v === 'nao', 'Não')}${c('Qual?', g('luzPainel.qual'))}</div>
      <div class="f-lin"><b>Feito teste do funcionamento do sensor de chuva?</b> ${op(r.sensorChuva?.v === 'sim', 'Sim')}${op(r.sensorChuva?.v === 'nao', 'Não')}${c('Obs.:', g('sensorChuva.obs'))}</div>
      <div class="f-lin">${c('KM da entrada do veículo:', g('kmEntrada'))}${c('KM da saída do veículo:', g('kmSaida'))}</div>
      <div class="f-sv">${sv}</div>
      <div class="f-lin">${c('Obs.:', g('servicosObs'))}</div>
    </div>

    <div class="f-box"><div class="f-tit">VENDA E GARANTIA</div>
      <div class="f-lin">${c('Vendedor(a):', g('vendedor'))}${c('Nº da Venda:', g('numVenda'))}${c('Valor:', r.valor ? 'R$ ' + g('valor') : '')}</div>
      <div class="f-lin"><b>Forma de Pagamento:</b> ${op(pg.forma === 'pix', 'PIX Conta: ' + esc(pg.forma === 'pix' ? pg.pixConta || '' : ''))}${op(pg.forma === 'dinheiro', 'Dinheiro')}${op(pg.forma === 'debito', 'Débito')}${op(pg.forma === 'credito', 'Crédito: ' + esc(pg.forma === 'credito' ? pg.credito || '' : ''))}</div>
      <div class="f-lin"><b>Garantia de Serviço:</b> ${op(r.garantia?.tem === 'sim', 'Sim')}${op(r.garantia?.tem === 'nao', 'Não')} — ${['12 meses', '06 meses', '90 dias', '30 dias'].map(p => op(r.garantia?.tem === 'sim' && r.garantia?.prazo === p, p)).join('')}</div>
      <div class="f-lin">${c('Peça Instalada:', g('peca'))}${c('Vistoriador(a):', g('vistoriador'))}${c('Técnico de instalação:', g('tecnico'))}</div>
      <div class="f-lin"><b>Retorno de Garantia —</b> ${op(r.retorno === 'seguro', 'Seguro')}${op(r.retorno === 'particular', 'Particular')}${c('Horário entrada:', g('horaEntrada'))}${c('Horário saída:', g('horaSaida'))}</div>
    </div>
    <div class="f-box"><div class="f-tit">TERMO DE CONDIÇÃO</div><div class="f-lin f-termo">${esc(termoDe(r))}</div>
      ${r.assinado ? `<div class="f-lin f-aceite">✔ Aceito por ${esc(r.assinado.nome)}${r.assinado.doc ? ' (' + esc(r.assinado.doc) + ')' : ''} em ${dataHora(r.assinado.em)} — ${r.assinado.via === 'presencial' ? 'assinado na loja' : 'assinado pelo celular (link enviado por WhatsApp)'}</div>` : ''}</div>
    ${(r.fotos || []).length ? `<div class="f-box f-quebra"><div class="f-tit">FOTOS DO VEÍCULO — Cód. ${g('codigo')} · ${g('veiculo.placa')}</div><div class="f-fotos">${r.fotos.map(f => `<img src="${f}" alt="">`).join('')}</div></div>` : ''}
    <p class="f-rod">Documento gerado pelo FV Check-list em ${new Date(r.atualizadoEm || Date.now()).toLocaleString('pt-BR')}</p>
  </div>`;
}

function textoWhats(r) {
  const l = [`*FV Vidros Automotivos e Acessórios*`, `Check-list Cód. ${r.codigo} — ${dataBR(r.data)}`, '',
    `Cliente: ${r.cliente?.nome || ''}`, `Veículo: ${[r.veiculo?.montadora, r.veiculo?.modelo, r.veiculo?.ano].filter(Boolean).join(' ')} — Placa ${r.veiculo?.placa || ''}`];
  if (r.servicos?.length) l.push(`Serviço: ${r.servicos.join(', ')}`);
  if (r.peca) l.push(`Peça instalada: ${r.peca}`);
  if (r.valor) l.push(`Valor: R$ ${r.valor}${r.pagamento?.forma ? ' (' + PAGAMENTOS[r.pagamento.forma] + ')' : ''}`);
  if (r.garantia?.tem === 'sim') l.push(`Garantia: ${r.garantia.prazo || 'Sim'}`);
  if (r.obs) l.push(`Observações: ${r.obs}`);
  l.push('', 'Obrigado pela preferência!');
  return l.join('\n');
}

/* =========================================================
   TELA: CONFIGURAÇÕES
   ========================================================= */
let eventoInstalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); eventoInstalar = e; const c = $('#cardInstalar'); if (c) c.hidden = false; });

function telaConfig() {
  montar('#tpl-config', 'Configurações');
  const c = cfg();
  $('#cfgCodigo').value = c.proxCodigo; $('#cfgVenda').value = c.proxVenda;
  $('#cfgVendedores').value = c.vendedores.join(', ');
  $('#cfgTecnicos').value = c.tecnicos.join(', ');
  $('#cfgPix').value = c.pix.join(', ');
  $('#cfgWhats').value = c.whatsapp || '';
  $('#cfgUrl').value = c.appUrl || '';
  $('#cfgUrl').placeholder = urlApp();
  $('#cfgTermo').value = termoAtual();
  $('#cfgWhats').addEventListener('input', e => { e.target.value = MASCARAS.tel(e.target.value); });
  $('#cfgTermoPadrao').addEventListener('click', () => { $('#cfgTermo').value = TERMO_PADRAO; });
  const lista = s => s.split(',').map(x => x.trim()).filter(Boolean);
  $('#cfgSalvar').addEventListener('click', () => {
    salvarCfg({ ...c, proxCodigo: parseInt($('#cfgCodigo').value) || 1, proxVenda: parseInt($('#cfgVenda').value) || 1,
      vendedores: lista($('#cfgVendedores').value), tecnicos: lista($('#cfgTecnicos').value), pix: lista($('#cfgPix').value),
      whatsapp: $('#cfgWhats').value.trim(), appUrl: $('#cfgUrl').value.trim(), termo: $('#cfgTermo').value.trim() === TERMO_PADRAO ? '' : $('#cfgTermo').value.trim() });
    toast('Configurações salvas');
  });

  const baixar = (nome, conteudo, tipo) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#cfgExportar').addEventListener('click', async () => {
    const dados = { app: 'fv-checklist', versao: 1, exportadoEm: new Date().toISOString(), cfg: cfg(), checklists: await DB.todos() };
    baixar(`backup-checklist-fv-${hojeISO()}.json`, JSON.stringify(dados), 'application/json');
  });
  $('#cfgImportar').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.app !== 'fv-checklist' || !Array.isArray(d.checklists)) throw new Error('arquivo inválido');
      if (!confirm(`Importar ${d.checklists.length} check-lists? Registros com o mesmo ID serão substituídos.`)) return;
      for (const r of d.checklists) await DB.salvar(r);
      if (d.cfg) { const atual = cfg(); salvarCfg({ ...d.cfg, proxCodigo: Math.max(atual.proxCodigo, d.cfg.proxCodigo || 1), proxVenda: Math.max(atual.proxVenda, d.cfg.proxVenda || 1) }); }
      toast('Backup importado'); telaConfig();
    } catch (err) { toast('Não foi possível importar: ' + err.message, true); }
    e.target.value = '';
  });
  $('#cfgCsv').addEventListener('click', async () => {
    const cols = [['Cód', 'codigo'], ['Data', r => dataBR(r.data)], ['Status', 'status'], ['Cliente', 'cliente.nome'], ['CPF/CNPJ', 'cliente.doc'], ['Telefone', 'cliente.tel'],
      ['Endereço', 'cliente.endereco'], ['Bairro', 'cliente.bairro'], ['CEP', 'cliente.cep'], ['Montadora', 'veiculo.montadora'], ['Veículo', 'veiculo.modelo'], ['Ano', 'veiculo.ano'],
      ['Placa', 'veiculo.placa'], ['Serviços', r => (r.servicos || []).join(' / ')], ['Peça', 'peca'], ['Nº Venda', 'numVenda'], ['Valor', 'valor'],
      ['Pagamento', r => PAGAMENTOS[r.pagamento?.forma] || ''], ['Garantia', r => r.garantia?.tem === 'sim' ? r.garantia.prazo || 'Sim' : r.garantia?.tem === 'nao' ? 'Não' : ''],
      ['Vendedor', 'vendedor'], ['Vistoriador', 'vistoriador'], ['Técnico', 'tecnico'], ['Entrada', 'horaEntrada'], ['Saída', 'horaSaida'],
      ['KM entrada', 'kmEntrada'], ['KM saída', 'kmSaida'], ['Observações', 'obs']];
    const todos = (await DB.todos()).sort((a, b) => a.criadoEm - b.criadoEm);
    const cel = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const linhas = [cols.map(c => cel(c[0])).join(';'), ...todos.map(r => cols.map(([, p]) => cel(typeof p === 'function' ? p(r) : getP(r, p))).join(';'))];
    baixar(`checklists-fv-${hojeISO()}.csv`, '﻿' + linhas.join('\r\n'), 'text/csv;charset=utf-8');
  });
  if (eventoInstalar) $('#cardInstalar').hidden = false;
  $('#btnInstalar').addEventListener('click', async () => { if (!eventoInstalar) return; eventoInstalar.prompt(); await eventoInstalar.userChoice; eventoInstalar = null; $('#cardInstalar').hidden = true; });
}

/* =========================================================
   3 ETAPAS
   1) a loja preenche o check-list
   2) envia ao cliente pelo WhatsApp (link para conferir e assinar + PDF)
   3) o cliente assina e a confirmação volta para o WhatsApp da loja
   Os dados vão compactados dentro do próprio link (depois do #),
   sem passar por servidor. As fotos vão só no PDF.
   ========================================================= */
const PAD_W = 600; // largura de referência dos traços da assinatura

function trilhaHtml(r, cliente = false, etapa = 0) {
  const e = etapa || (r.assinado ? 4 : (r.envio || r.status === 'enviado' || r.status === 'finalizado') ? 2 : 1);
  const passos = cliente
    ? [['Vistoria da loja', 'Avarias, pertences e valor'], ['Você confere e assina', 'Aceite o termo pelo celular'], ['Volta para a loja', 'A loja recebe a confirmação']]
    : [['Loja preenche', e > 1 ? 'Concluído' : 'Em andamento'],
      ['Cliente confere e assina', r.assinado ? (r.assinado.via === 'presencial' ? 'Assinado na loja' : 'Assinado pelo celular') : r.envio ? 'Enviado ' + dataHora(r.envio.em) : 'Ainda não enviado'],
      ['Volta para a loja', r.assinado ? dataHora(r.assinado.em) : 'Aguardando']];
  return `<ol class="trilha">${passos.map(([t, sub], k) => {
    const n = k + 1, st = n < e ? 'feito' : n === e ? 'atual' : '';
    return `<li class="${st}"><i>${st === 'feito' ? '✓' : n}</i><b>${t}</b><small>${esc(sub)}</small></li>`;
  }).join('')}</ol>`;
}

/* a folha tem largura fixa (igual ao papel): reduz para caber na tela */
function ajustarFolha() {
  const w = $('.folha-wrap'), f = $('.folha-wrap .folha');
  if (!w || !f) return;
  const z = Math.min(1, w.clientWidth / 680);
  f.style.zoom = z < 1 ? z.toFixed(3) : '';
}

/* ---------- links compactados ---------- */
const b64url = bytes => { let t = ''; for (let i = 0; i < bytes.length; i += 0x8000) t += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const deB64url = t => { const b = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function passar(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
async function compactar(obj) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if ('CompressionStream' in window) { try { return 'z' + b64url(await passar(json, new CompressionStream('deflate-raw'))); } catch { /* sem compressão */ } }
  return 'j' + b64url(json);
}
async function descompactar(t) {
  const bytes = deB64url(t.slice(1));
  const json = t[0] === 'z' ? await passar(bytes, new DecompressionStream('deflate-raw')) : bytes;
  return JSON.parse(new TextDecoder().decode(json));
}
// "impressão digital" do que o cliente confere (para saber se mudou depois do envio)
function hashReg(r) {
  const base = JSON.stringify([r.cliente, r.veiculo, r.avaria, r.itens, r.extras, r.pneus, r.combustivel, r.obs, r.pertences, r.servicos, r.valor, termoDe(r)]);
  let h = 0x811c9dc5;
  for (let i = 0; i < base.length; i++) { h ^= base.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
function paraCliente(r) {
  const { fotos, assinaturaCliente, assinaturaLoja, envio, assinado, ...resto } = r;
  return { ...resto, _termo: termoDe(r), _emp: { nome: EMPRESA.nome, cnpj: EMPRESA.cnpj, whatsapp: cfg().whatsapp }, _h: hashReg(r), _env: Date.now(), _nfotos: (fotos || []).length };
}
async function linkCliente(r) { return `${urlApp()}#c=${await compactar(paraCliente(r))}`; }

function urlWhats(numero, texto) {
  let d = soDig(numero);
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}
const veiculoTxt = r => [r.veiculo?.montadora, r.veiculo?.modelo].filter(Boolean).join(' ') || 'veículo';
function msgAssinar(r, link) {
  const nome = (r.cliente?.nome || '').split(' ')[0];
  return `Olá${nome ? ', ' + nome : ''}! Aqui é da *FV Vidros Automotivos e Acessórios* 👋\n\n` +
    `Fizemos o check-list de entrada do seu *${veiculoTxt(r)}* (placa ${r.veiculo?.placa || '—'}) — Cód. ${r.codigo}.\n\n` +
    `Por favor, confira as *avarias*, os *pertences* e o *valor*${r.valor ? ` (R$ ${r.valor})` : ''} e, se estiver de acordo, aceite o termo e assine pelo link:\n\n👉 ${link}\n\n` +
    ((r.fotos || []).length ? `📎 O PDF com as fotos do veículo segue nesta conversa.\n\n` : '') +
    `Qualquer dúvida, é só responder esta mensagem.`;
}

/* ---------- janela ---------- */
function janela(html) {
  const j = $('#janela');
  $('#janelaCaixa').innerHTML = html;
  j.hidden = false;
  j.onclick = e => { if (e.target === j || e.target.closest('[data-fechar]')) j.hidden = true; };
}

/* ---------- etapa 2: enviar ao cliente ---------- */
async function abrirEnvio(r) {
  const c = cfg();
  if (soDig(r.cliente?.tel).length < 10) return toast('Cadastre o telefone (WhatsApp) do cliente em Editar.', true);
  if (soDig(c.whatsapp).length < 10 && !confirm('O WhatsApp da loja não está cadastrado em Configurações. Sem ele o cliente não consegue devolver a confirmação. Continuar mesmo assim?')) return;
  const topo = '<div class="janela__topo"><h3>Enviar ao cliente</h3><button class="fechar" data-fechar aria-label="Fechar">×</button></div>';
  janela(topo + '<p class="dica">Preparando o PDF e o link…</p>');
  try {
    r.termoTexto = termoAtual();
    r.envio = { em: Date.now(), h: hashReg(r) };
    if (r.status !== 'finalizado') r.status = 'enviado';
    r.atualizadoEm = Date.now();
    await DB.salvar(r);
    const link = await linkCliente(r);
    const pdf = await gerarPDF(r, { link });
    const msg = msgAssinar(r, link), nf = (r.fotos || []).length;
    janela(topo + `<p class="dica">Para <b>${esc(r.cliente?.nome || 'o cliente')}</b> · ${esc(r.cliente?.tel || '')}</p>
      <div class="passo-envio"><b>1</b><div><strong>Mande a mensagem com o link</strong><small>O cliente toca no link, confere tudo, aceita o termo e assina.</small>
        <a class="btn btn--whats" href="${esc(urlWhats(r.cliente.tel, msg))}" target="_blank" rel="noopener">Abrir WhatsApp do cliente</a></div></div>
      <div class="passo-envio"><b>2</b><div><strong>Mande o PDF${nf ? ' com as fotos' : ''}</strong><small>${nf} foto${nf === 1 ? '' : 's'} · ${Math.round(pdf.size / 1024)} KB. Escolha o WhatsApp e a conversa do cliente.</small>
        <button type="button" class="btn btn--leve" id="envPdf">Enviar PDF</button></div></div>
      <button type="button" class="link" id="envCopiar">Copiar link de assinatura</button>
      <p class="dica">Quando o cliente assinar, a confirmação chega no WhatsApp da loja: ${esc(c.whatsapp || 'não cadastrado')}. Toque no link que chegar para registrar a assinatura aqui.</p>`);
    $('#envPdf').onclick = () => compartilharPdf(pdf, nomePdf(r), `Check-list Cód. ${r.codigo} — confira e assine: ${link}`);
    $('#envCopiar').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('Link copiado'); } catch { prompt('Copie o link:', link); } };
    if (location.hash.startsWith('#/ver/')) rota();
  } catch (e) {
    console.error(e);
    janela(topo + `<p class="erro-txt">Não foi possível preparar o envio: ${esc(e.message)}</p>`);
  }
}

/* ---------- tela do cliente (abre pelo link do WhatsApp) ---------- */
async function telaCliente(codigo) {
  document.body.classList.add('modo-cliente');
  $('#btnVoltar').hidden = true;
  let p;
  try { p = await descompactar(codigo); }
  catch { app.innerHTML = '<section class="tela"><div class="card"><h2 class="card__titulo">Link incompleto</h2><p class="dica">Não foi possível abrir este check-list. Peça para a loja enviar o link de novo.</p></div></section>'; return; }
  const r = { ...p, fotos: [], assinaturaCliente: '', assinaturaLoja: '' };
  $('#tituloTela').textContent = `Check-list Cód. ${r.codigo}`;
  const salvo = JSON.parse(localStorage.getItem('fv-cli-' + r.id) || 'null');
  if (salvo && salvo.em > (p._env || 0)) return telaClienteOk(r, p, salvo);

  const nAv = (r.avaria?.marcas || []).length + Object.values(r.itens || {}).filter(v => v === 'a').length;
  const nome = (r.cliente?.nome || '').split(' ')[0];
  app.innerHTML = `<section class="tela">
    <div class="card cli-intro">
      <h1>Confira o check-list do seu veículo</h1>
      <p>Olá${nome ? ', ' + esc(nome) : ''}! A FV Vidros fez a vistoria de entrada do seu ${esc(veiculoTxt(r))} (placa ${esc(r.veiculo?.placa || '—')}).
        Confira as avarias marcadas no desenho, os pertences e o valor. Se estiver tudo certo, aceite o termo e assine no final da página.</p>
      ${trilhaHtml(r, true, 2)}
      ${r.valor ? `<div class="cli-valor"><span>Valor do serviço</span><b>R$ ${esc(r.valor)}</b></div>` : ''}
    </div>
    <div class="folha-wrap"><div id="folha">${folhaHtml(r)}</div></div>
    ${p._nfotos ? `<p class="dica" style="text-align:center;margin-top:.7rem">📎 ${p._nfotos} foto${p._nfotos > 1 ? 's' : ''} do veículo ${p._nfotos > 1 ? 'estão' : 'está'} no PDF que a loja enviou no WhatsApp.</p>` : ''}
    <div class="card mt" id="aceite">
      <h2 class="card__titulo">Termo de condição</h2>
      <div class="termo">${esc(termoDe(r))}</div>
      <div class="conf"><b>Ao assinar, você confirma:</b><ul>
        <li>As avarias marcadas no veículo (${nAv || 'nenhuma'});</li>
        <li>Os pertences no veículo: <b>${esc(r.pertences || 'nenhum')}</b>;</li>
        ${r.valor ? `<li>O valor de <b>R$ ${esc(r.valor)}</b>.</li>` : ''}</ul></div>
      <label class="ck"><input type="checkbox" id="cliAceito"><span>Li e concordo com o check-list e o termo acima</span></label>
      <div class="grade mt">
        <label class="campo"><span>Seu nome completo</span><input id="cliNome" autocomplete="name" value="${esc(r.cliente?.nome || '')}"></label>
        <label class="campo"><span>CPF (opcional)</span><input id="cliDoc" inputmode="numeric" value="${esc(r.cliente?.doc || '')}"></label>
      </div>
      <div class="assin mt"><canvas data-sig="cli"></canvas>
        <div class="assin__rodape"><span>Sua assinatura</span><button type="button" class="link" id="cliLimpar">Limpar</button></div></div>
      <p class="erro-txt" id="cliErro"></p>
      <button type="button" class="btn btn--primario btn--grande" id="cliAssinar">Aceitar e assinar</button>
      <p class="dica" style="text-align:center">Sua assinatura só vai para a loja quando você tocar em "Enviar confirmação".</p>
    </div>
  </section>`;
  ajustarFolha();
  window.addEventListener('resize', ajustarFolha);
  const pad = criarAssinatura($('canvas[data-sig="cli"]'), '', () => {});
  const ajustarPad = () => pad.ajustar();
  window.addEventListener('resize', ajustarPad);
  limparTela = () => { window.removeEventListener('resize', ajustarFolha); window.removeEventListener('resize', ajustarPad); };
  $('#cliLimpar').onclick = () => pad.limpar();
  $('#cliDoc').addEventListener('input', e => { e.target.value = MASCARAS.doc(e.target.value); });
  $('#cliAssinar').onclick = async () => {
    const erro = $('#cliErro'), nomeC = $('#cliNome').value.trim(), doc = $('#cliDoc').value.trim();
    if (!$('#cliAceito').checked) { erro.textContent = 'Marque que leu e concorda com o check-list.'; return; }
    if (nomeC.length < 3) { erro.textContent = 'Digite seu nome completo.'; $('#cliNome').focus(); return; }
    if (!pad.temDesenho() || !pad.tracos().length) { erro.textContent = 'Faça sua assinatura no quadro.'; return; }
    const em = Date.now();
    const a = { nome: nomeC, doc, em, t: pad.tracos(), p: pad.prop() };
    const linkRet = `${urlApp()}#r=${await compactar({ p, a })}`;
    const texto = `✅ *Check-list aceito* — Cód. ${r.codigo}\n\nEu, *${nomeC}*${doc ? ' (CPF ' + doc + ')' : ''}, conferi as avarias, os pertences${r.valor ? ` e o valor de *R$ ${r.valor}*` : ''} do veículo ${veiculoTxt(r)} placa *${r.veiculo?.placa || '—'}* e concordo com o termo de condição.\n🕒 Assinado em ${dataHora(em)}\n\n🔐 Loja, toque para registrar a assinatura no check-list:\n${linkRet}`;
    const ok = { nome: nomeC, doc, em, png: pad.valor(), wa: urlWhats(p._emp?.whatsapp, texto) };
    localStorage.setItem('fv-cli-' + r.id, JSON.stringify(ok));
    telaClienteOk(r, p, ok);
  };
}
function telaClienteOk(r, p, ok) {
  app.innerHTML = `<section class="tela"><div class="card cli-ok">
    <div class="selo-ok">✓</div>
    <h2 class="card__titulo" style="justify-content:center">Pronto, ${esc(ok.nome.split(' ')[0])}!</h2>
    <p>Você aceitou o check-list Cód. <b>${esc(r.codigo)}</b> em ${dataHora(ok.em)}.</p>
    <p class="ultimo"><b>Último passo:</b> envie a confirmação para a FV Vidros pelo WhatsApp.</p>
    <a class="btn btn--whats btn--grande" href="${esc(ok.wa)}" target="_blank" rel="noopener">Enviar confirmação para a loja</a>
    <button type="button" class="btn btn--leve" id="cliPdf">Baixar meu comprovante (PDF)</button>
    <div class="mt">${trilhaHtml(r, true, 3)}</div>
  </div></section>`;
  window.scrollTo(0, 0);
  $('#cliPdf').onclick = async () => {
    toast('Gerando PDF…');
    const c = { ...r, assinaturaCliente: ok.png, assinado: { nome: ok.nome, doc: ok.doc, em: ok.em, via: 'whatsapp' } };
    try { baixar(await gerarPDF(c), nomePdf(c)); } catch (e) { console.error(e); toast('Não foi possível gerar o PDF', true); }
  };
}

/* ---------- etapa 3: a confirmação do cliente chega na loja ---------- */
function tracosParaPNG(tracos, prop = 0.3) {
  const w = PAD_W, h = Math.max(120, Math.round(PAD_W * prop));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#0a2a5c';
  (tracos || []).forEach(t => {
    if (t.length < 2) return;
    x.beginPath(); x.moveTo(t[0], t[1]);
    if (t.length === 2) x.lineTo(t[0] + .5, t[1] + .5);
    for (let i = 2; i < t.length; i += 2) x.lineTo(t[i], t[i + 1]);
    x.stroke();
  });
  return cv.toDataURL('image/png');
}
async function receberRetorno(codigo) {
  history.replaceState(null, '', location.pathname);
  let d;
  try { d = await descompactar(codigo); } catch { d = null; }
  if (!d?.p?.id || !d.a) { toast('Link de confirmação inválido ou incompleto.', true); location.replace('#/'); return; }
  let r = await DB.pegar(d.p.id);
  const novo = !r;
  if (novo) {
    r = { ...d.p, fotos: [], criadoEm: d.p.criadoEm || Date.now(), importado: true };
    ['_emp', '_h', '_env', '_nfotos'].forEach(k => delete r[k]);
    r.termoTexto = d.p._termo; delete r._termo;
  }
  if (r.assinado && r.assinado.em === d.a.em) { toast('Esta assinatura já estava registrada.'); location.replace('#/ver/' + r.id); return; }
  r.assinaturaCliente = tracosParaPNG(d.a.t, d.a.p);
  r.assinado = { nome: d.a.nome, doc: d.a.doc || '', em: d.a.em, via: 'whatsapp', h: d.p._h, alterado: !novo && hashReg(r) !== d.p._h };
  if (!r.termoTexto) r.termoTexto = d.p._termo;
  r.status = 'finalizado';
  r.atualizadoEm = Date.now();
  await DB.salvar(r);
  $('#janela').hidden = true;
  toast(novo ? 'Check-list importado com a assinatura do cliente' : `Assinatura de ${d.a.nome} registrada!`);
  location.replace('#/ver/' + r.id);
}

/* ---------- PDF no mesmo layout do formulário de papel ---------- */
const nomePdf = r => `Checklist-${r.codigo}-${(r.veiculo?.placa || 'veiculo').replace(/\W/g, '')}${r.assinado ? '-assinado' : ''}.pdf`;
function baixar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function compartilharPdf(blob, nome, texto) {
  const file = new File([blob], nome, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nome, text: texto }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  baixar(blob, nome);
  toast('PDF baixado. Anexe na conversa do WhatsApp.');
}
// os 5 desenhos do carro com as marcas, numa imagem só
function carrosSvg(r) {
  const marcas = r.avaria?.marcas || [];
  const css = `.corpo{fill:#fff;stroke:#36505c;stroke-width:2}.vidro{fill:#d9eef2;stroke:#36505c;stroke-width:1.5}.det{fill:none;stroke:#36505c;stroke-width:1.5}
    .roda{fill:#36505c}.luz{fill:#fff6d6;stroke:#36505c;stroke-width:1.5}.marca circle{fill:#c0392b;stroke:#fff;stroke-width:2}
    .marca text{fill:#fff;font:700 12px Arial,sans-serif;text-anchor:middle;dominant-baseline:central}.rot{font:600 13px Arial,sans-serif;fill:#555;text-anchor:middle}`;
  let x = 0, partes = '';
  Object.entries(VISTAS).forEach(([k, v]) => {
    const w = v.largo ? 360 : 220;
    partes += `<svg x="${x}" y="0" width="${w}" height="150" viewBox="${v.vb}">${v.svg}${marcas.filter(m => m.v === k).map(m => `<g class="marca"><circle cx="${m.x}" cy="${m.y}" r="9"/><text x="${m.x}" y="${m.y}">${m.t}</text></g>`).join('')}</svg>
      <text class="rot" x="${x + w / 2}" y="168">${v.nome}</text>`;
    x += w + 20;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${x - 20}" height="176" viewBox="0 0 ${x - 20} 176"><style>${css}</style>${partes}</svg>`;
}
async function gerarPDF(r, o = {}) {
  const d = new PDF.Doc(), W = d.W, H = d.H, M = 26, CW = W - 2 * M;
  const C = { esc: '#033e3a', teal: '#039394', lin: '#33454f', mut: '#5b6b7a', azul: '#0a2a5c', ok: '#0a8f5a', x: '#c0392b', a: '#d68910', cinza: '#e8eef1' };
  const g = p => String(getP(r, p) ?? '');
  const [logo, carros] = await Promise.all([PDF.jpeg('img/logo-fv-redondo.png', { max: 300 }), PDF.jpeg(PDF.svgUrl(carrosSvg(r)), { max: 1700, q: 0.9 })]);
  let y = M;
  const RODAPE = 18;
  const quebra = h => { if (y + h > H - M - RODAPE) { d.novaPagina(); y = M; } };
  const caixa = (titulo, h) => {
    quebra(h);
    d.ret(M, y, CW, h, { stroke: C.lin, lw: 1, r: 3 });
    if (titulo) { d.ret(M + .5, y + .5, CW - 1, 13, { fill: C.esc, r: 2.5 }); d.texto(titulo, W / 2, y + 3, { size: 8, bold: true, cor: '#ffffff', align: 'center' }); }
  };
  const campo = (rot, val, x, yy, w) => {
    d.texto(rot, x, yy, { size: 8, bold: true });
    const lw = d.largura(rot, 8, true) + 3;
    d.linha(x + lw, yy + 9.5, x + w - 8, yy + 9.5, '#8a9aa3', 0.6);
    if (val) d.texto(val, x + lw + 2, yy - 0.5, { size: 8.5, bold: true, cor: C.azul, maxW: w - lw - 12 });
  };
  const linhaCampos = (yy, defs) => { let x = M + 8; const tot = CW - 16; defs.forEach(([rot, val, f]) => { campo(rot, val, x, yy, tot * f); x += tot * f; }); };
  const marca = (x, yy, v, cor) => {
    d.ret(x, yy, 8, 8, { stroke: '#333333', lw: 0.7, fill: '#ffffff' });
    if (v === 'v') { d.linha(x + 1.6, yy + 4.2, x + 3.4, yy + 6.3, cor, 1.3); d.linha(x + 3.4, yy + 6.3, x + 6.8, yy + 1.6, cor, 1.3); }
    else if (v) d.texto(v, x + 4, yy + 0.8, { size: 6.8, bold: true, cor, align: 'center' });
  };
  const opcao = (x, yy, on, txt) => { marca(x, yy, on ? 'v' : '', C.azul); d.texto(txt, x + 11, yy + 0.4, { size: 8 }); return x + 11 + d.largura(txt, 8) + 9; };
  const est = v => (v === 'ok' ? ['v', C.ok] : v === 'x' ? ['X', C.x] : v === 'a' ? ['A', C.a] : ['', C.lin]);

  // cabeçalho
  if (logo) d.imagem(logo, M, y, 52, 52);
  d.texto('CHECK-LIST', W / 2, y + 16, { size: 18, bold: true, cor: C.esc, align: 'center' });
  d.texto('Data: ' + dataBR(r.data), W - M, y + 12, { size: 10, bold: true, align: 'right' });
  d.texto('Cód.: ' + g('codigo'), W - M, y + 27, { size: 10, bold: true, align: 'right' });
  y += 58;

  // faixa: link para assinar ou aceite do cliente
  if (r.assinado) {
    d.ret(M, y, CW, 28, { fill: '#dcf3ea', stroke: '#8fd3b6', r: 6 });
    d.texto('ACEITO E ASSINADO PELO CLIENTE', M + 12, y + 5, { size: 9.5, bold: true, cor: C.ok });
    d.texto(`${r.assinado.nome}${r.assinado.doc ? ' · ' + r.assinado.doc : ''} · ${dataHora(r.assinado.em)} · ${r.assinado.via === 'presencial' ? 'assinado na loja' : 'assinado pelo celular'}`, M + 12, y + 17, { size: 8, cor: C.ok, maxW: CW - 24 });
    y += 34;
  } else if (o.link) {
    d.ret(M, y, CW, 34, { fill: '#25d366', r: 7 });
    d.texto('TOQUE AQUI PARA CONFERIR, ACEITAR O TERMO E ASSINAR', W / 2, y + 7, { size: 10.5, bold: true, cor: '#ffffff', align: 'center' });
    d.texto('Abre no seu celular. Depois de assinar, a confirmação volta para a loja pelo WhatsApp.', W / 2, y + 21, { size: 8, cor: '#ffffff', align: 'center' });
    d.link(M, y, CW, 34, o.link);
    y += 40;
  }

  // razão social
  caixa('', 17);
  d.texto(`Razão Social da Empresa: ${EMPRESA.nome}     CNPJ: ${EMPRESA.cnpj}`, W / 2, y + 4.5, { size: 8.5, bold: true, align: 'center' });
  y += 21;

  // dados do cliente
  caixa('DADOS CLIENTE', 80);
  linhaCampos(y + 19, [['Cód.:', g('codigo'), .22], ['Cliente:', g('cliente.nome'), .78]]);
  linhaCampos(y + 34, [['CPF/CNPJ:', g('cliente.doc'), .5], ['Tel.:', g('cliente.tel'), .5]]);
  linhaCampos(y + 49, [['Endereço:', g('cliente.endereco'), .5], ['Bairro:', g('cliente.bairro'), .25], ['Cep:', g('cliente.cep'), .25]]);
  linhaCampos(y + 64, [['Montadora:', g('veiculo.montadora'), .28], ['Veículo:', g('veiculo.modelo'), .32], ['Ano:', g('veiculo.ano'), .16], ['Placa:', g('veiculo.placa'), .24]]);
  y += 84;

  // avaria
  const marcas = r.avaria?.marcas || [], usados = [...new Set(marcas.map(m => m.t))];
  const ch = carros ? (CW - 16) * carros.h / carros.w : 0;
  const extras = (r.extras || []).filter(e => e && (e.nome || e.estado));
  const linhasItens = Math.ceil((ITENS.length + extras.length) / 2);
  const subH = 16 + Math.max(linhasItens, 5) * 11.5;
  const obsL = d.quebrar('Observações: ' + (r.obs || ''), CW - 16, 8.5);
  const pertL = d.quebrar('Há pertences no interior do veículo? Quais? ' + (r.pertences || ''), CW - 16, 8.5);
  const avH = 17 + 13 + ch + 4 + (usados.length ? 11 : 0) + subH + 8 + 62 + (obsL.length + pertL.length) * 11.5 + 8;
  caixa('AVARIA — CHECK LIST ENTRADA DE VEÍCULOS', avH);
  let yy = y + 18;
  let xx = opcao(M + 30, yy, r.avaria?.sujo, 'Veículo sujo/molhado, prejudicando a avaliação');
  opcao(Math.max(xx + 20, W / 2 + 30), yy, r.avaria?.guincho, 'Veículo entregue por guincho');
  yy += 13;
  if (carros) d.imagem(carros, M + 8, yy, CW - 16, ch);
  yy += ch + 4;
  if (usados.length) { d.texto('Legenda: ' + usados.map(t => `${t} = ${TIPOS_AVARIA[t]}`).join(' · '), M + 8, yy, { size: 7.5, cor: '#444444' }); yy += 11; }
  // 3 colunas: itens / pneus / combustível
  const c1 = (CW - 16) * 0.46, c2 = (CW - 16) * 0.36, c3 = CW - 16 - c1 - c2 - 12;
  const x1 = M + 8, x2 = x1 + c1 + 6, x3 = x2 + c2 + 6;
  [[x1, c1], [x2, c2], [x3, c3]].forEach(([x, w]) => d.ret(x, yy, w, subH, { fill: C.cinza, r: 3 }));
  d.texto('✓ Existente / X Inexistente / A Avariado'.replace('✓', 'v'), x1 + 5, yy + 4, { size: 7.5, bold: true });
  d.texto('Estado dos Pneus', x2 + 5, yy + 4, { size: 7.5, bold: true });
  d.texto('Combustível', x3 + 5, yy + 4, { size: 7.5, bold: true });
  const todosItens = [...ITENS.map(([k, n]) => [r.itens?.[k], n]), ...extras.map(e => [e.estado, e.nome || '—'])];
  todosItens.forEach(([v, n], i) => {
    const ix = x1 + 5 + (i % 2) * (c1 / 2), iy = yy + 16 + Math.floor(i / 2) * 11.5, [m, cor] = est(v);
    marca(ix, iy, m, cor); d.texto(n, ix + 11, iy + 0.4, { size: 8, maxW: c1 / 2 - 18 });
  });
  PNEUS.forEach(([k], i) => {
    const iy = yy + 16 + i * 11.5; let px = x2 + 5;
    d.texto(k, px, iy + 0.4, { size: 8, bold: true }); px += 22;
    ['bom', 'regular', 'ruim'].forEach(v => { px = opcao(px, iy, r.pneus?.[k] === v, v[0].toUpperCase() + v.slice(1)) - 3; });
  });
  COMBUSTIVEL.forEach(([v], i) => opcao(x3 + 5, yy + 16 + i * 11.5, r.combustivel === v, v));
  yy += subH + 8;
  // assinaturas
  const aw = (CW - 16 - 100) / 2;
  const sigs = await Promise.all([r.assinaturaCliente, r.assinaturaLoja].map(s => (s ? PDF.jpeg(s, { max: 600, q: 0.9 }) : null)));
  [['Assinatura Cliente ou Condutor', sigs[0]], ['Assinatura Loja', sigs[1]]].forEach(([t, img], k) => {
    const ax = M + 28 + k * (aw + 60);
    if (img) { const ih = Math.min(44, aw * img.h / img.w), iw = ih * img.w / img.h; d.imagem(img, ax + (aw - iw) / 2, yy + 46 - ih, iw, ih); }
    d.linha(ax, yy + 48, ax + aw, yy + 48, '#000000', 0.8);
    d.texto(t, ax + aw / 2, yy + 51, { size: 8, align: 'center' });
  });
  yy += 62;
  [[obsL, 'Observações:'], [pertL, 'Há pertences no interior do veículo? Quais?']].forEach(([ls, rot]) => {
    ls.forEach((l, i) => {
      if (i === 0) { d.texto(rot, M + 8, yy, { size: 8.5, bold: true }); d.texto(l.slice(rot.length).trim(), M + 10 + d.largura(rot, 8.5, true), yy, { size: 8.5, bold: true, cor: C.azul }); }
      else d.texto(l, M + 8, yy, { size: 8.5, bold: true, cor: C.azul });
      d.linha(M + 8, yy + 10, W - M - 8, yy + 10, '#8a9aa3', 0.5);
      yy += 11.5;
    });
  });
  y += avH + 4;

  // problemas / avarias
  const svObs = d.quebrar('Obs.: ' + (r.servicosObs || ''), CW - 16, 8.5);
  const svLinhas = Math.ceil(SERVICOS.length / 4);
  const prH = 17 + 14 + 14 + 15 + svLinhas * 12.5 + 4 + svObs.length * 11.5 + 6;
  caixa('PROBLEMAS / AVARIAS', prH);
  yy = y + 19;
  const pergunta = (txt, v, rot2, val2) => {
    d.texto(txt, M + 8, yy, { size: 8.5, bold: true });
    let px = M + 14 + d.largura(txt, 8.5, true);
    px = opcao(px, yy, v === 'sim', 'Sim'); px = opcao(px, yy, v === 'nao', 'Não');
    campo(rot2, val2, px, yy, W - M - px);
    yy += 14;
  };
  pergunta('Existe alguma luz acesa indicativa de falha no painel?', r.luzPainel?.v, 'Qual?', g('luzPainel.qual'));
  pergunta('Feito teste do funcionamento do sensor de chuva?', r.sensorChuva?.v, 'Obs.:', g('sensorChuva.obs'));
  linhaCampos(yy, [['KM da entrada do veículo:', g('kmEntrada'), .5], ['KM da saída do veículo:', g('kmSaida'), .5]]);
  yy += 16;
  SERVICOS.forEach((sv, i) => opcao(M + 10 + (i % 4) * ((CW - 20) / 4), yy + Math.floor(i / 4) * 12.5, (r.servicos || []).includes(sv), sv));
  yy += svLinhas * 12.5 + 4;
  svObs.forEach(l => { d.texto(l, M + 8, yy, { size: 8.5, bold: true, cor: C.azul }); d.linha(M + 8, yy + 10, W - M - 8, yy + 10, '#8a9aa3', 0.5); yy += 11.5; });
  y += prH + 4;

  // venda e garantia
  const pg = r.pagamento || {};
  caixa('VENDA E GARANTIA', 92);
  yy = y + 19;
  linhaCampos(yy, [['Vendedor(a):', g('vendedor'), .4], ['Nº da Venda:', g('numVenda'), .3], ['Valor:', r.valor ? 'R$ ' + r.valor : '', .3]]);
  yy += 15;
  d.texto('Forma de Pagamento:', M + 8, yy, { size: 8.5, bold: true });
  let px = M + 14 + d.largura('Forma de Pagamento:', 8.5, true);
  px = opcao(px, yy, pg.forma === 'pix', 'PIX Conta:' + (pg.forma === 'pix' && pg.pixConta ? ' ' + pg.pixConta : ''));
  px = opcao(px, yy, pg.forma === 'dinheiro', 'Dinheiro'); px = opcao(px, yy, pg.forma === 'debito', 'Débito');
  opcao(px, yy, pg.forma === 'credito', 'Crédito:' + (pg.forma === 'credito' && pg.credito ? ' ' + pg.credito : ''));
  yy += 14;
  d.texto('Garantia de Serviço:', M + 8, yy, { size: 8.5, bold: true });
  px = M + 14 + d.largura('Garantia de Serviço:', 8.5, true);
  px = opcao(px, yy, r.garantia?.tem === 'sim', 'Sim'); px = opcao(px, yy, r.garantia?.tem === 'nao', 'Não') + 6;
  ['12 meses', '06 meses', '90 dias', '30 dias'].forEach(pz => { px = opcao(px, yy, r.garantia?.tem === 'sim' && r.garantia?.prazo === pz, pz); });
  yy += 14;
  linhaCampos(yy, [['Peça Instalada:', g('peca'), .26], ['Vistoriador(a):', g('vistoriador'), .34], ['Técnico de instalação:', g('tecnico'), .4]]);
  yy += 15;
  d.texto('Retorno de Garantia —', M + 8, yy, { size: 8.5, bold: true });
  px = M + 14 + d.largura('Retorno de Garantia —', 8.5, true);
  px = opcao(px, yy, r.retorno === 'seguro', 'Seguro'); px = opcao(px, yy, r.retorno === 'particular', 'Particular') + 4;
  const resto = W - M - 8 - px;
  campo('Horário entrada:', g('horaEntrada'), px, yy, resto / 2); campo('Horário saída:', g('horaSaida'), px + resto / 2, yy, resto / 2);
  y += 96;

  // termo de condição
  const termoL = d.quebrar(termoDe(r), CW - 20, 8);
  const aceite = r.assinado ? d.quebrar(`Aceito por ${r.assinado.nome}${r.assinado.doc ? ' (' + r.assinado.doc + ')' : ''} em ${dataHora(r.assinado.em)} — ${r.assinado.via === 'presencial' ? 'assinado na loja' : 'assinado pelo celular a partir do link enviado por WhatsApp'}.`, CW - 20, 8, true) : [];
  const tH = 19 + termoL.length * 10.5 + aceite.length * 10.5 + 6;
  caixa('TERMO DE CONDIÇÃO', tH);
  yy = y + 18;
  termoL.forEach(l => { d.texto(l, M + 10, yy, { size: 8, cor: '#33454f' }); yy += 10.5; });
  aceite.forEach(l => { d.texto(l, M + 10, yy, { size: 8, bold: true, cor: C.ok }); yy += 10.5; });
  y += tH + 4;

  // fotos
  const fotos = r.fotos || [];
  if (fotos.length && !o.semFotos) {
    d.novaPagina(); y = M;
    const gap = 8, fw = (CW - 16 - 2 * gap) / 3, fh = fw * 0.75;
    caixa(`FOTOS DO VEÍCULO — Cód. ${g('codigo')} · ${g('veiculo.placa')}`, 17);
    y += 22;
    for (let i = 0; i < fotos.length; i += 3) {
      const imgs = await Promise.all(fotos.slice(i, i + 3).map(f => PDF.jpeg(f, { max: 800, prop: 4 / 3, q: 0.75 })));
      quebra(fh + 8);
      imgs.forEach((img, k) => { const fx = M + 8 + k * (fw + gap); if (img) d.imagem(img, fx, y, fw, fh); d.ret(fx, y, fw, fh, { stroke: '#dce5e9', lw: 0.8 }); });
      y += fh + gap;
    }
  }

  // rodapé
  const total = d.pages.length;
  d.pages.forEach((pg2, i) => {
    d.pg = pg2;
    d.texto(`FV Vidros Automotivos e Acessórios · Check-list Cód. ${g('codigo')} · ${g('veiculo.placa')}`, M, H - M - 8, { size: 7, cor: C.mut });
    d.texto(`Página ${i + 1} de ${total}`, W - M, H - M - 8, { size: 7, cor: C.mut, align: 'right' });
  });
  return d.gerar();
}

/* ---------------- Início ---------------- */
window.addEventListener('beforeunload', e => { if (window._sujo) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('hashchange', rota);
DB.abrir().then(rota).catch(e => { app.innerHTML = `<p class="vazio">Não foi possível abrir o banco de dados do aparelho.<br>${esc(e.message)}</p>`; });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
