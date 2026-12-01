'use strict';
/* =========================================================
   LINK CURTO NO WHATSAPP (Firebase / Cloud Firestore)
   A conta do Firebase é configurável em Configurações: cada loja usa o
   projeto Firebase dela. Usa só a API REST do Firestore (sem bibliotecas).
   - envio ao cliente: os dados vão para a coleção "envios"
   - assinatura do cliente: vai para a coleção "assinaturas"
   O link leva o projeto + a chave pública + um código aleatório:
     .../checklist/#v=PROJETO~CHAVE~CODIGO   (cliente abre)
     .../checklist/#s=PROJETO~CHAVE~CODIGO   (loja recebe a assinatura)
   Sem Firebase configurado (ou sem internet) o app usa o link completo de antes.
   ========================================================= */
const FB_COLECOES = ['envios', 'assinaturas'];
const FB_DIAS = 180; // os documentos podem ser apagados depois disso (política TTL opcional no Firebase)
const REGRAS_FIREBASE = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{colecao}/{id} {
      allow get: if colecao in ['envios', 'assinaturas'];
      allow create: if colecao in ['envios', 'assinaturas']
        && request.resource.data.keys().hasOnly(['d', 'tipo', 'criado', 'expira'])
        && request.resource.data.d is string
        && request.resource.data.d.size() < 1000000;
      allow list, update, delete: if false;
    }
  }
}`;

// lê projectId e apiKey do trecho "firebaseConfig" colado pelo usuário
function lerConfigFirebase(txt) {
  const pega = k => (String(txt || '').match(new RegExp(`["']?${k}["']?\\s*[:=]\\s*["']([^"']+)["']`)) || [])[1] || '';
  const projectId = pega('projectId').trim(), apiKey = pega('apiKey').trim();
  return projectId && apiKey && /^[a-z0-9-]+$/.test(projectId) && /^[A-Za-z0-9_-]+$/.test(apiKey) ? { projectId, apiKey } : null;
}
// Firebase da empresa: o que foi colado neste aparelho (se houver) ou o embutido em config-empresa.js
const fbEmpresa = () => { const f = window.FV_FIREBASE; return f?.projectId && f?.apiKey ? { projectId: f.projectId, apiKey: f.apiKey } : null; };
const fbConfig = () => { const f = cfg().firebase; return f?.projectId && f?.apiKey ? f : fbEmpresa(); };
const idCurto = (n = 12) => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return [...crypto.getRandomValues(new Uint8Array(n))].map(b => abc[b % abc.length]).join('');
};
const fsUrl = (fb, caminho, extra = '') => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fb.projectId)}/databases/(default)/documents/${caminho}?key=${encodeURIComponent(fb.apiKey)}${extra}`;

async function fbErro(r) {
  let msg = `Firebase ${r.status}`;
  try { const j = await r.json(); msg += ': ' + (j.error?.status || '') + ' ' + (j.error?.message || ''); } catch { /* sem detalhes */ }
  const e = new Error(msg.trim()); e.status = r.status; return e;
}
async function fbCriar(fb, colecao, d, tipo) {
  if (!FB_COLECOES.includes(colecao)) throw new Error('coleção inválida');
  const id = idCurto(), agora = new Date();
  const corpo = { fields: {
    d: { stringValue: d }, tipo: { stringValue: tipo || colecao },
    criado: { timestampValue: agora.toISOString() }, expira: { timestampValue: new Date(agora.getTime() + FB_DIAS * 864e5).toISOString() },
  } };
  const r = await fetch(fsUrl(fb, colecao, `&documentId=${id}`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  if (!r.ok) throw await fbErro(r);
  return id;
}
async function fbLer(fb, colecao, id) {
  if (!FB_COLECOES.includes(colecao) || !/^[A-Za-z0-9]{6,40}$/.test(id)) throw new Error('código inválido');
  const r = await fetch(fsUrl(fb, `${colecao}/${id}`));
  if (!r.ok) throw await fbErro(r);
  const j = await r.json();
  const d = j.fields?.d?.stringValue;
  if (!d) throw new Error('documento vazio');
  return d;
}
// código que vai no link: PROJETO~CHAVE~CODIGO
const codCurto = (fb, id) => `${fb.projectId}~${fb.apiKey}~${id}`;
function lerCodCurto(cod) {
  const [projectId, apiKey, id] = decodeURIComponent(String(cod || '')).split('~');
  return projectId && apiKey && id ? { fb: { projectId, apiKey }, id } : null;
}
async function lerDoLinkCurto(cod, colecao) {
  const c = lerCodCurto(cod);
  if (!c) throw new Error('link curto inválido');
  return { c, dados: await descompactar(await fbLer(c.fb, colecao, c.id)) };
}

// fotos reduzidas para o cliente ver na página (limite para caber no documento)
function reduzirFoto(src, max = 640, q = 0.6) {
  return new Promise(ok => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      ok(cv.toDataURL('image/jpeg', q));
    };
    im.onerror = () => ok('');
    im.src = src;
  });
}
async function comFotosParaCliente(r, p, limite = 750000) {
  let total = 0;
  for (const a of p.avarias || []) {
    const orig = (r.avarias || []).find(x => x.id === a.id);
    for (const f of a.fotos || []) {
      const o = orig?.fotos?.find(x => x.id === f.id);
      if (!o?.src) continue;
      const src = await reduzirFoto(o.src);
      if (!src || total + src.length > limite) return p; // passou do limite: as demais ficam só no PDF
      f.src = src; total += src.length;
    }
  }
  return p;
}
const semFotos = p => ({ ...p, avarias: (p.avarias || []).map(a => ({ ...a, fotos: (a.fotos || []).map(f => ({ id: f.id, desc: f.desc })) })) });

// teste da configuração (grava e lê um documento de teste)
async function testarFirebase(fb) {
  const id = await fbCriar(fb, 'envios', 'teste-' + Date.now(), 'teste');
  return (await fbLer(fb, 'envios', id)).startsWith('teste-');
}
