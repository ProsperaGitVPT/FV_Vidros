'use strict';
/* =========================================================
   MAPA DE AVARIAS
   Regiões tocáveis sobre os desenhos do veículo (mesmos desenhos do
   formulário de papel). Cada avaria registra: vista, região, tipo,
   descrição e fotos (cada foto com a sua descrição).
   Avaria: { id, v, reg, x?, y?, t, desc, fotos: [{ id, src, desc }] }
   ========================================================= */

// [id, nome, forma, geometria, cx, cy]  forma: p = polígono, e = elipse, c = círculo, r = retângulo
const REG_LADO_E = [
  ['paralama_d', 'Para-lama dianteiro esquerdo', 'p', '18,112 18,88 40,78 96,70 110,72 110,112 101,112 96,100 88,94 78,92 68,94 60,100 55,112', 40, 92],
  ['porta_d', 'Porta dianteira esquerda', 'p', '110,72 190,70 190,112 110,112', 150, 92],
  ['porta_t', 'Porta traseira esquerda', 'p', '190,70 276,70 276,108 190,112', 233, 92],
  ['paralama_t', 'Para-lama traseiro esquerdo', 'p', '276,70 287,68 330,76 346,90 346,114 276,114', 322, 92],
  ['vidro_d', 'Vidro da porta dianteira esquerda', 'p', '110,70 130,48 154,42 186,42 186,70', 155, 58],
  ['vidro_t', 'Vidro da porta traseira esquerda', 'p', '194,42 230,42 254,48 274,70 194,70', 228, 58],
  ['retrovisor', 'Retrovisor esquerdo', 'c', '97,63,9', 97, 63],
  ['roda_d', 'Roda / pneu dianteiro esquerdo', 'c', '78,114,22', 78, 114],
  ['roda_t', 'Roda / pneu traseiro esquerdo', 'c', '286,114,22', 286, 114],
];
const espelhar = lista => lista.map(([id, n, f, g, cx, cy]) => {
  const nome = n.replace(/esquerd(o|a)/, 'direit$1');
  if (f === 'p') g = g.split(' ').map(p => { const [x, y] = p.split(','); return `${360 - x},${y}`; }).join(' ');
  if (f === 'c') { const [x, y, r] = g.split(','); g = `${360 - x},${y},${r}`; }
  return [id, nome, f, g, 360 - cx, cy];
});
const REGIOES = {
  frente: [
    ['capo', 'Capô', 'p', '50,64 62,60 158,60 170,64 182,70 188,80 190,90 30,90 32,80 38,70', 110, 67],
    ['parabrisa', 'Para-brisa', 'p', '62,60 76,32 92,27 128,27 144,32 158,60', 110, 44],
    ['grade', 'Grade dianteira', 'r', '84,74,52,16', 110, 82],
    ['farol_d', 'Farol direito', 'e', '54,80,17,9', 54, 80],
    ['farol_e', 'Farol esquerdo', 'e', '166,80,17,9', 166, 80],
    ['parachoque', 'Para-choque dianteiro', 'r', '30,90,160,28', 110, 105],
  ],
  traseira: [
    ['tampa', 'Tampa traseira / porta-malas', 'p', '48,64 68,58 152,58 172,64 186,72 190,90 30,90 34,72', 110, 80],
    ['vigia', 'Vigia (vidro traseiro)', 'p', '68,58 80,31 94,27 126,27 140,31 152,58', 110, 42],
    ['lanterna_e', 'Lanterna esquerda', 'r', '34,68,38,18', 53, 77],
    ['lanterna_d', 'Lanterna direita', 'r', '148,68,38,18', 167, 77],
    ['parachoque', 'Para-choque traseiro', 'r', '30,90,160,28', 110, 105],
  ],
  esquerda: REG_LADO_E,
  teto: [
    ['capo', 'Capô (vista de cima)', 'p', '30,75 34,46 52,32 82,25 104,30 100,75 104,120 82,125 52,118 34,104', 66, 75],
    ['parabrisa', 'Para-brisa (vista de cima)', 'p', '108,34 148,42 148,108 108,116 101,96 99,75 101,54', 126, 75],
    ['teto', 'Teto', 'r', '150,40,110,70', 205, 75],
    ['vigia', 'Vigia (vista de cima)', 'p', '262,42 292,36 299,56 300,75 299,94 292,114 262,108', 280, 75],
    ['tampa', 'Tampa traseira (vista de cima)', 'p', '296,30 316,36 332,52 337,75 332,98 316,114 296,120 301,96 302,75 301,54', 318, 75],
  ],
  direita: espelhar(REG_LADO_E),
};
const regiao = (v, reg) => (REGIOES[v] || []).find(x => x[0] === reg);
function nomeLocal(a) {
  if (a.reg === 'geral') return 'Fotos gerais do veículo';
  const r = regiao(a.v, a.reg);
  return r ? r[1] : `Ponto marcado — ${VISTAS[a.v]?.nome || ''}`;
}
const vistaNome = a => (a.reg === 'geral' ? '' : VISTAS[a.v]?.nome || '');
const avariasReais = r => (r.avarias || []).filter(a => a.reg !== 'geral');
const totalFotos = r => (r.avarias || []).reduce((s, a) => s + (a.fotos || []).length, 0);

/* posições das marcas (letra do tipo) para desenhar no papel e no PDF */
function marcasDe(r) {
  const cont = {};
  return avariasReais(r).filter(a => VISTAS[a.v]).map(a => {
    let x = a.x, y = a.y;
    const rg = regiao(a.v, a.reg);
    if (rg) {
      const k = `${a.v}.${a.reg}`, n = cont[k] = (cont[k] || 0) + 1;
      x = rg[4] + (n - 1) * 14; y = rg[5] - (n - 1) * 4;
    }
    return { id: a.id, v: a.v, x, y, t: a.t || '•' };
  });
}
const marcasSvg = (r, vista, comId = false) => marcasDe(r).filter(m => m.v === vista).map(m =>
  `<g class="marca"${comId ? ` data-av="${m.id}"` : ''}><circle cx="${m.x}" cy="${m.y}" r="9"/><text x="${m.x}" y="${m.y}">${esc(m.t)}</text></g>`).join('');

function formaSvg([id, n, f, g], cls, extra = '') {
  const p = g.split(/[ ,]/).map(Number);
  const a = `class="${cls}" data-reg="${id}" ${extra}`;
  if (f === 'p') return `<polygon ${a} points="${g}"><title>${esc(n)}</title></polygon>`;
  if (f === 'e') return `<ellipse ${a} cx="${p[0]}" cy="${p[1]}" rx="${p[2]}" ry="${p[3]}"><title>${esc(n)}</title></ellipse>`;
  if (f === 'c') return `<circle ${a} cx="${p[0]}" cy="${p[1]}" r="${p[2]}"><title>${esc(n)}</title></circle>`;
  return `<rect ${a} x="${p[0]}" y="${p[1]}" width="${p[2]}" height="${p[3]}" rx="3"><title>${esc(n)}</title></rect>`;
}

/* ---------- módulo de avarias dentro do formulário ---------- */
function montarAvarias({ caixa, lista, obterAvarias, aoMudar }) {
  const desenhar = () => {
    const avs = obterAvarias();
    caixa.innerHTML = Object.entries(VISTAS).map(([k, v]) => {
      const regs = (REGIOES[k] || []).map(rg => {
        const n = avs.filter(a => a.v === k && a.reg === rg[0]).length;
        return formaSvg(rg, `reg${n ? ' tem' : ''}`, `role="button" tabindex="0" aria-label="${esc(rg[1])}${n ? ` — ${n} avaria${n > 1 ? 's' : ''}` : ''}"`);
      }).join('');
      return `<div class="carro ${v.largo ? 'carro--largo' : ''}"><svg viewBox="${v.vb}" data-vista="${k}">${v.svg}<g class="regioes">${regs}</g>${marcasSvg({ avarias: avs }, k, true)}</svg><small>${v.nome}</small></div>`;
    }).join('');
    const reais = avs.filter(a => a.reg !== 'geral');
    lista.innerHTML = avs.length ? avs.map(a => `<li><button type="button" class="av-item" data-av="${a.id}">
        <b class="av-letra">${esc(a.t || '📷')}</b>
        <span class="av-txt"><strong>${esc(nomeLocal(a))}</strong><small>${esc([vistaNome(a), TIPOS_AVARIA[a.t]].filter(Boolean).join(' · '))}</small>${a.desc ? `<em>${esc(a.desc)}</em>` : ''}</span>
        ${(a.fotos || []).length ? `<span class="av-mini"><img src="${a.fotos[0].src || ''}" alt="">${a.fotos.length > 1 ? `<i>+${a.fotos.length - 1}</i>` : ''}</span>` : '<span class="av-semfoto">sem foto</span>'}
      </button></li>`).join('') : '';
    lista.dataset.vazio = reais.length ? '' : '1';
    caixa.closest('section')?.dispatchEvent(new CustomEvent('avarias', { detail: reais.length }));
  };

  caixa.addEventListener('click', e => {
    const svg = e.target.closest('svg[data-vista]'); if (!svg) return;
    const mk = e.target.closest('.marca[data-av]');
    if (mk) return editar(obterAvarias().find(a => a.id === mk.dataset.av));
    const rg = e.target.closest('.reg');
    if (rg) return abrirRegiao(svg.dataset.vista, rg.dataset.reg);
    // fora das regiões: marca um ponto livre no desenho
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    editar({ id: uid(), v: svg.dataset.vista, reg: '', x: Math.round(p.x), y: Math.round(p.y), t: '', desc: '', fotos: [] }, true);
  });
  caixa.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.reg')) { e.preventDefault(); abrirRegiao(e.target.closest('svg').dataset.vista, e.target.dataset.reg); }
  });
  lista.addEventListener('click', e => {
    const b = e.target.closest('[data-av]'); if (!b) return;
    editar(obterAvarias().find(a => a.id === b.dataset.av));
  });

  function abrirRegiao(v, reg) {
    const existentes = obterAvarias().filter(a => a.v === v && a.reg === reg);
    const nova = () => editar({ id: uid(), v, reg, t: '', desc: '', fotos: [] }, true);
    if (!existentes.length) return nova();
    janela(`<div class="janela__topo"><h3>${esc(regiao(v, reg)[1])}</h3><button class="fechar" data-fechar aria-label="Fechar">×</button></div>
      <p class="dica">${esc(VISTAS[v].nome)} · ${existentes.length} avaria${existentes.length > 1 ? 's' : ''} registrada${existentes.length > 1 ? 's' : ''}</p>
      <ul class="av-lista">${existentes.map(a => `<li><button type="button" class="av-item" data-ed="${a.id}"><b class="av-letra">${esc(a.t)}</b><span class="av-txt"><strong>${esc(TIPOS_AVARIA[a.t] || 'Avaria')}</strong>${a.desc ? `<em>${esc(a.desc)}</em>` : ''}<small>${(a.fotos || []).length} foto(s)</small></span></button></li>`).join('')}</ul>
      <button type="button" class="btn btn--primario btn--grande" id="avNova">+ Nova avaria nesta região</button>`);
    $('#avNova').onclick = nova;
    $$('[data-ed]', $('#janelaCaixa')).forEach(b => { b.onclick = () => editar(existentes.find(a => a.id === b.dataset.ed)); });
  }

  // editor de uma avaria (trabalha numa cópia; só grava ao tocar em "Salvar avaria")
  function editar(orig, nova = false) {
    if (!orig) return;
    const a = JSON.parse(JSON.stringify(orig));
    const geral = a.reg === 'geral';
    const html = () => `<div class="janela__topo"><h3>${nova ? 'Nova avaria' : 'Avaria'} · ${esc(nomeLocal(a))}</h3><button class="fechar" data-fechar aria-label="Fechar">×</button></div>
      ${vistaNome(a) ? `<p class="dica">${esc(vistaNome(a))}</p>` : ''}
      ${geral ? '' : `<span class="rotulo">Tipo de avaria *</span>
      <div class="tipos tipos--grande" id="avTipos">${Object.entries(TIPOS_AVARIA).map(([k, n]) => `<button type="button" class="tipo ${a.t === k ? 'ativo' : ''}" data-t="${k}"><b>${k}</b> ${n}</button>`).join('')}</div>`}
      <label class="campo"><span>Descrição</span><textarea id="avDesc" rows="3" placeholder="Ex.: trinca de 15 cm no lado do motorista">${esc(a.desc)}</textarea></label>
      <span class="rotulo">Fotos (${a.fotos.length})</span>
      <div class="av-fotos">${a.fotos.map((f, i) => `<div class="av-foto">
          <button type="button" class="av-foto__img" data-ver="${i}"><img src="${f.src || ''}" alt="Foto ${i + 1}"></button>
          <input data-fdesc="${i}" placeholder="Descrição da foto" value="${esc(f.desc)}">
          <div class="av-foto__acoes"><label class="link">Trocar<input type="file" accept="image/*" hidden data-trocar="${i}"></label><button type="button" class="link link--perigo" data-rm="${i}">Remover</button></div>
        </div>`).join('')}</div>
      <div class="av-add">
        <label class="btn btn--leve"><svg class="ic" viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>Câmera<input type="file" accept="image/*" capture="environment" hidden id="avCam"></label>
        <label class="btn btn--leve"><svg class="ic" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>Galeria<input type="file" accept="image/*" multiple hidden id="avGal"></label>
      </div>
      <p class="erro-txt" id="avErro"></p>
      <div class="av-acoes">${nova ? '<button type="button" class="btn btn--leve" data-fechar>Cancelar</button>' : '<button type="button" class="btn btn--perigo" id="avExcluir">Excluir</button>'}
        <button type="button" class="btn btn--primario" id="avSalvar">Salvar avaria</button></div>`;
    const caixaJ = $('#janelaCaixa');
    const lerDesc = () => { const d = $('#avDesc'); if (d) a.desc = d.value.trim(); $$('[data-fdesc]', caixaJ).forEach(i => { a.fotos[+i.dataset.fdesc].desc = i.value.trim(); }); };
    const render = () => {
      const rolar = caixaJ.scrollTop;
      janela(html()); caixaJ.scrollTop = rolar;
      $('#avTipos')?.addEventListener('click', e => { const b = e.target.closest('.tipo'); if (!b) return; a.t = b.dataset.t; $$('.tipo', caixaJ).forEach(x => x.classList.toggle('ativo', x === b)); $('#avErro').textContent = ''; });
      const addFotos = async (files, troca) => {
        lerDesc();
        for (const f of files) {
          try {
            const src = await reduzirImagem(f);
            if (troca != null) a.fotos[troca] = { ...a.fotos[troca], id: uid(), src };
            else a.fotos.push({ id: uid(), src, desc: '' });
          } catch { toast('Não foi possível ler uma foto', true); }
        }
        render();
      };
      $('#avCam').onchange = e => addFotos([...e.target.files]);
      $('#avGal').onchange = e => addFotos([...e.target.files]);
      $$('[data-trocar]', caixaJ).forEach(i => { i.onchange = e => addFotos([...e.target.files].slice(0, 1), +i.dataset.trocar); });
      $$('[data-rm]', caixaJ).forEach(b => { b.onclick = () => { if (confirm('Remover esta foto?')) { lerDesc(); a.fotos.splice(+b.dataset.rm, 1); render(); } }; });
      $$('[data-ver]', caixaJ).forEach(b => { b.onclick = () => verFoto(a.fotos[+b.dataset.ver].src); });
      $('#avExcluir')?.addEventListener('click', () => {
        if (!confirm('Excluir esta avaria e as fotos dela?')) return;
        aoMudar(obterAvarias().filter(x => x.id !== a.id)); $('#janela').hidden = true; desenhar();
      });
      $('#avSalvar').onclick = () => {
        lerDesc();
        if (!geral && !a.t) { $('#avErro').textContent = 'Escolha o tipo de avaria.'; return; }
        const avs = obterAvarias(), i = avs.findIndex(x => x.id === a.id);
        if (i >= 0) avs[i] = a; else avs.push(a);
        aoMudar(avs); $('#janela').hidden = true; desenhar();
        toast('Avaria salva');
      };
    };
    render();
  }

  desenhar();
  return { desenhar };
}

function verFoto(src) {
  if (!src) return;
  const v = document.createElement('div');
  v.className = 'visor';
  v.innerHTML = `<img src="${src}" alt=""><button type="button" class="fechar" aria-label="Fechar">×</button>`;
  v.onclick = () => v.remove();
  document.body.appendChild(v);
}

/* lista de avarias para as telas de visualização (com ou sem fotos) */
function avariasHtml(r, comFotos = true) {
  const avs = r.avarias || [];
  if (!avs.length) return `<p class="dica">${r.avaria?.nenhuma ? 'Nenhuma avaria encontrada (confirmado pelo vistoriador).' : 'Nenhuma avaria registrada.'}</p>`;
  return `<ul class="av-lista av-lista--ver">${avs.map((a, k) => `<li class="av-card">
    <div class="av-card__topo"><b class="av-letra">${esc(a.t || '📷')}</b><span class="av-txt"><strong>${k + 1}. ${esc(nomeLocal(a))}</strong><small>${esc([vistaNome(a), TIPOS_AVARIA[a.t]].filter(Boolean).join(' · '))}</small></span></div>
    ${a.desc ? `<p>${esc(a.desc)}</p>` : ''}
    ${(a.fotos || []).length ? (comFotos && a.fotos.some(f => f.src)
      ? `<div class="av-galeria">${a.fotos.map(f => `<figure><img src="${f.src || ''}" alt="" data-zoom>${f.desc ? `<figcaption>${esc(f.desc)}</figcaption>` : ''}</figure>`).join('')}</div>`
      : `<small class="dica">📎 ${a.fotos.length} foto(s) no PDF enviado pela loja.</small>`) : ''}
  </li>`).join('')}</ul>`;
}
document.addEventListener('click', e => { const i = e.target.closest('img[data-zoom]'); if (i) verFoto(i.src); });
