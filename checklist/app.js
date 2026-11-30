'use strict';
/* =========================================================
   FV Vidros Automotivos & Acessórios — Checklist de entrada
   Fluxo em 3 etapas:
     1) a loja faz a vistoria (avarias com fotos, itens, pertences, orçamento)
     2) envia ao cliente pelo WhatsApp: PDF com fotos + link para conferir,
        aceitar o termo e assinar no celular
     3) o cliente assina e a confirmação volta para o WhatsApp da loja;
        ao tocar no link, a assinatura entra no checklist
   HTML + CSS + JS puro. Dados ficam no aparelho (IndexedDB), funciona offline.
   ========================================================= */

/* ---------- utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = n => (+n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = t => t ? new Date(t).toLocaleDateString('pt-BR') : '';
const horaBR = t => t ? new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
const dataHoraBR = t => t ? `${dataBR(t)} às ${horaBR(t)}` : '';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const so = s => String(s || '').replace(/\D/g, '');
const normPlaca = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
const placaValida = p => /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(p);
const fmtTel = v => {
  const d = so(v).slice(0, 11);
  if (!d) return '';
  if (d.length <= 2) return '(' + d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};
const fmtDoc = v => {
  v = so(v).slice(0, 14);
  if (v.length <= 11) return v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  return v.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
};
const fmtCep = v => { v = so(v).slice(0, 8); return v.length > 5 ? v.slice(0, 5) + '-' + v.slice(5) : v; };
const lerJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const setPath = (o, p, v) => { const k = p.split('.'); let x = o; for (let i = 0; i < k.length - 1; i++) x = x[k[i]] ?? (x[k[i]] = {}); x[k[k.length - 1]] = v; };

/* ---------- ícones ---------- */
const I = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
const ICO = {
  ok: I('<circle cx="12" cy="12" r="10" class="f"/><path d="m7.5 12.5 3 3 6-6.5" class="w"/>'),
  av: I('<circle cx="12" cy="12" r="10" class="f"/><path d="m8.5 8.5 7 7m0-7-7 7" class="w"/>'),
  na: I('<circle cx="12" cy="12" r="10" class="f"/><path d="M7.5 12h9" class="w"/>'),
  cam: I('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  wa: I('<path d="M20 11.6a8.4 8.4 0 0 1-12.4 7.4L3 20.3l1.3-4.4A8.4 8.4 0 1 1 20 11.6Z"/><path d="M9 8.5c0 3.5 2.6 6.5 6.5 6.5l1-1.6-2-1-1 1c-1-.4-2.5-1.9-2.9-2.9l1-1-1-2Z" class="fill"/>'),
  pdf: I('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
  edit: I('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  lixo: I('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  seta: I('<path d="m9 5 7 7-7 7"/>'),
  voltar: I('<path d="m15 5-7 7 7 7"/>'),
  mais: I('<path d="M12 5v14M5 12h14"/>'),
  x: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  lupa: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  carro: I('<path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM7 19v2M17 19v2"/><circle cx="7.5" cy="13" r="1"/><circle cx="16.5" cy="13" r="1"/>'),
  baixar: I('<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>'),
  subir: I('<path d="M12 20V9m-5 5 5-5 5 5M5 4h14"/>'),
  casa: I('<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>'),
  vidro: I('<path d="M4 18 7 6h10l3 12z"/><path d="m9 9-1 4M13 8.5 11 14"/>'),
  chave: I('<path d="M14.5 6.5a4 4 0 0 0 5 5l-8.5 8.5a2.1 2.1 0 0 1-3-3l8.5-8.5a4 4 0 0 0-2-2Z"/><path d="M15 5l4 4"/>'),
  loja: I('<path d="M4 9h16l-1-4H5zM5 9v11h14V9M9 20v-6h6v6"/>'),
  link: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  share: I('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
  caneta: I('<path d="M3 21c3 0 4-3 6-3s2 2 4 2 3-2 5-2"/><path d="m14 4 4 4-8 8H6v-4z"/>'),
  escudo: I('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'),
  relogio: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
};

/* ---------- dados da empresa (editáveis em Ajustes) ---------- */
const CFG_KEY = 'fv_config';
const URL_PADRAO = 'https://prosperagitvpt.github.io/FV_Vidros/checklist/';
const TERMO_VIDROS = `Declaro que deixei o veículo acima na FV Vidros nas condições registradas neste checklist, com as avarias, os itens ausentes e os pertences aqui descritos, e que conferi o orçamento apresentado.
• Trincas e lascas que já existiam podem aumentar durante a remoção ou o reparo do vidro, sem responsabilidade da empresa.
• O reparo de trinca ou lasca serve para impedir que o dano aumente e pode deixar uma pequena marca visível.
• Após a troca de vidro colado, siga a orientação do técnico sobre o tempo de cura da cola antes de lavar o veículo ou bater as portas com os vidros fechados.
• A empresa não se responsabiliza por objetos de valor deixados no veículo que não estejam listados em "Pertences".`;
const TERMO_MECANICA = `Declaro que deixei o veículo acima na oficina da FV nas condições registradas neste checklist, com as avarias, os itens ausentes e os pertences aqui descritos, e que conferi o orçamento apresentado.
• Nenhum serviço além do que está no orçamento será feito sem a minha autorização.
• As peças trocadas ficam à minha disposição na retirada do veículo, se eu pedir.
• A equipe técnica pode dirigir o veículo apenas para testar o serviço.
• A empresa não se responsabiliza por objetos de valor deixados no veículo que não estejam listados em "Pertences".`;
const TERMOS = { vidros: TERMO_VIDROS, mecanica: TERMO_MECANICA };
const CFG_PADRAO = {
  nome: 'FV Vidros Automotivos & Acessórios',
  razao: 'F. V. Vidros Automotivos e Acessórios LTDA',
  telefone: '(14) 3361-1819',
  whatsapp: '(14) 99687-1708',
  whatsapp_mecanica: '',
  endereco: 'Rua José Lapenna, 455 – Vila Paulista – Botucatu/SP',
  cnpj: '31.911.270/0001-88',
  instagram: '@fv.vidrosautomotivos',
  app_url: '',
  logo: '',
  termo_vidros: TERMO_VIDROS,
  termo_mecanica: TERMO_MECANICA,
};
let CFG = Object.assign({}, CFG_PADRAO, lerJSON(CFG_KEY, {}));
function salvarCfg() {
  try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); return true; }
  catch { toast('Sem espaço para salvar. Use uma logo menor.', 'bad'); return false; }
}
const LOGO_PADRAO = 'img/logo-fv-vidros.png';
const logoSrc = () => CFG.logo || LOGO_PADRAO;
// endereço público do app (vai no link que o cliente recebe)
function urlApp() {
  if (CFG.app_url) return CFG.app_url.replace(/[#?].*$/, '');
  if (location.protocol === 'https:') return location.origin + location.pathname;
  return URL_PADRAO;
}

/* ---------- catálogo ---------- */
const MARCAS = {
  'Audi': ['A3', 'A4', 'Q3', 'Q5'],
  'BMW': ['Série 1', 'Série 3', 'X1', 'X3', 'X5'],
  'BYD': ['Dolphin', 'Dolphin Mini', 'King', 'Seal', 'Shark', 'Song Plus', 'Song Pro', 'Yuan Plus'],
  'CAOA Chery': ['Arrizo 6', 'Tiggo 2', 'Tiggo 3X', 'Tiggo 5X', 'Tiggo 7', 'Tiggo 8'],
  'Chevrolet': ['Agile', 'Astra', 'Celta', 'Classic', 'Cobalt', 'Corsa', 'Cruze', 'Equinox', 'Joy', 'Meriva', 'Montana', 'Onix', 'Onix Plus', 'Prisma', 'S10', 'Spin', 'Tracker', 'Trailblazer', 'Vectra', 'Zafira'],
  'Citroën': ['Aircross', 'Basalt', 'C3', 'C3 Aircross', 'C4', 'C4 Cactus', 'C4 Lounge', 'Jumper'],
  'Fiat': ['500', 'Argo', 'Bravo', 'Cronos', 'Doblò', 'Ducato', 'Fastback', 'Fiorino', 'Grand Siena', 'Idea', 'Linea', 'Mobi', 'Palio', 'Palio Weekend', 'Pulse', 'Punto', 'Siena', 'Strada', 'Titano', 'Toro', 'Uno'],
  'Ford': ['Bronco Sport', 'Courier', 'EcoSport', 'Fiesta', 'Focus', 'Fusion', 'Ka', 'Ka Sedan', 'Maverick', 'Ranger', 'Territory', 'Transit'],
  'GWM': ['Haval H6', 'Ora 03', 'Poer', 'Tank 300'],
  'Honda': ['City', 'Civic', 'CR-V', 'Fit', 'HR-V', 'WR-V', 'ZR-V'],
  'Hyundai': ['Azera', 'Creta', 'Elantra', 'HB20', 'HB20S', 'HR', 'i30', 'ix35', 'Santa Fe', 'Tucson'],
  'Iveco': ['Daily'],
  'JAC': ['E-JS1', 'T40', 'T50', 'T60'],
  'Jeep': ['Commander', 'Compass', 'Renegade', 'Wrangler'],
  'Kia': ['Bongo', 'Cerato', 'Picanto', 'Seltos', 'Sorento', 'Soul', 'Sportage', 'Stonic'],
  'Land Rover': ['Defender', 'Discovery Sport', 'Evoque'],
  'Mercedes-Benz': ['Classe A', 'Classe C', 'GLA', 'GLC', 'Sprinter'],
  'Mitsubishi': ['ASX', 'Eclipse Cross', 'L200 Triton', 'Lancer', 'Outlander', 'Pajero', 'Pajero Sport'],
  'Nissan': ['Frontier', 'Kicks', 'Livina', 'March', 'Sentra', 'Versa'],
  'Peugeot': ['2008', '206', '207', '208', '3008', '307', '308', '408', 'Expert', 'Partner'],
  'RAM': ['1500', '2500', 'Rampage'],
  'Renault': ['Captur', 'Clio', 'Duster', 'Fluence', 'Kardian', 'Kwid', 'Logan', 'Master', 'Oroch', 'Sandero', 'Stepway', 'Symbol'],
  'Suzuki': ['Grand Vitara', 'Jimny', 'S-Cross', 'Vitara'],
  'Toyota': ['Corolla', 'Corolla Cross', 'Etios', 'Hilux', 'RAV4', 'SW4', 'Yaris', 'Yaris Cross'],
  'Volkswagen': ['Amarok', 'CrossFox', 'Fox', 'Gol', 'Golf', 'Jetta', 'Kombi', 'Nivus', 'Polo', 'Saveiro', 'SpaceFox', 'T-Cross', 'Taos', 'Tera', 'Tiguan', 'Up!', 'Virtus', 'Voyage'],
  'Volvo': ['EX30', 'XC40', 'XC60', 'XC90'],
};
const CORES = ['Branco', 'Preto', 'Prata', 'Cinza', 'Vermelho', 'Azul', 'Verde', 'Bege', 'Marrom', 'Amarelo', 'Laranja', 'Vinho'];
const PAGAMENTOS = ['', 'Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito', 'Crédito parcelado', 'Seguradora', 'Boleto'];
const GARANTIAS = ['', '30 dias', '90 dias', '06 meses', '12 meses', 'Sem garantia'];
const CONDICOES = ['Veículo sujo/molhado (prejudica a avaliação)', 'Veículo entregue por guincho'];

/* =========================================================
   DOIS SERVIÇOS SEPARADOS: VIDROS e MECÂNICA
   ========================================================= */
const DV = ['Trinca', 'Lasca / estrela', 'Riscado', 'Quebrado', 'Delaminado', 'Embaçado / manchado'];
const DM = ['Não funciona', 'Lento / falhando', 'Barulho', 'Solto / com folga', 'Ressecado', 'Rasgado'];
const DG = ['Riscado', 'Amassado', 'Quebrado', 'Manchado', 'Rasgado', 'Solto'];
const DL = ['Queimada', 'Trincado', 'Amarelado / opaco', 'Com umidade', 'Quebrado'];
const DR = ['Espelho trincado', 'Capa riscada', 'Quebrado', 'Regulagem não funciona', 'Solto'];
const DP = ['Careca / gasto', 'Bolha', 'Corte', 'Calibragem baixa', 'Roda amassada'];
const DLAT = ['Riscado', 'Amassado', 'Pintura danificada', 'Ferrugem', 'Peça quebrada'];
const DI = ['Quebrado', 'Danificado', 'Incompleto'];

const SETORES = {
  vidros: {
    nome: 'Vidros', titulo: 'Vidros automotivos', prefixo: 'V',
    desc: 'Para-brisa, vidros laterais e traseiro, retrovisores, película e acessórios',
    servicos: ['Troca de para-brisa', 'Reparo de trinca/lasca', 'Vidro de porta', 'Vigia (vidro traseiro)', 'Máquina de vidro', 'Borracha', 'Retrovisor', 'Farol / lanterna', 'Película (insulfilm)', 'Polimento', 'Palhetas', 'Remoção e instalação', 'Chassi', 'Acessórios'],
    relato: 'Ex.: pedra bateu no para-brisa na rodovia e a trinca está aumentando',
    combustivel: true,
    grupos: [
      { id: 'vidros', nome: 'Vidros', diagrama: true, itens: [
        { id: 'parabrisa', n: 'Para-brisa', zona: 'parabrisa', danos: DV },
        { id: 'vigia', n: 'Vidro traseiro (vigia)', zona: 'vigia', danos: DV },
        { id: 'vde', n: 'Vidro dianteiro esquerdo', dica: 'Porta do motorista', zona: 'vde', danos: DV },
        { id: 'vdd', n: 'Vidro dianteiro direito', zona: 'vdd', danos: DV },
        { id: 'vte', n: 'Vidro traseiro esquerdo', zona: 'vte', danos: DV },
        { id: 'vtd', n: 'Vidro traseiro direito', zona: 'vtd', danos: DV },
        { id: 'teto', n: 'Teto solar', zona: 'teto', danos: DV },
        { id: 'fixos', n: 'Quebra-ventos e vidros fixos', danos: DV },
      ] },
      { id: 'espelhos', nome: 'Retrovisores e luzes', diagrama: true, itens: [
        { id: 'rete', n: 'Retrovisor esquerdo', zona: 'rete', danos: DR },
        { id: 'retd', n: 'Retrovisor direito', zona: 'retd', danos: DR },
        { id: 'reti', n: 'Retrovisor interno', danos: ['Espelho trincado', 'Solto', 'Quebrado'] },
        { id: 'fare', n: 'Farol esquerdo', zona: 'fare', danos: DL },
        { id: 'fard', n: 'Farol direito', zona: 'fard', danos: DL },
        { id: 'lane', n: 'Lanterna esquerda', zona: 'lane', danos: DL },
        { id: 'land', n: 'Lanterna direita', zona: 'land', danos: DL },
      ] },
      { id: 'maq', nome: 'Máquinas de vidro e vedação', itens: [
        { id: 'maquinas', n: 'Máquinas de vidro', dica: 'Todos os vidros sobem e descem?', danos: DM },
        { id: 'botoes', n: 'Botões dos vidros', danos: DM },
        { id: 'borrachas', n: 'Borrachas e canaletas', danos: DM },
        { id: 'palhetas', n: 'Palhetas do limpador', danos: DM },
        { id: 'limpador', n: 'Limpador e esguicho', danos: DM },
        { id: 'desemb', n: 'Desembaçador traseiro', danos: DM },
        { id: 'travas', n: 'Travas elétricas', danos: DM },
      ] },
      { id: 'ele', nome: 'Sensores e painel', itens: [
        { id: 'sensor', n: 'Sensor de chuva / luz', dica: 'Teste o funcionamento. Fica atrás do para-brisa', danos: DM },
        { id: 'adas', n: 'Câmera ou sensor no para-brisa (ADAS)', dica: 'Pode precisar de calibração após a troca', danos: DM },
        { id: 'painel', n: 'Luzes de falha acesas no painel', dica: 'Marque "Avaria" se alguma luz acender', danos: ['Luz de injeção', 'Airbag', 'ABS', 'Bateria', 'Outra luz'] },
        { id: 'alarme', n: 'Alarme', danos: DM },
        { id: 'pelicula', n: 'Película (insulfilm)', danos: ['Riscada', 'Bolhas', 'Descolando', 'Desbotada'] },
      ] },
      { id: 'itensv', nome: 'Itens do veículo e pneus', itens: [
        { id: 'i_antena', n: 'Antena', danos: DI },
        { id: 'i_documentos', n: 'Documentos', danos: ['Incompleto', 'Vencido'] },
        { id: 'i_calotas', n: 'Calotas', danos: ['Riscada', 'Quebrada', 'Falta uma ou mais'] },
        { id: 'i_manual', n: 'Manual', danos: DI },
        { id: 'i_tapetes', n: 'Tapetes', danos: ['Rasgado', 'Sujo', 'Incompleto'] },
        { id: 'i_radio', n: 'Rádio / multimídia', danos: DM },
        { id: 'i_ferramentas', n: 'Macaco e chave de roda', danos: ['Falta o macaco', 'Falta a chave de roda'] },
        { id: 'i_extintor', n: 'Extintor', danos: ['Vencido', 'Vazio', 'Solto'] },
        { id: 'i_triangulo', n: 'Triângulo', danos: DI },
        { id: 'v_pde', n: 'Pneu dianteiro esquerdo', danos: DP },
        { id: 'v_pdd', n: 'Pneu dianteiro direito', danos: DP },
        { id: 'v_pte', n: 'Pneu traseiro esquerdo', danos: DP },
        { id: 'v_ptd', n: 'Pneu traseiro direito', danos: DP },
        { id: 'v_estepe', n: 'Estepe', danos: DP },
      ] },
      { id: 'lat', nome: 'Lataria e acabamento', itens: [
        { id: 'molduras', n: 'Pintura em volta dos vidros', dica: 'Colunas, teto e moldura do para-brisa', danos: DG },
        { id: 'portas', n: 'Portas (lado de fora)', danos: DG },
        { id: 'forros', n: 'Forros das portas', danos: DG },
        { id: 'paineli', n: 'Painel e acabamentos internos', danos: DG },
        { id: 'bancos', n: 'Bancos e tapetes', danos: DG },
      ] },
    ],
  },
  mecanica: {
    nome: 'Mecânica', titulo: 'Mecânica', prefixo: 'M',
    desc: 'Motor, freios, suspensão, pneus, elétrica e revisão',
    servicos: ['Revisão', 'Troca de óleo', 'Freios', 'Suspensão', 'Amortecedores', 'Embreagem', 'Arrefecimento', 'Correias', 'Bateria / elétrica', 'Ar-condicionado', 'Barulho', 'Luz no painel'],
    relato: 'Ex.: barulho na frente ao passar em lombada e o carro puxa para a direita',
    combustivel: true,
    grupos: [
      { id: 'motor', nome: 'Motor e fluidos', itens: [
        { id: 'm_oleo', n: 'Nível do óleo', danos: ['Nível baixo', 'Óleo velho / escuro', 'Vazando'] },
        { id: 'm_arref', n: 'Líquido de arrefecimento', dica: 'Água do radiador', danos: ['Nível baixo', 'Vazando', 'Sujo'] },
        { id: 'm_fluido', n: 'Fluido de freio', danos: ['Nível baixo', 'Escuro / vencido', 'Vazando'] },
        { id: 'm_vaz', n: 'Vazamentos embaixo do carro', danos: ['Óleo', 'Água', 'Combustível', 'Fluido de freio'] },
        { id: 'm_correia', n: 'Correias', danos: ['Ressecada', 'Barulho', 'Frouxa'] },
        { id: 'm_bateria', n: 'Bateria', danos: ['Fraca', 'Terminal oxidado', 'Não dá partida'] },
        { id: 'm_motor', n: 'Funcionamento do motor', danos: ['Falhando', 'Barulho', 'Fumaça', 'Esquentando'] },
      ] },
      { id: 'freios', nome: 'Freios, suspensão e direção', itens: [
        { id: 'm_freio', n: 'Freio (pedal)', danos: ['Pedal baixo', 'Barulho', 'Puxando', 'Vibrando'] },
        { id: 'm_freiomao', n: 'Freio de mão', danos: ['Não segura', 'Duro', 'Frouxo'] },
        { id: 'm_amort', n: 'Amortecedores', danos: ['Vazando', 'Batendo', 'Barulho'] },
        { id: 'm_susp', n: 'Barulhos na suspensão', danos: ['Na frente', 'Atrás', 'Em lombada', 'Em curva'] },
        { id: 'm_direcao', n: 'Direção', danos: ['Dura', 'Barulho', 'Puxando', 'Com folga'] },
        { id: 'm_embreagem', n: 'Embreagem / câmbio', danos: ['Patinando', 'Pedal duro', 'Barulho', 'Engate difícil'] },
      ] },
      { id: 'rodas', nome: 'Rodas e pneus', diagrama: true, itens: [
        { id: 'm_pde', n: 'Pneu dianteiro esquerdo', zona: 'pde', danos: DP },
        { id: 'm_pdd', n: 'Pneu dianteiro direito', zona: 'pdd', danos: DP },
        { id: 'm_pte', n: 'Pneu traseiro esquerdo', zona: 'pte', danos: DP },
        { id: 'm_ptd', n: 'Pneu traseiro direito', zona: 'ptd', danos: DP },
        { id: 'm_estepe', n: 'Estepe', danos: DP },
        { id: 'm_ferr', n: 'Macaco, chave de roda e triângulo', danos: ['Falta o macaco', 'Falta a chave de roda', 'Falta o triângulo'] },
      ] },
      { id: 'eletrica', nome: 'Painel e elétrica', itens: [
        { id: 'm_painel', n: 'Luzes de alerta no painel', dica: 'Marque "Avaria" se alguma luz acender', danos: ['Luz de injeção', 'Óleo', 'Temperatura', 'Airbag', 'ABS', 'Bateria', 'Outra luz'] },
        { id: 'm_ar', n: 'Ar-condicionado', danos: ['Não gela', 'Barulho', 'Cheiro ruim'] },
        { id: 'm_luzes', n: 'Faróis, lanternas e setas', danos: ['Lâmpada queimada', 'Farol baixo', 'Seta não funciona', 'Luz de freio'] },
        { id: 'm_buzina', n: 'Buzina', danos: ['Não funciona', 'Fraca'] },
        { id: 'm_limp', n: 'Limpador e esguicho', danos: DM },
        { id: 'm_vidros', n: 'Vidros elétricos e travas', dica: 'Problema no vidro? Abra também uma OS de Vidros', danos: DM },
      ] },
      { id: 'latm', nome: 'Lataria e interior', diagrama: true, itens: [
        { id: 'm_frente', n: 'Frente (capô e para-choque)', zona: 'frente', danos: DLAT },
        { id: 'm_tras', n: 'Traseira (porta-malas e para-choque)', zona: 'tras', danos: DLAT },
        { id: 'm_ladoe', n: 'Lado esquerdo (portas e para-lamas)', zona: 'ladoe', danos: DLAT },
        { id: 'm_ladod', n: 'Lado direito (portas e para-lamas)', zona: 'ladod', danos: DLAT },
        { id: 'm_teto', n: 'Teto', zona: 'tetom', danos: DLAT },
        { id: 'm_vidrosvis', n: 'Vidros (olhar se há trincas)', dica: 'Só registro. O serviço de vidro é feito em OS separada', danos: ['Trinca', 'Lasca', 'Riscado', 'Quebrado'] },
        { id: 'm_interior', n: 'Bancos, tapetes e painel', danos: DG },
      ] },
    ],
  },
};
for (const s of Object.values(SETORES)) {
  s.itens = s.grupos.flatMap(g => g.itens.map(i => ({ ...i, g: g.id })));
  s.zona = Object.fromEntries(s.itens.filter(i => i.zona).map(i => [i.zona, i.id]));
  s.steps = [
    ...s.grupos.map(g => ({ ...g, tipo: 'grupo' })),
    { id: 'fotos', nome: 'Fotos e pertences', tipo: 'fotos' },
    { id: 'orc', nome: 'Orçamento e venda', tipo: 'orc' },
    { id: 'ass', nome: 'Termo e envio ao cliente', tipo: 'ass' },
  ];
}
const ITEM = Object.fromEntries(Object.values(SETORES).flatMap(s => s.itens).map(i => [i.id, i]));
const EST = { ok: 'OK', av: 'Avaria', na: 'Não tem' };
const FUEL = ['Reserva', '1/4', '1/2', '3/4', 'Cheio'];
const SET = r => SETORES[r?.setor] || SETORES.vidros;
const itensDe = r => SET(r).itens;
const stepsDe = r => SET(r).steps;
const termoDe = r => r?._termo || CFG['termo_' + (r?.setor || 'vidros')] || TERMOS[r?.setor || 'vidros'];
const empDe = r => r?._emp || CFG;

const STATUS = {
  vistoria: { n: 'Em vistoria', c: '#64748b' },
  enviado: { n: 'Aguardando o cliente', c: '#a855f7' },
  aceito: { n: 'Aceito pelo cliente', c: '#0d9488' },
  peca: { n: 'Aguardando peça', c: '#f59e0b' },
  servico: { n: 'Em serviço', c: '#0284c7' },
  pronto: { n: 'Pronto para retirada', c: '#16a34a' },
  entregue: { n: 'Entregue', c: '#023a3d' },
  cancelada: { n: 'Cancelada', c: '#dc2626' },
};

/* ---------- armazenamento (IndexedDB, com reserva no localStorage) ---------- */
let idb = null, OS = [];
const LS_OS = 'fv_os_backup';
function idbOpen() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('sem IndexedDB'));
    const r = indexedDB.open('fvvidros', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('os', { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function idbReq(mode, fn) {
  return new Promise((res, rej) => {
    const t = idb.transaction('os', mode), q = fn(t.objectStore('os'));
    t.oncomplete = () => res(q && q.result);
    t.onerror = () => rej(t.error);
  });
}
async function iniciarBanco() {
  try { idb = await idbOpen(); OS = await idbReq('readonly', s => s.getAll()) || []; }
  catch (e) { console.warn('IndexedDB indisponível, usando localStorage', e); idb = null; OS = lerJSON(LS_OS, []); }
  OS = OS.map(normalizar);
  await migrarVersaoAntiga();
}
// completa campos que registros antigos não têm
function normalizar(o) {
  const n = novaOS();
  const r = Object.assign(n, o);
  r.orc = Object.assign(novaOS().orc, o.orc || {});
  r.venda = Object.assign(novaOS().venda, o.venda || {});
  r.ass = Object.assign({ cliente: null, tecnico: null }, o.ass || {});
  if (!r.setor) r.setor = 'vidros';
  if (r.status === 'orcamento') r.status = 'enviado';
  if (typeof o.aceite === 'boolean') { r.termoOk = o.aceite; delete r.aceite; }
  return r;
}
async function gravar(r) {
  r.atualizado = Date.now();
  const k = OS.findIndex(x => x.id === r.id);
  if (k < 0) OS.push(r); else OS[k] = r;
  try {
    if (idb) await idbReq('readwrite', s => s.put(JSON.parse(JSON.stringify(r))));
    else localStorage.setItem(LS_OS, JSON.stringify(OS));
  } catch (e) { console.error(e); toast('Não foi possível salvar. Libere espaço no aparelho.', 'bad'); }
}
async function apagar(id) {
  OS = OS.filter(x => x.id !== id);
  if (idb) await idbReq('readwrite', s => s.delete(id));
  else localStorage.setItem(LS_OS, JSON.stringify(OS));
}
let tAuto = null;
function autosave() {
  if (!cur || !cur.salvo) return;
  clearTimeout(tAuto);
  tAuto = setTimeout(() => gravar(cur), 350);
}
function proximoNumero(setor) {
  const k = 'fv_seq_' + setor;
  const n = Math.max(+localStorage.getItem(k) || 0, ...OS.filter(o => (o.setor || 'vidros') === setor).map(o => o.num || 0)) + 1;
  localStorage.setItem(k, n);
  return n;
}
const numOS = r => `${SET(r).prefixo}-${String(r.num || 0).padStart(4, '0')}`;

/* traz os check-lists da versão anterior do app (banco "fv-checklist"), uma vez só */
async function migrarVersaoAntiga() {
  if (localStorage.getItem('fv_migrado_v1') || !idb) return;
  try {
    const antigos = await new Promise((res, rej) => {
      const q = indexedDB.open('fv-checklist', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('checklists', { keyPath: 'id' });
      q.onsuccess = () => {
        const db = q.result;
        const t = db.transaction('checklists', 'readonly'), g = t.objectStore('checklists').getAll();
        t.oncomplete = () => { db.close(); res(g.result || []); };
        t.onerror = () => rej(t.error);
      };
      q.onerror = () => rej(q.error);
    });
    const mapaItem = { antena: 'i_antena', documentos: 'i_documentos', calotas: 'i_calotas', manual: 'i_manual', tapetes: 'i_tapetes', radio: 'i_radio', macaco: 'i_ferramentas', extintor: 'i_extintor', triangulo: 'i_triangulo' };
    const mapaEst = { ok: 'ok', x: 'na', a: 'av' };
    const mapaPneu = { DD: 'v_pdd', DE: 'v_pde', TD: 'v_ptd', TE: 'v_pte', EST: 'v_estepe' };
    const mapaComb = { '1': 'Cheio', '3/4': '3/4', '1/2': '1/2', '1/4': '1/4', '0': 'Reserva' };
    const mapaPag = { pix: 'Pix', dinheiro: 'Dinheiro', debito: 'Cartão de débito', credito: 'Cartão de crédito' };
    for (const o of antigos) {
      if (!o?.id || OS.some(x => x.id === o.id)) continue;
      const itens = {};
      Object.entries(o.itens || {}).forEach(([k, v]) => { if (mapaItem[k] && mapaEst[v]) itens[mapaItem[k]] = { s: mapaEst[v], danos: [], obs: '' }; });
      Object.entries(o.pneus || {}).forEach(([k, v]) => { if (mapaPneu[k] && v) itens[mapaPneu[k]] = { s: v === 'bom' ? 'ok' : 'av', danos: [], obs: v === 'bom' ? '' : 'Estado: ' + v }; });
      if (o.luzPainel?.v) itens.painel = { s: o.luzPainel.v === 'sim' ? 'av' : 'ok', danos: [], obs: o.luzPainel.qual || '' };
      if (o.sensorChuva?.v) itens.sensor = { s: o.sensorChuva.v === 'sim' ? 'ok' : '', danos: [], obs: o.sensorChuva.obs || '' };
      const valor = Number(so(o.valor)) / 100 || 0;
      const r = normalizar({
        id: o.id, setor: 'vidros', num: parseInt(o.codigo) || 0, salvo: true, fim: o.status === 'finalizado',
        status: o.status === 'finalizado' ? 'entregue' : 'vistoria', criado: o.criadoEm || Date.now(),
        placa: normPlaca(o.veiculo?.placa), marca: o.veiculo?.montadora || '', modelo: o.veiculo?.modelo || '', ano: o.veiculo?.ano || '',
        cliente: o.cliente?.nome || '', tel: o.cliente?.tel || '', doc: o.cliente?.doc || '', cep: o.cliente?.cep || '', bairro: o.cliente?.bairro || '', endereco: o.cliente?.endereco || '',
        km: so(o.kmEntrada), kmSaida: so(o.kmSaida), comb: mapaComb[o.combustivel] || '',
        servicos: o.servicos || [], relato: o.servicosObs || '', obs: [o.obs, ...(o.extras || []).filter(e => e?.nome).map(e => `${e.nome}: ${{ ok: 'existente', x: 'inexistente', a: 'avariado' }[e.estado] || ''}`)].filter(Boolean).join('\n'),
        pertences: o.pertences || '', tecnico: o.tecnico || '', itens,
        cond: [o.avaria?.sujo && CONDICOES[0], o.avaria?.guincho && CONDICOES[1]].filter(Boolean),
        fotos: (o.fotos || []).map(src => ({ src, item: '', leg: '' })),
        ass: { cliente: o.assinaturaCliente || null, tecnico: o.assinaturaLoja || null },
        venda: { vendedor: o.vendedor || '', num: o.numVenda || '', peca: o.peca || '', garantia: o.garantia?.tem === 'sim' ? o.garantia.prazo || '' : o.garantia?.tem === 'nao' ? 'Sem garantia' : '' },
        orc: { linhas: valor ? [{ d: (o.servicos || []).join(', ') || 'Serviço', q: 1, v: valor }] : [], desc: '', pag: mapaPag[o.pagamento?.forma] || '', prazo: '', validade: '7' },
      });
      await gravar(r);
    }
    localStorage.setItem('fv_migrado_v1', '1');
  } catch (e) { console.warn('Migração da versão anterior não concluída', e); }
}

/* ---------- estado ---------- */
let cur = null, view = 'nova', step = 0, busca = '', filtro = 'todos', filtroSetor = 'todos', sheetId = null;
let modoCliente = null; // { r, ret } quando o cliente abre o link

function novaOS() {
  return {
    id: uid(), setor: '', num: 0, salvo: false, fim: false, status: 'vistoria',
    criado: Date.now(), atualizado: Date.now(),
    placa: '', placaFoto: null, marca: '', modelo: '', ano: '', cor: '', km: '', kmSaida: '', comb: '', cond: [],
    cliente: '', tel: '', doc: '', cep: '', bairro: '', endereco: '', atendimento: 'loja',
    servicos: [], relato: '', tecnico: '',
    itens: {}, fotos: [], pertences: '', obs: '',
    orc: { linhas: [], desc: '', pag: '', prazo: '', validade: '7' },
    venda: { vendedor: '', num: '', peca: '', garantia: '' },
    ass: { cliente: null, tecnico: null }, termoOk: false,
    modoAceite: 'whats', // 'whats' = cliente assina pelo link · 'loja' = assina no aparelho
    envio: null,    // { em, h } quando foi enviado ao cliente
    assinado: null, // { nome, doc, em, via, h, alterado }
  };
}
const contar = r => { const c = { ok: 0, av: 0, na: 0 }; itensDe(r).forEach(i => { const s = r.itens[i.id]?.s; if (s) c[s]++; }); return c; };
const totalOrc = r => Math.max(0, r.orc.linhas.reduce((a, l) => a + (+l.q || 0) * (+l.v || 0), 0) - (+r.orc.desc || 0));
const veiculo = r => [r.marca, r.modelo].filter(Boolean).join(' ') || 'Veículo';
const tecnicos = () => [...new Set(OS.map(o => o.tecnico).filter(Boolean))];
const vendedores = () => [...new Set(OS.map(o => o.venda?.vendedor).filter(Boolean))];
const waLoja = r => (r.setor === 'mecanica' && so(CFG.whatsapp_mecanica)) ? CFG.whatsapp_mecanica : CFG.whatsapp;

/* ---------- interface: avisos ---------- */
let tToast;
function toast(msg, tipo = '') {
  const t = $('#toast');
  t.textContent = msg; t.className = 'toast noprint show ' + tipo;
  clearTimeout(tToast); tToast = setTimeout(() => t.classList.remove('show'), 3000);
}
function perguntar(msg, ok = 'Confirmar', perigo = false) {
  return new Promise(res => {
    const m = document.createElement('div');
    m.className = 'modal noprint';
    m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true"><p>${esc(msg).replace(/\n/g, '<br>')}</p>
      <div class="dlg-b"><button class="btn out" data-r="0">Cancelar</button><button class="btn ${perigo ? 'perigo' : ''}" data-r="1">${esc(ok)}</button></div></div>`;
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if (!b && e.target !== m) return;
      m.remove(); res(b ? b.dataset.r === '1' : false);
    });
    document.body.appendChild(m);
    $('[data-r="1"]', m).focus();
  });
}

/* ---------- desenho do carro (vista de cima) ---------- */
function diagrama(r, interativo = true) {
  const S = SET(r);
  const z = (zona, tag, attrs, extra = '') => {
    const id = S.zona[zona]; if (!id) return '';
    const s = r.itens[id]?.s || '';
    const act = interativo ? `data-a="zona" data-id="${id}" tabindex="0" role="button" aria-label="${esc(ITEM[id].n)}"` : '';
    return `<${tag} class="zn ${extra} ${s}" ${attrs} ${act}><title>${esc(ITEM[id].n)}${s ? ' — ' + EST[s] : ''}</title></${tag}>`;
  };
  const topo = `<svg class="carro" viewBox="0 0 200 400" role="img" aria-label="Desenho do carro visto de cima"><text x="100" y="13" class="lbl">FRENTE</text>`;
  const fim = `<text x="100" y="394" class="lbl">TRASEIRA</text></svg>`;
  if (r.setor === 'mecanica') return `${topo}
    <rect class="lat" x="38" y="22" width="124" height="356" rx="52"/>
    ${z('frente', 'path', 'd="M38 108 L38 74 A52 52 0 0 1 90 22 L110 22 A52 52 0 0 1 162 74 L162 108 Z"', 'pnl')}
    ${z('tras', 'path', 'd="M38 300 L162 300 L162 326 A52 52 0 0 1 110 378 L90 378 A52 52 0 0 1 38 326 Z"', 'pnl')}
    ${z('ladoe', 'rect', 'x="38" y="110" width="22" height="188" rx="3"', 'pnl')}
    ${z('ladod', 'rect', 'x="140" y="110" width="22" height="188" rx="3"', 'pnl')}
    <path class="dec" d="M62 112 Q100 102 138 112 L132 148 L68 148 Z"/><path class="dec" d="M68 276 L132 276 L138 298 Q100 304 62 298 Z"/>
    ${z('tetom', 'rect', 'x="66" y="152" width="68" height="120" rx="10"', 'pnl')}
    ${z('pde', 'rect', 'x="22" y="62" width="15" height="48" rx="5"', 'pneu')}
    ${z('pdd', 'rect', 'x="163" y="62" width="15" height="48" rx="5"', 'pneu')}
    ${z('pte', 'rect', 'x="22" y="284" width="15" height="48" rx="5"', 'pneu')}
    ${z('ptd', 'rect', 'x="163" y="284" width="15" height="48" rx="5"', 'pneu')}
    ${fim}`;
  return `${topo}
    <rect class="roda" x="31" y="66" width="10" height="44" rx="4"/><rect class="roda" x="159" y="66" width="10" height="44" rx="4"/>
    <rect class="roda" x="31" y="286" width="10" height="44" rx="4"/><rect class="roda" x="159" y="286" width="10" height="44" rx="4"/>
    <rect class="lat" x="38" y="22" width="124" height="356" rx="52"/>
    <path class="linha" d="M60 62 Q100 52 140 62M58 100 Q100 90 142 100"/>
    <rect class="roof" x="64" y="150" width="72" height="124" rx="12"/>
    <path class="linha" d="M60 340 Q100 350 140 340"/>
    ${z('fare', 'rect', 'x="48" y="30" width="34" height="14" rx="7"', 'luz')}
    ${z('fard', 'rect', 'x="118" y="30" width="34" height="14" rx="7"', 'luz')}
    ${z('parabrisa', 'path', 'd="M58 110 Q100 98 142 110 L134 150 L66 150 Z"')}
    ${z('teto', 'rect', 'x="78" y="168" width="44" height="60" rx="7"')}
    ${z('vigia', 'path', 'd="M66 274 L134 274 L142 306 Q100 316 58 306 Z"')}
    ${z('vde', 'path', 'd="M47 120 L61 152 L61 208 L44 208 Z"')}
    ${z('vte', 'path', 'd="M44 213 L61 213 L61 270 L48 286 Z"')}
    ${z('vdd', 'path', 'd="M153 120 L139 152 L139 208 L156 208 Z"')}
    ${z('vtd', 'path', 'd="M156 213 L139 213 L139 270 L152 286 Z"')}
    ${z('rete', 'rect', 'x="20" y="142" width="20" height="13" rx="5"', 'esp')}
    ${z('retd', 'rect', 'x="160" y="142" width="20" height="13" rx="5"', 'esp')}
    ${z('lane', 'rect', 'x="48" y="358" width="34" height="12" rx="5"', 'luz tras')}
    ${z('land', 'rect', 'x="118" y="358" width="34" height="12" rx="5"', 'luz tras')}
    ${fim}`;
}
// mesmo desenho, com as cores embutidas (para virar imagem no PDF)
function diagramaImagem(r) {
  const css = `.lat{fill:#f1f5f9;stroke:#94a3b8;stroke-width:2}.roof{fill:#e2e8f0;stroke:#cbd5e1}.linha{fill:none;stroke:#cbd5e1;stroke-width:1.5}
    .roda{fill:#334155}.lbl{font:700 9px Arial,sans-serif;fill:#94a3b8;text-anchor:middle;letter-spacing:1.5px}
    .zn{fill:#cffafe;stroke:#0891b2;stroke-width:1.5}.zn.luz{fill:#fef3c7;stroke:#d97706}.zn.luz.tras{fill:#fecaca;stroke:#b91c1c}.zn.esp{fill:#cbd5e1;stroke:#475569}
    .zn.pnl{fill:#f1f5f9;stroke:#94a3b8}.zn.pneu{fill:#334155;stroke:#0f172a}.dec{fill:#dbeafe;stroke:#93c5fd}
    .zn.ok{fill:#86efac;stroke:#16a34a}.zn.av{fill:#f87171;stroke:#991b1b;stroke-width:2.5}.zn.na{fill:#e2e8f0;stroke:#94a3b8;stroke-dasharray:3 2}`;
  return diagrama(r, false)
    .replace('<svg class="carro"', `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="800" class="carro"`)
    .replace(/<title>.*?<\/title>/g, '')
    .replace(/(<text x="100" y="13" class="lbl">)/, `<style>${css}</style>$1`);
}
const selo = r => `<span class="selo ${r.setor || 'vidros'}">${r.setor === 'mecanica' ? ICO.chave : ICO.vidro}${SET(r).nome}</span>`;
const legenda = () => `<div class="leg"><span><i class="lg-v"></i>Não verificado</span><span><i class="lg-ok"></i>OK</span><span><i class="lg-av"></i>Avaria</span><span><i class="lg-na"></i>Não tem</span></div>`;

/* ---------- cabeçalho com a marca ---------- */
function logoHTML(cls = '') {
  return `<img class="logo ${cls}" src="${esc(logoSrc())}" alt="${esc(CFG.nome)}">`;
}
function desenharTopo() { $('#marcaTopo').innerHTML = logoHTML(); }

/* ---------- as 3 etapas ---------- */
function etapaAtual(r) {
  if (r.assinado) return 3;
  if (r.envio || r.status === 'enviado') return 2;
  return r.fim ? 2 : 1;
}
function trilha(r, paraCliente = false, etapa = 0) {
  const e = etapa || etapaAtual(r);
  const passos = paraCliente
    ? [['Vistoria feita pela loja', 'Avarias, fotos e orçamento'], ['Você confere e assina', 'Aceite o termo pelo celular'], ['Volta para a loja', 'A loja recebe sua confirmação']]
    : [['Vistoria', r.fim ? 'Concluída' : 'Em andamento'], ['Cliente confere e assina', r.assinado ? 'Assinado' : r.envio ? `Enviado ${dataHoraBR(r.envio.em)}` : 'Ainda não enviado'], ['Retorno à loja', r.assinado ? dataHoraBR(r.assinado.em) : 'Aguardando']];
  return `<ol class="trilha">${passos.map(([t, s], k) => {
    const n = k + 1, st = n < e || (n === 3 && r.assinado) ? 'feito' : n === e ? 'agora' : '';
    return `<li class="${st}"><i>${st === 'feito' ? ICO.ok : n}</i><span><b>${esc(t)}</b><small>${esc(s)}</small></span></li>`;
  }).join('')}</ol>`;
}

/* =========================================================
   TELAS
   ========================================================= */
function draw() {
  if (modoCliente) { document.body.dataset.modo = 'cliente'; document.body.dataset.setor = modoCliente.r.setor; app.innerHTML = vCliente(); iniciarPads(); return; }
  document.body.dataset.modo = '';
  const telas = { nova: vNova, insp: vInsp, rel: vRel, hist: vHist, cfg: vCfg };
  document.body.dataset.setor = (['nova', 'insp', 'rel'].includes(view) && cur?.setor) || '';
  app.innerHTML = telas[view]();
  $$('.menu button').forEach(b => b.classList.toggle('on', b.dataset.v === ({ insp: 'nova', rel: 'hist' }[view] || view)));
  if (view === 'insp' && stepsDe(cur)[step].tipo === 'ass') iniciarPads();
  if (sheetId) abrirSheet(sheetId);
}
function ir(v) { view = v; sheetId = null; fecharSheet(); draw(); scrollTo({ top: 0 }); }

/* ---------- 1) dados de entrada ---------- */
function vNova() {
  if (!cur) cur = novaOS();
  const r = cur, editando = r.salvo, S = SET(r);
  if (!r.setor) return `
  <section class="card escolha">
    <h1>Nova vistoria de entrada</h1>
    <p class="mut">Qual serviço o carro vai fazer? Cada serviço tem seu próprio checklist e sua própria numeração de OS.</p>
    <div class="setores">${Object.entries(SETORES).map(([k, v]) => `
      <button type="button" class="setor-card ${k}" data-a="setor" data-v="${k}">
        <span class="setor-ico">${k === 'mecanica' ? ICO.chave : ICO.vidro}</span>
        <span class="setor-txt"><b>${v.titulo}</b><small>${v.desc}</small><i>OS ${v.prefixo}-0001, ${v.prefixo}-0002…</i></span>
        ${ICO.seta}
      </button>`).join('')}</div>
    <div class="como">
      <h3>Como funciona</h3>
      <ol class="trilha mini-t">
        <li class="agora"><i>1</i><span><b>A loja faz a vistoria</b><small>Avarias com fotos, itens, pertences e orçamento</small></span></li>
        <li><i>2</i><span><b>Cliente confere pelo WhatsApp</b><small>Recebe o PDF e um link para aceitar o termo e assinar</small></span></li>
        <li><i>3</i><span><b>Volta assinado para a loja</b><small>A confirmação chega no WhatsApp da loja</small></span></li>
      </ol>
    </div>
  </section>`;
  const modelos = MARCAS[r.marca] || [];
  return `
  <section class="card faixa-setor">
    <div>${selo(r)}<h1>${editando ? `Editar OS ${numOS(r)}` : `Nova vistoria · ${S.titulo}`}</h1><span class="mut">${editando ? dataHoraBR(r.criado) : dataHoraBR(Date.now())}</span></div>
    ${editando ? '' : '<button type="button" class="link" data-a="trocarSetor">Trocar serviço</button>'}
  </section>
  <section class="card">
    <h2>Veículo</h2>

    <label for="placa">Placa</label>
    <div class="ir">
      <input id="placa" data-f="placa" class="placa-in" maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="ABC1D23" value="${esc(r.placa)}">
      <label class="cam" title="Foto da placa">${ICO.cam}<input type="file" accept="image/*" capture="environment" class="fi" data-a="placafoto"></label>
    </div>
    <div id="placaMsg" class="mut">${r.placaFoto ? '✅ Foto da placa salva' : 'Aceita placa antiga (ABC1234) e Mercosul (ABC1D23). Sem a placa? Tire uma foto.'}</div>
    <div id="sugestao"></div>

    <div class="grid2">
      <div><label for="marca">Montadora</label>
        <select id="marca" data-f="marca"><option value="">Escolha</option>${Object.keys(MARCAS).map(m => `<option ${r.marca === m ? 'selected' : ''}>${m}</option>`).join('')}<option ${r.marca && !MARCAS[r.marca] ? 'selected' : ''} value="${r.marca && !MARCAS[r.marca] ? esc(r.marca) : 'Outra'}">Outra</option></select></div>
      <div><label for="modelo">Modelo</label>
        <input id="modelo" data-f="modelo" list="listaModelos" autocomplete="off" placeholder="${r.marca ? 'Digite ou escolha' : 'Ex.: Onix'}" value="${esc(r.modelo)}">
        <datalist id="listaModelos">${modelos.map(m => `<option value="${esc(m)}">`).join('')}</datalist></div>
    </div>
    <div class="grid3">
      <div><label for="ano">Ano</label><input id="ano" data-f="ano" inputmode="numeric" maxlength="9" placeholder="2020" value="${esc(r.ano)}"></div>
      <div><label for="cor">Cor</label><input id="cor" data-f="cor" list="listaCores" placeholder="Prata" value="${esc(r.cor)}"><datalist id="listaCores">${CORES.map(c => `<option value="${c}">`).join('')}</datalist></div>
      <div><label for="km">Km na entrada</label><input id="km" data-f="km" inputmode="numeric" placeholder="85000" value="${esc(r.km)}"></div>
    </div>
    ${S.combustivel ? `<label>Combustível (toque no nível)</label>
    <div class="fuel">${FUEL.map((f, k) => `<button type="button" data-a="fuel" data-v="${f}" class="${r.comb === f ? 'on' : ''}"><i>${[0, 1, 2, 3].map(n => `<span class="${n < k || (k === 0 && n === 0) ? (k === 0 ? 'res' : 'ch') : ''}"></span>`).join('')}</i>${f}</button>`).join('')}</div>` : ''}
    <label>Condições na entrada</label>
    <div class="chips sm">${CONDICOES.map(c => `<button type="button" class="chip ${r.cond.includes(c) ? 'on' : ''}" data-a="cond" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  </section>

  <section class="card">
    <h2>Cliente</h2>
    <label for="cliente">Nome</label><input id="cliente" data-f="cliente" autocomplete="name" placeholder="Nome do cliente" value="${esc(r.cliente)}">
    <div class="grid2">
      <div><label for="tel">WhatsApp</label><input id="tel" data-f="tel" inputmode="tel" placeholder="(14) 99999-9999" value="${esc(r.tel)}"></div>
      <div><label for="doc">CPF / CNPJ</label><input id="doc" data-f="doc" inputmode="numeric" placeholder="000.000.000-00" value="${esc(r.doc)}"></div>
    </div>
    <div class="grid2">
      <div><label for="cep">CEP</label><input id="cep" data-f="cep" inputmode="numeric" placeholder="18600-000" value="${esc(r.cep)}"></div>
      <div><label for="bairro">Bairro</label><input id="bairro" data-f="bairro" value="${esc(r.bairro)}"></div>
    </div>
    <label for="endereco">Endereço</label><input id="endereco" data-f="endereco" placeholder="Rua, número" value="${esc(r.endereco)}">
    <label>Onde será o atendimento?</label>
    <div class="seg2">
      <button type="button" data-a="atend" data-v="loja" class="${r.atendimento === 'loja' ? 'on' : ''}">${ICO.loja}Na loja</button>
      <button type="button" data-a="atend" data-v="domicilio" class="${r.atendimento === 'domicilio' ? 'on' : ''}">${ICO.casa}A domicílio</button>
    </div>
  </section>

  <section class="card">
    <h2>Serviço solicitado · ${S.nome}</h2>
    <div class="chips">${S.servicos.map(s => `<button type="button" class="chip ${r.servicos.includes(s) ? 'on' : ''}" data-a="serv" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <label for="relato">O que o cliente relatou</label>
    <textarea id="relato" data-f="relato" rows="2" placeholder="${esc(S.relato)}">${esc(r.relato)}</textarea>
    <label for="tecnico">Técnico responsável</label>
    <input id="tecnico" data-f="tecnico" list="listaTec" autocomplete="off" placeholder="Nome do técnico" value="${esc(r.tecnico)}">
    <datalist id="listaTec">${tecnicos().map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div id="erro" class="erro" role="alert"></div>
    <button class="btn grande" data-a="iniciar">${editando ? 'Salvar e voltar ao checklist' : 'Iniciar checklist'} ${ICO.seta}</button>
    ${editando ? `<button class="btn out" data-a="abrirRel">Ver relatório</button>` : ''}
  </section>`;
}

/* ---------- 2) checklist em etapas ---------- */
function etapaCompleta(s) {
  if (s.tipo === 'grupo') return s.itens.every(i => cur.itens[i.id]?.s);
  if (s.tipo === 'fotos') return cur.fotos.length > 0 || !!cur.pertences;
  if (s.tipo === 'orc') return cur.orc.linhas.length > 0;
  return cur.modoAceite === 'loja' ? !!cur.ass.cliente : cur.fim;
}
function resumoTopo(r) {
  return `<section class="card resumo">
    <div>${selo(r)}<b>${esc(veiculo(r))}${r.ano ? ' ' + esc(r.ano) : ''}</b>
    <div class="mut">OS ${numOS(r)} · ${esc(r.cliente || 'Sem cliente')}${r.servicos.length ? ' · ' + esc(r.servicos.join(', ')) : ''}</div></div>
    <div class="resumo-d"><span class="placa">${esc(r.placa || '—')}</span><button type="button" class="link" data-a="editarDados">Editar dados</button></div>
  </section>`;
}
function vInsp() {
  const r = cur, STEPS = stepsDe(r), ITENS = itensDe(r), st = STEPS[step], ultimo = step === STEPS.length - 1;
  const c = contar(r), feitos = c.ok + c.av + c.na, pct = Math.round(100 * feitos / ITENS.length);
  const pend = st.tipo === 'grupo' ? st.itens.filter(i => !r.itens[i.id]?.s).length : 0;
  const corpo = st.tipo === 'grupo' ? vGrupo(st, pend) : st.tipo === 'fotos' ? vFotos() : st.tipo === 'orc' ? vOrc() : vAss();
  const txtFim = r.modoAceite === 'loja' ? ['FINALIZAR', 'Gerar relatório'] : ['FINALIZAR E ENVIAR', 'Mandar ao cliente pelo WhatsApp'];
  return `${resumoTopo(r)}
  <section class="card">
    <div class="stephead"><span class="stepno">Etapa 1 · Vistoria — passo ${step + 1} de ${STEPS.length}</span><h2>${esc(st.nome)}</h2></div>
    <div class="segs">${STEPS.map((s, k) => `<button type="button" class="${k === step ? 'c' : ''} ${etapaCompleta(s) ? 'd' : ''}" data-a="irEtapa" data-n="${k}" title="${esc(s.nome)}" aria-label="Ir para ${esc(s.nome)}"></button>`).join('')}</div>
    <div class="mut">${feitos} de ${ITENS.length} itens verificados · ${pct}% ${c.av ? ` · <b class="txt-av">${c.av} avaria${c.av > 1 ? 's' : ''}</b>` : ''}</div>
  </section>
  ${corpo}
  <div class="navbar noprint">
    <button type="button" class="nb-back" data-a="ant" ${step === 0 ? 'disabled' : ''}>${ICO.voltar}<span>Voltar</span></button>
    <button type="button" class="nb-next ${pend ? '' : 'pronto'}" data-a="${ultimo ? 'finalizar' : 'prox'}">
      <span><b>${ultimo ? txtFim[0] : 'PRÓXIMO'}</b><small>${pend ? `Faltam ${pend} ${pend > 1 ? 'itens' : 'item'}` : ultimo ? txtFim[1] : 'Etapa completa'}</small></span>${ICO.seta}
    </button>
  </div>`;
}
function vGrupo(g, pend) {
  return `${g.diagrama ? `<section class="card diag">
      <div class="diag-txt"><h3>Toque na peça do desenho</h3><p class="mut">Ou use a lista abaixo. Em "Avaria" você escolhe o tipo de dano e tira a foto.</p>${legenda()}</div>
      ${diagrama(cur)}
    </section>` : ''}
  <section class="card">
    ${pend ? `<button type="button" class="tudo-ok" data-a="tudoOk" data-g="${g.id}">${ICO.ok}<span>Marcar o que falta como OK</span></button>` : ''}
    ${g.itens.map(vItem).join('')}
  </section>`;
}
function vItem(it) {
  const x = cur.itens[it.id] || {};
  const fotos = cur.fotos.map((f, k) => ({ ...f, k })).filter(f => f.item === it.id);
  return `<div class="item ${x.s || ''}" id="it-${it.id}">
    <div class="it">
      <div class="itn">${esc(it.n)}${it.dica ? `<small>${esc(it.dica)}</small>` : ''}</div>
      <div class="st">${Object.entries(EST).map(([k, v]) => `<button type="button" class="sb ${k} ${x.s === k ? 'on' : ''}" data-a="st" data-id="${it.id}" data-k="${k}" aria-pressed="${x.s === k}">${ICO[k]}<span>${v}</span></button>`).join('')}</div>
    </div>
    ${x.s === 'av' ? `<div class="det">
      <div class="chips sm">${it.danos.map(d => `<button type="button" class="chip ${x.danos?.includes(d) ? 'on' : ''}" data-a="dano" data-id="${it.id}" data-d="${esc(d)}">${esc(d)}</button>`).join('')}</div>
      <div class="ir">
        <input data-io="${it.id}" placeholder="${cur.setor === 'mecanica' ? 'Detalhe (ex.: risco na porta do motorista)' : 'Detalhe (ex.: trinca de 10 cm no lado do motorista)'}" value="${esc(x.obs)}">
        <label class="cam cam-av" title="Fotografar esta avaria">${ICO.cam}<span>Foto</span><input type="file" accept="image/*" capture="environment" class="fi" data-a="fotoItem" data-id="${it.id}"></label>
      </div>
      ${fotos.length ? `<div class="mini">${fotos.map(f => `<img src="${f.src}" alt="Foto da avaria" data-a="verFoto" data-n="${f.k}">`).join('')}</div>` : `<p class="mut dica-foto">${ICO.cam} Tire uma foto da avaria: ela vai no PDF que o cliente recebe.</p>`}
    </div>` : ''}
  </div>`;
}
function vFotos() {
  const r = cur;
  return `<section class="card">
    <h3>Fotos do veículo</h3>
    <p class="mut">Fotografe as avarias e o estado geral (frente, traseira e laterais). As fotos tiradas nas avarias também aparecem aqui e vão no PDF do cliente.</p>
    <div class="fotos">
      ${r.fotos.map((f, k) => `<figure>
        <img src="${f.src}" alt="Foto ${k + 1}" data-a="verFoto" data-n="${k}">
        <input data-fl="${k}" placeholder="Legenda" value="${esc(f.leg || (f.item ? ITEM[f.item]?.n : ''))}">
        <button type="button" class="rm" data-a="rmFoto" data-n="${k}" aria-label="Excluir foto">${ICO.x}</button>
      </figure>`).join('')}
      <label class="add-foto">${ICO.cam}<span>Tirar foto</span><input type="file" accept="image/*" capture="environment" multiple class="fi" data-a="foto"></label>
      <label class="add-foto sec">${ICO.subir}<span>Da galeria</span><input type="file" accept="image/*" multiple class="fi" data-a="foto"></label>
    </div>
  </section>
  <section class="card">
    <label for="pert">Pertences deixados no veículo</label>
    <textarea id="pert" data-f="pertences" rows="2" placeholder="Ex.: óculos no porta-luvas, cadeirinha no banco traseiro">${esc(r.pertences)}</textarea>
    <p class="mut">O cliente vai ver e confirmar esta lista ao assinar.</p>
    <label for="obs">Observações gerais</label>
    <textarea id="obs" data-f="obs" rows="3" placeholder="Qualquer detalhe importante sobre o veículo ou o serviço">${esc(r.obs)}</textarea>
  </section>`;
}
function linhaHTML(l, i) {
  return `<div class="linha-orc">
    <input class="ld" data-ol="${i}" data-k="d" placeholder="Peça ou serviço" value="${esc(l.d)}">
    <input class="lq" data-ol="${i}" data-k="q" type="number" inputmode="numeric" min="1" step="1" value="${esc(l.q)}" aria-label="Quantidade">
    <input class="lv" data-ol="${i}" data-k="v" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0,00" value="${esc(l.v)}" aria-label="Valor unitário">
    <span class="ls" id="sub-${i}">${brl((+l.q || 0) * (+l.v || 0))}</span>
    <button type="button" class="rm-l" data-a="rmLinha" data-n="${i}" aria-label="Remover">${ICO.x}</button>
  </div>`;
}
function vOrc() {
  const o = cur.orc, v = cur.venda, sug = [...new Set([...cur.servicos, ...SET(cur).servicos])].slice(0, 12);
  return `<section class="card">
    <h3>Orçamento</h3>
    <p class="mut">O cliente vê estes valores no PDF e na tela de assinatura.</p>
    <div class="chips sm">${sug.map(s => `<button type="button" class="chip" data-a="addLinha" data-d="${esc(s)}">＋ ${esc(s)}</button>`).join('')}</div>
    <div class="cab-orc"><span>Descrição</span><span>Qtd</span><span>Valor un.</span><span>Total</span><span></span></div>
    <div id="linhas">${o.linhas.map(linhaHTML).join('') || '<div class="vazio">Nenhum item ainda. Toque num serviço acima ou em "Adicionar item".</div>'}</div>
    <button type="button" class="btn out" data-a="addLinha">${ICO.mais} Adicionar item</button>
    <div class="grid2">
      <div><label for="desc">Desconto (R$)</label><input id="desc" type="number" inputmode="decimal" min="0" step="0.01" data-f="orc.desc" placeholder="0,00" value="${esc(o.desc)}"></div>
      <div><label for="pag">Pagamento</label><select id="pag" data-f="orc.pag">${PAGAMENTOS.map(p => `<option value="${p}" ${o.pag === p ? 'selected' : ''}>${p || 'Escolha'}</option>`).join('')}</select></div>
      <div><label for="prazo">Previsão de entrega</label><input id="prazo" type="datetime-local" data-f="orc.prazo" value="${esc(o.prazo)}"></div>
      <div><label for="val">Validade do orçamento</label><select id="val" data-f="orc.validade">${['3', '7', '15', '30'].map(d => `<option value="${d}" ${o.validade === d ? 'selected' : ''}>${d} dias</option>`).join('')}</select></div>
    </div>
    <div class="total"><span>Total</span><b id="total">${brl(totalOrc(cur))}</b></div>
  </section>
  <section class="card">
    <h3>Venda e garantia</h3>
    <div class="grid2">
      <div><label for="vend">Vendedor(a)</label><input id="vend" data-f="venda.vendedor" list="listaVend" autocomplete="off" value="${esc(v.vendedor)}"><datalist id="listaVend">${vendedores().map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
      <div><label for="nvenda">Nº da venda</label><input id="nvenda" data-f="venda.num" inputmode="numeric" value="${esc(v.num)}"></div>
      <div><label for="peca">Peça instalada</label><input id="peca" data-f="venda.peca" placeholder="Ex.: PLK" value="${esc(v.peca)}"></div>
      <div><label for="gar">Garantia do serviço</label><select id="gar" data-f="venda.garantia">${GARANTIAS.map(g => `<option value="${g}" ${v.garantia === g ? 'selected' : ''}>${g || 'Escolha'}</option>`).join('')}</select></div>
    </div>
  </section>`;
}
function vAss() {
  const r = cur, loja = r.modoAceite === 'loja';
  return `<section class="card">
    <h3>Termo de entrada do veículo</h3>
    <div class="termo">${esc(termoDe(r)).replace(/\n/g, '<br>')}</div>
  </section>
  <section class="card">
    <h3>Como o cliente vai aceitar e assinar?</h3>
    <div class="seg2">
      <button type="button" data-a="modoAceite" data-v="whats" class="${loja ? '' : 'on'}">${ICO.wa}Pelo WhatsApp</button>
      <button type="button" data-a="modoAceite" data-v="loja" class="${loja ? 'on' : ''}">${ICO.caneta}Aqui na loja</button>
    </div>
    ${loja ? `
      <label class="check"><input type="checkbox" data-f="termoOk" ${r.termoOk ? 'checked' : ''}><span>O cliente leu e concorda com as condições acima</span></label>
      ${padHTML('cliente', 'Assinatura do cliente', r.cliente, r.ass.cliente)}`
    : `<ol class="trilha mini-t">
        <li class="feito"><i>${ICO.ok}</i><span><b>Vistoria pronta</b><small>Toque em "Finalizar e enviar" lá embaixo</small></span></li>
        <li class="agora"><i>2</i><span><b>${esc(r.cliente || 'O cliente')} recebe no WhatsApp ${r.tel ? esc(r.tel) : ''}</b><small>PDF com fotos, avarias, pertences e orçamento + link para assinar</small></span></li>
        <li><i>3</i><span><b>A confirmação volta para a loja</b><small>No WhatsApp ${esc(waLoja(r) || '(cadastre em Ajustes)')}</small></span></li>
      </ol>
      ${!so(r.tel) ? `<p class="erro">Falta o WhatsApp do cliente. <button type="button" class="link" data-a="editarDados">Cadastrar</button></p>` : ''}`}
  </section>
  <section class="card">
    <h3>Assinatura da loja</h3>
    <p class="mut">Opcional. Assine com o dedo dentro do quadro.</p>
    ${padHTML('tecnico', 'Técnico responsável', r.tecnico, r.ass.tecnico)}
  </section>`;
}
function padHTML(k, titulo, nome, tem) {
  return `<div class="pad ${tem ? 'ok' : ''}">
    <div class="pad-top"><b>${esc(titulo)}</b><button type="button" class="link" data-a="limparAss" data-k="${k}">Limpar</button></div>
    <canvas data-pad="${k}" aria-label="Quadro de assinatura: ${esc(titulo)}"></canvas>
    <div class="pad-nome">${esc(nome || '')}</div>
  </div>`;
}

/* ---------- documento (relatório, tela do cliente) ---------- */
function docHTML(r, o = {}) {
  const ITENS = itensDe(r), c = contar(r), nv = ITENS.length - c.ok - c.av - c.na, E = empDe(r);
  const lista = k => ITENS.filter(i => r.itens[i.id]?.s === k);
  const info = [['Veículo', veiculo(r)], ['Ano', r.ano], ['Cor', r.cor], ['Km na entrada', r.km ? `${r.km} km` : ''], ['Km na saída', r.kmSaida ? `${r.kmSaida} km` : ''], ['Combustível', r.comb],
    ['Cliente', r.cliente], ['WhatsApp', o.cliente ? '' : r.tel], ['CPF / CNPJ', o.cliente ? '' : r.doc],
    ['Atendimento', r.atendimento === 'domicilio' ? `A domicílio${r.endereco ? ' — ' + r.endereco : ''}` : 'Na loja'], ['Técnico', r.tecnico]].filter(a => a[1]);
  const ord = r.orc, tot = totalOrc(r), fotosAv = f => f.item ? ITEM[f.item]?.n : '';
  return `<article class="doc">
    <header class="doc-top">
      <div class="doc-marca">${logoHTML('doc-logo')}<div><b>${esc(E.nome)}</b><small>${esc(E.endereco)}</small><small>${esc([E.telefone, E.whatsapp && 'WhatsApp ' + E.whatsapp, E.instagram].filter(Boolean).join(' · '))}</small>${E.cnpj ? `<small>CNPJ ${esc(E.cnpj)}</small>` : ''}</div></div>
      <div class="doc-os">${selo(r)}<span>Checklist de entrada · ${SET(r).titulo}</span><b>OS ${numOS(r)}</b><small>${dataHoraBR(r.criado)}</small></div>
    </header>

    <div class="doc-veic"><div class="kv">${info.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div><span class="placa grande">${esc(r.placa || '—')}</span></div>
    ${r.cond?.length ? `<p class="aviso-cond">⚠ ${r.cond.map(esc).join(' · ')}</p>` : ''}

    ${r.servicos.length || r.relato ? `<h3>Serviço solicitado</h3>
      ${r.servicos.length ? `<div class="tags">${r.servicos.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''}
      ${r.relato ? `<p class="relato">“${esc(r.relato)}”</p>` : ''}` : ''}

    <div class="doc-checa">
      <div class="doc-diag">${diagrama(r, false)}${legenda()}</div>
      <div class="doc-res">
        <div class="sum"><div class="s-ok"><b>${c.ok}</b>OK</div><div class="s-av"><b>${c.av}</b>Avarias</div><div class="s-na"><b>${c.na}</b>Não tem</div></div>
        ${nv && !o.cliente ? `<p class="mut aviso">${nv} ${nv > 1 ? 'itens não foram verificados' : 'item não foi verificado'}.</p>` : ''}
        ${c.av ? `<h3 class="txt-av">Avarias encontradas na entrada</h3><ul class="lst-av">${lista('av').map(i => {
          const x = r.itens[i.id], fts = (r.fotos || []).map((f, k) => ({ ...f, k })).filter(f => f.item === i.id);
          return `<li><b>${esc(i.n)}</b>${x.danos?.length ? `<span class="tags sm">${x.danos.map(d => `<span>${esc(d)}</span>`).join('')}</span>` : ''}${x.obs ? `<small>${esc(x.obs)}</small>` : ''}
            ${fts.length ? `<span class="mini">${fts.map(f => `<img src="${f.src}" alt="Foto: ${esc(i.n)}" data-a="verFotoDoc" data-n="${f.k}">`).join('')}</span>` : ''}</li>`;
        }).join('')}</ul>`
          : c.ok ? '<p class="ok-msg">Nenhuma avaria registrada na entrada.</p>' : ''}
        ${c.na ? `<h3>Itens que o veículo não tem</h3><p class="mut">${lista('na').map(i => esc(i.n)).join(' · ')}</p>` : ''}
      </div>
    </div>

    ${c.ok ? `<h3>Verificados sem avaria</h3><p class="mut lst-ok">${lista('ok').map(i => esc(i.n)).join(' · ')}</p>` : ''}
    ${r.placaFoto || r.fotos?.length ? `<h3>Fotos</h3><div class="doc-fotos">${r.placaFoto ? `<figure><img src="${r.placaFoto}" alt=""><figcaption>Placa</figcaption></figure>` : ''}${r.fotos.map((f, k) => `<figure><img src="${f.src}" alt="" data-a="verFotoDoc" data-n="${k}"><figcaption>${esc(f.leg || fotosAv(f) || '')}</figcaption></figure>`).join('')}</div>`
      : o.cliente && r._nfotos ? `<h3>Fotos</h3><p class="mut">📎 ${r._nfotos} foto${r._nfotos > 1 ? 's' : ''} do veículo ${r._nfotos > 1 ? 'estão' : 'está'} no PDF que a loja enviou na conversa do WhatsApp.</p>` : ''}
    <h3>Pertences no veículo</h3><p class="${r.pertences ? 'pert' : 'mut'}">${r.pertences ? esc(r.pertences) : 'Nenhum pertence registrado.'}</p>
    ${r.obs ? `<h3>Observações</h3><p>${esc(r.obs).replace(/\n/g, '<br>')}</p>` : ''}

    ${ord.linhas.length ? `<h3>Orçamento</h3>
      <table class="tab"><thead><tr><th>Descrição</th><th>Qtd</th><th>Valor un.</th><th>Total</th></tr></thead>
      <tbody>${ord.linhas.map(l => `<tr><td>${esc(l.d || '—')}</td><td>${esc(l.q)}</td><td>${brl(l.v)}</td><td>${brl((+l.q || 0) * (+l.v || 0))}</td></tr>`).join('')}</tbody>
      <tfoot>${+ord.desc ? `<tr><td colspan="3">Desconto</td><td>− ${brl(ord.desc)}</td></tr>` : ''}<tr class="t"><td colspan="3">Total</td><td>${brl(tot)}</td></tr></tfoot></table>
      <p class="mut">${[ord.pag && 'Pagamento: ' + ord.pag, ord.prazo && 'Previsão de entrega: ' + dataHoraBR(ord.prazo), ord.validade && `Orçamento válido por ${ord.validade} dias`].filter(Boolean).join(' · ')}</p>` : ''}
    ${r.venda && (r.venda.garantia || r.venda.peca || r.venda.vendedor || r.venda.num) ? `<p class="mut">${[r.venda.garantia && 'Garantia: ' + r.venda.garantia, r.venda.peca && 'Peça instalada: ' + esc(r.venda.peca), r.venda.vendedor && 'Vendedor(a): ' + esc(r.venda.vendedor), r.venda.num && 'Nº da venda: ' + esc(r.venda.num)].filter(Boolean).join(' · ')}</p>` : ''}

    ${o.semTermo ? '' : `<h3>Termo de entrada</h3>
    <p class="termo pq">${esc(termoDe(r)).replace(/\n/g, '<br>')}</p>
    ${r.assinado ? `<p class="aceite-ok">${ICO.escudo}<span>Aceito por <b>${esc(r.assinado.nome)}</b>${r.assinado.doc ? ` (${esc(r.assinado.doc)})` : ''} em ${dataHoraBR(r.assinado.em)} · ${r.assinado.via === 'presencial' ? 'assinado na loja' : 'assinado pelo celular (link enviado por WhatsApp)'}</span></p>`
      : r.termoOk ? '<p class="mut">✔ Cliente declarou que leu e concorda com as condições.</p>' : ''}
    <div class="doc-ass">
      ${[['cliente', 'Cliente', r.assinado?.nome || r.cliente], ['tecnico', 'Técnico responsável', r.tecnico]].map(([k, t, n]) => `<div>${r.ass?.[k] ? `<img src="${r.ass[k]}" alt="Assinatura ${t}">` : '<div class="sem-ass"></div>'}<span>${t}${n ? ': ' + esc(n) : ''}</span></div>`).join('')}
    </div>`}
    <footer class="doc-rod">${esc(E.nome)} · ${esc(E.telefone)} · Documento gerado em ${dataHoraBR(Date.now())}</footer>
  </article>`;
}

/* ---------- 3) relatório ---------- */
function vRel() {
  const r = cur, st = STATUS[r.status] || STATUS.vistoria;
  const mudou = r.envio && !r.assinado && hashOS(r) !== r.envio.h;
  const alterado = r.assinado?.alterado;
  return `
  <div class="acoes noprint">
    ${trilha(r)}
    ${alterado ? `<p class="alerta">⚠ O checklist foi alterado depois de enviado. O cliente assinou a versão anterior: confira com ele ou envie de novo.</p>` : ''}
    ${mudou ? `<p class="alerta">⚠ Você alterou o checklist depois de enviar. Envie de novo para o cliente assinar a versão atual.</p>` : ''}
    ${r.assinado ? '' : `<button class="btn wa grande" data-a="envio">${ICO.wa}${r.envio ? 'Enviar de novo ao cliente' : 'Enviar ao cliente para assinar'}</button>`}
    ${r.envio && !r.assinado ? `<details class="colar"><summary>Recebeu a confirmação do cliente e o link não abriu aqui?</summary>
      <p class="mut">Copie o link da mensagem do cliente e cole abaixo.</p>
      <div class="ir"><input id="colarLink" placeholder="Cole o link de confirmação"><button class="btn pq" data-a="colarLink">Registrar</button></div></details>` : ''}
    <div class="status-box"><label for="status">Situação da OS</label>
      <select id="status" data-a="status" style="--c:${st.c}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${r.status === k ? 'selected' : ''}>${v.n}</option>`).join('')}</select></div>
    <div class="acoes-g">
      <button class="btn" data-a="pdf">${ICO.pdf}Baixar PDF</button>
      <button class="btn out" data-a="compartilhar">${ICO.share}Compartilhar PDF</button>
      <button class="btn out" data-a="waLoja">${ICO.wa}Resumo para a loja</button>
      <button class="btn out" data-a="editar">${ICO.edit}Editar</button>
    </div>
  </div>
  ${docHTML(r)}
  <div class="noprint perigo-zona"><button class="btn out perigo-txt" data-a="excluir">${ICO.lixo}Excluir esta OS</button></div>`;
}

/* ---------- 4) histórico ---------- */
function vHist() {
  const q = busca.trim().toLowerCase(), qp = normPlaca(busca);
  const doSetor = o => filtroSetor === 'todos' || (o.setor || 'vidros') === filtroSetor;
  const lst = OS.filter(o => doSetor(o) && (filtro === 'todos' || o.status === filtro) &&
    (!q || (qp && normPlaca(o.placa).includes(qp)) || [o.cliente, o.modelo, o.marca, o.tecnico, numOS(o), o.tel, o.venda?.num].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => b.criado - a.criado);
  const qtd = k => OS.filter(o => doSetor(o) && o.status === k).length;
  const qs = k => OS.filter(o => (o.setor || 'vidros') === k).length;
  const hoje = new Date().toDateString(), mes = new Date().toISOString().slice(0, 7);
  const doMes = OS.filter(o => new Date(o.criado).toISOString().slice(0, 7) === mes);
  return `<section class="card">
    <h1>Histórico</h1>
    <div class="painel-n">
      <div><b>${OS.filter(o => new Date(o.criado).toDateString() === hoje).length}</b><small>Hoje</small></div>
      <div><b>${OS.filter(o => o.status === 'enviado').length}</b><small>Aguardando cliente</small></div>
      <div><b>${doMes.length}</b><small>No mês</small></div>
      <div><b>${brl(doMes.filter(o => o.status !== 'cancelada').reduce((a, o) => a + totalOrc(o), 0)).replace(',00', '')}</b><small>Orçado no mês</small></div>
    </div>
    <div class="busca">${ICO.lupa}<input id="busca" type="search" placeholder="Placa, cliente, modelo, nº da OS…" value="${esc(busca)}"></div>
    <div class="seg3">
      <button type="button" class="${filtroSetor === 'todos' ? 'on' : ''}" data-a="filtroSetor" data-v="todos">Todos (${OS.length})</button>
      ${Object.entries(SETORES).map(([k, v]) => `<button type="button" class="${k} ${filtroSetor === k ? 'on' : ''}" data-a="filtroSetor" data-v="${k}">${k === 'mecanica' ? ICO.chave : ICO.vidro}${v.nome} (${qs(k)})</button>`).join('')}
    </div>
    <div class="chips sm filtros">
      <button class="chip ${filtro === 'todos' ? 'on' : ''}" data-a="filtro" data-v="todos">Todas as situações</button>
      ${Object.entries(STATUS).filter(([k]) => qtd(k)).map(([k, v]) => `<button class="chip ${filtro === k ? 'on' : ''}" data-a="filtro" data-v="${k}" style="--c:${v.c}">${v.n} (${qtd(k)})</button>`).join('')}
    </div>
  </section>
  <div id="listaOS">${lst.map(o => { const c = contar(o), st = STATUS[o.status] || STATUS.vistoria; return `
    <button class="card os ${o.setor || 'vidros'}" data-a="abrir" data-id="${o.id}">
      <div class="os-l">${selo(o)}<b>${esc(veiculo(o))}</b>
        <span class="mut">OS ${numOS(o)} · ${dataBR(o.criado)}${o.cliente ? ' · ' + esc(o.cliente) : ''}</span>
        <span class="badges"><i class="bd" style="--c:${st.c}">${st.n}</i>${o.assinado ? `<i class="bd" style="--c:#0d9488">✍ Assinado</i>` : ''}${c.av ? `<i class="bd av">${c.av} avaria${c.av > 1 ? 's' : ''}</i>` : ''}${o.orc.linhas.length ? `<i class="bd neutro">${brl(totalOrc(o))}</i>` : ''}</span>
      </div>
      <span class="placa">${esc(o.placa || '—')}</span>
    </button>`; }).join('') || `<div class="vazio grande">${ICO.carro}<p>${OS.length ? 'Nenhuma OS encontrada.' : 'Nenhuma vistoria ainda. Toque em "Nova" para começar.'}</p></div>`}</div>`;
}

/* ---------- 5) ajustes ---------- */
function vCfg() {
  const campos = [['nome', 'Nome da empresa'], ['razao', 'Razão social'], ['telefone', 'Telefone fixo'], ['whatsapp', 'WhatsApp da loja (recebe as confirmações dos clientes)'], ['whatsapp_mecanica', 'WhatsApp da Mecânica (se for outro número)'], ['endereco', 'Endereço'], ['cnpj', 'CNPJ'], ['instagram', 'Instagram']];
  return `<section class="card">
    <h1>Ajustes</h1>
    <h2>Dados da empresa</h2>
    <p class="mut">Aparecem no topo do PDF, na tela do cliente e nas mensagens de WhatsApp.</p>
    <label>Logo</label>
    <div class="logo-cfg">${logoHTML('doc-logo')}<label class="btn out pq">${ICO.subir}Trocar logo<input type="file" accept="image/*" class="fi" data-a="logo"></label>${CFG.logo ? '<button class="btn out pq" data-a="semLogo">Usar logo da FV</button>' : ''}</div>
    ${campos.map(([k, t]) => `<label for="cfg-${k}">${t}</label><input id="cfg-${k}" data-cfg="${k}" value="${esc(CFG[k])}">`).join('')}
    <label for="cfg-app_url">Endereço do app (vai no link que o cliente recebe)</label>
    <input id="cfg-app_url" data-cfg="app_url" placeholder="${esc(urlApp())}" value="${esc(CFG.app_url)}">
    <p class="mut">Deixe em branco para usar ${esc(urlApp())}</p>
    ${Object.entries(SETORES).map(([k, v]) => `
    <label for="cfg-termo-${k}">Termo de entrada · ${v.titulo}</label>
    <textarea id="cfg-termo-${k}" data-cfg="termo_${k}" rows="7">${esc(termoDe({ setor: k }))}</textarea>
    <button class="link" data-a="termoPadrao" data-s="${k}">Voltar ao texto padrão</button>`).join('')}
  </section>
  <section class="card">
    <h2>Numeração das OS</h2>
    <p class="mut">Para continuar a numeração do papel, informe o próximo número.</p>
    <div class="grid2">${Object.entries(SETORES).map(([k, v]) => `<div><label for="seq-${k}">Próxima OS de ${v.nome} (${v.prefixo}-)</label><input id="seq-${k}" data-seq="${k}" inputmode="numeric" value="${Math.max(+localStorage.getItem('fv_seq_' + k) || 0, ...OS.filter(o => o.setor === k).map(o => o.num || 0)) + 1}"></div>`).join('')}</div>
  </section>
  <section class="card">
    <h2>Cópia de segurança</h2>
    <p class="mut">As vistorias ficam salvas só neste aparelho. Faça uma cópia de vez em quando ou para passar para outro aparelho.</p>
    <div class="grid2">
      <button class="btn out" data-a="exportar">${ICO.baixar}Baixar cópia</button>
      <label class="btn out">${ICO.subir}Restaurar cópia<input type="file" accept="application/json,.json" class="fi" data-a="importar"></label>
    </div>
    <button class="btn out" data-a="csv">${ICO.baixar}Exportar planilha (.csv)</button>
    <p class="mut">${OS.length} OS salvas · ${idb ? 'Armazenamento do navegador (IndexedDB)' : 'Armazenamento simples (localStorage)'}</p>
  </section>
  <section class="card ${eventoInstalar ? '' : 'hide'}" id="cardInstalar">
    <h2>Instalar aplicativo</h2>
    <p class="mut">Instale o checklist na tela inicial do celular para usar como aplicativo, mesmo sem internet.</p>
    <button class="btn" data-a="instalar">Instalar</button>
  </section>
  <p class="mut versao">FV Check-list v2.0</p>`;
}

/* =========================================================
   TELA DO CLIENTE (abre pelo link do WhatsApp)
   ========================================================= */
function vCliente() {
  const { r, ret, salvo } = modoCliente, E = empDe(r);
  if (ret || salvo) {
    const info = ret || salvo;
    return `<section class="card cli-ok">
      ${ICO.escudo}
      <h1>Pronto, ${esc((info.nome || '').split(' ')[0])}!</h1>
      <p>Você aceitou o checklist da OS <b>${numOS(r)}</b> em ${dataHoraBR(info.em)}.</p>
      <p class="passo3"><b>Último passo:</b> envie a confirmação para a ${esc(E.nome)} pelo WhatsApp.</p>
      <a class="btn wa grande" href="${esc(info.wa)}" target="_blank" rel="noopener" data-a="cliEnviou">${ICO.wa}Enviar confirmação para a loja</a>
      <button class="btn out" data-a="cliPdf">${ICO.pdf}Baixar meu comprovante (PDF)</button>
      ${trilha(r, true, info.enviado ? 4 : 3)}
    </section>`;
  }
  return `
  <section class="card cli-topo">
    <h1>Confira o checklist do seu veículo</h1>
    <p class="mut">${esc(r.cliente ? `Olá, ${r.cliente.split(' ')[0]}! ` : '')}A ${esc(E.nome)} fez a vistoria de entrada do seu ${esc(veiculo(r))} (placa ${esc(r.placa || '—')}). Confira as avarias, os pertences e o orçamento. Se estiver tudo certo, aceite o termo e assine no final da página.</p>
    ${trilha(r, true, 2)}
    ${r.orc.linhas.length ? `<div class="total cli-total"><span>Total do orçamento</span><b>${brl(totalOrc(r))}</b></div>` : ''}
  </section>
  ${docHTML(r, { cliente: true, semTermo: true })}
  <section class="card" id="aceite">
    <h2>Termo de entrada do veículo</h2>
    <div class="termo">${esc(termoDe(r)).replace(/\n/g, '<br>')}</div>
    <div class="conf">
      <p><b>Ao assinar, você confirma:</b></p>
      <ul>
        <li>As avarias registradas (${contar(r).av || 'nenhuma'}) e os itens que o veículo não tem;</li>
        <li>Os pertences deixados no veículo: <b>${esc(r.pertences || 'nenhum')}</b>;</li>
        ${r.orc.linhas.length ? `<li>O orçamento de <b>${brl(totalOrc(r))}</b>.</li>` : ''}
      </ul>
    </div>
    <label class="check"><input type="checkbox" id="cliAceito"><span>Li e concordo com o checklist e as condições acima</span></label>
    <div class="grid2">
      <div><label for="cliNome">Seu nome completo</label><input id="cliNome" autocomplete="name" value="${esc(r.cliente)}"></div>
      <div><label for="cliDoc">CPF (opcional)</label><input id="cliDoc" inputmode="numeric" placeholder="000.000.000-00"></div>
    </div>
    ${padHTML('cli', 'Sua assinatura', '', false)}
    <div id="erroCli" class="erro" role="alert"></div>
    <button class="btn grande" data-a="cliAssinar">${ICO.caneta}Aceitar e assinar</button>
    <p class="mut seg-txt">${ICO.escudo} Sua assinatura só é enviada para a loja quando você tocar em "Enviar confirmação".</p>
  </section>`;
}

/* =========================================================
   FOLHA (bottom sheet) para itens tocados no desenho
   ========================================================= */
function abrirSheet(id) {
  sheetId = id;
  let m = $('#sheet');
  if (!m) {
    m = document.createElement('div');
    m.id = 'sheet'; m.className = 'modal sheet-m noprint';
    m.addEventListener('click', e => { if (e.target === m) { sheetId = null; fecharSheet(); refazer(); } });
    document.body.appendChild(m);
  }
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-h"><b>${esc(ITEM[id].n)}</b><button class="x" data-a="fecharSheet" aria-label="Fechar">${ICO.x}</button></div>${vItem(ITEM[id])}<button class="btn" data-a="fecharSheet">Pronto</button></div>`;
}
function fecharSheet() { $('#sheet')?.remove(); }

/* =========================================================
   FOTOS e ASSINATURAS
   ========================================================= */
function comprimir(file, max = 1280, q = 0.72) {
  return new Promise(res => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url); res(cv.toDataURL('image/jpeg', q));
    };
    img.src = url;
  });
}
function verFoto(src) {
  const m = document.createElement('div');
  m.className = 'modal visor noprint';
  m.innerHTML = `<img src="${src}" alt=""><button class="x" aria-label="Fechar">${ICO.x}</button>`;
  m.onclick = () => m.remove();
  document.body.appendChild(m);
}

/* Quadro de assinatura. Guarda a imagem (PNG) e também os traços,
   que são pequenos o bastante para voltar dentro do link do WhatsApp. */
const PADS = {};
const PAD_W = 600; // largura de referência dos traços
function iniciarPads() {
  $$('canvas[data-pad]').forEach(cv => {
    const k = cv.dataset.pad, ratio = Math.max(1, window.devicePixelRatio || 1);
    const w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * ratio; cv.height = h * ratio;
    const x = cv.getContext('2d');
    x.scale(ratio, ratio); x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#0b2545';
    const pad = PADS[k] = { tracos: [], prop: h / w, png: null };
    const inicial = cur && k !== 'cli' ? cur.ass[k] : null;
    if (inicial) { const im = new Image(); im.onload = () => x.drawImage(im, 0, 0, w, h); im.src = inicial; }
    let desenhando = false, ult = null, traco = null;
    const esc2 = PAD_W / w;
    const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.onpointerdown = e => {
      e.preventDefault(); desenhando = true; ult = pos(e); cv.setPointerCapture(e.pointerId);
      x.beginPath(); x.arc(ult[0], ult[1], 1.2, 0, 7); x.fill();
      traco = [Math.round(ult[0] * esc2), Math.round(ult[1] * esc2)]; pad.tracos.push(traco);
    };
    cv.onpointermove = e => {
      if (!desenhando) return;
      const p = pos(e);
      x.beginPath(); x.moveTo(ult[0], ult[1]); x.lineTo(p[0], p[1]); x.stroke(); ult = p;
      const px = Math.round(p[0] * esc2), py = Math.round(p[1] * esc2);
      const lx = traco[traco.length - 2], ly = traco[traco.length - 1];
      if (Math.abs(px - lx) + Math.abs(py - ly) >= 3) traco.push(px, py);
    };
    cv.onpointerup = cv.onpointercancel = () => {
      if (!desenhando) return;
      desenhando = false; pad.png = cv.toDataURL('image/png'); cv.closest('.pad').classList.add('ok');
      if (cur && k !== 'cli') { cur.ass[k] = pad.png; autosave(); }
    };
  });
}
// desenha os traços recebidos pelo link e devolve um PNG
function tracosParaPNG(tracos, prop = 0.25) {
  const w = PAD_W, h = Math.round(PAD_W * prop);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#0b2545';
  (tracos || []).forEach(t => {
    if (t.length < 2) return;
    x.beginPath(); x.arc(t[0], t[1], 2, 0, 7); x.fill();
    x.beginPath(); x.moveTo(t[0], t[1]);
    for (let i = 2; i < t.length; i += 2) x.lineTo(t[i], t[i + 1]);
    x.stroke();
  });
  return cv.toDataURL('image/png');
}

/* =========================================================
   LINKS: os dados vão compactados dentro do próprio link
   (depois do #, então não passam por nenhum servidor)
   ========================================================= */
const b64url = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const deB64url = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
async function compactar(obj) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if ('CompressionStream' in window) {
    try { return 'z' + b64url(await pipe(json, new CompressionStream('deflate-raw'))); } catch { /* segue sem compressão */ }
  }
  return 'j' + b64url(json);
}
async function descompactar(s) {
  const tipo = s[0], bytes = deB64url(s.slice(1));
  const json = tipo === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
  return JSON.parse(new TextDecoder().decode(json));
}
// "impressão digital" do conteúdo que o cliente confere
function hashOS(r) {
  const base = JSON.stringify([r.placa, r.itens && Object.entries(r.itens).filter(([, v]) => v?.s).sort(), r.pertences, r.obs, r.orc?.linhas, r.orc?.desc, termoDe(r)]);
  let h = 0x811c9dc5;
  for (let i = 0; i < base.length; i++) { h ^= base.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
// o que vai para o cliente (sem fotos nem assinaturas)
function paraCliente(r) {
  const itens = {};
  Object.entries(r.itens).forEach(([k, v]) => { if (v?.s) itens[k] = v.s === 'av' ? { s: 'av', danos: v.danos || [], obs: v.obs || '' } : { s: v.s }; });
  const e = { nome: CFG.nome, endereco: CFG.endereco, telefone: CFG.telefone, whatsapp: waLoja(r), instagram: CFG.instagram, cnpj: CFG.cnpj };
  return {
    v: 2, id: r.id, setor: r.setor, num: r.num, criado: r.criado, placa: r.placa, marca: r.marca, modelo: r.modelo, ano: r.ano, cor: r.cor, km: r.km, kmSaida: r.kmSaida, comb: r.comb, cond: r.cond,
    cliente: r.cliente, tel: r.tel, doc: r.doc, atendimento: r.atendimento, endereco: r.atendimento === 'domicilio' ? r.endereco : '',
    servicos: r.servicos, relato: r.relato, tecnico: r.tecnico, itens, pertences: r.pertences, obs: r.obs,
    orc: r.orc, venda: r.venda, _termo: termoDe(r), _emp: e, _h: hashOS(r), _env: Date.now(), _nfotos: r.fotos.length + (r.placaFoto ? 1 : 0),
  };
}
function dePayload(p) {
  return normalizar({ ...p, salvo: true, fim: true, fotos: [], ass: { cliente: null, tecnico: null } });
}
async function linkCliente(r) { return `${urlApp()}#c=${await compactar(paraCliente(r))}`; }

/* =========================================================
   WHATSAPP
   ========================================================= */
function mensagem(r, paraCli) {
  const ITENS = itensDe(r), c = contar(r), L = k => ITENS.filter(i => r.itens[i.id]?.s === k), E = empDe(r);
  let t = `*${E.nome}*\n${r.setor === 'mecanica' ? '🔧' : '🪟'} *${SET(r).titulo.toUpperCase()}*\n_Checklist de entrada · OS ${numOS(r)}_\n\n`;
  t += `🚗 ${veiculo(r)}${r.ano ? ' ' + r.ano : ''} · Placa *${r.placa || '—'}*\n📅 ${dataHoraBR(r.criado)}\n`;
  if (!paraCli && (r.cliente || r.tel)) t += `👤 ${[r.cliente, r.tel].filter(Boolean).join(' · ')}\n`;
  if (r.km || r.comb) t += `⛽ ${[r.km && r.km + ' km', r.comb && 'Combustível: ' + r.comb].filter(Boolean).join(' · ')}\n`;
  if (r.tecnico) t += `👷 Técnico: ${r.tecnico}\n`;
  if (r.servicos.length) t += `\n*Serviço:* ${r.servicos.join(', ')}\n`;
  if (c.av) t += `\n⚠️ *Avarias registradas na entrada*\n${L('av').map(i => { const x = r.itens[i.id]; return `• ${i.n}${x.danos?.length ? ' — ' + x.danos.join(', ') : ''}${x.obs ? ` (${x.obs})` : ''}`; }).join('\n')}\n`;
  else if (c.ok) t += `\n✅ Nenhuma avaria registrada na entrada.\n`;
  if (c.na) t += `\n➖ *Não tem:* ${L('na').map(i => i.n).join(', ')}\n`;
  t += `\n🎒 *Pertences:* ${r.pertences || 'nenhum'}\n`;
  if (r.orc.linhas.length) {
    t += `\n💰 *Orçamento*\n${r.orc.linhas.map(l => `• ${l.d || 'Item'}${+l.q > 1 ? ` (${l.q}x)` : ''}: ${brl((+l.q || 0) * (+l.v || 0))}`).join('\n')}\n`;
    if (+r.orc.desc) t += `Desconto: − ${brl(r.orc.desc)}\n`;
    t += `*Total: ${brl(totalOrc(r))}*\n`;
    if (r.orc.prazo) t += `Previsão de entrega: ${dataHoraBR(r.orc.prazo)}\n`;
  }
  if (r.obs) t += `\n📝 ${r.obs}\n`;
  if (r.assinado) t += `\n✍️ Aceito e assinado por ${r.assinado.nome} em ${dataHoraBR(r.assinado.em)}\n`;
  return t;
}
function msgParaAssinar(r, link) {
  const nome = (r.cliente || '').split(' ')[0];
  return `Olá${nome ? ', ' + nome : ''}! Aqui é da *${CFG.nome}* 👋\n\n` +
    `Fizemos a vistoria de entrada do seu *${veiculo(r)}* (placa ${r.placa || '—'}) — OS ${numOS(r)}.\n\n` +
    `Por favor, confira as *avarias*, os *pertences* e o *orçamento*${r.orc.linhas.length ? ` (total *${brl(totalOrc(r))}*)` : ''} e, se estiver de acordo, aceite o termo e assine pelo link:\n\n👉 ${link}\n\n` +
    (r.fotos.length ? `📎 O PDF com as fotos do veículo segue nesta conversa.\n\n` : '') +
    `Qualquer dúvida, é só responder esta mensagem.\n📍 ${CFG.endereco}\n📞 ${CFG.telefone}`;
}
function urlWhats(numero, texto) {
  let d = so(numero);
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}
function abrirWhats(numero, texto) { window.open(urlWhats(numero, texto), '_blank', 'noopener'); }

/* =========================================================
   PDF (gerado no próprio aparelho, com fotos e link para assinar)
   ========================================================= */
async function gerarPDF(r, o = {}) {
  const d = new PDF.Doc(), W = d.W, H = d.H, M = 36, CW = W - 2 * M, E = empDe(r);
  const C = { azul: '#023a3d', ac: r.setor === 'mecanica' ? '#ea580c' : '#0891b2', av: '#dc2626', ok: '#16a34a', na: '#64748b', mut: '#64748b', borda: '#dbe3ec', txt: '#0f172a', claro: '#f1f5f9' };
  const ITENS = itensDe(r), c = contar(r), lista = k => ITENS.filter(i => r.itens[i.id]?.s === k);
  const [logo, diag] = await Promise.all([PDF.jpeg(logoSrc(), { max: 500 }), PDF.jpeg(PDF.svgUrl(diagramaImagem(r)), { max: 500, q: 0.9 })]);
  let y = M;
  const RODAPE = 30;
  const quebra = h => { if (y + h > H - M - RODAPE) { d.novaPagina(); y = M; return true; } return false; };
  const titulo = (t, cor = C.txt) => { quebra(40); y += 8; d.ret(M, y, 3.5, 14, { fill: cor === C.txt ? C.ac : cor }); d.texto(t, M + 10, y + 1.5, { size: 11.5, bold: true, cor }); y += 22; };
  const par = (t, o2 = {}) => {
    const size = o2.size || 9.5, lh = size * 1.35, x = o2.x || M, w = o2.w || CW;
    d.quebrar(t, w, size, o2.bold).forEach(l => { quebra(lh); d.texto(l, x, y, { size, cor: o2.cor || C.txt, bold: o2.bold, italic: o2.italic }); y += lh; });
  };

  // cabeçalho
  let lx = M;
  if (logo) { const lh = 44, lw = Math.min(130, lh * logo.w / logo.h); d.imagem(logo, M, y, lw, lw * logo.h / logo.w); lx = M + lw + 12; }
  d.texto(E.nome, lx, y + 2, { size: 11.5, bold: true, maxW: W - M - 170 - lx });
  [E.endereco, [E.telefone, E.whatsapp && 'WhatsApp ' + E.whatsapp].filter(Boolean).join(' · '), [E.cnpj && 'CNPJ ' + E.cnpj, E.instagram].filter(Boolean).join(' · ')]
    .filter(Boolean).forEach((t, k) => d.texto(t, lx, y + 17 + k * 10.5, { size: 8, cor: C.mut, maxW: W - M - 170 - lx }));
  const sw = d.largura(SET(r).nome.toUpperCase(), 7.5, true) + 16;
  d.ret(W - M - sw, y, sw, 14, { fill: C.ac, r: 7 });
  d.texto(SET(r).nome.toUpperCase(), W - M - sw / 2, y + 3.5, { size: 7.5, bold: true, cor: '#ffffff', align: 'center' });
  d.texto('CHECKLIST DE ENTRADA', W - M, y + 19, { size: 7.5, bold: true, cor: C.ac, align: 'right' });
  d.texto('OS ' + numOS(r), W - M, y + 29, { size: 18, bold: true, cor: C.azul, align: 'right' });
  d.texto(dataHoraBR(r.criado), W - M, y + 50, { size: 8, cor: C.mut, align: 'right' });
  y += 64; d.linha(M, y, W - M, y, C.azul, 2); y += 12;

  // faixa de situação (link para o cliente assinar)
  if (r.assinado) {
    d.ret(M, y, CW, 34, { fill: '#ecfdf5', stroke: '#86efac', r: 8 });
    d.texto('ACEITO E ASSINADO PELO CLIENTE', M + 14, y + 7, { size: 10.5, bold: true, cor: '#166534' });
    d.texto(`${r.assinado.nome}${r.assinado.doc ? ' · ' + r.assinado.doc : ''} · ${dataHoraBR(r.assinado.em)} · ${r.assinado.via === 'presencial' ? 'assinado na loja' : 'assinado pelo celular'}`, M + 14, y + 20, { size: 8.5, cor: '#166534', maxW: CW - 28 });
    y += 46;
  } else if (o.link) {
    d.ret(M, y, CW, 40, { fill: '#25d366', r: 9 });
    d.texto('TOQUE AQUI PARA CONFERIR, ACEITAR O TERMO E ASSINAR', W / 2, y + 9, { size: 11, bold: true, cor: '#ffffff', align: 'center' });
    d.texto('Abre no seu celular. Depois de assinar, a confirmação volta para a loja pelo WhatsApp.', W / 2, y + 24, { size: 8.5, cor: '#ffffff', align: 'center' });
    d.link(M, y, CW, 40, o.link);
    y += 52;
  }

  // veículo e cliente
  const info = [['Placa', r.placa || '—'], ['Veículo', veiculo(r)], ['Ano', r.ano], ['Cor', r.cor], ['Km entrada', r.km && r.km + ' km'], ['Km saída', r.kmSaida && r.kmSaida + ' km'], ['Combustível', r.comb],
    ['Cliente', r.assinado?.nome || r.cliente], ['WhatsApp', r.tel], ['CPF / CNPJ', r.doc], ['Endereço', [r.endereco, r.bairro, r.cep].filter(Boolean).join(' – ')], ['Atendimento', r.atendimento === 'domicilio' ? 'A domicílio' : 'Na loja'], ['Técnico', r.tecnico]].filter(a => a[1]);
  const cols = 3, cw = CW / cols, linhas = Math.ceil(info.length / cols), bh = linhas * 26 + 10;
  d.ret(M, y, CW, bh, { fill: '#f8fafc', stroke: C.borda, r: 8 });
  info.forEach(([k, v], i) => {
    const cx = M + 10 + (i % cols) * cw, cy = y + 7 + Math.floor(i / cols) * 26;
    d.texto(k.toUpperCase(), cx, cy, { size: 6.5, bold: true, cor: C.mut });
    d.texto(v, cx, cy + 9, { size: k === 'Placa' ? 11 : 9.5, bold: true, maxW: cw - 14 });
  });
  y += bh + 6;
  if (r.cond?.length) par('Atenção: ' + r.cond.join(' · '), { size: 8.5, cor: '#b45309', bold: true });

  if (r.servicos.length || r.relato) {
    titulo('Serviço solicitado');
    if (r.servicos.length) par(r.servicos.join('  ·  '), { bold: true });
    if (r.relato) par(`Relato do cliente: "${r.relato}"`, { italic: true, cor: '#334155' });
  }

  // avarias com o desenho do carro
  titulo('Avarias registradas na entrada', C.av);
  const dw = 120, dh = 240;
  quebra(dh + 20);
  if (diag) d.imagem(diag, M, y, dw, dh);
  const leg = [['OK', '#86efac', '#16a34a'], ['Avaria', '#f87171', '#991b1b'], ['Não tem', '#e2e8f0', '#94a3b8']];
  leg.forEach(([t, f, s], k) => { d.ret(M + k * 42, y + dh + 4, 8, 8, { fill: f, stroke: s }); d.texto(t, M + 11 + k * 42, y + dh + 4.5, { size: 7, cor: C.mut }); });
  const fimDiag = y + dh + 18;
  const rx = M + dw + 18, rw = CW - dw - 18;
  // contadores
  [['OK', c.ok, C.ok], ['AVARIAS', c.av, C.av], ['NÃO TEM', c.na, C.na]].forEach(([t, n, cor], k) => {
    const bw = (rw - 16) / 3, bx = rx + k * (bw + 8);
    d.ret(bx, y, bw, 36, { fill: cor, r: 7 });
    d.texto(String(n), bx + bw / 2, y + 5, { size: 15, bold: true, cor: '#ffffff', align: 'center' });
    d.texto(t, bx + bw / 2, y + 24, { size: 7, bold: true, cor: '#ffffff', align: 'center' });
  });
  y += 46;
  // ao lado do desenho enquanto houver espaço; depois, largura total
  const pagDiag = d.pages[d.pages.length - 1];
  const naColuna = () => d.pg === pagDiag && y < fimDiag;
  if (c.av) {
    lista('av').forEach(i => {
      const x = r.itens[i.id], w0 = naColuna() ? rw : CW;
      const det = [x.danos?.length ? x.danos.join(', ') : '', x.obs || ''].filter(Boolean).flatMap(t => d.quebrar(t, w0 - 16, 8.5));
      const h = 16 + det.length * 11 + 6;
      quebra(h);
      const x0 = naColuna() ? rx : M, w1 = naColuna() ? rw : CW;
      d.ret(x0, y, w1, h, { fill: '#fef2f2', r: 5 }); d.ret(x0, y, 3, h, { fill: C.av });
      d.texto(i.n, x0 + 10, y + 5, { size: 9.5, bold: true, maxW: w1 - 20 });
      det.forEach((l, k) => d.texto(l, x0 + 10, y + 18 + k * 11, { size: 8.5, cor: '#475569' }));
      y += h + 5;
    });
  } else {
    d.texto(c.ok ? 'Nenhuma avaria registrada na entrada.' : 'Nenhum item marcado.', rx, y, { size: 9.5, bold: true, cor: C.ok });
    y += 16;
  }
  if (c.na) {
    const xx = naColuna() ? rx : M, ww = naColuna() ? rw : CW;
    y += 4; d.texto('Itens que o veículo não tem', xx, y, { size: 9, bold: true }); y += 13;
    par(lista('na').map(i => i.n).join(' · '), { x: xx, w: ww, size: 8.5, cor: C.mut });
  }
  if (d.pg === pagDiag) y = Math.max(y, fimDiag);
  y += 4;
  if (c.ok) { titulo('Verificados sem avaria'); par(lista('ok').map(i => i.n).join(' · '), { size: 8, cor: C.mut }); }

  titulo('Pertences no veículo');
  par(r.pertences || 'Nenhum pertence registrado.', { bold: !!r.pertences, cor: r.pertences ? C.txt : C.mut });
  if (r.obs) { titulo('Observações'); par(r.obs); }

  // orçamento
  if (r.orc.linhas.length) {
    titulo('Orçamento');
    const cx = [M + 6, W - M - 200, W - M - 120, W - M - 6];
    quebra(20);
    d.texto('DESCRIÇÃO', cx[0], y, { size: 7, bold: true, cor: C.mut }); d.texto('QTD', cx[1], y, { size: 7, bold: true, cor: C.mut, align: 'right' });
    d.texto('VALOR UN.', cx[2], y, { size: 7, bold: true, cor: C.mut, align: 'right' }); d.texto('TOTAL', cx[3], y, { size: 7, bold: true, cor: C.mut, align: 'right' });
    y += 11; d.linha(M, y, W - M, y, C.borda, 1.5); y += 5;
    r.orc.linhas.forEach(l => {
      const ls = d.quebrar(l.d || '—', cx[1] - cx[0] - 40, 9.5), h = ls.length * 12 + 6;
      quebra(h);
      ls.forEach((t, k) => d.texto(t, cx[0], y + k * 12, { size: 9.5 }));
      d.texto(String(l.q || ''), cx[1], y, { size: 9.5, align: 'right' }); d.texto(brl(l.v), cx[2], y, { size: 9.5, align: 'right' });
      d.texto(brl((+l.q || 0) * (+l.v || 0)), cx[3], y, { size: 9.5, align: 'right' });
      y += h; d.linha(M, y - 3, W - M, y - 3, C.borda, 0.5);
    });
    if (+r.orc.desc) { quebra(14); d.texto('Desconto', cx[2], y, { size: 9.5, align: 'right' }); d.texto('− ' + brl(r.orc.desc), cx[3], y, { size: 9.5, align: 'right' }); y += 14; }
    quebra(30);
    d.ret(M, y, CW, 26, { fill: C.azul, r: 7 });
    d.texto('TOTAL', M + 12, y + 8, { size: 10, bold: true, cor: '#ffffff' });
    d.texto(brl(totalOrc(r)), W - M - 12, y + 6, { size: 14, bold: true, cor: '#ffffff', align: 'right' });
    y += 34;
    const extra = [r.orc.pag && 'Pagamento: ' + r.orc.pag, r.orc.prazo && 'Previsão de entrega: ' + dataHoraBR(r.orc.prazo), r.orc.validade && `Orçamento válido por ${r.orc.validade} dias`].filter(Boolean).join(' · ');
    if (extra) par(extra, { size: 8.5, cor: C.mut });
  }
  const v = r.venda || {};
  const vtxt = [v.garantia && 'Garantia: ' + v.garantia, v.peca && 'Peça instalada: ' + v.peca, v.vendedor && 'Vendedor(a): ' + v.vendedor, v.num && 'Nº da venda: ' + v.num].filter(Boolean).join(' · ');
  if (vtxt) par(vtxt, { size: 8.5, cor: C.mut });

  // fotos
  const fotos = [...(r.placaFoto ? [{ src: r.placaFoto, leg: 'Placa' }] : []), ...(r.fotos || [])];
  if (fotos.length && !o.semFotos) {
    titulo('Fotos do veículo');
    const gap = 10, fw = (CW - 2 * gap) / 3, fh = fw * 0.75;
    for (let i = 0; i < fotos.length; i += 3) {
      const linha = fotos.slice(i, i + 3);
      const imgs = await Promise.all(linha.map(f => PDF.jpeg(f.src, { max: 700, prop: 4 / 3, q: 0.72 })));
      quebra(fh + 24);
      linha.forEach((f, k) => {
        const fx = M + k * (fw + gap);
        if (imgs[k]) d.imagem(imgs[k], fx, y, fw, fh);
        d.ret(fx, y, fw, fh, { stroke: C.borda, lw: 0.8 });
        const leg = f.leg || (f.item ? ITEM[f.item]?.n : '') || '';
        const marcaAv = f.item && r.itens[f.item]?.s === 'av';
        if (leg) d.texto((marcaAv ? 'Avaria: ' : '') + leg, fx, y + fh + 4, { size: 7.5, cor: marcaAv ? C.av : C.mut, bold: marcaAv, maxW: fw });
      });
      y += fh + 20;
    }
  }

  // termo e assinaturas
  titulo('Termo de entrada');
  const termo = d.quebrar(termoDe(r), CW - 20, 8.5);
  let ti = 0;
  while (ti < termo.length) {
    quebra(30);
    const cabem = Math.max(1, Math.floor((H - M - RODAPE - y - 12) / 11.5));
    const parte = termo.slice(ti, ti + cabem);
    d.ret(M, y, CW, parte.length * 11.5 + 12, { fill: '#f8fafc', stroke: C.borda, r: 6 });
    parte.forEach((l, k) => d.texto(l, M + 10, y + 7 + k * 11.5, { size: 8.5, cor: '#334155' }));
    y += parte.length * 11.5 + 18; ti += parte.length;
  }
  if (r.assinado) par(`Aceito por ${r.assinado.nome}${r.assinado.doc ? ' (' + r.assinado.doc + ')' : ''} em ${dataHoraBR(r.assinado.em)}, ${r.assinado.via === 'presencial' ? 'assinado na loja' : 'assinado pelo celular a partir do link enviado por WhatsApp'}. Código de conferência: ${r.assinado.h || hashOS(r)}.`, { size: 8, cor: '#166534' });
  else if (r.termoOk) par('O cliente declarou que leu e concorda com as condições.', { size: 8, cor: C.mut });

  quebra(90); y += 10;
  const aw = (CW - 30) / 2;
  const assins = [['cliente', 'Cliente', r.assinado?.nome || r.cliente], ['tecnico', 'Técnico responsável', r.tecnico]];
  for (let k = 0; k < 2; k++) {
    const [key, t, n] = assins[k], ax = M + k * (aw + 30);
    const img = r.ass?.[key] ? await PDF.jpeg(r.ass[key], { max: 600, q: 0.9 }) : null;
    if (img) { const ih = Math.min(56, aw * img.h / img.w), iw = ih * img.w / img.h; d.imagem(img, ax + (aw - iw) / 2, y + 56 - ih, iw, ih); }
    d.linha(ax, y + 60, ax + aw, y + 60, '#475569', 1);
    d.texto(t + (n ? ': ' + n : ''), ax + aw / 2, y + 65, { size: 8, cor: C.mut, align: 'center', maxW: aw });
  }
  y += 80;

  // rodapé com número de página
  const total = d.pages.length;
  d.pages.forEach((pg, i) => {
    d.pg = pg;
    d.linha(M, H - M - 12, W - M, H - M - 12, C.borda, 0.6);
    d.texto(`${E.nome} · OS ${numOS(r)} · ${r.placa || ''}`, M, H - M - 6, { size: 7, cor: C.mut });
    d.texto(`Página ${i + 1} de ${total}`, W - M, H - M - 6, { size: 7, cor: C.mut, align: 'right' });
  });
  return d.gerar();
}
const nomePDF = r => `Checklist-${numOS(r)}-${r.placa || 'veiculo'}${r.assinado ? '-assinado' : ''}.pdf`;
function baixar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function compartilharArquivo(blob, nome, texto) {
  const file = new File([blob], nome, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nome, text: texto }); return true; }
    catch (e) { if (e.name === 'AbortError') return true; }
  }
  baixar(blob, nome);
  toast('PDF baixado. Anexe na conversa do WhatsApp.', 'ok');
  return false;
}

/* ---------- janela de envio ao cliente (etapa 2) ---------- */
let envioPrep = null; // { link, pdf, msg }
async function abrirEnvio() {
  const r = cur;
  if (!so(r.tel)) { toast('Cadastre o WhatsApp do cliente em "Editar dados".', 'bad'); return; }
  if (!so(waLoja(r)) && !(await perguntar('O WhatsApp da loja não está cadastrado em Ajustes. O cliente não vai conseguir devolver a confirmação. Continuar mesmo assim?', 'Continuar'))) return;
  const m = document.createElement('div');
  m.id = 'envio'; m.className = 'modal sheet-m noprint';
  m.innerHTML = `<div class="sheet"><div class="sheet-h"><b>Enviar ao cliente</b><button class="x" data-a="fecharEnvio" aria-label="Fechar">${ICO.x}</button></div><div class="vazio">Preparando o PDF e o link…</div></div>`;
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  document.body.appendChild(m);
  try {
    const link = await linkCliente(r);
    const pdf = await gerarPDF(r, { link });
    envioPrep = { link, pdf, msg: msgParaAssinar(r, link) };
    r.envio = { em: Date.now(), h: hashOS(r) };
    if (['vistoria', 'enviado'].includes(r.status)) r.status = 'enviado';
    await gravar(r);
    const kb = Math.round(pdf.size / 1024);
    $('.sheet', m).innerHTML = `<div class="sheet-h"><b>Enviar ao cliente</b><button class="x" data-a="fecharEnvio" aria-label="Fechar">${ICO.x}</button></div>
      <p class="mut">Para <b>${esc(r.cliente || 'o cliente')}</b> · ${esc(r.tel)}</p>
      <ol class="passos-envio">
        <li><span>1</span><div><b>Mande a mensagem com o link</b><small>O cliente toca no link, confere tudo e assina.</small>
          <a class="btn wa" href="${esc(urlWhats(r.tel, envioPrep.msg))}" target="_blank" rel="noopener">${ICO.wa}Abrir WhatsApp do cliente</a></div></li>
        <li><span>2</span><div><b>Mande o PDF com as fotos</b><small>${r.fotos.length} foto${r.fotos.length === 1 ? '' : 's'} · ${kb} KB. Escolha o WhatsApp e a conversa do cliente.</small>
          <button class="btn out" data-a="envPdf">${ICO.share}Enviar PDF</button></div></li>
      </ol>
      <button class="link" data-a="envCopiar">${ICO.link} Copiar link de assinatura</button>
      <p class="mut">Quando o cliente assinar, ele envia a confirmação para o WhatsApp da loja: ${esc(waLoja(r) || 'não cadastrado')}. Toque no link que chegar para registrar a assinatura aqui.</p>`;
    draw();
  } catch (e) {
    console.error(e);
    $('.sheet', m).innerHTML = `<div class="sheet-h"><b>Enviar ao cliente</b><button class="x" data-a="fecharEnvio">${ICO.x}</button></div><p class="erro">Não foi possível preparar o envio: ${esc(e.message)}</p>`;
  }
}

/* ---------- retorno: o link de confirmação do cliente chega na loja (etapa 3) ---------- */
async function registrarRetorno(codigo) {
  let d;
  try { d = await descompactar(codigo); } catch { toast('Link de confirmação inválido ou incompleto.', 'bad'); return false; }
  if (!d?.p?.id || !d.a) { toast('Link de confirmação inválido.', 'bad'); return false; }
  let r = OS.find(o => o.id === d.p.id);
  const novo = !r;
  if (novo) { r = dePayload(d.p); delete r._termo; delete r._emp; delete r._env; delete r._nfotos; r.importado = true; }
  if (r.assinado && r.assinado.em === d.a.em) { cur = r; ir('rel'); toast('Esta assinatura já estava registrada.'); return true; }
  r.ass.cliente = tracosParaPNG(d.a.t, d.a.p);
  r.assinado = { nome: d.a.nome, doc: d.a.doc || '', em: d.a.em, via: 'whatsapp', h: d.p._h, alterado: !novo && hashOS(r) !== d.p._h };
  r.termoOk = true; r.fim = true;
  if (['vistoria', 'enviado'].includes(r.status)) r.status = 'aceito';
  await gravar(r);
  cur = r; ir('rel');
  toast(novo ? 'Checklist do cliente importado com a assinatura ✔' : `Assinatura de ${d.a.nome} registrada ✔`, 'ok');
  return true;
}

/* =========================================================
   EVENTOS
   ========================================================= */
async function abrirOS(id, v = 'rel') { cur = OS.find(o => o.id === id); if (!cur) return; ir(v); }
function marcar(id, k) {
  const x = cur.itens[id] || (cur.itens[id] = { s: '', danos: [], obs: '' });
  x.s = x.s === k ? '' : k;
  if (x.s !== 'av') { x.danos = []; }
  autosave();
}
function refazer() { const y = scrollY; draw(); scrollTo({ top: y }); }

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.tagName === 'SELECT' || (b.tagName === 'INPUT' && b.type === 'file')) return;
  const a = b.dataset.a, id = b.dataset.id;
  switch (a) {
    case 'nav': {
      const v = b.dataset.v;
      if (v === 'nova' && cur?.salvo) cur = null;
      ir(v);
      break;
    }
    case 'atend': cur.atendimento = b.dataset.v; $$('.seg2 button').forEach(x => x.classList.toggle('on', x === b)); autosave(); break;
    case 'serv': { const s = b.dataset.v, k = cur.servicos.indexOf(s); if (k < 0) cur.servicos.push(s); else cur.servicos.splice(k, 1); b.classList.toggle('on', k < 0); autosave(); break; }
    case 'cond': { const s = b.dataset.v, k = cur.cond.indexOf(s); if (k < 0) cur.cond.push(s); else cur.cond.splice(k, 1); b.classList.toggle('on', k < 0); autosave(); break; }
    case 'autofill': {
      const o = OS.find(x => x.id === id); if (!o) break;
      Object.assign(cur, { marca: o.marca, modelo: o.modelo, ano: o.ano, cor: o.cor, cliente: o.cliente, tel: o.tel, doc: o.doc, cep: o.cep, bairro: o.bairro, endereco: o.endereco });
      refazer(); toast('Dados do último atendimento preenchidos'); break;
    }
    case 'setor': cur.setor = b.dataset.v; ir('nova'); break;
    case 'trocarSetor':
      if (cur.itens && Object.keys(cur.itens).length && !(await perguntar('Trocar de serviço apaga as marcações do checklist. Continuar?', 'Trocar'))) break;
      cur.setor = ''; cur.servicos = []; cur.itens = {}; ir('nova'); break;
    case 'fuel': cur.comb = cur.comb === b.dataset.v ? '' : b.dataset.v; $$('.fuel button').forEach(x => x.classList.toggle('on', x.dataset.v === cur.comb)); autosave(); break;
    case 'filtroSetor': filtroSetor = b.dataset.v; filtro = 'todos'; draw(); break;
    case 'iniciar': {
      const err = $('#erro'); cur.placa = normPlaca(cur.placa);
      if (!cur.placa && !cur.placaFoto) { err.textContent = 'Digite a placa ou tire uma foto dela.'; $('#placa').focus(); break; }
      if (cur.placa && !placaValida(cur.placa) && !(await perguntar(`A placa "${cur.placa}" está fora do padrão (ABC1234 ou ABC1D23). Continuar assim mesmo?`, 'Continuar'))) { $('#placa').focus(); break; }
      if (!cur.modelo.trim()) { err.textContent = 'Informe o modelo do carro.'; $('#modelo').focus(); break; }
      if (!cur.salvo) { cur.num = proximoNumero(cur.setor); cur.salvo = true; cur.criado = Date.now(); step = 0; }
      await gravar(cur); ir('insp'); break;
    }
    case 'abrirRel': await gravar(cur); ir('rel'); break;
    case 'irEtapa': step = +b.dataset.n; ir('insp'); break;
    case 'ant': if (step > 0) { step--; ir('insp'); } break;
    case 'prox': step = Math.min(stepsDe(cur).length - 1, step + 1); ir('insp'); break;
    case 'st': marcar(id, b.dataset.k); refazer(); break;
    case 'dano': {
      const x = cur.itens[id]; const d = b.dataset.d, k = x.danos.indexOf(d);
      if (k < 0) x.danos.push(d); else x.danos.splice(k, 1);
      b.classList.toggle('on', k < 0); autosave(); break;
    }
    case 'tudoOk': SET(cur).grupos.find(g => g.id === b.dataset.g).itens.forEach(i => { if (!cur.itens[i.id]?.s) cur.itens[i.id] = { s: 'ok', danos: [], obs: '' }; }); autosave(); refazer(); break;
    case 'zona': abrirSheet(id); break;
    case 'fecharSheet': sheetId = null; fecharSheet(); refazer(); break;
    case 'verFoto': verFoto(cur.fotos[+b.dataset.n].src); break;
    case 'verFotoDoc': if (cur?.fotos[+b.dataset.n]) verFoto(cur.fotos[+b.dataset.n].src); break;
    case 'rmFoto': if (await perguntar('Excluir esta foto?', 'Excluir', true)) { cur.fotos.splice(+b.dataset.n, 1); autosave(); refazer(); } break;
    case 'addLinha': cur.orc.linhas.push({ d: b.dataset.d || '', q: 1, v: '' }); autosave(); refazer(); { const ins = $$('.linha-orc'); const last = ins[ins.length - 1]; (b.dataset.d ? $('.lv', last) : $('.ld', last))?.focus(); } break;
    case 'rmLinha': cur.orc.linhas.splice(+b.dataset.n, 1); autosave(); refazer(); break;
    case 'limparAss':
      if (modoCliente) { PADS.cli = null; refazer(); break; }
      cur.ass[b.dataset.k] = null; autosave(); refazer(); break;
    case 'modoAceite': cur.modoAceite = b.dataset.v; autosave(); refazer(); break;
    case 'finalizar': {
      const c = contar(cur), nv = itensDe(cur).length - c.ok - c.av - c.na, falta = [], loja = cur.modoAceite === 'loja';
      if (nv) falta.push(`${nv} ${nv > 1 ? 'itens não verificados' : 'item não verificado'}`);
      if (loja && !cur.ass.cliente) falta.push('sem assinatura do cliente');
      if (!loja && !so(cur.tel)) { toast('Cadastre o WhatsApp do cliente para enviar.', 'bad'); ir('nova'); break; }
      if (falta.length && !(await perguntar(`Atenção: ${falta.join(' e ')}.\nFinalizar mesmo assim?`, 'Finalizar'))) break;
      cur.fim = true; cur.finalizado = cur.finalizado || Date.now();
      if (loja && cur.ass.cliente) {
        cur.assinado = { nome: cur.cliente, doc: cur.doc, em: Date.now(), via: 'presencial', h: hashOS(cur), alterado: false };
        if (['vistoria', 'enviado'].includes(cur.status)) cur.status = 'aceito';
      }
      await gravar(cur); ir('rel');
      if (loja) toast('Checklist finalizado ✔', 'ok'); else abrirEnvio();
      break;
    }
    case 'envio': abrirEnvio(); break;
    case 'fecharEnvio': $('#envio')?.remove(); break;
    case 'envPdf': if (envioPrep) compartilharArquivo(envioPrep.pdf, nomePDF(cur), `Checklist ${numOS(cur)} — confira e assine: ${envioPrep.link}`); break;
    case 'envCopiar':
      if (!envioPrep) break;
      try { await navigator.clipboard.writeText(envioPrep.link); toast('Link copiado ✔', 'ok'); } catch { prompt('Copie o link:', envioPrep.link); }
      break;
    case 'colarLink': {
      const v = $('#colarLink').value.trim(), m = v.match(/#r=([A-Za-z0-9_-]+)/);
      if (!m) { toast('Cole o link completo que o cliente enviou.', 'bad'); break; }
      await registrarRetorno(m[1]); break;
    }
    case 'editar': step = 0; ir('insp'); break;
    case 'editarDados': ir('nova'); break;
    case 'waLoja': {
      const n = waLoja(cur);
      if (!so(n)) { toast('Cadastre o WhatsApp da loja em Ajustes.', 'bad'); break; }
      abrirWhats(n, mensagem(cur, false)); break;
    }
    case 'pdf': case 'compartilhar': {
      toast('Gerando PDF…');
      try {
        const pdf = await gerarPDF(cur, { link: cur.assinado ? null : cur.envio ? await linkCliente(cur) : null });
        if (a === 'pdf') baixar(pdf, nomePDF(cur)); else compartilharArquivo(pdf, nomePDF(cur), `Checklist ${numOS(cur)} — ${veiculo(cur)} ${cur.placa}`);
      } catch (err) { console.error(err); toast('Não foi possível gerar o PDF.', 'bad'); }
      break;
    }
    case 'excluir':
      if (await perguntar(`Excluir a OS ${numOS(cur)} (${cur.placa})? Isso não pode ser desfeito.`, 'Excluir', true)) { await apagar(cur.id); cur = null; ir('hist'); toast('OS excluída'); }
      break;
    case 'abrir': await abrirOS(id, OS.find(o => o.id === id)?.fim ? 'rel' : 'insp'); break;
    case 'filtro': filtro = b.dataset.v; draw(); break;
    case 'semLogo': CFG.logo = ''; salvarCfg(); desenharTopo(); draw(); break;
    case 'termoPadrao': CFG['termo_' + b.dataset.s] = TERMOS[b.dataset.s]; salvarCfg(); draw(); toast('Termo restaurado'); break;
    case 'exportar': {
      const blob = new Blob([JSON.stringify({ app: 'fv-vidros-checklist', versao: 2, exportado: new Date().toISOString(), config: CFG, os: OS })], { type: 'application/json' });
      baixar(blob, `fv-vidros-backup-${new Date().toISOString().slice(0, 10)}.json`);
      break;
    }
    case 'csv': exportarCSV(); break;
    case 'instalar': if (eventoInstalar) { eventoInstalar.prompt(); await eventoInstalar.userChoice; eventoInstalar = null; $('#cardInstalar')?.classList.add('hide'); } break;

    /* ---- tela do cliente ---- */
    case 'cliAssinar': await clienteAssinar(); break;
    case 'cliEnviou': {
      const salvo = modoCliente.ret || modoCliente.salvo;
      salvo.enviado = true;
      localStorage.setItem('fv_cli_' + modoCliente.r.id, JSON.stringify(salvo));
      setTimeout(refazer, 800);
      break;
    }
    case 'cliPdf': {
      const info = modoCliente.ret || modoCliente.salvo, r = { ...modoCliente.r };
      r.ass = { cliente: info.png || tracosParaPNG(info.t, info.p), tecnico: null };
      r.assinado = { nome: info.nome, doc: info.doc, em: info.em, via: 'whatsapp', h: r._h };
      toast('Gerando PDF…');
      try { baixar(await gerarPDF(r), nomePDF(r)); } catch (err) { console.error(err); toast('Não foi possível gerar o PDF.', 'bad'); }
      break;
    }
  }
});

async function clienteAssinar() {
  const err = $('#erroCli'), r = modoCliente.r;
  const nome = $('#cliNome').value.trim(), doc = $('#cliDoc').value.trim(), pad = PADS.cli;
  if (!$('#cliAceito').checked) { err.textContent = 'Marque que leu e concorda com o checklist.'; $('#cliAceito').focus(); return; }
  if (nome.length < 3) { err.textContent = 'Digite seu nome completo.'; $('#cliNome').focus(); return; }
  if (!pad || !pad.tracos.length) { err.textContent = 'Faça sua assinatura no quadro.'; return; }
  const em = Date.now();
  const a = { nome, doc, em, t: pad.tracos, p: Math.round(pad.prop * 1000) / 1000 };
  const codigo = await compactar({ p: modoCliente.payload, a });
  const linkRet = `${urlApp()}#r=${codigo}`;
  const texto = `✅ *Checklist aceito* — OS ${numOS(r)}\n\nEu, *${nome}*${doc ? ' (CPF ' + doc + ')' : ''}, conferi as avarias, os pertences${r.orc.linhas.length ? ` e o orçamento de *${brl(totalOrc(r))}*` : ''} do veículo ${veiculo(r)} placa *${r.placa || '—'}* e concordo com o termo de entrada.\n🕒 Assinado em ${dataHoraBR(em)}\n\n🔐 Loja, toque para registrar a assinatura no checklist:\n${linkRet}`;
  const wa = urlWhats(empDe(r).whatsapp, texto);
  modoCliente.ret = { nome, doc, em, t: a.t, p: a.p, png: pad.png, wa };
  localStorage.setItem('fv_cli_' + r.id, JSON.stringify(modoCliente.ret));
  draw(); scrollTo({ top: 0 });
}

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'busca') { busca = t.value; const pos = t.selectionStart; draw(); const n = $('#busca'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (t.dataset.cfg) { CFG[t.dataset.cfg] = t.value; salvarCfg(); if (t.dataset.cfg === 'nome') desenharTopo(); return; }
  if (t.dataset.seq) { const n = parseInt(t.value); if (n > 0) localStorage.setItem('fv_seq_' + t.dataset.seq, n - 1); return; }
  if (t.id === 'cliDoc') { t.value = fmtDoc(t.value); return; }
  if (!cur || modoCliente) return;
  if (t.dataset.f) {
    let v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.dataset.f === 'placa') { v = normPlaca(v); t.value = v; sugerirCliente(v); }
    if (t.dataset.f === 'tel') { v = fmtTel(v); t.value = v; }
    if (t.dataset.f === 'doc') { v = fmtDoc(v); t.value = v; }
    if (t.dataset.f === 'cep') { v = fmtCep(v); t.value = v; if (so(v).length === 8) buscarCep(so(v)); }
    if (t.dataset.f === 'km' || t.dataset.f === 'ano') { v = so(v); t.value = v; }
    setPath(cur, t.dataset.f, v);
    if (t.dataset.f === 'marca') { const dl = $('#listaModelos'); if (dl) dl.innerHTML = (MARCAS[v] || []).map(m => `<option value="${esc(m)}">`).join(''); }
    if (t.dataset.f.startsWith('orc.')) atualizarTotal();
    $('#erro') && ($('#erro').textContent = '');
  } else if (t.dataset.io) {
    const x = cur.itens[t.dataset.io]; if (x) x.obs = t.value;
  } else if (t.dataset.fl !== undefined) {
    cur.fotos[+t.dataset.fl].leg = t.value;
  } else if (t.dataset.ol !== undefined) {
    const l = cur.orc.linhas[+t.dataset.ol]; l[t.dataset.k] = t.value;
    const s = $('#sub-' + t.dataset.ol); if (s) s.textContent = brl((+l.q || 0) * (+l.v || 0));
    atualizarTotal();
  } else return;
  autosave();
});
function atualizarTotal() { const el = $('#total'); if (el) el.textContent = brl(totalOrc(cur)); }
function sugerirCliente(p) {
  const box = $('#sugestao'); if (!box) return;
  const o = p.length === 7 ? OS.filter(x => x.id !== cur.id && normPlaca(x.placa) === p).sort((a, b) => b.criado - a.criado)[0] : null;
  box.innerHTML = o ? `<button type="button" class="sugestao" data-a="autofill" data-id="${o.id}">${ICO.carro}<span>Este carro já veio em ${dataBR(o.criado)} (${esc(veiculo(o))}${o.cliente ? ', ' + esc(o.cliente) : ''}). <b>Toque para preencher os dados.</b></span></button>` : '';
}
// busca de endereço pelo CEP (precisa de internet)
async function buscarCep(cep) {
  if (!navigator.onLine) return;
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then(x => x.json());
    if (r.erro) return toast('CEP não encontrado', 'bad');
    if (!cur.endereco) { cur.endereco = [r.logradouro, r.localidade && r.localidade + '/' + r.uf].filter(Boolean).join(' - '); const el = $('#endereco'); if (el) el.value = cur.endereco; }
    if (!cur.bairro) { cur.bairro = r.bairro || ''; const el = $('#bairro'); if (el) el.value = cur.bairro; }
    autosave();
  } catch { /* sem internet */ }
}

document.addEventListener('change', async e => {
  const t = e.target, a = t.dataset.a;
  if (a === 'status') { cur.status = t.value; t.style.setProperty('--c', STATUS[t.value].c); await gravar(cur); toast('Situação atualizada: ' + STATUS[t.value].n); return; }
  if (t.dataset.seq) { draw(); toast('Numeração atualizada'); return; }
  if (t.type !== 'file' || !t.files.length) return;
  const files = [...t.files]; t.value = '';
  if (a === 'importar') { importar(files[0]); return; }
  if (a === 'logo') {
    const src = await comprimir(files[0], 400, 0.85); if (!src) return toast('Imagem inválida', 'bad');
    CFG.logo = src; if (salvarCfg()) { desenharTopo(); draw(); toast('Logo atualizada'); } return;
  }
  if (!cur) return;
  toast('Processando foto…');
  if (a === 'placafoto') { cur.placaFoto = await comprimir(files[0]); $('#placaMsg').textContent = '✅ Foto da placa salva'; autosave(); return; }
  for (const f of files) {
    const src = await comprimir(f); if (!src) continue;
    cur.fotos.push({ src, item: a === 'fotoItem' ? t.dataset.id : '', leg: '' });
  }
  autosave(); refazer(); toast('Foto adicionada ✔', 'ok');
});

async function importar(file) {
  try {
    const d = JSON.parse(await file.text());
    const lista = Array.isArray(d) ? d : d.os;
    if (!Array.isArray(lista)) throw new Error('formato');
    if (!(await perguntar(`Restaurar ${lista.length} OS desta cópia? OS com o mesmo código serão substituídas.`, 'Restaurar'))) return;
    for (const o of lista) if (o && o.id) await gravar(normalizar(o));
    if (d.config && (await perguntar('A cópia também tem os dados da empresa. Usar esses dados?', 'Usar'))) { CFG = Object.assign({}, CFG_PADRAO, d.config); salvarCfg(); desenharTopo(); }
    draw(); toast('Cópia restaurada ✔', 'ok');
  } catch { toast('Arquivo inválido', 'bad'); }
}
function exportarCSV() {
  const cols = [['OS', numOS], ['Serviço', r => SET(r).nome], ['Data', r => dataBR(r.criado)], ['Situação', r => STATUS[r.status]?.n || ''], ['Assinado', r => r.assinado ? `${r.assinado.nome} ${dataHoraBR(r.assinado.em)}` : ''],
    ['Cliente', r => r.cliente], ['CPF/CNPJ', r => r.doc], ['WhatsApp', r => r.tel], ['Endereço', r => r.endereco], ['Bairro', r => r.bairro], ['CEP', r => r.cep],
    ['Montadora', r => r.marca], ['Modelo', r => r.modelo], ['Ano', r => r.ano], ['Cor', r => r.cor], ['Placa', r => r.placa], ['Km entrada', r => r.km], ['Km saída', r => r.kmSaida],
    ['Serviços', r => r.servicos.join(' / ')], ['Avarias', r => itensDe(r).filter(i => r.itens[i.id]?.s === 'av').map(i => i.n).join(' / ')], ['Pertences', r => r.pertences],
    ['Total', r => totalOrc(r).toFixed(2).replace('.', ',')], ['Pagamento', r => r.orc.pag], ['Garantia', r => r.venda.garantia], ['Peça', r => r.venda.peca], ['Vendedor', r => r.venda.vendedor], ['Nº venda', r => r.venda.num], ['Técnico', r => r.tecnico], ['Observações', r => r.obs]];
  const cel = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const linhas = [cols.map(c => cel(c[0])).join(';'), ...[...OS].sort((a, b) => a.criado - b.criado).map(r => cols.map(([, f]) => cel(f(r))).join(';'))];
  baixar(new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }), `checklists-fv-${new Date().toISOString().slice(0, 10)}.csv`);
}

document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.zn[data-a]')) { e.preventDefault(); abrirSheet(e.target.dataset.id); }
  if (e.key === 'Escape') { if ($('#sheet')) { sheetId = null; fecharSheet(); refazer(); } $('#envio')?.remove(); $$('.modal.visor').forEach(m => m.remove()); }
});

let eventoInstalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); eventoInstalar = e; $('#cardInstalar')?.classList.remove('hide'); });

/* ---------- início ---------- */
async function lerLinkDoEndereco() {
  const h = location.hash;
  if (h.startsWith('#c=')) { // cliente abrindo o link
    try {
      const payload = await descompactar(h.slice(3));
      const r = dePayload(payload);
      modoCliente = { r, payload, ret: null, salvo: lerJSON('fv_cli_' + r.id, null) };
      if (modoCliente.salvo && modoCliente.salvo.em < (payload._env || 0)) modoCliente.salvo = null; // loja reenviou
      document.title = `Checklist ${numOS(r)} | ${empDe(r).nome}`;
      return true;
    } catch (e) {
      console.error(e);
      app.innerHTML = `<section class="card"><h1>Link incompleto</h1><p class="mut">Não foi possível abrir este checklist. Peça para a loja enviar o link de novo.</p></section>`;
      document.body.dataset.modo = 'cliente';
      return 'erro';
    }
  }
  if (h.startsWith('#r=')) { // loja recebendo a confirmação
    const codigo = h.slice(3);
    history.replaceState(null, '', location.pathname);
    return registrarRetorno(codigo).then(ok => (ok ? 'feito' : false));
  }
  return false;
}
(async function iniciar() {
  desenharTopo();
  const cliente = location.hash.startsWith('#c=');
  if (!cliente) await iniciarBanco();
  const r = await lerLinkDoEndereco();
  if (r === 'erro' || r === 'feito') return;
  draw();
})();
window.addEventListener('hashchange', async () => {
  if (/^#[cr]=/.test(location.hash)) { modoCliente = null; if (!idb && !location.hash.startsWith('#c=')) await iniciarBanco(); const r = await lerLinkDoEndereco(); if (r !== 'erro' && r !== 'feito') draw(); }
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
