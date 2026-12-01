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
/* adapta registros antigos ao formato atual, sem perder nada:
   marcas soltas viram avarias; fotos soltas viram "Fotos gerais"; pneu "ruim" vira "danificado" */
function normalizar(r) {
  if (!r || typeof r !== 'object') return r;
  r.avaria = r.avaria || {};
  if (!Array.isArray(r.avarias)) {
    r.avarias = (r.avaria.marcas || []).map(m => ({ id: uid(), v: m.v, reg: '', x: m.x, y: m.y, t: m.t, desc: '', fotos: [] }));
    const fts = (r.fotos || []).filter(Boolean);
    if (fts.length) r.avarias.push({ id: uid(), v: '', reg: 'geral', t: '', desc: 'Fotos do veículo (registradas antes da atualização)', fotos: fts.map(src => ({ id: uid(), src, desc: '' })) });
  }
  delete r.avaria.marcas; delete r.fotos;
  if (r.pneus) Object.keys(r.pneus).forEach(k => { if (r.pneus[k] === 'ruim') r.pneus[k] = 'danificado'; });
  return r;
}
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
  todos() { return this.tx('readonly', s => s.getAll()).then(l => (l || []).map(normalizar)); },
  pegar(id) { return this.tx('readonly', s => s.get(id)).then(normalizar); },
  salvar(o) { protegerArmazenamento(); return this.tx('readwrite', s => s.put(o)); },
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
  if (location.hash.startsWith('#v=')) return telaCliente(location.hash.slice(3), true);
  if (localStorage.getItem('fv-pin') && !sessionStorage.getItem('fv-pin-ok')) return telaBloqueio();
  if (location.hash.startsWith('#r=')) return receberRetorno(location.hash.slice(3));
  if (location.hash.startsWith('#s=')) return receberRetorno(location.hash.slice(3), true);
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
    const qd = soDig(q), dia = $('#fData').value;
    $('#fDataLimpar').hidden = !dia;
    const lista = todos.filter(c => {
      if (filtro !== 'todos' && (c.status || 'aberto') !== filtro) return false;
      if (dia && c.data !== dia) return false;
      if (!q) return true;
      const txt = [c.codigo, c.cliente?.nome, c.veiculo?.placa, c.veiculo?.modelo, c.veiculo?.montadora, c.numVenda].join(' ').toLowerCase();
      return txt.includes(q) || txt.replace(/-/g, '').includes(q.replace(/-/g, '')) || (qd.length >= 4 && soDig(c.cliente?.tel + c.cliente?.doc).includes(qd));
    });
    $('#vazio').hidden = lista.length > 0;
    $('#vazio').innerHTML = todos.length ? 'Nenhum resultado para a busca.' : 'Nenhum check-list ainda.<br>Toque em <b>Novo check-list</b> para começar.';
    $('#lista').innerHTML = lista.map(c => {
      const st = c.status || 'aberto', fin = st === 'finalizado';
      return `<li><a class="item ${fin ? '' : 'item--aberto'}" href="#/${st === 'aberto' ? 'editar' : 'ver'}/${c.id}">
        <span class="item__placa">${esc(c.veiculo?.placa || (c.veiculo?.semPlaca ? 'SEM PLACA' : '———'))}</span>
        <span class="item__info"><b>${esc(c.cliente?.nome || 'Sem nome')}</b>
          <small>${esc([c.veiculo?.montadora, c.veiculo?.modelo, c.veiculo?.ano].filter(Boolean).join(' · '))}</small>
          <small>Nº ${esc(c.codigo)} · ${dataBR(c.data)} · ${avariasReais(c).length} avaria(s) · ${totalFotos(c)} foto(s)${c.revisoes?.length ? ` · revisão ${c.revisoes.length}` : ''}</small>
          <span class="badge ${fin ? 'badge--ok' : st === 'enviado' ? 'badge--env' : ''}">${STATUS_TXT[st]}${c.assinado ? ' · assinado' : ''}</span></span>
        <span class="item__lado">Cód. ${esc(c.codigo)}<br>${dataBR(c.data)}<b>${c.valor ? 'R$ ' + esc(c.valor) : ''}</b></span>
      </a></li>`;
    }).join('');
  };
  $('#busca').addEventListener('input', desenhar);
  $('#fData').addEventListener('change', desenhar);
  $('#fDataLimpar').addEventListener('click', () => { $('#fData').value = ''; desenhar(); });
  $('#filtros').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    $$('.chip', $('#filtros')).forEach(x => x.classList.toggle('ativo', x === b));
    filtro = b.dataset.f; desenhar();
  });
  desenhar();
}

/* =========================================================
   TELA: FORMULÁRIO (em etapas)
   ========================================================= */
const GRUPOS_ITENS = [
  ['Acessórios e documentos', ['antena', 'documentos', 'calotas', 'manual', 'tapetes', 'radio']],
  ['Equipamentos de segurança', ['chaveRoda', 'macaco', 'extintor', 'triangulo']],
];
const PNEU_OPC = [['bom', 'Bom'], ['regular', 'Regular'], ['danificado', 'Danificado'], ['na', 'Não se aplica']];
const ROTULOS_CAMPOS = { codigo: 'Código', data: 'Data', cliente: 'Dados do cliente', veiculo: 'Veículo', avaria: 'Condições de entrada', avarias: 'Avarias e fotos',
  itens: 'Itens', extras: 'Outros itens', pneus: 'Pneus', combustivel: 'Combustível', obs: 'Observações', pertences: 'Pertences', luzPainel: 'Luz no painel',
  sensorChuva: 'Sensor de chuva', kmEntrada: 'KM entrada', kmSaida: 'KM saída', servicos: 'Serviços', servicosObs: 'Obs. do serviço', vendedor: 'Vendedor',
  numVenda: 'Nº da venda', valor: 'Valor', peca: 'Peça instalada', pagamento: 'Pagamento', garantia: 'Garantia', retorno: 'Retorno de garantia',
  vistoriador: 'Vistoriador', tecnico: 'Técnico', horaEntrada: 'Horário de entrada', horaSaida: 'Horário de saída', assinaturaLoja: 'Assinatura do vistoriador', assinaturaCliente: 'Assinatura do cliente' };
const placaNorm = p => String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

async function telaForm(id, baseId) {
  let reg;
  const c = cfg();
  if (id) {
    reg = await DB.pegar(id);
    if (!reg) { toast('Check-list não encontrado', true); location.hash = '#/'; return; }
  } else {
    reg = normalizar({ id: uid(), novo: true, codigo: String(c.proxCodigo), data: hojeISO(), numVenda: String(c.proxVenda), horaEntrada: horaAgora(), avaria: {}, avarias: [], modoAceite: 'whats' });
    if (baseId) { // novo check-list aproveitando cliente/veículo
      const b = await DB.pegar(baseId);
      if (b) { reg.cliente = { ...b.cliente }; reg.veiculo = { ...b.veiculo }; }
    }
  }
  // laudo finalizado: só abre para correção (com motivo registrado)
  const correcao = reg.status === 'finalizado' ? (window._corrigir?.id === reg.id ? window._corrigir : null) : null;
  if (reg.status === 'finalizado' && !correcao) { toast('Laudo finalizado. Use "Corrigir laudo" para alterar.', true); location.replace('#/ver/' + reg.id); return; }
  window._corrigir = null;
  const original = JSON.stringify(reg);

  montar('#tpl-form', correcao ? `Corrigir · Cód. ${reg.codigo}` : id ? `Editar · Cód. ${reg.codigo}` : 'Nova vistoria');
  const form = $('#form');
  window._sujo = false;
  if (correcao) { $('#avisoCorrecao').hidden = false; $('#avisoCorrecao').textContent = `Correção do laudo finalizado. Motivo: ${correcao.motivo}. A alteração fica registrada no histórico do laudo.`; }

  /* --- partes dinâmicas --- */
  const itemNome = Object.fromEntries(ITENS);
  $('#gruposItens').innerHTML = GRUPOS_ITENS.map(([g, ks]) => `<div class="grupo"><h3 class="grupo__tit">${g} <span class="contador" data-cont="${g}"></span></h3><div class="itens">
      ${ks.map(k => itemHtml(`itens.${k}`, `<span>${itemNome[k]}</span>`)).join('')}</div></div>`).join('') +
    `<div class="grupo"><h3 class="grupo__tit">Outros itens <small>(opcional)</small></h3><div class="itens">
      ${Array.from({ length: N_EXTRAS }, (_, i) => itemHtml(`extras.${i}.estado`, `<input data-k="extras.${i}.nome" placeholder="Outro item...">`)).join('')}</div></div>`;
  $('#pneus').innerHTML = PNEUS.map(([k, n]) => `<div class="pn" data-pneu="${k}"><b>${k} <small>· ${n}</small></b><div class="seg seg--wrap">
    ${PNEU_OPC.map(([v, t]) => `<label><input type="radio" name="pneus.${k}" value="${v}" data-k="pneus.${k}"><span>${t}</span></label>`).join('')}</div></div>`).join('');
  $('#comb').innerHTML = COMBUSTIVEL.map(([v, p]) => `<label><input type="radio" name="combustivel" value="${v}" data-k="combustivel"><span><i style="--n:${p}"></i>${v}</span></label>`).join('');
  $('#servicos').innerHTML = SERVICOS.map(s => `<label class="sv"><input type="checkbox" value="${s}" data-k="servicos" data-multi><span>${s}</span></label>`).join('');

  $('#dlMontadoras').innerHTML = MONTADORAS.map(m => `<option value="${m}">`).join('');
  $('#dlVendedores').innerHTML = c.vendedores.map(m => `<option value="${esc(m)}">`).join('');
  $('#dlTecnicos').innerHTML = c.tecnicos.map(m => `<option value="${esc(m)}">`).join('');
  const pixInput = $('[data-k="pagamento.pixConta"]');
  if (c.pix.length) { pixInput.setAttribute('list', 'dlPix'); form.insertAdjacentHTML('beforeend', `<datalist id="dlPix">${c.pix.map(p => `<option value="${esc(p)}">`).join('')}</datalist>`); }
  const anteriores = (await DB.todos()).filter(r => r.id !== reg.id).sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));
  const clientes = new Map();
  anteriores.forEach(r => { if (r.cliente?.nome && !clientes.has(r.cliente.nome)) clientes.set(r.cliente.nome, r); });
  $('#dlClientes').innerHTML = [...clientes.keys()].map(n => `<option value="${esc(n)}">`).join('');

  /* --- preencher valores --- */
  if (!reg.modoAceite) reg.modoAceite = reg.assinaturaCliente ? 'loja' : 'whats';
  $('#termoTxt').textContent = termoDe(reg);
  preencher(form, reg);
  let avarias = JSON.parse(JSON.stringify(reg.avarias || []));
  const fipeCtl = montarFipe(form, reg);

  /* --- mapa de avarias --- */
  const atualizarNenhuma = () => {
    const n = avarias.filter(a => a.reg !== 'geral').length;
    $('#nAvarias').textContent = n;
    $('#boxNenhuma').hidden = n > 0;
    if (n > 0) $('#nenhumaAvaria').checked = false;
  };
  const mapa = montarAvarias({ caixa: $('#carros'), lista: $('#listaAvarias'), obterAvarias: () => avarias,
    aoMudar: novo => { avarias = novo; window._sujo = true; atualizarNenhuma(); } });
  atualizarNenhuma();

  /* --- assinaturas --- */
  const pads = $$('canvas[data-sig]').map(cv => criarAssinatura(cv, reg[cv.dataset.sig], () => (window._sujo = true)));
  const pad = k => pads.find(p => p.chave === k);
  const onResize = () => pads.forEach(p => p.ajustar());
  window.addEventListener('resize', onResize);
  limparTela = () => window.removeEventListener('resize', onResize);
  $$('[data-limpar]').forEach(b => b.addEventListener('click', () => pad(b.dataset.limpar).limpar()));
  const modoAtual = () => form.querySelector('input[name="modoAceite"]:checked')?.value || 'whats';

  /* --- etapas --- */
  const passos = $$('.passo', form);
  let atual = 0, visitado = id ? passos.length - 1 : 0;
  $('#passos').innerHTML = passos.map((p, i) => `<button type="button" data-p="${i}"><b>${i + 1}</b><span>${p.dataset.nome}</span></button>`).join('');
  const textoFinal = () => correcao ? 'Salvar correção' : (modoAtual() === 'loja' || reg.assinado ? 'Finalizar vistoria' : 'Finalizar e enviar');
  function irPara(n, rolar = true) {
    atual = n; visitado = Math.max(visitado, n);
    passos.forEach((p, i) => { p.hidden = i !== n; });
    $('#pNum').textContent = `Etapa ${n + 1} de ${passos.length}`;
    $('#pNome').textContent = passos[n].dataset.nome;
    const pct = Math.round(n / (passos.length - 1) * 100);
    $('#pBarra').style.width = pct + '%'; $('#pPct').textContent = pct + '%';
    $$('#passos button').forEach((b, i) => { b.classList.toggle('atual', i === n); b.classList.toggle('feito', i < n || i <= visitado && i !== n); });
    $('#passos button.atual')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    $('#btnAnterior').disabled = n === 0;
    $('#btnProximo').textContent = n === passos.length - 1 ? textoFinal() : 'Próximo';
    if (passos[n].id === 's-assin') {
      $('#nomeVist').textContent = $('[data-k="vistoriador"]').value ? '— ' + $('[data-k="vistoriador"]').value : '';
      $('#nomeCli').textContent = $('[data-k="cliente.nome"]').value ? '— ' + $('[data-k="cliente.nome"]').value : '';
      requestAnimationFrame(() => pads.forEach(p => p.ajustar()));
    }
    if (passos[n].id === 's-itens') atualizarContadores();
    if (rolar) window.scrollTo(0, 0);
  }

  /* --- validação de cada etapa --- */
  const marcarErro = (el, msg) => {
    el.classList.add('erro');
    el.scrollIntoView({ block: 'center' });
    if (el.focus && /INPUT|SELECT|TEXTAREA/.test(el.tagName)) el.focus({ preventScroll: true });
    toast(msg, true);
    return false;
  };
  const valor = k => (form.querySelector(`[data-k="${k}"]`)?.value || '').trim();
  const marcado = nome => !!form.querySelector(`input[name="${nome}"]:checked`);
  function validar(n) {
    const sid = passos[n].id;
    if (sid === 's-veiculo') {
      for (const k of ['codigo', 'data']) if (!valor(k)) return marcarErro(form.querySelector(`[data-k="${k}"]`), 'Preencha o código e a data.');
      if (!$('#semPlaca').checked && placaNorm(valor('veiculo.placa')).length < 7) return marcarErro($('#inPlaca'), 'Informe a placa completa ou marque "Continuar sem informar a placa".');
      if (!valor('veiculo.montadora')) return marcarErro(fipeCtl.primeiroCampo(), 'Escolha o fabricante do veículo.');
      if (!valor('veiculo.modelo')) return marcarErro(fipeCtl.manualVisivel() ? form.querySelector('[data-k="veiculo.modelo"]') : $('#fpModelo'), 'Escolha o modelo do veículo.');
      if (!valor('cliente.nome')) return marcarErro(form.querySelector('[data-k="cliente.nome"]'), 'Informe o nome do cliente.');
      if (soDig(valor('cliente.tel')).length < 10) return marcarErro(form.querySelector('[data-k="cliente.tel"]'), 'Informe o telefone do cliente com DDD.');
    }
    if (sid === 's-avaria') {
      const sem = avarias.filter(a => a.reg !== 'geral' && !a.t);
      if (sem.length) return marcarErro($('#listaAvarias'), 'Há avaria sem tipo. Toque nela e escolha o tipo.');
      if (!avarias.some(a => a.reg !== 'geral') && !$('#nenhumaAvaria').checked) return marcarErro($('#boxNenhuma'), 'Registre as avarias ou confirme que o veículo não tem avarias.');
    }
    if (sid === 's-itens') {
      for (const [k, n] of ITENS) if (!marcado(`itens.${k}`)) return marcarErro(form.querySelector(`input[name="itens.${k}"]`).closest('.it'), `Avalie o item "${n}".`);
      for (let i = 0; i < N_EXTRAS; i++) if (valor(`extras.${i}.nome`) && !marcado(`extras.${i}.estado`)) return marcarErro(form.querySelector(`input[name="extras.${i}.estado"]`).closest('.it'), 'Avalie o item que você escreveu em "Outros itens".');
      for (const [k, n] of PNEUS) if (!marcado(`pneus.${k}`)) return marcarErro(form.querySelector(`[data-pneu="${k}"]`), `Avalie o pneu ${k} (${n}).`);
      if (!marcado('combustivel')) return marcarErro($('#comb'), 'Marque o nível de combustível.');
    }
    if (sid === 's-problemas') {
      if (!marcado('luzPainel.v')) return marcarErro(form.querySelector('input[name="luzPainel.v"]').closest('.pergunta'), 'Responda se há luz de falha acesa no painel.');
      if (!marcado('sensorChuva.v')) return marcarErro(form.querySelector('input[name="sensorChuva.v"]').closest('.pergunta'), 'Responda sobre o teste do sensor de chuva.');
    }
    if (sid === 's-venda' && !valor('vistoriador')) return marcarErro(form.querySelector('[data-k="vistoriador"]'), 'Informe o nome do vistoriador.');
    if (sid === 's-assin') {
      if (!pad('assinaturaLoja').temDesenho()) return marcarErro(pad('assinaturaLoja').canvas, 'O vistoriador precisa assinar.');
      if (modoAtual() === 'loja' && !pad('assinaturaCliente').temDesenho()) return marcarErro(pad('assinaturaCliente').canvas, 'O cliente precisa assinar (ou escolha "Pelo WhatsApp").');
    }
    return true;
  }
  function atualizarContadores() {
    GRUPOS_ITENS.forEach(([g, ks]) => { const el = form.querySelector(`[data-cont="${g}"]`); if (el) el.textContent = `${ks.filter(k => marcado(`itens.${k}`)).length}/${ks.length}`; });
    const el = form.querySelector('[data-cont="pneus"]'); if (el) el.textContent = `${PNEUS.filter(([k]) => marcado(`pneus.${k}`)).length}/${PNEUS.length}`;
  }

  // verificações contra duplicidade (só para vistoria nova)
  async function conferirDuplicidade() {
    if (!reg.novo) return true;
    const cod = valor('codigo');
    const mesmoCod = anteriores.find(o => String(o.codigo) === cod);
    if (mesmoCod) { marcarErro(form.querySelector('[data-k="codigo"]'), `O código ${cod} já foi usado (${mesmoCod.cliente?.nome || 'outra vistoria'}). Use outro código.`); return false; }
    const pl = placaNorm(valor('veiculo.placa'));
    const aberta = pl && anteriores.find(o => placaNorm(o.veiculo?.placa) === pl && o.data === valor('data') && o.status !== 'finalizado');
    if (aberta && confirm(`Já existe uma vistoria em andamento para a placa ${valor('veiculo.placa')} nesta data (Cód. ${aberta.codigo}). Abrir a existente em vez de criar outra?`)) {
      window._sujo = false; location.hash = `#/editar/${aberta.id}`; return false;
    }
    return true;
  }

  /* --- eventos --- */
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    window._sujo = true;
    const m = e.target.dataset.mask;
    if (m) e.target.value = MASCARAS[m](e.target.value);
    e.target.classList.remove('erro');
  });
  form.addEventListener('change', e => {
    atualizarCond();
    e.target.closest('.erro')?.classList.remove('erro');
    if (e.target.name === 'modoAceite') { $('#btnProximo').textContent = atual === passos.length - 1 ? textoFinal() : 'Próximo'; requestAnimationFrame(() => pads.forEach(p => p.ajustar())); }
    if (passos[atual].id === 's-itens') atualizarContadores();
  });
  $('#passos').addEventListener('click', e => {
    const b = e.target.closest('button[data-p]'); if (!b) return;
    const n = +b.dataset.p;
    if (n <= atual || n <= visitado) return irPara(n);
    for (let i = atual; i < n; i++) if (!validar(i)) return irPara(i, false);
    irPara(n);
  });
  $('#btnAnterior').addEventListener('click', () => { if (atual > 0) irPara(atual - 1); });
  $('#btnProximo').addEventListener('click', async () => {
    if (atual < passos.length - 1) {
      if (!validar(atual)) return;
      if (atual === 0 && !(await conferirDuplicidade())) return;
      if (!correcao) await salvar('passo');
      irPara(atual + 1);
    } else finalizar();
  });
  $('#btnRascunho').addEventListener('click', () => (correcao ? toast('Na correção, use "Salvar correção" na última etapa.', true) : salvar('rascunho')));

  // placa: sem placa / vistoria anterior do mesmo veículo
  const atualizarSemPlaca = () => { const s = $('#semPlaca').checked; $('#inPlaca').disabled = s; if (s) { $('#inPlaca').value = ''; $('#sugPlaca').innerHTML = ''; } };
  $('#semPlaca').addEventListener('change', atualizarSemPlaca); atualizarSemPlaca();
  $('#inPlaca').addEventListener('input', () => {
    const pl = placaNorm($('#inPlaca').value), box = $('#sugPlaca');
    const ant = pl.length === 7 ? anteriores.find(o => placaNorm(o.veiculo?.placa) === pl) : null;
    box.innerHTML = ant ? `<div class="sugestao"><span>Este veículo já passou por vistoria em <b>${dataBR(ant.data)}</b> (Cód. ${esc(ant.codigo)} · ${esc([ant.veiculo?.montadora, ant.veiculo?.modelo].filter(Boolean).join(' '))}${ant.cliente?.nome ? ' · ' + esc(ant.cliente.nome) : ''}).</span>
      <button type="button" class="btn btn--primario btn--pq" id="usarAnterior">Preencher dados do veículo e do cliente</button></div>` : '';
    if (ant) $('#usarAnterior').onclick = () => {
      ['montadora', 'modelo', 'ano'].forEach(k => { form.querySelector(`[data-k="veiculo.${k}"]`).value = ant.veiculo?.[k] || ''; });
      ['nome', 'doc', 'tel', 'endereco', 'bairro', 'cep'].forEach(k => { form.querySelector(`[data-k="cliente.${k}"]`).value = ant.cliente?.[k] || ''; });
      fipeCtl.restaurar(ant.veiculo?.fipe); window._sujo = true; box.innerHTML = ''; toast('Dados preenchidos. Confira antes de seguir.');
    };
  });

  // autocompletar cliente já atendido
  $('[data-k="cliente.nome"]').addEventListener('change', e => {
    const r = clientes.get(e.target.value);
    if (!r || $('[data-k="cliente.tel"]').value) return;
    ['doc', 'tel', 'endereco', 'bairro', 'cep'].forEach(k => { $(`[data-k="cliente.${k}"]`).value = r.cliente[k] || ''; });
    toast('Dados do cliente preenchidos');
  });

  // busca de CEP (ViaCEP)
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
  $('#marcarTodos').addEventListener('click', () => {
    const faltam = ITENS.filter(([k]) => !marcado(`itens.${k}`));
    if (!faltam.length) return toast('Todos os itens já foram avaliados.');
    if (!confirm(`Marcar como EXISTENTE os ${faltam.length} itens ainda sem resposta?\n\n${faltam.map(([, n]) => n).join(', ')}`)) return;
    faltam.forEach(([k]) => { $(`input[name="itens.${k}"][value="ok"]`).checked = true; });
    window._sujo = true; atualizarContadores();
  });

  /* --- salvar --- */
  let salvando = false;
  const montarFinal = () => {
    const dados = coletar(form);
    let fp = {}; try { fp = JSON.parse($('#fpCodigos').value || '{}'); } catch { /* sem códigos */ }
    dados.veiculo = { ...dados.veiculo, fipe: fp.marca ? fp : undefined };
    if (dados.veiculo.semPlaca) dados.veiculo.placa = '';
    return {
      ...reg, ...dados, avarias: JSON.parse(JSON.stringify(avarias)),
      assinaturaCliente: pad('assinaturaCliente').valor(), assinaturaLoja: pad('assinaturaLoja').valor(),
      atualizadoEm: Date.now(), criadoEm: reg.criadoEm || Date.now(),
    };
  };
  async function gravar(final) {
    const eraNovo = final.novo; delete final.novo;
    await DB.salvar(final);
    if (eraNovo) { // avança a numeração e guarda nomes da equipe
      const cc = cfg();
      cc.proxCodigo = Math.max(cc.proxCodigo, (parseInt(final.codigo) || 0) + 1);
      if (final.numVenda) cc.proxVenda = Math.max(cc.proxVenda, (parseInt(final.numVenda) || 0) + 1);
      [['vendedores', final.vendedor], ['vendedores', final.vistoriador], ['tecnicos', final.tecnico]].forEach(([l, n]) => { if (n && !cc[l].includes(n)) cc[l].push(n); });
      salvarCfg(cc);
      history.replaceState(null, '', `#/editar/${final.id}`);
    }
    reg = final; window._sujo = false;
  }
  async function salvar(modo) {
    if (salvando) return;
    salvando = true;
    try {
      const final = montarFinal();
      final.status = reg.status || 'aberto';
      await gravar(final);
      if (modo === 'rascunho') toast('Rascunho salvo');
    } catch (e) { console.error(e); toast('Não foi possível salvar: ' + e.message, true); }
    finally { salvando = false; }
  }
  async function finalizar() {
    if (salvando) return;
    for (let i = 0; i < passos.length; i++) if (!validar(i)) { if (i !== atual) { irPara(i, false); validar(i); } return; }
    salvando = true;
    try {
      const final = montarFinal();
      const agora = Date.now();
      if (correcao) {
        const antes = JSON.parse(original);
        const mudou = Object.keys(ROTULOS_CAMPOS).filter(k => JSON.stringify(antes[k] ?? null) !== JSON.stringify(final[k] ?? null));
        if (!mudou.length) { toast('Nenhuma alteração feita.'); window._sujo = false; location.replace('#/ver/' + reg.id); return; }
        final.revisoes = [...(antes.revisoes || []), { n: (antes.revisoes || []).length + 1, em: agora, motivo: correcao.motivo, por: final.vistoriador || '', alteracoes: mudou.map(k => ROTULOS_CAMPOS[k]) }];
        if (final.assinado && final.assinado.h && hashReg(final) !== final.assinado.h) final.assinado = { ...final.assinado, alterado: true };
        final.status = 'finalizado';
        await gravar(final);
        toast(`Correção registrada (revisão ${final.revisoes.length}).`);
        location.replace(`#/ver/${final.id}`);
        return;
      }
      const loja = modoAtual() === 'loja';
      final.termoTexto = termoAtual();
      final.assinadoVistoriador = { nome: final.vistoriador, em: agora };
      if (loja) {
        if (!final.horaSaida) final.horaSaida = horaAgora();
        if (!reg.assinado || reg.assinado.via === 'presencial') final.assinado = { nome: final.cliente?.nome || '', doc: final.cliente?.doc || '', em: agora, via: 'presencial', h: hashReg(final) };
      }
      final.status = final.assinado ? 'finalizado' : 'enviado';
      if (final.status === 'finalizado') final.finalizadoEm = final.finalizadoEm || agora;
      await gravar(final);
      toast(final.status === 'enviado' ? 'Vistoria pronta! Agora envie ao cliente.' : 'Vistoria finalizada!');
      if (final.status === 'enviado') window._abrirEnvio = final.id;
      location.replace(`#/ver/${final.id}`);
    } catch (e) { console.error(e); toast('Não foi possível finalizar: ' + e.message, true); }
    finally { salvando = false; }
  }

  function atualizarCond() {
    $$('.cond', form).forEach(el => {
      const [k, v] = el.dataset.show.split('=');
      const sel = form.querySelector(`input[name="${k}"]:checked`);
      el.classList.toggle('mostrar', !!sel && sel.value === v);
    });
  }
  atualizarCond();
  irPara(0);
  void mapa;
}

function itemHtml(k, nome) {
  return `<div class="it"><span class="it__nome">${nome}</span><div class="tri">
    <label title="Existente"><input type="radio" name="${k}" value="ok" data-k="${k}"><span>✓<small>Existe</small></span></label>
    <label title="Inexistente"><input type="radio" name="${k}" value="x" data-k="${k}"><span>X<small>Não tem</small></span></label>
    <label title="Avariado"><input type="radio" name="${k}" value="a" data-k="${k}"><span>A<small>Avariado</small></span></label></div></div>`;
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
    e.preventDefault(); desenhando = true; cv.classList.remove('erro'); cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + .1, y + .1); ctx.stroke();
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
    chave: cv.dataset.sig, ajustar, canvas: cv,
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
  montar('#tpl-ver', `Vistoria ${r.codigo} · ${r.veiculo?.placa || 'sem placa'}`);
  const html = folhaHtml(r);
  $('#folha').innerHTML = html;
  ajustarFolha();
  window.addEventListener('resize', ajustarFolha);
  limparTela = () => window.removeEventListener('resize', ajustarFolha);
  $('#vAvarias').innerHTML = avariasHtml(r, true);
  if ((r.revisoes || []).length) {
    $('#vRevisoes').hidden = false;
    $('#vRevLista').innerHTML = r.revisoes.map(v => `<li><b>Revisão ${v.n}</b> · ${dataHora(v.em)}${v.por ? ' · ' + esc(v.por) : ''}<br>Motivo: ${esc(v.motivo)}<br><small>Alterado: ${esc((v.alteracoes || []).join(', '))}</small></li>`).join('');
  }

  // etapas
  $('#trilha').innerHTML = trilhaHtml(r);
  const assinado = !!r.assinado;
  $('#vEnviar').hidden = assinado;
  $('#vEnviar span').textContent = r.envio ? 'Enviar de novo ao cliente' : 'Enviar ao cliente para assinar';
  $('#vColar').hidden = assinado || !r.envio;
  const alerta = r.assinado?.alterado ? 'O laudo foi corrigido depois da assinatura do cliente. Ele assinou a versão anterior: confira com ele ou envie de novo.'
    : r.envio && !assinado && hashReg(r) !== r.envio.h ? 'Você alterou a vistoria depois de enviar. Envie de novo para o cliente assinar a versão atual.' : '';
  $('#vAlerta').hidden = !alerta; $('#vAlerta').textContent = alerta;
  $('#vEnviar').addEventListener('click', () => abrirEnvio(r));
  $('#colarOk').addEventListener('click', () => {
    const m = $('#colarLink').value.match(/#([rs])=([A-Za-z0-9_~%-]+)/);
    if (!m) return toast('Cole o link completo que o cliente enviou.', true);
    receberRetorno(m[2], m[1] === 's');
  });

  // PDF
  const pdfAtual = async () => gerarPDF(r, { link: !assinado && r.envio ? (r.envio.link || await linkCliente(r)) : null });
  $('#vVerPdf').addEventListener('click', async () => {
    const w = window.open('', '_blank');
    if (w) w.document.write('<p style="font-family:sans-serif;padding:2rem">Gerando o laudo em PDF…</p>');
    toast('Gerando PDF…');
    try {
      const url = URL.createObjectURL(await pdfAtual());
      if (w) w.location.href = url; else baixar(await pdfAtual(), nomePdf(r));
    } catch (e) { console.error(e); if (w) w.close(); toast('Não foi possível gerar o PDF', true); }
  });
  $('#vBaixar').addEventListener('click', async () => {
    toast('Gerando PDF…');
    try { baixar(await pdfAtual(), nomePdf(r)); } catch (e) { console.error(e); toast('Não foi possível gerar o PDF', true); }
  });
  $('#vCompart').addEventListener('click', async () => {
    toast('Gerando PDF…');
    try { compartilharPdf(await pdfAtual(), nomePdf(r), `Laudo de vistoria nº ${r.codigo} — ${r.veiculo?.placa || ''}`); } catch (e) { console.error(e); toast('Não foi possível gerar o PDF', true); }
  });
  $('#vPdf').addEventListener('click', () => imprimir(html, r));

  // editar / corrigir (laudo finalizado não é alterado sem registro)
  const fin = r.status === 'finalizado';
  $('#vEditarTxt').textContent = fin ? 'Corrigir laudo' : 'Editar';
  $('#vEditar').href = `#/editar/${r.id}`;
  if (fin) $('#vEditar').addEventListener('click', e => {
    e.preventDefault();
    janela(`<div class="janela__topo"><h3>Corrigir laudo finalizado</h3><button class="fechar" data-fechar aria-label="Fechar">×</button></div>
      <p class="dica">O laudo continua guardado como está. A correção fica registrada com data, motivo e o que foi alterado, e aparece no PDF.</p>
      <label class="campo"><span>Motivo da correção *</span><textarea id="motivoCorr" rows="3" placeholder="Ex.: placa digitada errada"></textarea></label>
      <p class="erro-txt" id="motivoErro"></p>
      <button type="button" class="btn btn--primario btn--grande" id="motivoOk">Continuar para a correção</button>`);
    $('#motivoOk').onclick = () => {
      const m = $('#motivoCorr').value.trim();
      if (m.length < 5) { $('#motivoErro').textContent = 'Descreva o motivo da correção.'; return; }
      window._corrigir = { id: r.id, motivo: m };
      $('#janela').hidden = true;
      location.hash = `#/editar/${r.id}`;
    };
  });
  $('#vDuplicar').addEventListener('click', () => { location.hash = `#/novo/${r.id}`; });
  $('#vExcluir').addEventListener('click', async () => {
    if (fin) {
      if (prompt(`Este laudo está finalizado. Para excluir de vez a vistoria nº ${r.codigo}, digite EXCLUIR:`)?.trim().toUpperCase() !== 'EXCLUIR') return toast('Exclusão cancelada');
    } else if (!confirm(`Excluir a vistoria nº ${r.codigo} de ${r.cliente?.nome || ''}? Essa ação não pode ser desfeita.`)) return;
    await DB.excluir(r.id); toast('Vistoria excluída'); location.replace('#/');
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
  const usados = [...new Set(avariasReais(r).map(a => a.t).filter(Boolean))];

  const carros = Object.entries(VISTAS).map(([k, v]) => `<div class="carro"><svg viewBox="${v.vb}">${v.svg}
    ${marcasSvg(r, k)}</svg><small>${v.nome}</small></div>`).join('');

  const itens = ITENS.map(([k, n]) => `<div>${mk(r.itens?.[k])}${n}</div>`).join('') +
    (r.extras || []).filter(e => e && (e.nome || e.estado)).map(e => `<div>${mk(e.estado)}${esc(e.nome || '—')}</div>`).join('');
  const pneus = PNEUS.map(([k]) => `<div><b style="display:inline-block;width:30px">${k}</b>${PNEU_OPC.map(([v, t]) => op(r.pneus?.[k] === v, v === 'na' ? 'N/A' : v === 'danificado' ? 'Danif.' : t)).join('')}</div>`).join('');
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
      <div class="f-lin">${c('Montadora:', g('veiculo.montadora'))}${c('Veículo:', g('veiculo.modelo'))}${c('Ano:', g('veiculo.ano'))}${c('Placa:', g('veiculo.placa') || (r.veiculo?.semPlaca ? 'Sem placa' : ''))}</div>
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
      <div class="f-assin">${assin(r.assinaturaCliente, 'Assinatura Cliente ou Condutor')}${assin(r.assinaturaLoja, 'Assinatura Loja / Vistoriador')}</div>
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
      ['KM entrada', 'kmEntrada'], ['KM saída', 'kmSaida'], ['Observações', 'obs'],
      ['Avarias', r => avariasReais(r).map(a => nomeLocal(a) + (a.t ? ` (${TIPOS_AVARIA[a.t]})` : '')).join(' / ')], ['Fotos', r => totalFotos(r)],
      ['Assinado pelo cliente', r => r.assinado ? `${r.assinado.nome} ${dataHora(r.assinado.em)}` : ''], ['Revisões', r => (r.revisoes || []).length]];
    const todos = (await DB.todos()).sort((a, b) => a.criadoEm - b.criadoEm);
    const cel = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const linhas = [cols.map(c => cel(c[0])).join(';'), ...todos.map(r => cols.map(([, p]) => cel(typeof p === 'function' ? p(r) : getP(r, p))).join(';'))];
    baixar(`checklists-fv-${hojeISO()}.csv`, '﻿' + linhas.join('\r\n'), 'text/csv;charset=utf-8');
  });
  // link curto (Firebase da loja)
  const fbAtual = fbConfig();
  const fbStatus = (txt, ok) => { $('#fbStatus').textContent = txt; $('#fbStatus').className = ok ? 'aceite-ok' : 'dica'; };
  const doAparelho = !!cfg().firebase?.projectId;
  fbStatus(fbAtual ? `Conectado ao projeto Firebase “${fbAtual.projectId}”${doAparelho ? ' (configurado neste aparelho)' : ' (configuração da empresa, já vem no app)'}. Os links enviados ficam curtos.` : 'Sem Firebase: o link enviado no WhatsApp fica longo (aparece “Ler mais”).', !!fbAtual);
  $('#fbRemover').hidden = !doAparelho;
  if (fbEmpresa() && !doAparelho) $('.fb-passos').hidden = true;
  $('#fbRegras').textContent = REGRAS_FIREBASE;
  $('#fbCopiarRegras').addEventListener('click', async () => { try { await navigator.clipboard.writeText(REGRAS_FIREBASE); toast('Regras copiadas'); } catch { prompt('Copie as regras:', REGRAS_FIREBASE); } });
  $('#fbSalvar').addEventListener('click', async () => {
    const fb = lerConfigFirebase($('#fbConfig').value);
    if (!fb) return toast('Não encontrei "projectId" e "apiKey" no texto colado.', true);
    fbStatus('Testando a conexão com o Firebase…');
    try {
      await testarFirebase(fb);
      salvarCfg({ ...cfg(), firebase: fb });
      toast('Firebase conectado!'); telaConfig();
    } catch (e) {
      console.error(e);
      fbStatus(e.status === 403 ? 'O Firebase recusou a gravação: confira se as regras (passo 4) foram publicadas.' : e.status === 404 ? 'Projeto ou banco não encontrado: confira o passo 3 (criar o Firestore).' : 'Não foi possível conectar: ' + e.message, false);
    }
  });
  $('#fbRemover').addEventListener('click', () => {
    if (!confirm('Desconectar o Firebase? Os próximos links voltam a ser longos. Links já enviados continuam funcionando enquanto o projeto existir.')) return;
    const c2 = cfg(); delete c2.firebase; salvarCfg(c2); toast('Firebase desconectado'); telaConfig();
  });
  const pinAtual = localStorage.getItem('fv-pin');
  $('#pinStatus').textContent = pinAtual ? 'Senha ativada: o aplicativo pede a senha ao ser aberto.' : 'Sem senha: qualquer pessoa com o aparelho consegue abrir as vistorias.';
  $('#pinRemover').hidden = !pinAtual;
  $('#pinSalvar').addEventListener('click', async () => {
    const a = $('#pinNovo').value, b = $('#pinRepete').value;
    if (!/^\d{4,8}$/.test(a)) return toast('A senha deve ter de 4 a 8 números.', true);
    if (a !== b) return toast('As senhas não conferem.', true);
    localStorage.setItem('fv-pin', await hashPin(a)); sessionStorage.setItem('fv-pin-ok', '1');
    toast('Senha salva'); telaConfig();
  });
  $('#pinRemover').addEventListener('click', () => { if (!confirm('Remover a senha do aplicativo?')) return; localStorage.removeItem('fv-pin'); toast('Senha removida'); telaConfig(); });
  protegerArmazenamento().then(statusArmazenamento);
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
  const base = JSON.stringify([r.cliente, r.veiculo, r.avaria, (r.avarias || []).map(a => [a.v, a.reg, a.t, a.desc, a.x, a.y, (a.fotos || []).length]), r.itens, r.extras, r.pneus, r.combustivel, r.obs, r.pertences, r.servicos, r.valor, termoDe(r)]);
  let h = 0x811c9dc5;
  for (let i = 0; i < base.length; i++) { h ^= base.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
function paraCliente(r) {
  const { fotos, assinaturaCliente, assinaturaLoja, envio, assinado, revisoes, ...resto } = r;
  resto.avarias = (r.avarias || []).map(a => ({ ...a, fotos: (a.fotos || []).map(f => ({ id: f.id, desc: f.desc })) })); // fotos vão só no PDF
  return { ...resto, _termo: termoDe(r), _emp: { nome: EMPRESA.nome, cnpj: EMPRESA.cnpj, whatsapp: cfg().whatsapp }, _h: hashReg(r), _env: Date.now(), _nfotos: totalFotos(r) };
}
async function linkCliente(r) {
  const p = paraCliente(r), fb = fbConfig();
  if (fb && navigator.onLine !== false) {
    try {
      const id = await fbCriar(fb, 'envios', await compactar(await comFotosParaCliente(r, JSON.parse(JSON.stringify(p)))), 'envio');
      return `${urlApp()}#v=${codCurto(fb, id)}`;
    } catch (e) { console.warn('Link curto indisponível', e); toast('Não foi possível criar o link curto (Firebase). Vai o link completo.', true); }
  }
  return `${urlApp()}#c=${await compactar(p)}`;
}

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
    (totalFotos(r) ? `📎 O PDF com as fotos das avarias segue nesta conversa.\n\n` : '') +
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
    const link = await linkCliente(r);
    r.envio.link = link;
    if (r.status !== 'finalizado') r.status = 'enviado';
    r.atualizadoEm = Date.now();
    await DB.salvar(r);
    const pdf = await gerarPDF(r, { link });
    const msg = msgAssinar(r, link), nf = totalFotos(r);
    janela(topo + `<p class="dica">Para <b>${esc(r.cliente?.nome || 'o cliente')}</b> · ${esc(r.cliente?.tel || '')}</p>
      <div class="passo-envio"><b>1</b><div><strong>Mande a mensagem com o link</strong><small>O cliente toca no link, confere tudo, aceita o termo e assina.</small>
        <a class="btn btn--whats" href="${esc(urlWhats(r.cliente.tel, msg))}" target="_blank" rel="noopener">Abrir WhatsApp do cliente</a></div></div>
      <div class="passo-envio"><b>2</b><div><strong>Mande o PDF${nf ? ' com as fotos' : ''}</strong><small>${nf} foto${nf === 1 ? '' : 's'} · ${Math.round(pdf.size / 1024)} KB. Escolha o WhatsApp e a conversa do cliente.</small>
        <button type="button" class="btn btn--leve" id="envPdf">Enviar PDF</button></div></div>
      <button type="button" class="link" id="envCopiar">Copiar link de assinatura</button>
      <p class="dica">${link.includes('#v=') ? '✓ Link curto (Firebase): abre sem precisar de “Ler mais”.' : 'Link completo (Firebase não configurado em Configurações): no WhatsApp pode aparecer “Ler mais”.'}</p>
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
async function telaCliente(codigo, curto = false) {
  document.body.classList.add('modo-cliente');
  $('#btnVoltar').hidden = true;
  let p, fbLink = null;
  if (curto) app.innerHTML = '<section class="tela"><div class="card"><p class="dica">Carregando o check-list…</p></div></section>';
  try {
    if (curto) { const l = await lerDoLinkCurto(codigo, 'envios'); p = l.dados; fbLink = l.c; }
    else p = await descompactar(codigo);
  }
  catch { app.innerHTML = '<section class="tela"><div class="card"><h2 class="card__titulo">Link incompleto</h2><p class="dica">Não foi possível abrir este check-list. Peça para a loja enviar o link de novo.</p></div></section>'; return; }
  const r = normalizar({ ...p, assinaturaCliente: '', assinaturaLoja: '' });
  $('#tituloTela').textContent = `Check-list Cód. ${r.codigo}`;
  const salvo = JSON.parse(localStorage.getItem('fv-cli-' + r.id) || 'null');
  if (salvo && salvo.em > (p._env || 0)) return telaClienteOk(r, p, salvo);

  const nAv = avariasReais(r).length + Object.values(r.itens || {}).filter(v => v === 'a').length;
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
    <div class="card mt"><h2 class="card__titulo">Avarias registradas</h2>${avariasHtml(r, true)}</div>
    ${p._nfotos && !(p.avarias || []).some(a => (a.fotos || []).some(f => f.src)) ? `<p class="dica" style="text-align:center;margin-top:.7rem">📎 ${p._nfotos} foto${p._nfotos > 1 ? 's' : ''} do veículo ${p._nfotos > 1 ? 'estão' : 'está'} no PDF que a loja enviou no WhatsApp.</p>` : ''}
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
    let linkRet = '';
    if (fbLink) { // assinatura também vai pelo Firebase: link curto para a loja
      try { linkRet = `${urlApp()}#s=${codCurto(fbLink.fb, await fbCriar(fbLink.fb, 'assinaturas', await compactar({ p: semFotos(p), a }), 'assinatura'))}`; }
      catch (e) { console.warn('Link curto de retorno indisponível', e); }
    }
    if (!linkRet) linkRet = `${urlApp()}#r=${await compactar({ p: semFotos(p), a })}`;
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
async function receberRetorno(codigo, curto = false) {
  history.replaceState(null, '', location.pathname);
  let d;
  try { d = curto ? (await lerDoLinkCurto(codigo, 'assinaturas')).dados : await descompactar(codigo); } catch (e) { console.warn(e); d = null; }
  if (!d?.p?.id || !d.a) { toast('Link de confirmação inválido ou incompleto.', true); location.replace('#/'); return; }
  let r = await DB.pegar(d.p.id);
  const novo = !r;
  if (novo) {
    r = normalizar({ ...d.p, criadoEm: d.p.criadoEm || Date.now(), importado: true });
    ['_emp', '_h', '_env', '_nfotos'].forEach(k => delete r[k]);
    r.termoTexto = d.p._termo; delete r._termo;
  }
  if (r.assinado && r.assinado.em === d.a.em) { toast('Esta assinatura já estava registrada.'); location.replace('#/ver/' + r.id); return; }
  r.assinaturaCliente = tracosParaPNG(d.a.t, d.a.p);
  r.assinado = { nome: d.a.nome, doc: d.a.doc || '', em: d.a.em, via: 'whatsapp', h: d.p._h, alterado: !novo && hashReg(r) !== d.p._h };
  if (!r.termoTexto) r.termoTexto = d.p._termo;
  r.status = 'finalizado';
  r.finalizadoEm = r.finalizadoEm || Date.now();
  r.atualizadoEm = Date.now();
  await DB.salvar(r);
  $('#janela').hidden = true;
  toast(novo ? 'Check-list importado com a assinatura do cliente' : `Assinatura de ${d.a.nome} registrada!`);
  location.replace('#/ver/' + r.id);
}

/* ---------- PDF no mesmo layout do formulário de papel ---------- */
const nomePdf = r => `Laudo-vistoria-${r.codigo}-${(r.veiculo?.placa || 'veiculo').replace(/\W/g, '')}${r.assinado ? '-assinado' : ''}.pdf`;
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
  const css = `.corpo{fill:#fff;stroke:#36505c;stroke-width:2}.vidro{fill:#d9eef2;stroke:#36505c;stroke-width:1.5}.det{fill:none;stroke:#36505c;stroke-width:1.5}
    .roda{fill:#36505c}.luz{fill:#fff6d6;stroke:#36505c;stroke-width:1.5}.marca circle{fill:#c0392b;stroke:#fff;stroke-width:2}
    .marca text{fill:#fff;font:700 12px Arial,sans-serif;text-anchor:middle;dominant-baseline:central}.rot{font:600 13px Arial,sans-serif;fill:#555;text-anchor:middle}`;
  let x = 0, partes = '';
  Object.entries(VISTAS).forEach(([k, v]) => {
    const w = v.largo ? 360 : 220;
    partes += `<svg x="${x}" y="0" width="${w}" height="150" viewBox="${v.vb}">${v.svg}${marcasSvg(r, k)}</svg>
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
  linhaCampos(y + 64, [['Montadora:', g('veiculo.montadora'), .28], ['Veículo:', g('veiculo.modelo'), .32], ['Ano:', g('veiculo.ano'), .16], ['Placa:', g('veiculo.placa') || (r.veiculo?.semPlaca ? 'Sem placa' : ''), .24]]);
  y += 84;

  // avaria
  const usados = [...new Set(avariasReais(r).map(a => a.t).filter(Boolean))];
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
    PNEU_OPC.forEach(([v, t]) => { px = opcao(px, iy, r.pneus?.[k] === v, v === 'na' ? 'N/A' : v === 'danificado' ? 'Danif.' : t) - 4; });
  });
  COMBUSTIVEL.forEach(([v], i) => opcao(x3 + 5, yy + 16 + i * 11.5, r.combustivel === v, v));
  yy += subH + 8;
  // assinaturas
  const aw = (CW - 16 - 100) / 2;
  const sigs = await Promise.all([r.assinaturaCliente, r.assinaturaLoja].map(s => (s ? PDF.jpeg(s, { max: 600, q: 0.9 }) : null)));
  [['Assinatura Cliente ou Condutor', sigs[0]], ['Assinatura Loja / Vistoriador', sigs[1]]].forEach(([t, img], k) => {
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

  // ===== páginas do laudo de vistoria (continua na mesma página se couber) =====
  y += 12; quebra(300);
  const secao = t => { quebra(40); y += 6; d.ret(M, y, 4, 15, { fill: C.teal }); d.texto(t, M + 11, y + 2, { size: 11.5, bold: true, cor: C.esc }); y += 22; };
  const par = (t, o2 = {}) => {
    const size = o2.size || 9, lh = size * 1.4, x = o2.x || M + 4, w = o2.w || CW - 8;
    d.quebrar(t, w, size, o2.bold).forEach(l => { quebra(lh); d.texto(l, x, y, { size, bold: o2.bold, cor: o2.cor || '#10202a' }); y += lh; });
  };
  // faixa de título
  d.ret(M, y, CW, 46, { fill: C.esc, r: 6 });
  if (logo) d.imagem(logo, M + 7, y + 5, 36, 36);
  d.texto('LAUDO DE VISTORIA VEICULAR', M + 52, y + 9, { size: 13, bold: true, cor: '#ffffff' });
  d.texto(`${EMPRESA.nome} · CNPJ ${EMPRESA.cnpj}`, M + 52, y + 27, { size: 7.5, cor: '#9eeef0', maxW: CW - 160 });
  d.texto('Nº ' + g('codigo'), W - M - 10, y + 8, { size: 15, bold: true, cor: '#00e5ee', align: 'right' });
  d.texto(STATUS_TXT[r.status || 'aberto'] + (r.revisoes?.length ? ` · revisão ${r.revisoes.length}` : ''), W - M - 10, y + 29, { size: 8, bold: true, cor: '#ffffff', align: 'right' });
  y += 56;

  // identificação
  const veicTxt = [r.veiculo?.montadora, r.veiculo?.modelo, r.veiculo?.ano].filter(Boolean).join(' · ');
  const ident = [['Nº da vistoria', g('codigo')], ['Data', `${dataBR(r.data)}${r.horaEntrada ? ' · entrada ' + r.horaEntrada : ''}`], ['Vistoriador(a)', g('vistoriador')],
    ['Cliente', g('cliente.nome')], ['CPF / CNPJ', g('cliente.doc')], ['Telefone', g('cliente.tel')],
    ['Veículo', veicTxt], ['Placa', g('veiculo.placa') || (r.veiculo?.semPlaca ? 'Sem placa' : '')], ['KM entrada / saída', [g('kmEntrada'), g('kmSaida')].filter(Boolean).join(' / ')]];
  const colw = CW / 3, idH = Math.ceil(ident.length / 3) * 27 + 8;
  d.ret(M, y, CW, idH, { fill: '#f1f6f8', stroke: '#dce5e9', r: 6 });
  ident.forEach(([k, v], i) => {
    const cx = M + 10 + (i % 3) * colw, cy = y + 7 + Math.floor(i / 3) * 27;
    d.texto(k.toUpperCase(), cx, cy, { size: 6.5, bold: true, cor: C.mut });
    d.texto(v || '—', cx, cy + 9, { size: 9, bold: true, maxW: colw - 14 });
  });
  y += idH + 4;

  // checklist de conservação
  secao('Checklist de conservação e componentes');
  const txtItem = { ok: ['Existente', C.ok], x: ['Inexistente', C.x], a: ['Avariado', C.a] };
  const txtPneu = { bom: ['Bom', C.ok], regular: ['Regular', C.a], danificado: ['Danificado', C.x], na: ['Não se aplica', C.mut] };
  const sem = ['—', C.mut];
  const linhasCons = [];
  GRUPOS_ITENS.forEach(([gr, ks]) => { linhasCons.push([gr]); ks.forEach(k => linhasCons.push([ITENS.find(i => i[0] === k)[1], ...(txtItem[r.itens?.[k]] || sem)])); });
  const ext = (r.extras || []).filter(e => e && e.nome);
  if (ext.length) { linhasCons.push(['Outros itens']); ext.forEach(e => linhasCons.push([e.nome, ...(txtItem[e.estado] || sem)])); }
  linhasCons.push(['Estado dos pneus']);
  PNEUS.forEach(([k, n]) => linhasCons.push([`${k} — ${n}`, ...(txtPneu[r.pneus?.[k]] || sem)]));
  linhasCons.push(['Painel e combustível']);
  linhasCons.push(['Combustível', r.combustivel ? `${r.combustivel} (${COMBUSTIVEL.find(x => x[0] === r.combustivel)?.[1] || ''})` : '—', C.azul]);
  linhasCons.push(['Luz de falha acesa no painel', r.luzPainel?.v === 'sim' ? 'Sim' + (r.luzPainel.qual ? ' — ' + r.luzPainel.qual : '') : r.luzPainel?.v === 'nao' ? 'Não' : '—', r.luzPainel?.v === 'sim' ? C.x : C.ok]);
  linhasCons.push(['Teste do sensor de chuva', r.sensorChuva?.v === 'sim' ? 'Feito' + (r.sensorChuva.obs ? ' — ' + r.sensorChuva.obs : '') : r.sensorChuva?.v === 'nao' ? 'Não feito' : '—', C.azul]);
  linhasCons.forEach(l => {
    if (l.length === 1) { quebra(30); y += 3; d.ret(M, y, CW, 14, { fill: '#e8f4f4', r: 3 }); d.texto(l[0], M + 6, y + 3, { size: 8.5, bold: true, cor: C.esc }); y += 17; return; }
    quebra(13);
    d.texto(l[0], M + 10, y, { size: 8.5, maxW: 250 });
    d.texto(l[1], M + 270, y, { size: 8.5, bold: true, cor: l[2], maxW: CW - 280 });
    d.linha(M + 6, y + 10.5, W - M - 6, y + 10.5, '#e8eef1', 0.5);
    y += 13;
  });

  // registro de avarias com fotos
  secao(`Registro de avarias (${avariasReais(r).length})`);
  if (r.avaria?.sujo || r.avaria?.guincho) par('Condições na entrada: ' + [r.avaria.sujo && 'veículo sujo/molhado, prejudicando a avaliação', r.avaria.guincho && 'veículo entregue por guincho'].filter(Boolean).join('; ') + '.', { size: 8.5, cor: C.a, bold: true });
  const avs = r.avarias || [];
  if (!avs.length) par(r.avaria?.nenhuma ? 'Nenhuma avaria encontrada — confirmado pelo vistoriador.' : 'Nenhuma avaria registrada.', { bold: true, cor: C.ok });
  for (let k = 0; k < avs.length; k++) {
    const a = avs[k];
    const descL = a.desc ? d.quebrar(a.desc, CW - 20, 8.5) : [];
    const fts = (a.fotos || []).filter(f => f.src), semSrc = (a.fotos || []).length - fts.length;
    const gap = 10, fw = (CW - gap) / 2, fh = fw * 0.68;
    quebra(34 + descL.length * 11.5 + (fts.length ? fh + 20 : 0));
    d.ret(M, y, CW, 26, { fill: '#fdf0ee', r: 4 }); d.ret(M, y, 3, 26, { fill: C.x });
    if (a.t) { d.ret(M + 9, y + 6, 14, 14, { fill: C.x, r: 7 }); d.texto(a.t, M + 16, y + 9, { size: 8, bold: true, cor: '#ffffff', align: 'center' }); }
    d.texto(`${k + 1}. ${nomeLocal(a)}`, M + 30, y + 4, { size: 9.5, bold: true, maxW: CW - 40 });
    d.texto([vistaNome(a), TIPOS_AVARIA[a.t], `${(a.fotos || []).length} foto(s)`].filter(Boolean).join(' · '), M + 30, y + 15.5, { size: 7.5, cor: C.mut, maxW: CW - 40 });
    y += 31;
    descL.forEach(l => { quebra(11.5); d.texto(l, M + 10, y, { size: 8.5 }); y += 11.5; });
    if (descL.length) y += 3;
    for (let i = 0; i < fts.length; i += 2) {
      const grupo = fts.slice(i, i + 2);
      const imgs = await Promise.all(grupo.map(f => PDF.jpeg(f.src, { max: 1000, q: 0.8 })));
      const capL = grupo.map(f => (f.desc ? d.quebrar(f.desc, fw - 4, 7.5).slice(0, 3) : []));
      const capH = Math.max(0, ...capL.map(x => x.length)) * 9.5;
      quebra(fh + capH + 10);
      grupo.forEach((f, j) => {
        const fx = M + j * (fw + gap), img = imgs[j];
        d.ret(fx, y, fw, fh, { fill: '#f6f8f9', stroke: '#dce5e9', lw: 0.6, r: 3 });
        if (img) { const k2 = Math.min((fw - 6) / img.w, (fh - 6) / img.h), iw = img.w * k2, ih = img.h * k2; d.imagem(img, fx + (fw - iw) / 2, y + (fh - ih) / 2, iw, ih); }
        capL[j].forEach((l, li) => d.texto(l, fx + 2, y + fh + 3 + li * 9.5, { size: 7.5, cor: C.mut }));
      });
      y += fh + capH + 10;
    }
    if (semSrc) par(`${semSrc} foto(s) desta avaria ficaram no aparelho onde a vistoria foi feita.`, { size: 7.5, cor: C.mut });
    y += 6;
  }

  // observações gerais
  secao('Observações gerais');
  const obsTxt = [['Observações', r.obs], ['Pertences no interior do veículo', r.pertences], ['Serviço realizado', (r.servicos || []).join(', ')], ['Obs. do serviço', r.servicosObs]].filter(x => x[1]);
  if (!obsTxt.length) par('Sem observações.', { cor: C.mut });
  obsTxt.forEach(([k, v]) => { par(k + ':', { bold: true, size: 8.5 }); par(v); y += 3; });

  // histórico de correções
  if ((r.revisoes || []).length) {
    secao('Histórico de correções');
    r.revisoes.forEach(v => par(`Revisão ${v.n} — ${dataHora(v.em)}${v.por ? ' — ' + v.por : ''}. Motivo: ${v.motivo}. Alterado: ${(v.alteracoes || []).join(', ')}.`, { size: 8 }));
  }

  // assinaturas
  secao('Assinaturas');
  quebra(112);
  const bw = (CW - 16) / 2;
  const blocos = [
    ['Vistoriador(a)', sigs[1], r.vistoriador, r.assinadoVistoriador?.em, ''],
    ['Cliente', sigs[0], r.assinado?.nome || r.cliente?.nome, r.assinado?.em, r.assinado ? (r.assinado.via === 'presencial' ? 'assinado na loja' : 'assinado pelo celular (WhatsApp)') + (r.assinado.doc ? ' · ' + r.assinado.doc : '') : 'aguardando assinatura'],
  ];
  blocos.forEach(([t, img, nome, em, extra], k) => {
    const bx = M + k * (bw + 16);
    d.ret(bx, y, bw, 102, { stroke: '#dce5e9', r: 6 });
    d.texto('ASSINATURA — ' + t.toUpperCase(), bx + 10, y + 7, { size: 7, bold: true, cor: C.mut });
    if (img) { const ih = Math.min(44, (bw - 20) * img.h / img.w), iw = ih * img.w / img.h; d.imagem(img, bx + (bw - iw) / 2, y + 18 + (44 - ih) / 2, iw, ih); }
    d.linha(bx + 10, y + 65, bx + bw - 10, y + 65, '#33454f', 0.7);
    d.texto(nome || '—', bx + 10, y + 70, { size: 9, bold: true, maxW: bw - 20 });
    d.texto([em ? dataHora(em) : '', extra].filter(Boolean).join(' · '), bx + 10, y + 84, { size: 7, cor: C.mut, maxW: bw - 20 });
  });
  y += 110;

  // rodapé
  const total = d.pages.length;
  d.pages.forEach((pg2, i) => {
    d.pg = pg2;
    d.texto(`FV Vidros Automotivos e Acessórios · Vistoria nº ${g('codigo')} · ${g('veiculo.placa') || 'sem placa'}`, M, H - M - 8, { size: 7, cor: C.mut });
    d.texto(`Página ${i + 1} de ${total}`, W - M, H - M - 8, { size: 7, cor: C.mut, align: 'right' });
  });
  return d.gerar();
}

/* ---------- tema claro / escuro (a escolha fica guardada no aparelho) ---------- */
function aplicarTema(t) {
  document.documentElement.dataset.tema = t;
  $('meta[name="theme-color"]')?.setAttribute('content', t === 'escuro' ? '#07090c' : '#00101a');
  $('#btnTema')?.setAttribute('aria-label', t === 'escuro' ? 'Mudar para o tema claro' : 'Mudar para o tema escuro');
}
aplicarTema(document.documentElement.dataset.tema || 'claro');
$('#btnTema').addEventListener('click', () => {
  const t = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro';
  try { localStorage.setItem('fv-tema', t); } catch { /* sem armazenamento: vale só nesta sessão */ }
  aplicarTema(t);
});

/* ---------- senha do aplicativo ---------- */
async function hashPin(pin) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fv-vistoria:' + pin));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function telaBloqueio() {
  document.body.classList.add('modo-cliente'); // esconde os botões do topo
  montar('#tpl-bloqueio', 'FV Vistoria');
  $('#btnVoltar').hidden = true;
  $('#formPin').addEventListener('submit', async e => {
    e.preventDefault();
    if (await hashPin($('#pinEntrada').value) === localStorage.getItem('fv-pin')) {
      sessionStorage.setItem('fv-pin-ok', '1');
      document.body.classList.remove('modo-cliente');
      rota();
    } else { $('#pinErro').textContent = 'Senha incorreta.'; $('#pinEntrada').value = ''; $('#pinEntrada').focus(); }
  });
}

/* ---------------- Início ---------------- */
window.addEventListener('beforeunload', e => { if (window._sujo) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('hashchange', rota);
/* pede ao navegador para não apagar os dados do app quando faltar espaço */
async function protegerArmazenamento() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* navegador sem suporte */ }
}
async function statusArmazenamento() {
  const el = $('#armStatus'); if (!el) return;
  try {
    const prot = navigator.storage?.persisted ? await navigator.storage.persisted() : false;
    const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
    const mb = n => (n / 1048576).toFixed(n > 1048576 * 100 ? 0 : 1).replace('.', ',') + ' MB';
    el.innerHTML = (prot ? '✓ Armazenamento protegido: o celular não apaga as vistorias para liberar espaço.' : '⚠ Armazenamento ainda não protegido. Instale o app na tela inicial (ou pelo APK) para o celular proteger os dados.') +
      (est?.usage ? `<br>Usando ${mb(est.usage)}${est.quota ? ` de ${mb(est.quota)} disponíveis` : ''}.` : '');
    el.className = prot ? 'aceite-ok' : 'alerta';
  } catch { el.textContent = ''; }
}
protegerArmazenamento();
DB.abrir().then(rota).catch(e => { app.innerHTML = `<p class="vazio">Não foi possível abrir o banco de dados do aparelho.<br>${esc(e.message)}</p>`; });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
