'use strict';
/* =========================================================
   Gerador de PDF simples, sem bibliotecas (funciona offline).
   Coordenadas em pontos (1/72"), origem no canto superior esquerdo.
   Fontes: Helvetica / Helvetica-Bold / Helvetica-Oblique (padrão do PDF).
   ========================================================= */
const PDF = (() => {
  const A4 = { w: 595.28, h: 841.89 };

  // larguras Helvetica (AFM) dos caracteres 32..126, em 1/1000 do tamanho
  const parse = s => s.split(',').map(Number);
  const LARG = {
    n: parse('278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584'),
    b: parse('278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584'),
  };
  // caracteres especiais do WinAnsiEncoding
  const WIN = { '€': 0x80, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '™': 0x99 };
  const LARG_ESP = { 0x80: 556, 0x85: 1000, 0x91: 222, 0x92: 222, 0x93: 333, 0x94: 333, 0x95: 350, 0x96: 556, 0x97: 1000, 0x99: 1000, 0xB0: 400, 0xBA: 365, 0xAA: 370, 0xA0: 278 };

  // converte texto JS para bytes WinAnsi (string latin1)
  function win(str) {
    let out = '';
    for (const ch of String(str ?? '')) {
      const c = ch.codePointAt(0);
      if (c === 10 || c === 13) { out += ' '; continue; }
      if (c < 32) continue;
      if (c < 127) { out += ch; continue; }
      if (WIN[ch]) { out += String.fromCharCode(WIN[ch]); continue; }
      if (c >= 160 && c <= 255) { out += ch; continue; }
      if (c === 0x2705 || c === 0x2714 || c === 0x2713) { out += 'v'; continue; } // ✅ ✔ ✓
      const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (base && base.codePointAt(0) < 127) { out += base; continue; }
      // emojis e símbolos sem equivalente são ignorados
    }
    return out;
  }
  function larguraChar(code, bold) {
    if (code >= 32 && code <= 126) return LARG[bold ? 'b' : 'n'][code - 32];
    if (LARG_ESP[code]) return LARG_ESP[code];
    if (code >= 192) { // letras acentuadas: usa a letra sem acento
      const base = String.fromCharCode(code).normalize('NFD')[0].charCodeAt(0);
      if (base >= 32 && base <= 126) return LARG[bold ? 'b' : 'n'][base - 32];
    }
    return 556;
  }
  const escTxt = s => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const num = n => (Math.round(n * 100) / 100).toString();
  const rgb = hex => {
    const h = hex.replace('#', '');
    const v = h.length === 3 ? h.split('').map(x => parseInt(x + x, 16)) : [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
    return v.map(x => num(x / 255)).join(' ');
  };

  class Doc {
    constructor() { this.pages = []; this.imgs = []; this.W = A4.w; this.H = A4.h; this.novaPagina(); }
    novaPagina() { this.pg = { ops: [], links: [] }; this.pages.push(this.pg); return this; }
    op(s) { this.pg.ops.push(s); }

    largura(str, size = 10, bold = false) {
      const s = win(str); let t = 0;
      for (let i = 0; i < s.length; i++) t += larguraChar(s.charCodeAt(i), bold);
      return t * size / 1000;
    }
    // quebra o texto em linhas que cabem em maxW
    quebrar(str, maxW, size = 10, bold = false) {
      const linhas = [];
      String(str ?? '').split(/\n/).forEach(par => {
        const palavras = par.split(/\s+/).filter(Boolean);
        if (!palavras.length) { linhas.push(''); return; }
        let atual = '';
        for (let p of palavras) {
          const tent = atual ? atual + ' ' + p : p;
          if (this.largura(tent, size, bold) <= maxW) { atual = tent; continue; }
          if (atual) linhas.push(atual);
          // palavra maior que a linha: corta
          while (this.largura(p, size, bold) > maxW && p.length > 1) {
            let k = p.length - 1;
            while (k > 1 && this.largura(p.slice(0, k), size, bold) > maxW) k--;
            linhas.push(p.slice(0, k)); p = p.slice(k);
          }
          atual = p;
        }
        linhas.push(atual);
      });
      return linhas;
    }
    // y = topo da linha de texto
    texto(str, x, y, o = {}) {
      const size = o.size || 10, fonte = o.bold ? 'F2' : o.italic ? 'F3' : 'F1';
      let s = win(str);
      if (o.maxW) { // corta com reticências
        while (s.length > 1 && this.largura(s, size, o.bold) > o.maxW) s = s.slice(0, -1);
        if (s !== win(str)) s = s.slice(0, -1) + '\x85';
      }
      let px = x;
      if (o.align === 'right') px = x - this.largura(s, size, o.bold);
      else if (o.align === 'center') px = x - this.largura(s, size, o.bold) / 2;
      const base = this.H - y - size * 0.8;
      this.op(`BT /${fonte} ${num(size)} Tf ${rgb(o.cor || '#0f172a')} rg ${num(px)} ${num(base)} Td (${escTxt(s)}) Tj ET`);
    }
    // parágrafo; devolve a altura usada
    paragrafo(str, x, y, maxW, o = {}) {
      const size = o.size || 10, lh = o.lh || size * 1.32;
      const linhas = this.quebrar(str, maxW, size, o.bold);
      linhas.forEach((l, i) => this.texto(l, x, y + i * lh, o));
      return linhas.length * lh;
    }
    ret(x, y, w, h, o = {}) {
      const r = Math.min(o.r || 0, w / 2, h / 2), Y = this.H - y - h;
      let p;
      if (r > 0) {
        const k = r * 0.5523, x2 = x + w, y2 = Y + h;
        p = `${num(x + r)} ${num(Y)} m ${num(x2 - r)} ${num(Y)} l ${num(x2 - r + k)} ${num(Y)} ${num(x2)} ${num(Y + r - k)} ${num(x2)} ${num(Y + r)} c ` +
          `${num(x2)} ${num(y2 - r)} l ${num(x2)} ${num(y2 - r + k)} ${num(x2 - r + k)} ${num(y2)} ${num(x2 - r)} ${num(y2)} c ` +
          `${num(x + r)} ${num(y2)} l ${num(x + r - k)} ${num(y2)} ${num(x)} ${num(y2 - r + k)} ${num(x)} ${num(y2 - r)} c ` +
          `${num(x)} ${num(Y + r)} l ${num(x)} ${num(Y + r - k)} ${num(x + r - k)} ${num(Y)} ${num(x + r)} ${num(Y)} c h`;
      } else p = `${num(x)} ${num(Y)} ${num(w)} ${num(h)} re`;
      const pinta = o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S';
      this.op(`q ${o.fill ? rgb(o.fill) + ' rg' : ''} ${o.stroke ? rgb(o.stroke) + ' RG ' + num(o.lw || 1) + ' w' : ''} ${o.dash ? '[3 2] 0 d' : ''} ${p} ${pinta} Q`);
    }
    linha(x1, y1, x2, y2, cor = '#dbe3ec', lw = 1) {
      this.op(`q ${rgb(cor)} RG ${num(lw)} w ${num(x1)} ${num(this.H - y1)} m ${num(x2)} ${num(this.H - y2)} l S Q`);
    }
    // img = { bytes: Uint8Array (JPEG), w, h }
    imagem(img, x, y, w, h) {
      if (!img) return;
      let i = this.imgs.indexOf(img);
      if (i < 0) { this.imgs.push(img); i = this.imgs.length - 1; }
      this.op(`q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(this.H - y - h)} cm /Im${i} Do Q`);
    }
    link(x, y, w, h, url) { this.pg.links.push({ x, y, w, h, url }); }

    gerar() {
      const partes = [], offs = [];
      let tam = 0;
      const enc = s => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };
      const add = p => { const b = typeof p === 'string' ? enc(p) : p; partes.push(b); tam += b.length; };
      const objs = []; // cada um: função que escreve o corpo
      const reserva = () => { objs.push(null); return objs.length; };
      const def = (n, corpo) => { objs[n - 1] = corpo; };

      const nCat = reserva(), nPags = reserva(), nF1 = reserva(), nF2 = reserva(), nF3 = reserva();
      def(nF1, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      def(nF2, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      def(nF3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');
      const nImgs = this.imgs.map(img => {
        const n = reserva();
        def(n, [`<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`, img.bytes, '\nendstream']);
        return n;
      });
      const xobj = nImgs.map((n, i) => `/Im${i} ${n} 0 R`).join(' ');
      const recursos = `<< /Font << /F1 ${nF1} 0 R /F2 ${nF2} 0 R /F3 ${nF3} 0 R >> ${xobj ? `/XObject << ${xobj} >>` : ''} >>`;
      const nPgs = this.pages.map(pg => {
        const nPg = reserva(), nCont = reserva();
        const cont = pg.ops.join('\n');
        def(nCont, [`<< /Length ${cont.length} >>\nstream\n`, cont, '\nendstream']);
        const annots = pg.links.map(l => {
          const n = reserva();
          const url = l.url.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
          def(n, `<< /Type /Annot /Subtype /Link /Rect [${num(l.x)} ${num(this.H - l.y - l.h)} ${num(l.x + l.w)} ${num(this.H - l.y)}] /Border [0 0 0] /A << /S /URI /URI (${url}) >> >>`);
          return `${n} 0 R`;
        });
        def(nPg, `<< /Type /Page /Parent ${nPags} 0 R /MediaBox [0 0 ${num(this.W)} ${num(this.H)}] /Resources ${recursos} /Contents ${nCont} 0 R ${annots.length ? `/Annots [${annots.join(' ')}]` : ''} >>`);
        return nPg;
      });
      def(nCat, `<< /Type /Catalog /Pages ${nPags} 0 R >>`);
      def(nPags, `<< /Type /Pages /Kids [${nPgs.map(n => n + ' 0 R').join(' ')}] /Count ${nPgs.length} >>`);

      add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
      objs.forEach((corpo, i) => {
        offs[i] = tam;
        add(`${i + 1} 0 obj\n`);
        (Array.isArray(corpo) ? corpo : [corpo]).forEach(add);
        add('\nendobj\n');
      });
      const xref = tam;
      add(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}`);
      add(`trailer\n<< /Size ${objs.length + 1} /Root ${nCat} 0 R >>\nstartxref\n${xref}\n%%EOF`);
      return new Blob(partes, { type: 'application/pdf' });
    }
  }

  /* ---- imagens: qualquer fonte (dataURL, URL, SVG) -> JPEG pronto para o PDF ---- */
  function carregar(src) {
    return new Promise((ok, erro) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => erro(new Error('imagem'));
      im.src = src;
    });
  }
  // o: { max: maior lado em px, prop: proporção (largura/altura) para recortar, q: qualidade }
  async function jpeg(src, o = {}) {
    try {
      const im = await carregar(src);
      let sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height, sx = 0, sy = 0;
      if (!sw || !sh) return null;
      if (o.prop) { // recorte central (como object-fit: cover)
        if (sw / sh > o.prop) { const nw = sh * o.prop; sx = (sw - nw) / 2; sw = nw; }
        else { const nh = sw / o.prop; sy = (sh - nh) / 2; sh = nh; }
      }
      const k = Math.min(1, (o.max || 900) / Math.max(sw, sh));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
      const ctx = cv.getContext('2d');
      ctx.fillStyle = o.fundo || '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
      const url = cv.toDataURL('image/jpeg', o.q || 0.78);
      const bin = atob(url.split(',')[1]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { bytes, w: cv.width, h: cv.height };
    } catch { return null; }
  }
  const svgUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  return { Doc, jpeg, svgUrl, A4 };
})();
