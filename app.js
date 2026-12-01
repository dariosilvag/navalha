/* Navalha · agendamento de barbearia (demonstração).
   Dois lados no mesmo app: a página do cliente (agendar e pagar) e o painel da barbearia.
   O que o cliente agenda e paga aparece na hora no painel, porque os dois usam os mesmos dados (dados.js).
   Pagamentos são SIMULADOS: o QR Code segue o padrão do Pix, mas a chave é fictícia e nenhum dinheiro é movimentado. */
(function () {
  'use strict';
  const Dd = window.Dados; Dd.carregar();
  const db = () => Dd.db;
  const COR_EQ = { b1: '#171513', b2: '#6A635B', b3: '#9C7023', b4: '#3A342E' };
  Dd.db.equipe.forEach((b) => { if (COR_EQ[b.id]) b.cor = COR_EQ[b.id]; });
  const S = { modo: 'cliente', tab: 'agenda', res: { passo: 1 }, agDia: Dd.hoje(), busca: '', filtroCli: 'todos', caixaPer: 'mes' };
  try { const o = JSON.parse(sessionStorage.getItem('nv.s') || '{}'); if (o.modo) S.modo = o.modo; if (o.tab) S.tab = o.tab; } catch (e) { /* ok */ }
  if (['servicos', 'avaliacoes'].indexOf(S.tab) >= 0) S.tab = 'ajustes';

  /* ---------------- utilitários ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const money = (v) => { v = Math.round((Number(v) || 0) * 100) / 100; return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  const hoje = Dd.hoje, br = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '');
  const DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], DSEML = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const diaLongo = (iso, mai) => { const d = Dd.difDias(hoje(), iso), t = (d === 0 ? 'hoje, ' : d === 1 ? 'amanhã, ' : '') + DSEML[Dd.dsem(iso)] + ', ' + Number(iso.slice(8)) + ' de ' + MES[Number(iso.slice(5, 7)) - 1]; return mai ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
  const primeiro = (n) => String(n || '').split(' ')[0];
  const dig = (t) => String(t || '').replace(/\D/g, '');
  const wa = (tel, txt) => 'https://wa.me/' + (tel ? (dig(tel).length <= 11 ? '55' : '') + dig(tel) : '') + '?text=' + encodeURIComponent(txt);
  const serv = (id) => db().servicos.find((s) => s.id === id) || { nome: '?', preco: 0, dur: 30 };
  const barb = (id) => db().equipe.find((b) => b.id === id) || { nome: '?', cor: '#999' };
  const cli = (id) => db().clientes.find((c) => c.id === id) || { nome: 'Cliente', tel: '' };
  const plano = (id) => db().planos.find((p) => p.id === id);
  const cfgP = () => db().config.pagamento, cfgF = () => db().config.fidelidade;
  const ativos = () => db().agendamentos.filter((a) => a.status !== 'cancelado');
  const durTxt = (m) => (m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'min' : '') : m + ' min');
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3000); }
  function salvar(msg) { Dd.salvar(); if (msg) toast(msg); }
  const notaMedia = () => { if (db().loja.nota) return db().loja.nota; const r = db().avaliacoes; return r.length ? (r.reduce((s, x) => s + x.nota, 0) / r.length) : 0; };
  const nAval = () => db().loja.nAval || db().avaliacoes.length;
  const estrelas = (n) => '<span class="stars" aria-label="' + n + ' de 5">' + '★★★★★'.slice(0, Math.round(n)) + '<i>' + '★★★★★'.slice(0, 5 - Math.round(n)) + '</i></span>';
  const VIA = { pix: 'no Pix', cartao: 'no cartão', credito: 'com crédito', applepay: 'com Apple Pay', googlepay: 'com Google Pay' };
  const viaTxt = (v) => VIA[v] || 'no Pix';
  /* preço e duração do serviço com aquele barbeiro (cada barbeiro pode ter sua tabela) */
  const pr = (sid, bid) => Dd.precoDe(typeof sid === 'string' ? serv(sid) : sid, bid);
  const faz = (sid, bid) => !!pr(sid, bid);
  const faixa = (s) => { if (!s.precos) return money(s.preco); const v = Object.values(s.precos).map((x) => x[0]), a = Math.min(...v), b = Math.max(...v); return a === b ? money(a) : 'a partir de ' + money(a); };
  const comPreco = (s, bid) => Object.assign({}, s, pr(s, bid) || {});
  const falta = (a) => (a.pagoTipo === 'clube' ? 0 : Math.max(0, a.preco - (a.desconto || 0) - (a.pago || 0)));
  const faltasDe = (cid) => db().agendamentos.filter((a) => a.cliente === cid && a.status === 'faltou').length;
  const minutosAte = (a) => Dd.difDias(hoje(), a.data) * 1440 + Dd.mh(a.hora) - Dd.minAgora();

  const P = {
    agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', clientes: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5 6-5s5.4 1.6 6 5"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16 14.6c2.6.1 4.3 1.6 4.8 4.4"/>',
    caixa: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>', clube: '<path d="M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.4 7.2 17.9l.9-5.4-3.9-3.8 5.4-.8z"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    wa: '<path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9.2 8.6c.2-.5.5-.6.8-.6h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c.4.9 1.2 1.8 2.2 2.3l.6-.6c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.6 0 1-.8 1.8-1.9 1.8-3 0-5.6-2.6-5.6-5.6 0-.3.1-.5.2-.7z"/>',
    voltar: '<path d="M15 5l-7 7 7 7"/>', prox: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', mais: '<path d="M12 5v14M5 12h14"/>',
    relogio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>', busca: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>', loja: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 11.5V20h13v-8.5M10 20v-5h4v5"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v4M10 15h4"/>', volta: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
    pix: '<path d="M12 2.8l3.4 3.4-3.4 3.4-3.4-3.4zM12 14.4l3.4 3.4-3.4 3.4-3.4-3.4zM2.8 12l3.4-3.4L9.6 12l-3.4 3.4zM14.4 12l3.4-3.4 3.4 3.4-3.4 3.4z"/>', cartao: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
    escudo: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.4-7.5 9.5-4.3-1.1-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.4"/>', copiar: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    presente: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8c-1.5-3.5-5.5-4-5.5-1.5S10 8 12 8zm0 0c1.5-3.5 5.5-4 5.5-1.5S14 8 12 8z"/>', fila: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="17" r="3"/>', celular: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>', lua: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', subir: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>'
  };
  const ic = (n, c) => '<svg class="i' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || '') + '</svg>';
  const av = (b, g) => '<span class="av' + (g ? ' g' : '') + '" style="background:' + b.cor + '">' + esc(b.nome[0]) + '</span>';

  const CAPA = '<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2622"/><stop offset="1" stop-color="#141210"/></linearGradient></defs><rect width="400" height="170" fill="url(#cg)"/>' +
    '<rect x="70" y="40" width="260" height="130" fill="#221E1A"/><rect x="70" y="40" width="260" height="26" fill="#C8963E"/><text x="200" y="58" text-anchor="middle" font-family="Georgia,serif" font-size="15" font-weight="700" fill="#141210" letter-spacing="3">BARBEARIA</text>' +
    '<rect x="88" y="80" width="105" height="90" fill="#2E2925" opacity=".55"/><rect x="207" y="80" width="105" height="90" fill="#2E2925" opacity=".55"/><rect x="88" y="80" width="105" height="90" fill="none" stroke="#C8963E" stroke-width="2"/><rect x="207" y="80" width="105" height="90" fill="none" stroke="#C8963E" stroke-width="2"/>' +
    '<g transform="translate(118 108)"><rect x="0" y="22" width="44" height="8" rx="2" fill="#2E2925"/><rect x="6" y="2" width="32" height="22" rx="6" fill="#3A342E"/><rect x="18" y="30" width="8" height="24" fill="#888"/></g><g transform="translate(238 108)"><rect x="0" y="22" width="44" height="8" rx="2" fill="#2E2925"/><rect x="6" y="2" width="32" height="22" rx="6" fill="#3A342E"/><rect x="18" y="30" width="8" height="24" fill="#888"/></g>' +
    [40, 346].map((x) => '<g transform="translate(' + x + ' 60)"><rect x="0" y="0" width="14" height="100" rx="7" fill="#fff"/><path d="M0 10 14 0M0 30 14 20M0 50 14 40M0 70 14 60M0 90 14 80" stroke="#C8963E" stroke-width="5"/><path d="M0 20 14 10M0 40 14 30M0 60 14 50M0 80 14 70" stroke="#171513" stroke-width="5"/><rect x="-3" y="-6" width="20" height="8" rx="3" fill="#C8963E"/><rect x="-3" y="98" width="20" height="8" rx="3" fill="#C8963E"/></g>').join('') + '</svg>';

  const MK_ESCUDO = '<svg viewBox="0 0 100 116" aria-hidden="true"><defs><linearGradient id="mkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2D27A"/><stop offset=".55" stop-color="#C8963E"/><stop offset="1" stop-color="#8F6420"/></linearGradient></defs><path d="M50 3 93 15v38c0 30-19 51-43 60C26 104 7 83 7 53V15z" fill="url(#mkg)"/><path d="M50 10 86 20v33c0 25-15.5 43.5-36 52C29.5 96.5 14 78 14 53V20z" fill="none" stroke="#6E4C17" stroke-opacity=".55" stroke-width="1.6"/><text x="50" y="74" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-weight="700" font-size="58" fill="#B3262B" stroke="#F6E2A8" stroke-width="1.4" paint-order="stroke">K</text><path d="M28 85h16M56 85h16" stroke="#6E4C17" stroke-width="1.3"/><path d="M50 81.2l1.2 2.5 2.7.3-2 1.8.6 2.7-2.5-1.4-2.5 1.4.6-2.7-2-1.8 2.7-.3z" fill="#6E4C17"/><text x="50" y="99" text-anchor="middle" font-family="Georgia,serif" font-size="9.5" font-weight="700" letter-spacing="1.5" fill="#6E4C17">1994</text></svg>';
  const CAPA_MK = '<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="mkr" cx=".72" cy=".42" r=".7"><stop offset="0" stop-color="#2A241C"/><stop offset="1" stop-color="#0E0D0C"/></radialGradient></defs><rect width="400" height="170" fill="url(#mkr)"/><path d="M0 150h400" stroke="#C8963E" stroke-opacity=".25"/></svg>';
  const capaHtml = () => Dd.perfil === 'mrkarol' ? '<div class="capa mk">' + CAPA_MK + '<div class="mk-escudo">' + MK_ESCUDO + '</div>' : '<div class="capa">' + CAPA;
  /* ---------------- regras de pagamento, clube e fidelidade ---------------- */
  function usosClube(c) {
    const m = hoje().slice(0, 7);
    return db().agendamentos.filter((a) => a.cliente === c.id && a.pagoTipo === 'clube' && a.status !== 'cancelado' && a.status !== 'aguardando' && a.data.slice(0, 7) === m).length;
  }
  function clubeCobre(c, sid) {
    if (!c || !c.clube || c.clube.status !== 'ativo') return null;
    const p = plano(c.clube.plano); if (!p || p.servicos.indexOf(sid) < 0) return null;
    const u = usosClube(c); if (p.limite && u >= p.limite) return { p, u, esgotado: true };
    return { p, u };
  }
  /* opções de pagamento para este cliente e serviço, já com as regras da barbearia */
  function opcoes(c, s) {
    const cfg = cfgP(), out = [], credito = (c && c.credito) || 0, nf = c ? faltasDe(c.id) : 0, novo = !c || !db().agendamentos.some((a) => a.cliente === c.id && a.status === 'concluido');
    const cl = clubeCobre(c, s.id);
    if (cl && !cl.esgotado) out.push({ k: 'clube', tit: 'Incluso no seu ' + cl.p.nome, sub: (cl.p.limite ? 'Você usou ' + cl.u + ' de ' + cl.p.limite + ' este mês' : 'Plano ilimitado') + ' · nada a pagar', agora: 0 });
    if (cfg.ativo) {
      const tot = Math.round(s.preco * (1 - cfg.descontoPix / 100) * 100) / 100;
      out.push({ k: 'total', tit: 'Pagar agora · ' + money(Math.max(0, tot - credito)), sub: (cfg.descontoPix ? cfg.descontoPix + '% de desconto (' + money(s.preco) + ' → ' + money(tot) + ') · Pix, cartão, Apple Pay ou Google Pay' : 'Pix, cartão, Apple Pay ou Google Pay') + (credito ? ' · usa seu crédito de ' + money(Math.min(credito, tot)) : ''), agora: Math.max(0, tot - credito), desconto: s.preco - tot, tag: cfg.descontoPix ? cfg.descontoPix + '% off' : '' });
      if (cfg.sinal && cfg.sinal < s.preco) out.push({ k: 'sinal', tit: 'Pagar só o sinal · ' + money(Math.max(0, cfg.sinal - credito)), sub: 'O resto (' + money(s.preco - cfg.sinal) + ') você paga na barbearia', agora: Math.max(0, cfg.sinal - credito) });
    }
    let motivo = '';
    if (!cfg.permitirLocal) motivo = 'Esta barbearia confirma horários só com pagamento antecipado.';
    else if (cfg.ativo && cfg.sinalFaltas && nf >= cfg.sinalFaltas) motivo = 'Como houve ' + nf + ' faltas sem aviso, este horário pede sinal.';
    else if (cfg.ativo && cfg.sinalNovos && novo) motivo = 'Para a primeira visita, a barbearia pede sinal.';
    if (!(cl && !cl.esgotado)) out.push({ k: 'local', tit: 'Pagar na barbearia', sub: motivo || 'Pix, cartão ou dinheiro no dia', agora: 0, bloqueado: !!motivo && cfg.ativo });
    return out;
  }
  function carimbos(c) { const n = db().agendamentos.filter((a) => a.cliente === c.id && a.status === 'concluido').length, m = cfgF().meta; return { n, tem: n % m, meta: m, premios: Math.floor(n / m) }; }
  function cartaoFid(c) {
    if (!cfgF().ativo || !c) return '';
    const k = carimbos(c);
    return '<div class="fid"><div class="fid-h">' + ic('presente') + '<div><b>Cartão fidelidade</b><small>A cada ' + k.meta + ' atendimentos, ' + esc(cfgF().premio.toLowerCase()) + '</small></div><span>' + k.tem + '/' + k.meta + '</span></div><div class="selos">' + Array.from({ length: k.meta }, (_, i) => '<i class="' + (i < k.tem ? 'on' : '') + (i === k.meta - 1 ? ' last' : '') + '">' + (i === k.meta - 1 ? ic('presente') : i < k.tem ? ic('ok') : '') + '</i>').join('') + '</div>' + (k.tem === k.meta - 1 ? '<p class="note">Falta 1! O próximo é por nossa conta.</p>' : '') + '</div>';
  }


  /* ---------------- mensagens automáticas no WhatsApp ----------------
     Na demonstração, as mensagens são registradas e mostradas na tela. Na versão real, saem pela API oficial do WhatsApp (Meta). */
  const MSG_TIPOS = [
    ['confirmacao', 'Confirmação do agendamento', 'Na hora em que o cliente agenda (e paga)', 'Olá, {nome}! Seu horário na {loja} está confirmado ✅\n{servico} com {barbeiro}\n{data} às {hora}\n{pagamento}\nPrecisa remarcar? É só responder esta mensagem.'],
    ['remarcacao', 'Aviso de remarcação', 'Quando o horário muda', '{nome}, seu horário na {loja} foi remarcado ✅\n{servico} com {barbeiro}\n{data} às {hora}\n{pagamento}'],
    ['lembrete24', 'Lembrete na véspera', 'No dia anterior, às 18h', 'Oi, {nome}! Amanhã às {hora} você tem {servico} com {barbeiro} na {loja}. Responda 1 para confirmar ou 2 para remarcar. 💈'],
    ['lembrete2h', 'Lembrete 2 horas antes', '2 horas antes do horário', '{nome}, seu horário é daqui a pouco, às {hora}, com {barbeiro}. Até já! 💈'],
    ['pos', 'Agradecimento e avaliação', 'Logo depois do atendimento', 'Valeu pela visita, {nome}! Gostou do atendimento com o {barbeiro}? Deixe sua avaliação no Google, ajuda muito a barbearia: {google}\nCartão fidelidade: {selos}.'],
    ['cancelamento', 'Aviso de cancelamento', 'Quando um horário é cancelado', '{nome}, seu horário de {data} às {hora} foi cancelado. {credito}Para marcar de novo: {link}'],
    ['retorno', 'Convite para voltar', 'Quando o cliente passa de 30 dias sem vir', 'Fala, {nome}! Já faz um tempo desde o seu último corte na {loja}. Bora agendar? Pague no Pix e ganhe {desconto}% de desconto: {link}']
  ];
  function cfgM() {
    const c = db().config;
    if (!c.mensagens) { c.mensagens = {}; MSG_TIPOS.forEach((t) => (c.mensagens[t[0]] = { ativo: true, txt: t[3] })); }
    MSG_TIPOS.forEach((t) => { if (!c.mensagens[t[0]]) c.mensagens[t[0]] = { ativo: true, txt: t[3] }; });
    return c.mensagens;
  }
  const linkAg = () => location.host + (Dd.perfil === 'mrkarol' ? '/mrkarol' : '');
  function pagTxt(a) {
    if (a.pagoTipo === 'clube') return 'Incluso no seu Clube.';
    if (a.pagoTipo === 'total') return 'Pago: ' + money(a.pago) + ' ' + viaTxt(a.pagoVia) + '.';
    if (a.pagoTipo === 'sinal') return 'Sinal de ' + money(a.pago) + ' pago. Falta ' + money(falta(a)) + ' no dia.';
    return 'Valor: ' + money(a.preco) + ', pago na barbearia.';
  }
  function montarMsg(tipo, a, c, extra) {
    const t = cfgM()[tipo].txt, k = c ? carimbos(c) : { tem: 0, meta: 10 };
    const v = { nome: primeiro(c && c.nome), loja: db().loja.nome, servico: a ? serv(a.servico).nome : '', barbeiro: a ? primeiro(barb(a.barbeiro).nome) === 'Mr.' ? barb(a.barbeiro).nome : primeiro(barb(a.barbeiro).nome) : '', data: a ? diaLongo(a.data) : '', hora: a ? a.hora : '', pagamento: a ? pagTxt(a) : '', link: linkAg(), google: db().loja.google || linkAg(), selos: k.tem + ' de ' + k.meta, desconto: cfgP().descontoPix, credito: (extra && extra.credito) ? 'Os ' + money(extra.credito) + ' pagos viraram crédito para o próximo horário. ' : '' };
    return t.replace(/\{(\w+)\}/g, (m, x) => (x in v ? v[x] : m));
  }
  function enviarMsg(tipo, a, c, extra) {
    if (!cfgM()[tipo] || !cfgM()[tipo].ativo) return null;
    c = c || (a && cli(a.cliente)); if (!c) return null;
    const m = { id: Dd.rid(), tipo, cliente: c.id, ag: a ? a.id : '', txt: montarMsg(tipo, a, c, extra), em: Date.now() };
    db().mensagens = [m].concat(db().mensagens || []).slice(0, 300);
    return m;
  }
  /* histórico inicial da demonstração (gerado a partir da agenda do dia) */
  function semearMsgs() {
    if (db().mensagens) return;
    const out = [], agora = Date.now(), ag = db().agendamentos, add = (tipo, a, min) => { const c = cli(a.cliente); out.push({ id: Dd.rid(), tipo, cliente: c.id, ag: a.id, txt: montarMsg(tipo, a, c), em: agora - min * 60000 }); };
    ag.filter((a) => a.data === hoje() && a.status === 'concluido').slice(-8).forEach((a, i) => add('pos', a, 20 + i * 37));
    ag.filter((a) => a.data === Dd.dia(1) && a.status !== 'cancelado').slice(0, 10).forEach((a, i) => { add('lembrete24', a, 5 + i); a.lembrado = true; });
    ag.filter((a) => a.data > hoje() && a.origem === 'online' && a.status !== 'cancelado').slice(0, 8).forEach((a, i) => add('confirmacao', a, 60 + i * 53));
    db().mensagens = out.sort((x, y) => y.em - x.em); Dd.salvar();
  }
  const MSG_NOME = {}; MSG_TIPOS.forEach((t) => (MSG_NOME[t[0]] = t[1]));
  const bolha = (m) => '<div class="zap"><div class="zap-h">' + ic('wa') + '<b>' + esc(db().loja.nome) + '</b><small>agora</small></div><p>' + esc(m.txt).replace(/\n/g, '<br>') + '</p></div>';


  /* ---------------- horários especiais, feriados e folgas ---------------- */
  const excs = () => db().excecoes || (db().excecoes = []);
  function avisoDia(d) {
    const e = excs().filter((x) => d >= x.de && d <= (x.ate || x.de)); if (!e.length) return '';
    return e.map((x) => x.barbeiro === 'todos' ? (x.tipo === 'fechado' ? 'Fechado: ' + x.motivo : 'Horário especial das ' + x.ini + ' às ' + x.fim + ': ' + x.motivo) : barb(x.barbeiro).nome + (x.tipo === 'fechado' ? ' não atende neste dia' : ' atende das ' + x.ini + ' às ' + x.fim) + (x.motivo ? ' (' + x.motivo.toLowerCase() + ')' : '')).join(' · ');
  }
  const descExc = (x) => (x.barbeiro === 'todos' ? (x.tipo === 'fechado' ? 'Barbearia fechada' : 'Barbearia aberta das ' + x.ini + ' às ' + x.fim) : barb(x.barbeiro).nome + (x.tipo === 'fechado' ? ' de folga' : ' das ' + x.ini + ' às ' + x.fim));
  const periodo = (x) => (x.ate && x.ate !== x.de ? br(x.de) + ' a ' + br(x.ate) : DSEM[Dd.dsem(x.de)] + ', ' + br(x.de));
  function avisosHtml() {
    const fut = excs().filter((x) => (x.ate || x.de) >= hoje() && x.de <= Dd.dia(45)).sort((a, b) => (a.de < b.de ? -1 : 1));
    return fut.length ? '<div class="avisos"><b>Avisos</b>' + fut.map((x) => '<p>' + ic('sino') + '<span><b>' + periodo(x) + '</b> · ' + esc(descExc(x)) + (x.motivo ? ' · ' + esc(x.motivo) : '') + '</span></p>').join('') + '</div>' : '';
  }
  function afetados(x) {
    return db().agendamentos.filter((a) => (a.status === 'agendado' || a.status === 'confirmado') && a.data >= x.de && a.data <= (x.ate || x.de) && (x.barbeiro === 'todos' || x.barbeiro === a.barbeiro) && (x.tipo === 'fechado' || Dd.mh(a.hora) < Dd.mh(x.ini) || Dd.mh(a.hora) + a.dur > Dd.mh(x.fim)));
  }
  function folhaExcecao() {
    folha('<h2>Horário especial, feriado ou folga</h2><form data-form="excecao"><div class="fg">' +
      '<label class="f w12"><span>O que vai acontecer</span><select name="tipo"><option value="fechado">Fechar (feriado, folga, férias)</option><option value="aberto">Abrir em horário especial</option></select></label>' +
      '<label class="f w12"><span>Para quem</span><select name="barbeiro"><option value="todos">Toda a barbearia</option>' + db().equipe.map((b) => '<option value="' + b.id + '">' + esc(b.nome) + '</option>').join('') + '</select></label>' +
      '<label class="f w6"><span>De</span><input type="date" name="de" required value="' + Dd.dia(1) + '"></label><label class="f w6"><span>Até</span><input type="date" name="ate" value="' + Dd.dia(1) + '"></label>' +
      '<label class="f w6 so-ab"><span>Abre às</span><input type="time" name="ini" value="09:00" step="900"></label><label class="f w6 so-ab"><span>Fecha às</span><input type="time" name="fim" value="14:00" step="900"></label>' +
      '<label class="f w12"><span>Motivo (aparece para o cliente)</span><input name="motivo" placeholder="Ex.: Feriado, Férias, Semana do Natal"></label></div><div class="acts"><button class="btn primary block">Salvar</button></div></form>');
  }


  /* ---------------- promoção em horário vazio ---------------- */
  const cfgPr = () => db().config.promo || (db().config.promo = { ativo: false, desconto: 15, dias: [2, 3], ate: '12:00' });
  function promoDe(data, hora) { const p = cfgPr(); return p.ativo && p.desconto && p.dias.indexOf(Dd.dsem(data)) >= 0 && Dd.mh(hora) < Dd.mh(p.ate) ? p.desconto : 0; }
  const promoTxt = () => { const p = cfgPr(); return p.dias.map((d) => DSEM[d]).join(', ').replace(/, ([^,]*)$/, ' e $1') + ' até ' + p.ate.replace(':00', 'h'); };
  const promoLegenda = (d) => (slots(d).some((t) => promoDe(d, t.hora)) ? '<p class="promo-l">' + ic('presente') + '<span>Horários marcados com <b>−' + cfgPr().desconto + '%</b> saem mais baratos.</span></p>' : '');
  const comPromo = (sp, pct) => (pct ? Object.assign({}, sp, { preco: Math.round(sp.preco * (1 - pct / 100) * 100) / 100, precoCheio: sp.preco }) : sp);

  /* ================================================================ CLIENTE ================================================================ */
  function aberto() {
    const m = Dd.minAgora(), ts = db().equipe.map((b) => Dd.expediente(b.id, hoje())).filter(Boolean);
    if (!ts.length) return { ab: false, txt: 'Fechado hoje' };
    const ini = Math.min(...ts.map((x) => Dd.mh(x.ini))), fim = Math.max(...ts.map((x) => Dd.mh(x.fim)));
    return m >= ini && m < fim ? { ab: true, txt: 'Aberto agora · fecha às ' + Dd.hm(fim) } : { ab: false, txt: m < ini ? 'Abre às ' + Dd.hm(ini) : 'Fechado agora · abre amanhã' };
  }
  function viewCliente() {
    const L = db().loja, R = S.res, ab = aberto(), nm = notaMedia(), cfg = cfgP();
    const meus = db().agendamentos.filter((a) => a.meu && ['cancelado', 'aguardando'].indexOf(a.status) < 0 && a.data >= hoje()).sort((a, b) => (a.data + a.hora < b.data + b.hora ? -1 : 1));
    let h = capaHtml() + '<div class="capa-tx"><h1>' + esc(L.nome) + '</h1><p>' + estrelas(nm) + ' <b>' + nm.toFixed(1).replace('.', ',') + '</b> · ' + nAval() + ' avaliações</p></div></div>';
    h += '<div class="loja-info"><span class="' + (ab.ab ? 'ab' : 'fe') + '">' + ic('relogio') + ab.txt + '</span><span>' + ic('pin') + esc(L.end) + '</span>' + (cfg.ativo ? '<span class="pg">' + ic('pix') + 'Pague ao agendar: Pix, cartão, Apple Pay ou Google Pay' + '</span>' : '') + (cfgPr().ativo ? '<span class="pg">' + ic('presente') + cfgPr().desconto + '% off ' + promoTxt() + '</span>' : '') + '</div>';
    if (meus.length) h += '<section class="card"><div class="ch"><h2>Seus horários</h2></div>' + meus.map((a) => '<div class="meu"><div><b>' + esc(serv(a.servico).nome) + ' com ' + esc(barb(a.barbeiro).nome) + '</b><small>' + diaLongo(a.data) + ' às ' + a.hora + '</small><small class="pgs">' + rotuloPag(a) + '</small></div><div class="meu-b"><button class="btn sm" data-act="remarcar-meu" data-id="' + a.id + '">Remarcar</button><button class="btn sm" data-act="cancelar-meu" data-id="' + a.id + '">Cancelar</button></div></div>').join('') + '</section>';
    h += '<section class="card book" id="agendar"><div class="passos">' + ['Serviço', 'Profissional', 'Horário', 'Pagamento'].map((t, i) => { const p = Math.min(R.passo, 4), fim = R.passo === 7; return '<span class="' + (p === i + 1 && !fim ? 'on' : p > i + 1 || fim ? 'feito' : '') + '"><i>' + (p > i + 1 || fim ? ic('ok') : i + 1) + '</i>' + t + '</span>'; }).join('') + '</div>' + passo() + '</section>';
    if (db().planos.length) h += '<section class="card clube-c"><div class="ch"><h2>' + ic('clube') + 'Clube ' + esc(L.nome.replace('Barbearia ', '')) + '</h2><span class="note">assinatura mensal</span></div><p class="note pad0">Pague uma vez por mês no Pix Automático e agende sem pagar nada na hora. Cancele quando quiser pelo app do seu banco.</p><div class="planos">' +
      db().planos.map((p, i) => '<div class="plano' + (i === 1 ? ' dest' : '') + '">' + (i === 1 ? '<span class="pop">mais escolhido</span>' : '') + '<b>' + esc(p.nome) + '</b><div class="pp">' + money(p.preco) + '<small>/mês</small></div><small>' + esc(p.desc) + '</small>' + economia(p) + '<button class="btn ' + (i === 1 ? 'primary' : '') + ' sm" data-act="assinar" data-id="' + p.id + '">Assinar</button></div>').join('') + '</div></section>';
    h += '<section class="card"><div class="ch"><h2>Equipe</h2></div><div class="equipe">' + db().equipe.map((b) => '<div class="eq">' + av(b, true) + '<b>' + esc(b.nome) + '</b><small>' + esc(b.esp) + '</small><small class="nt">★ ' + b.nota.toFixed(1).replace('.', ',') + '</small></div>').join('') + '</div></section>';
    h += '<section class="card"><div class="ch"><h2>Avaliações</h2><span class="note">' + nm.toFixed(1).replace('.', ',') + ' de 5</span></div>' + db().avaliacoes.slice(0, 4).map((r) => '<div class="rev"><div class="rev-h"><b>' + esc(primeiro(r.cliente)) + '</b>' + estrelas(r.nota) + '<small>' + br(r.data) + ' · com ' + esc(barb(r.barbeiro).nome) + '</small></div><p>' + esc(r.txt) + '</p></div>').join('') + '</section>';
    h += '<section class="card pad sobre"><h2>Funcionamento e regras</h2><ul>' + [1, 2, 3, 4, 5, 6, 0].map((d) => { const ts = db().equipe.filter((b) => b.dias.indexOf(d) >= 0); return '<li' + (d === Dd.dsem(hoje()) ? ' class="hj"' : '') + '><span>' + DSEML[d] + '</span><b>' + (ts.length ? Dd.hm(Math.min(...ts.map((b) => Dd.mh(b.ini)))) + ' às ' + Dd.hm(Math.max(...ts.map((b) => Dd.mh(b.fim)))) : 'fechado') + '</b></li>'; }).join('') + '</ul>' + avisosHtml() + '<p class="note">' + politicaTxt() + '</p></section>';
    return h;
  }
  function economia(p) { const e = (p.ref || 0) - p.preco; return e > 0 ? '<small class="eco">Economia de ' + (db().servicos.some((x) => x.precos) ? 'até ' : '') + money(e) + (p.semana ? ' indo 1× por semana' : '') + '</small>' : ''; }
  function politicaTxt() { const c = cfgP(); return c.ativo ? 'Cancelou com pelo menos ' + c.horasCancelar + ' h de antecedência? O valor pago vira crédito na hora para o próximo horário. Faltas sem aviso: o sinal fica com a barbearia.' + (c.sinalFaltas ? ' Depois de ' + c.sinalFaltas + ' faltas, o agendamento pede sinal.' : '') : esc(db().loja.politicaFalta); }
  function rotuloPag(a) {
    if (a.pagoTipo === 'clube') return ic('clube') + 'Incluso no Clube';
    if (a.pagoTipo === 'total') return ic('ok') + 'Pago ' + money(a.pago) + ' ' + viaTxt(a.pagoVia);
    if (a.pagoTipo === 'sinal') return ic('ok') + 'Sinal de ' + money(a.pago) + ' pago · falta ' + money(falta(a));
    return 'Pagar ' + money(a.preco) + ' na barbearia';
  }
  function passo() {
    const R = S.res;
    if (R.passo === 1) return '<div class="lista-serv">' + db().servicos.filter((s) => s.ativo).map((s) => '<button class="sv" data-act="r-serv" data-id="' + s.id + '"><div><b>' + esc(s.nome) + '</b><small>' + esc(s.desc) + '</small><small class="dur">' + ic('relogio') + durTxt(s.dur) + '</small></div><span class="pr">' + faixa(s) + '</span></button>').join('') + '</div>';
    const s = serv(R.servico);
    const bAtual = R.barbeiroFinal || (R.barbeiro !== 'qualquer' && R.barbeiro), sAt = bAtual ? comPromo(comPreco(s, bAtual), R.hora && !R.remarcar ? R.promo : 0) : null;
    const resumo = '<div class="resumo">' + (R.remarcar ? '<span class="rem">Remarcando</span>' : '') + '<span>' + esc(s.nome) + (R.remarcar ? '' : ' · ' + (sAt ? (sAt.precoCheio ? '<s>' + money(sAt.precoCheio) + '</s> ' : '') + money(sAt.preco) : faixa(s))) + '</span>' + (R.barbeiro ? '<span>' + (R.barbeiro === 'qualquer' && !R.barbeiroFinal ? 'Sem preferência' : esc(barb(R.barbeiroFinal || R.barbeiro).nome)) + '</span>' : '') + (R.hora ? '<span>' + br(R.data) + ' às ' + R.hora + '</span>' : '') + (R.passo < 6 ? '<button class="lk" data-act="r-volta">' + ic('voltar') + 'Voltar</button>' : '') + '</div>';
    if (R.passo === 2) {
      return resumo + '<div class="lista-bar"><button class="bb" data-act="r-barb" data-id="qualquer"><span class="av g qq">' + ic('clientes') + '</span><div><b>Sem preferência</b><small>O primeiro horário livre</small></div></button>' +
        db().equipe.filter((b) => faz(s, b.id)).map((b) => { const pb = pr(s, b.id), prox = proxLivre(b.id, pb.dur); return '<button class="bb" data-act="r-barb" data-id="' + b.id + '">' + av(b, true) + '<div><b>' + esc(b.nome) + '</b><small>' + esc(b.esp) + ' · ★ ' + b.nota.toFixed(1).replace('.', ',') + '</small><small class="pb">' + money(pb.preco) + ' · ' + durTxt(pb.dur) + '</small><small class="lv">' + (prox ? 'Próximo livre: ' + (prox.data === hoje() ? 'hoje' : prox.data === Dd.dia(1) ? 'amanhã' : DSEM[Dd.dsem(prox.data)] + ' ' + br(prox.data)) + ' às ' + prox.hora : 'Sem horários') + '</small></div></button>'; }).join('') + '</div>';
    }
    if (R.passo === 3) {
      const dias = Array.from({ length: 28 }, (_, i) => Dd.dia(i));
      if (!R.data) R.data = (dias.find((d) => slots(d).length) || dias[0]);
      const sl = slots(R.data), grupos = [['Manhã', 0, 720], ['Tarde', 720, 1080], ['Noite', 1080, 1440]];
      const fechadoDia = (d) => !db().equipe.some((b) => Dd.expediente(b.id, d));
      const naFila = (db().espera || []).filter((e) => e.data === R.data && e.ativo).length;
      return resumo + '<div class="dias">' + dias.map((d) => { const n = slots(d).length, fe = fechadoDia(d); return '<button class="dd' + (d === R.data ? ' on' : '') + (n ? '' : ' off') + '" data-act="r-dia" data-v="' + d + '"' + (fe ? ' disabled' : '') + '><small>' + (d === hoje() ? 'hoje' : DSEM[Dd.dsem(d)]) + '</small><b>' + Number(d.slice(8)) + '</b><small>' + (fe ? 'fechado' : n ? n + ' vagas' : 'lotado') + '</small>' + (function () { const e = excs().filter((x) => d >= x.de && d <= (x.ate || x.de) && (x.barbeiro === 'todos' || R.barbeiro === 'qualquer' || x.barbeiro === R.barbeiro)); return e.length ? '<em class="dd-a">' + (fe ? 'fechado' : e.some((x) => x.tipo === 'aberto') ? 'especial' : 'folga') + '</em>' : ''; })() + '</button>'; }).join('') + '</div>' +
        '<p class="dia-l">' + diaLongo(R.data, true) + '</p>' + (avisoDia(R.data) ? '<p class="aviso-d">' + ic('sino') + esc(avisoDia(R.data)) + '</p>' : '') + promoLegenda(R.data) + (sl.length ? grupos.map((g) => { const x = sl.filter((t) => Dd.mh(t.hora) >= g[1] && Dd.mh(t.hora) < g[2]); return x.length ? '<div class="gr"><small>' + g[0] + '</small><div class="slots">' + x.map((t) => '<button class="sl' + (promoDe(R.data, t.hora) && !R.remarcar ? ' promo' : '') + '" data-act="r-hora" data-v="' + t.hora + '" data-b="' + t.b + '">' + t.hora + (promoDe(R.data, t.hora) && !R.remarcar ? '<em>−' + promoDe(R.data, t.hora) + '%</em>' : '') + '</button>').join('') + '</div></div>' : ''; }).join('') :
          fechadoDia(R.data) ? '<p class="vazio">Fechado neste dia.</p>' : '<div class="espera"><p>' + ic('fila') + '<span><b>Dia lotado.</b> Entre na lista de espera: se alguém cancelar, você recebe o aviso no WhatsApp e garante o horário pagando no Pix.' + (naFila ? ' (' + naFila + ' na fila)' : '') + '</span></p><button class="btn" data-act="espera">Entrar na lista de espera</button></div>');
    }
    if (R.passo === 4) {
      return resumo + '<form class="conf" data-form="dados"><p class="note">Seus dados para confirmar o horário:</p><label class="f"><span>Seu nome</span><input name="nome" autocomplete="name" required value="' + esc(R.nome || '') + '" placeholder="Como te chamamos?"></label><label class="f"><span>WhatsApp</span><input name="tel" type="tel" inputmode="tel" autocomplete="tel" required value="' + esc(R.tel || '') + '" placeholder="(92) 90000-0000"></label>' +
        demoDica() + '<button class="btn primary block">Continuar</button></form>';
    }
    if (R.passo === 5) {
      const b = barb(R.barbeiroFinal || R.barbeiro), sp = comPromo(comPreco(s, b.id), R.promo), c = db().clientes.find((x) => dig(x.tel) === dig(R.tel)), ops = opcoes(c, sp);
      if (!R.op || !ops.some((o) => o.k === R.op && !o.bloqueado)) R.op = (ops.find((o) => !o.bloqueado) || {}).k;
      const sel = ops.find((x) => x.k === R.op) || {};
      return resumo + '<div class="conf"><div class="conf-c">' + av(b, true) + '<div><b>' + esc(s.nome) + ' com ' + esc(b.nome) + '</b><small>' + diaLongo(R.data) + ' · ' + R.hora + ' às ' + Dd.hm(Dd.mh(R.hora) + sp.dur) + '</small><small>' + esc(primeiro(R.nome)) + ' · ' + esc(R.tel) + '</small></div></div>' +
        (c && c.credito ? '<p class="credito">' + ic('ok') + 'Você tem <b>' + money(c.credito) + '</b> de crédito de um cancelamento.</p>' : '') +
        '<fieldset class="ops"><legend>Como prefere pagar?</legend>' + ops.map((o) => '<label class="op' + (o.bloqueado ? ' bloq' : '') + '"><input type="radio" name="op" value="' + o.k + '"' + (R.op === o.k ? ' checked' : '') + (o.bloqueado ? ' disabled' : '') + ' data-act="r-op"><span class="op-b"><b>' + esc(o.tit) + (o.tag ? '<em>' + o.tag + '</em>' : '') + '</b><small>' + esc(o.sub) + '</small></span></label>').join('') + '</fieldset>' +
        '<p class="note pol">' + ic('escudo') + '<span>' + politicaTxt() + '</span></p><button class="btn primary block" data-act="r-pagar">' + (sel.agora ? 'Ir para o pagamento · ' + money(sel.agora) : 'Confirmar agendamento') + '</button></div>';
    }
    if (R.passo === 6) return telaPagamento(db().agendamentos.find((x) => x.id === R.pend));
    if (R.passo === 7) {
      const a = db().agendamentos.find((x) => x.id === R.feito); if (!a) { R.passo = 1; return passo(); }
      const b = barb(a.barbeiro), sv = serv(a.servico), L = db().loja, c = cli(a.cliente);
      return '<div class="ok-box"><div class="ok-i">' + ic('ok') + '</div><h2>' + (R.remarcou ? 'Remarcado!' : a.pago ? 'Pago e confirmado!' : 'Agendado!') + '</h2><p><b>' + esc(sv.nome) + '</b> com <b>' + esc(b.nome) + '</b><br>' + diaLongo(a.data) + ' às ' + a.hora + '</p><p class="pgs ok">' + rotuloPag(a) + '</p>' +
        '<div class="acts c"><button class="btn" data-act="ics" data-id="' + a.id + '">' + ic('cal') + 'Pôr na agenda</button><a class="btn wa" target="_blank" rel="noopener" href="' + wa(L.tel, 'Olá! Agendei ' + sv.nome + ' com o ' + b.nome + ' para ' + diaLongo(a.data) + ' às ' + a.hora + '. Nome: ' + c.nome + '.') + '">' + ic('wa') + 'Falar com a barbearia</a></div>' +
        (function () { const m = (db().mensagens || []).find((x) => x.ag === a.id && (x.tipo === 'confirmacao' || x.tipo === 'remarcacao')); return m ? '<p class="note">' + ic('ok') + ' Enviamos ' + (m.tipo === 'remarcacao' ? 'o novo horário' : 'a confirmação') + ' no seu WhatsApp:</p>' + bolha(m) : ''; })() + cartaoFid(c) + '<p class="note">' + (cfgM().lembrete24.ativo ? 'Você recebe um lembrete no WhatsApp no dia anterior' + (cfgM().lembrete2h.ativo ? ' e 2 horas antes' : '') + '.' : '') + '</p><button class="lk" data-act="r-novo">' + ic('mais') + 'Fazer outro agendamento</button><p class="note dica">Dica para a apresentação: toque em <b>Painel da barbearia</b> e veja este horário na agenda do ' + esc(b.nome) + ', já marcado como ' + (a.pagoTipo === 'clube' ? 'Clube' : a.pagoTipo === 'total' ? 'pago' : a.pagoTipo === 'sinal' ? 'sinal pago' : 'a receber') + '.</p></div>';
    }
    return '';
  }
  function demoDica() {
    const sub = db().clientes.find((c) => c.clube && c.clube.status === 'ativo' && db().planos.find((p) => p.id === c.clube.plano).servicos.indexOf(S.res.servico) >= 0);
    const fal = db().clientes.filter((c) => faltasDe(c.id) >= cfgP().sinalFaltas)[0];
    return '<p class="note dica">Para testar: ' + (sub ? '<button type="button" class="lk" data-act="usar-tel" data-v="' + esc(sub.tel) + '" data-n="' + esc(sub.nome) + '">' + esc(sub.tel) + '</button> é assinante do Clube; ' : '') + (fal ? '<button type="button" class="lk" data-act="usar-tel" data-v="' + esc(fal.tel) + '" data-n="' + esc(fal.nome) + '">' + esc(fal.tel) + '</button> tem faltas (sinal obrigatório). ' : '') + 'Qualquer outro número é cliente novo.</p>';
  }
  function telaPagamento(a) {
    if (!a) return '';
    const cfg = cfgP(), via = S.res.via || 'pix', s = serv(a.servico);
    const code = Dd.pix({ chave: cfg.chave, nome: cfg.recebedor, cidade: cfg.cidade, valor: a.cobrar, txid: 'NV' + a.id.toUpperCase(), info: s.nome + ' ' + br(a.data) + ' ' + a.hora });
    const rest = Math.max(0, Math.round(((a.expira || 0) - Date.now()) / 1000));
    let h = '<div class="pagar"><div class="pg-top"><span>Total a pagar agora</span><b>' + money(a.cobrar) + '</b><small>' + (a.pagoTipo === 'sinal' ? 'Sinal · o resto (' + money(a.preco - (cfg.sinal || 0)) + ') é pago na barbearia' : 'Serviço completo' + (a.desconto ? ' com ' + money(a.desconto) + ' de desconto' : '')) + '</small></div>' +
      (function () { const ios = /iPhone|iPad|Macintosh/.test(navigator.userAgent), bts = [['applepay', 'Apple Pay'], ['googlepay', 'Google Pay']]; if (!ios) bts.reverse();
        return '<div class="carteiras">' + bts.map((b) => '<button class="btn wal ' + b[0] + '" data-act="carteira" data-v="' + b[0] + '">Pagar com <b>' + b[1] + '</b></button>').join('') + '<p class="note c">Um toque e confirma com Face ID ou digital, sem digitar cartão.</p></div><div class="ou"><span>ou pague com</span></div>'; })() +
      '<div class="seg2" role="tablist"><button role="tab" data-act="via" data-v="pix" aria-selected="' + (via === 'pix') + '">' + ic('pix') + 'Pix</button><button role="tab" data-act="via" data-v="cartao" aria-selected="' + (via === 'cartao') + '">' + ic('cartao') + 'Cartão</button></div>';
    if (via === 'pix') {
      h += '<div class="qr">' + window.QR.svg(code, '#171513') + '</div><p class="note c">Abra o app do seu banco, escolha <b>Pix → Ler QR Code</b> ou use o código abaixo.</p>' +
        '<div class="cc"><code id="pix-code">' + esc(code) + '</code><button class="btn sm" data-act="copiar">' + ic('copiar') + 'Copiar código</button></div>' +
        '<div class="aguarda"><i class="spin"></i><span><b>Aguardando o pagamento…</b><small>O horário fica reservado para você por <b id="tempo">' + Math.floor(rest / 60) + ':' + Dd.pad(rest % 60) + '</b></small></span></div>' +
        '<button class="btn primary block" data-act="simular-pago">Simular pagamento recebido</button><p class="note c">Demonstração: a chave Pix é fictícia e nenhum valor é cobrado. Na versão real, a confirmação chega sozinha em segundos.</p>';
    } else {
      h += '<form class="cartao" data-form="cartao"><label class="f"><span>Número do cartão</span><input name="num" inputmode="numeric" value="4242 4242 4242 4242" autocomplete="off"></label><div class="fg"><label class="f w6"><span>Validade</span><input name="val" value="12/30"></label><label class="f w6"><span>CVV</span><input name="cvv" value="123" inputmode="numeric"></label></div><label class="f"><span>Nome no cartão</span><input name="nome" value="' + esc((S.res.nome || '').toUpperCase()) + '"></label><button class="btn primary block">Pagar ' + money(a.cobrar) + '</button><p class="note c">Cartão de teste: nada é cobrado nesta demonstração.</p></form>';
    }
    h += '<button class="lk c" data-act="r-desistir">Desistir e liberar o horário</button></div>';
    return h;
  }
  function proxLivre(bid, dur) { for (let i = 0; i < 14; i++) { const d = Dd.dia(i), l = Dd.livres(bid, d, Math.ceil(dur / 15) * 15); if (l.length) return { data: d, hora: l[0] }; } return null; }
  function slots(data) {
    const R = S.res, d15 = (bid) => Math.ceil(pr(R.servico, bid).dur / 15) * 15;
    if (R.barbeiro !== 'qualquer') return faz(R.servico, R.barbeiro) ? Dd.livres(R.barbeiro, data, d15(R.barbeiro), R.remarcar).map((h) => ({ hora: h, b: R.barbeiro })) : [];
    const m = {}; db().equipe.filter((b) => faz(R.servico, b.id)).forEach((b) => Dd.livres(b.id, data, d15(b.id), R.remarcar).forEach((h) => { if (!m[h]) m[h] = b.id; }));
    return Object.keys(m).sort().map((h) => ({ hora: h, b: m[h] }));
  }
  function ics(a) {
    const s = serv(a.servico), b = barb(a.barbeiro), L = db().loja, f = (d, m) => d.replace(/-/g, '') + 'T' + Dd.hm(m).replace(':', '') + '00';
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Navalha demo//PT', 'BEGIN:VEVENT', 'UID:' + a.id + '@navalha.demo', 'DTSTART;TZID=America/Manaus:' + f(a.data, Dd.mh(a.hora)), 'DTEND;TZID=America/Manaus:' + f(a.data, Dd.mh(a.hora) + a.dur), 'SUMMARY:' + s.nome + ' com ' + b.nome + ' (' + L.nome + ')', 'LOCATION:' + L.end, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Lembrete', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const u = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })), l = document.createElement('a'); l.href = u; l.download = 'agendamento-barbearia.ics'; document.body.appendChild(l); l.click(); l.remove();
  }
  /* reserva o horário enquanto o cliente paga; se o tempo acabar, o horário volta para a agenda */
  let relogio = null;
  function iniciarRelogio() {
    clearInterval(relogio);
    relogio = setInterval(() => {
      const a = db().agendamentos.find((x) => x.id === S.res.pend); if (!a || a.status !== 'aguardando') { clearInterval(relogio); return; }
      const rest = Math.round((a.expira - Date.now()) / 1000), t = $('#tempo');
      if (rest <= 0) { a.status = 'cancelado'; a.motivo = 'pagamento não concluído'; salvar('O tempo acabou e o horário foi liberado.'); S.res.passo = 3; S.res.hora = ''; clearInterval(relogio); render(); return; }
      if (t) t.textContent = Math.floor(rest / 60) + ':' + Dd.pad(rest % 60);
    }, 1000);
  }
  function confirmarPagamento(via) {
    const a = db().agendamentos.find((x) => x.id === S.res.pend); if (!a || a.status !== 'aguardando') return;
    const c = cli(a.cliente), devido = a.pagoTipo === 'sinal' ? cfgP().sinal : a.preco - (a.desconto || 0);
    if (c.credito) { const usado = Math.min(c.credito, Math.max(0, devido - a.cobrar)); c.credito = Math.round((c.credito - usado) * 100) / 100; a.creditoUsado = usado; }
    a.pago = Math.round(((a.cobrar || 0) + (a.creditoUsado || 0)) * 100) / 100; a.pagoVia = via; a.pagoEm = Date.now(); a.status = 'agendado'; delete a.expira;
    enviarMsg('confirmacao', a); clearInterval(relogio); S.res.passo = 7; S.res.feito = a.id; salvar(); render(); rolarAgendar();
  }

  /* ================================================================ PAINEL ================================================================ */
  const TABS = [['agenda', 'Agenda'], ['clientes', 'Clientes'], ['caixa', 'Caixa'], ['clube', 'Clube'], ['ajustes', 'Ajustes']];
  function navPainel() {
    const amanha = ativos().filter((a) => a.data === Dd.dia(1) && !a.lembrado && a.status === 'agendado').length;
    return '<nav class="nav" aria-label="Painel">' + TABS.map((t) => '<button data-act="tab" data-t="' + t[0] + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[0]) + '<span>' + t[1] + '</span>' + (t[0] === 'agenda' && amanha ? '<b class="bdg">' + amanha + '</b>' : '') + '</button>').join('') + '</nav>';
  }
  const ST = { aguardando: ['Aguardando Pix', ''], agendado: ['Agendado', ''], confirmado: ['Confirmado', 'ok'], concluido: ['Atendido', 'done'], faltou: ['Faltou', 'bad'], cancelado: ['Cancelado', 'bad'] };
  function selo(a) {
    if (a.status === 'aguardando') return '<i class="sp esp">Pix pendente</i>';
    if (a.pagoTipo === 'clube') return '<i class="sp clu">Clube</i>';
    if (a.pagoTipo === 'total') return '<i class="sp pg">Pago</i>';
    if (a.pagoTipo === 'sinal') return '<i class="sp si">Sinal</i>';
    return '';
  }
  function viewAgenda() {
    const d = S.agDia, ds = Dd.dsem(d), ags = ativos().filter((a) => a.data === d), equipe = db().equipe.filter((b) => Dd.expediente(b.id, d) || ags.some((a) => a.barbeiro === b.id)), xp = (b) => Dd.expediente(b.id, d) || { ini: b.ini, fim: b.fim, almoco: b.almoco, folga: true }; void ds;
    const fat = ags.filter((a) => a.status !== 'faltou').reduce((s, a) => s + a.preco, 0), feitos = ags.filter((a) => a.status === 'concluido');
    const antecip = ags.reduce((s, a) => s + (a.pago || 0), 0), retido = ags.reduce((s, a) => s + (a.retido || 0), 0);
    let livresN = 0; equipe.forEach((b) => (livresN += Dd.livres(b.id, d, 30).length));
    const amanha = ativos().filter((a) => a.data === Dd.dia(1) && (a.status === 'agendado' || a.status === 'confirmado')).sort((a, b) => (a.hora < b.hora ? -1 : 1));
    const fila = (db().espera || []).filter((e) => e.ativo && e.data >= hoje());
    let h = '<div class="tit row2"><div><div class="kicker">Painel da barbearia</div><h1>Agenda</h1></div><button class="btn primary" data-act="encaixe">' + ic('mais') + 'Encaixe</button></div>';
    h += '<div class="dnav"><button class="btn ico" data-act="ag-dia" data-v="-1" aria-label="Dia anterior">' + ic('voltar') + '</button><div class="dnav-t"><b>' + diaLongo(d, true) + '</b>' + (d !== hoje() ? '<button class="lk" data-act="ag-hoje">ir para hoje</button>' : '') + '</div><button class="btn ico" data-act="ag-dia" data-v="1" aria-label="Próximo dia">' + ic('prox') + '</button></div>';
    h += '<div class="kpis">' + kpi('Agendados', ags.length, feitos.length + ' atendidos') + kpi('Previsto no dia', money(fat), money(antecip) + ' já pagos online', 'ok') + kpi('Horários livres', livresN ? '~' + Math.round(livresN / 2) : 0, 'de 30 min', livresN ? '' : 'warn') + kpi('Faltas', ags.filter((a) => a.status === 'faltou').length, retido ? money(retido) + ' de sinal retido' : 'no dia', ags.some((a) => a.status === 'faltou') ? 'bad' : '') + '</div>';
    if (fila.length) h += '<section class="card"><div class="ch"><h2>' + ic('fila') + 'Lista de espera</h2><span class="note">' + fila.length + '</span></div>' + fila.map((e) => { const c = cli(e.cliente), livre = db().equipe.some((b) => faz(e.servico, b.id) && Dd.livres(b.id, e.data, Math.ceil(pr(e.servico, b.id).dur / 15) * 15).length); return '<div class="lem"><div class="rb"><b>' + esc(c.nome) + '</b><small>' + esc(serv(e.servico).nome) + ' · quer ' + diaLongo(e.data) + (e.avisado ? ' · avisado' : '') + '</small></div>' + (livre ? '<a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! Abriu um horário ' + diaLongo(e.data) + ' na ' + db().loja.nome + '. Garanta pelo nosso link pagando no Pix. 💈') + '" data-act="avisar-fila" data-id="' + e.id + '">' + ic('wa') + 'Abriu vaga: avisar</a>' : '<span class="tag">aguardando vaga</span>') + '</div>'; }).join('') + '</section>';
    if (avisoDia(d)) h += '<p class="aviso-d card">' + ic('sino') + esc(avisoDia(d)) + '</p>';
    if (!equipe.length) h += '<section class="card"><p class="vazio">Barbearia fechada neste dia.</p></section>';
    else {
      const ini = Math.min(...equipe.map((b) => Dd.mh(xp(b).ini))), fim = Math.max(...equipe.map((b) => Dd.mh(xp(b).fim))), PX = 1.5, agora = Dd.minAgora();
      h += '<div class="grade-ag" style="--cols:' + equipe.length + '"><div class="horas" style="height:' + (fim - ini) * PX + 'px">' + Array.from({ length: Math.ceil((fim - ini) / 60) }, (_, i) => '<span style="top:' + (i * 60 * PX) + 'px">' + Dd.hm(ini + i * 60) + '</span>').join('') + '</div>' +
        equipe.map((b) => '<div class="colb"><div class="colb-h">' + av(b) + '<b>' + esc(b.nome) + '</b><small>' + ags.filter((a) => a.barbeiro === b.id).length + '</small></div><div class="trilho" style="height:' + (fim - ini) * PX + 'px">' +
          Array.from({ length: Math.ceil((fim - ini) / 60) }, (_, i) => '<i class="lh" style="top:' + (i * 60 * PX) + 'px"></i>').join('') +
          (xp(b).folga ? '<div class="alm" style="top:0;height:100%">' + esc(avisoDia(d) ? 'folga' : 'não atende') + '</div>' : (Dd.mh(xp(b).almoco[1]) > Dd.mh(xp(b).almoco[0]) ? '<div class="alm" style="top:' + (Dd.mh(xp(b).almoco[0]) - ini) * PX + 'px;height:' + (Dd.mh(xp(b).almoco[1]) - Dd.mh(xp(b).almoco[0])) * PX + 'px">almoço</div>' : '')) +
          (d === hoje() && agora > ini && agora < fim ? '<div class="agora" style="top:' + (agora - ini) * PX + 'px"></div>' : '') +
          ags.filter((a) => a.barbeiro === b.id).map((a) => { const c = cli(a.cliente), s = serv(a.servico); return '<button class="bl ' + a.status + '" style="top:' + (Dd.mh(a.hora) - ini) * PX + 'px;height:' + (a.dur * PX - 3) + 'px;--c:' + b.cor + '" data-act="ag-abrir" data-id="' + a.id + '"><b>' + a.hora + ' ' + esc(primeiro(c.nome)) + '</b><small>' + esc(s.nome) + '</small><span class="sps">' + selo(a) + (a.meu ? '<em>novo · online</em>' : '') + '</span></button>'; }).join('') + '</div></div>').join('') + '</div>';
      h += '<p class="note leg"><i class="lg agendado"></i>agendado <i class="lg confirmado"></i>confirmado <i class="lg concluido"></i>atendido <i class="lg faltou"></i>faltou · <i class="sp pg">Pago</i> <i class="sp si">Sinal</i> <i class="sp clu">Clube</i></p>';
    }
    h += '<section class="card"><div class="ch"><h2>' + ic('sino') + 'Lembretes de amanhã</h2><span class="note">' + amanha.filter((a) => a.lembrado || a.status === 'confirmado').length + ' de ' + amanha.length + ' avisados</span></div>' +
      (amanha.length ? amanha.map((a) => { const c = cli(a.cliente), s = serv(a.servico), b = barb(a.barbeiro), feito = a.lembrado || a.status === 'confirmado';
        return '<div class="lem"><div class="rb"><b>' + a.hora + ' · ' + esc(c.nome) + '</b><small>' + esc(s.nome) + ' com ' + esc(b.nome) + (a.pagoTipo === 'clube' ? ' · Clube' : a.pago ? ' · já pagou' : '') + '</small></div>' + (feito ? '<span class="tag ok">' + ic('ok') + (a.status === 'confirmado' ? 'confirmado' : 'avisado') + '</span>' : '<a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! Lembrete da ' + db().loja.nome + ': amanhã às ' + a.hora + ', ' + s.nome + ' com o ' + b.nome + '. Responda 1 para confirmar ou 2 para remarcar. 💈') + '" data-act="lembrar" data-id="' + a.id + '">' + ic('wa') + 'Lembrar</a>') + '</div>'; }).join('') + '<p class="note pad">' + (cfgM().lembrete24.ativo ? 'Lembretes automáticos ligados: saem sozinhos às 18h e a resposta "1" já confirma o horário.' : 'Lembretes automáticos desligados (Ajustes → Mensagens). Use o botão para avisar.') + '</p>' : '<p class="vazio">Nenhum horário amanhã.</p>') + '</section>';
    return h;
  }
  function kpi(r, v, d, tom) { return '<div class="kpi' + (tom ? ' ' + tom : '') + '"><span>' + r + '</span><b>' + v + '</b><small>' + d + '</small></div>'; }
  function folhaAg(a) {
    const c = cli(a.cliente), s = serv(a.servico), b = barb(a.barbeiro), st = ST[a.status];
    const hist = db().agendamentos.filter((x) => x.cliente === a.cliente && x.status === 'concluido' && x.data < a.data).length, resta = falta(a);
    let pg;
    if (a.pagoTipo === 'clube') pg = '<b>Incluso no ' + esc((plano((c.clube || {}).plano) || {}).nome || 'Clube') + '</b>';
    else if (a.pago) pg = '<b>' + money(a.pago) + ' pago ' + viaTxt(a.pagoVia) + ' ao agendar</b>' + (a.creditoUsado && a.pagoVia !== 'credito' ? '<small>(' + money(a.creditoUsado) + ' de crédito)</small>' : '');
    else if (a.status === 'aguardando') pg = '<b>Cliente gerando o Pix agora</b>';
    else pg = '<b>Paga na barbearia</b>';
    let h = '<div class="fh">' + av(b, true) + '<div><h2>' + esc(c.nome) + '</h2><small>' + a.hora + ' às ' + Dd.hm(Dd.mh(a.hora) + a.dur) + ' · ' + diaLongo(a.data) + '</small></div></div>' +
      '<div class="lin"><span>Serviço</span><b>' + esc(s.nome) + ' · ' + money(a.preco) + '</b></div><div class="lin"><span>Barbeiro</span><b>' + esc(b.nome) + '</b></div><div class="lin"><span>Situação</span><span class="tag ' + st[1] + '">' + st[0] + '</span></div>' +
      '<div class="lin"><span>Pagamento</span>' + pg + (['agendado', 'confirmado'].indexOf(a.status) >= 0 && a.pagoTipo !== 'clube' ? '<small>' + (resta ? 'falta receber ' + money(resta) : 'nada a receber') + '</small>' : '') + (a.retido ? '<span class="tag bad">sinal de ' + money(a.retido) + ' retido</span>' : '') + '</div>' +
      '<div class="lin"><span>Cliente</span><small>' + (hist ? hist + ' visita' + (hist > 1 ? 's' : '') + ' antes desta' : 'primeira vez 🎉') + ' · veio por ' + esc(a.origem) + (faltasDe(c.id) ? ' · ' + faltasDe(c.id) + ' falta(s)' : '') + '</small></div>' + (c.obs ? '<p class="obs">' + esc(c.obs) + '</p>' : '');
    if (a.status === 'agendado' || a.status === 'confirmado') {
      h += (resta ? '<div class="f"><span>Receber ' + money(resta) + ' em</span><div class="seg wrap" id="pg">' + [['pix', 'Pix'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']].map((x, i) => '<label><input type="radio" name="pagto" value="' + x[0] + '"' + (i ? '' : ' checked') + '><span>' + x[1] + '</span></label>').join('') + '</div></div>' : '') +
        '<div class="acts"><button class="btn primary" data-act="concluir" data-id="' + a.id + '">' + ic('ok') + (resta ? 'Atendido · receber ' + money(resta) : 'Atendido · já pago') + '</button>' + (a.status === 'agendado' ? '<button class="btn" data-act="confirmar" data-id="' + a.id + '">Marcar confirmado</button>' : '') + '<button class="btn" data-act="remarcar" data-id="' + a.id + '">Remarcar</button></div>' +
        '<div class="acts"><a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! Tudo certo para ' + (a.data === hoje() ? 'hoje' : diaLongo(a.data)) + ' às ' + a.hora + '? 💈') + '">' + ic('wa') + 'WhatsApp</a><button class="btn sm" data-act="faltou" data-id="' + a.id + '">Faltou' + (a.pago ? ' (reter sinal)' : '') + '</button><button class="btn sm" data-act="cancelar" data-id="' + a.id + '">Cancelar</button></div>';
    } else if (a.status === 'faltou') h += '<div class="acts"><a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! Sentimos sua falta hoje às ' + a.hora + '. Quer remarcar? 💈') + '">' + ic('wa') + 'Oferecer remarcação</a></div>';
    folha(h);
  }
  function folhaEncaixe(ed) {
    const opts = (arr, v) => arr.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
    folha('<h2>' + (ed ? 'Remarcar ' + esc(primeiro(cli(ed.cliente).nome)) : 'Encaixe / novo horário') + '</h2><form data-form="encaixe"' + (ed ? ' data-ed="' + ed.id + '"' : '') + '><div class="fg">' + (ed ? '<input type="hidden" name="cliente" value="' + ed.cliente + '"><p class="note w12">Hoje: ' + diaLongo(ed.data) + ' às ' + ed.hora + ' com ' + esc(barb(ed.barbeiro).nome) + '. O pagamento já feito continua valendo.</p>' : '') +
      (ed ? '' : '<label class="f w12"><span>Cliente</span><select name="cliente">' + opts([['', '— cliente novo —']].concat(db().clientes.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => [c.id, c.nome]))) + '</select></label>' +
      '<label class="f w6"><span>Nome (se novo)</span><input name="nome"></label><label class="f w6"><span>WhatsApp (se novo)</span><input name="tel" type="tel"></label>') +
      '<label class="f w12"><span>Serviço</span><select name="servico">' + opts(db().servicos.filter((s) => s.ativo).map((s) => [s.id, s.nome + ' · ' + faixa(s)]), ed ? ed.servico : 's1') + '</select></label>' +
      '<label class="f w6"><span>Barbeiro</span><select name="barbeiro">' + opts(db().equipe.map((b) => [b.id, b.nome]), ed ? ed.barbeiro : 'b1') + '</select></label><label class="f w6"><span>Dia</span><input name="data" type="date" value="' + (ed ? ed.data : S.agDia) + '"></label>' +
      '<div class="f w12"><span>Horário livre</span><div class="slots" id="enc-sl"></div></div></div><input type="hidden" name="hora"><div class="acts"><button class="btn primary block">' + (ed ? 'Remarcar e avisar o cliente' : 'Agendar') + '</button></div></form>');
    slotsEncaixe();
  }
  function slotsEncaixe() {
    const f = $('form[data-form="encaixe"]'); if (!f) return;
    const pb = pr(f.servico.value, f.barbeiro.value); f.hora.value = '';
    if (!pb) { $('#enc-sl').innerHTML = '<p class="note">' + esc(barb(f.barbeiro.value).nome) + ' não faz esse serviço.</p>'; return; }
    const l = Dd.livres(f.barbeiro.value, f.data.value, Math.ceil(pb.dur / 15) * 15, f.dataset.ed);
    $('#enc-sl').innerHTML = '<p class="note">' + money(pb.preco) + ' · ' + durTxt(pb.dur) + ' com ' + esc(barb(f.barbeiro.value).nome) + '</p>' + (l.length ? l.map((h) => '<button type="button" class="sl" data-act="enc-hora" data-v="' + h + '">' + h + '</button>').join('') : '<p class="note">Sem horário livre nesse dia para esse barbeiro.</p>');
  }
  /* ---- clientes ---- */
  function statsCliente(c) {
    const vs = db().agendamentos.filter((a) => a.cliente === c.id && a.status === 'concluido').sort((a, b) => (a.data < b.data ? 1 : -1));
    const prox = db().agendamentos.find((a) => a.cliente === c.id && a.data >= hoje() && (a.status === 'agendado' || a.status === 'confirmado'));
    const faltas = faltasDe(c.id), ult = vs[0] ? vs[0].data : '', dias = ult ? Dd.difDias(ult, hoje()) : null;
    let freq = null; if (vs.length >= 2) freq = Math.round(Dd.difDias(vs[vs.length - 1].data, vs[0].data) / (vs.length - 1));
    return { vs, n: vs.length, gasto: vs.reduce((s, a) => s + a.preco, 0), ult, dias, prox, faltas, freq, fav: vs.length ? barb(vs[0].barbeiro) : null };
  }
  function viewClientes() {
    const q = S.busca.trim().toLowerCase();
    const lista = db().clientes.map((c) => ({ c, s: statsCliente(c) })).filter((x) => !q || (x.c.nome + ' ' + x.c.tel).toLowerCase().indexOf(q) >= 0);
    const sumidos = lista.filter((x) => !x.s.prox && x.s.dias != null && x.s.dias >= 30);
    const f = S.filtroCli, mostra = (f === 'sumidos' ? sumidos : f === 'faltas' ? lista.filter((x) => x.s.faltas) : f === 'clube' ? lista.filter((x) => x.c.clube) : f === 'importados' ? lista.filter((x) => x.c.importado) : lista).sort((a, b) => (f === 'sumidos' ? b.s.dias - a.s.dias : b.s.gasto - a.s.gasto));
    let h = '<div class="tit"><div class="kicker">Painel da barbearia</div><h1>Clientes</h1></div>';
    if (sumidos.length) h += '<button class="alerta" data-act="filtro-cli" data-v="sumidos">' + ic('volta') + '<div><b>' + sumidos.length + ' clientes sumidos</b><small>Não voltam há 30 dias ou mais e não têm horário marcado. Uma mensagem traz boa parte de volta.</small></div>' + ic('prox') + '</button>';
    h += '<label class="busca">' + ic('busca') + '<input id="busca" type="search" placeholder="Buscar por nome ou telefone" value="' + esc(S.busca) + '"></label>';
    h += '<div class="filtros">' + [['todos', 'Todos · ' + lista.length], ['sumidos', 'Sumidos · ' + sumidos.length], ['clube', 'Clube · ' + lista.filter((x) => x.c.clube).length], ['faltas', 'Com faltas']].concat(lista.some((x) => x.c.importado) ? [['importados', 'Importados']] : []).map((x) => '<button data-act="filtro-cli" data-v="' + x[0] + '"' + (f === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>';
    const total = mostra.length; mostra.splice(q ? 80 : 60);
    h += '<section class="card">' + mostra.map((x) => { const c = x.c, s = x.s;
      return '<div class="cl"><button class="rb" data-act="cli-abrir" data-id="' + c.id + '"><b>' + esc(c.nome) + (c.novo ? ' <span class="tag ok">novo</span>' : '') + (c.clube ? ' <span class="tag gold">' + esc((plano(c.clube.plano) || {}).nome || 'Clube') + '</span>' : '') + (c.importado ? ' <span class="tag">importado</span>' : '') + '</b><small>' + (s.n ? s.n + ' visitas · ' + money(s.gasto) + ' · última ' + (s.dias === 0 ? 'hoje' : 'há ' + s.dias + ' dias') : 'ainda sem visitas') + (s.freq ? ' · volta a cada ~' + s.freq + ' dias' : '') + '</small>' + (s.prox ? '<small class="pv">Próximo: ' + br(s.prox.data) + ' às ' + s.prox.hora + '</small>' : '') + '</button>' +
        (f === 'sumidos' ? '<a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Fala, ' + primeiro(c.nome) + '! Faz um tempinho que você não aparece aqui na ' + db().loja.nome + '. Bora dar aquele trato? Agende pelo link e pague no Pix com ' + cfgP().descontoPix + '% off. 💈') + '">' + ic('wa') + 'Chamar</a>' : (s.faltas ? '<span class="tag bad">' + s.faltas + ' falta' + (s.faltas > 1 ? 's' : '') + '</span>' : '')) + '</div>'; }).join('') + (mostra.length ? '' : '<p class="vazio">Nenhum cliente aqui.</p>') + (total > mostra.length ? '<p class="note pad">Mostrando ' + mostra.length + ' de ' + total + '. Use a busca para achar os outros.</p>' : '') + '</section>';
    return h;
  }
  function folhaCliente(c) {
    const s = statsCliente(c), p = c.clube && plano(c.clube.plano), lim = cfgP().sinalFaltas;
    folha('<h2>' + esc(c.nome) + '</h2><p class="note">' + esc(c.tel) + (c.credito ? ' · <b>' + money(c.credito) + ' de crédito</b>' : '') + '</p><div class="kpis k3">' + kpi('Visitas', s.n, s.freq ? 'a cada ~' + s.freq + ' dias' : '—') + kpi('Gasto total', money(s.gasto), 'ticket ' + money(s.n ? s.gasto / s.n : 0), 'ok') + kpi('Faltas', s.faltas, lim && s.faltas >= lim ? 'sinal obrigatório' : '—', lim && s.faltas >= lim ? 'bad' : '') + '</div>' +
      (p ? '<p class="obs">' + ic('clube') + ' Assinante do <b>' + esc(p.nome) + '</b> desde ' + br(c.clube.desde) + ' · cobrança todo dia ' + c.clube.dia + ' no Pix Automático' + (c.clube.status === 'pendente' ? ' · <b class="txt-bad">cobrança deste mês pendente</b>' : '') + '</p>' : '') + cartaoFid(c) +
      (c.obs ? '<p class="obs">' + esc(c.obs) + '</p>' : '') + '<div class="acts"><a class="btn wa" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! ') + '">' + ic('wa') + 'WhatsApp</a><button class="btn" data-act="encaixe-cli" data-id="' + c.id + '">' + ic('mais') + 'Agendar</button></div>' +
      '<h3>Histórico</h3><ul class="hist">' + s.vs.slice(0, 12).map((a) => '<li><span>' + br(a.data) + '</span><b>' + esc(serv(a.servico).nome) + '</b><small>' + esc(barb(a.barbeiro).nome) + ' · ' + money(a.preco) + (a.pagoTipo === 'clube' ? ' · Clube' : a.pago ? ' · pago online' : '') + '</small></li>').join('') + (s.vs.length ? '' : '<li><small>Sem atendimentos ainda.</small></li>') + '</ul>');
  }
  /* ---- caixa ---- */
  function viewCaixa() {
    const H = hoje(), per = S.caixaPer, ini = per === 'hoje' ? H : per === 'semana' ? Dd.dia(-6) : H.slice(0, 8) + '01';
    const doPer = db().agendamentos.filter((a) => a.data >= ini && a.data <= H);
    const feitos = doPer.filter((a) => a.status === 'concluido'), avulsos = feitos.filter((a) => a.pagoTipo !== 'clube');
    const tot = avulsos.reduce((s, a) => s + a.preco - (a.desconto || 0), 0), retido = doPer.reduce((s, a) => s + (a.retido || 0), 0);
    const marc = doPer.filter((a) => a.status === 'concluido' || a.status === 'faltou'), faltas = marc.filter((a) => a.status === 'faltou');
    const antecip = avulsos.reduce((s, a) => s + (a.pago || 0), 0), online = feitos.filter((a) => a.origem === 'online').length;
    const mrr = db().clientes.filter((c) => c.clube && c.clube.status === 'ativo').reduce((s, c) => s + plano(c.clube.plano).preco, 0);
    let h = '<div class="tit row2"><div><div class="kicker">Painel da barbearia</div><h1>Caixa</h1></div><div class="seg">' + [['hoje', 'Hoje'], ['semana', '7 dias'], ['mes', 'Mês']].map((x) => '<button data-act="caixa-per" data-v="' + x[0] + '"' + (per === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div></div>';
    h += '<div class="kpis">' + kpi('Serviços avulsos', money(tot), avulsos.length + ' atendimentos', 'ok') + kpi('Pago antecipado', money(antecip), avulsos.length ? Math.round(avulsos.filter((a) => a.pago).length / avulsos.length * 100) + '% chegaram pagos' : '—') + kpi('Faltas', (marc.length ? Math.round(faltas.length / marc.length * 100) : 0) + '%', retido ? money(retido) + ' recuperados com sinal' : faltas.length + ' faltas', faltas.length ? 'bad' : '') + kpi('Clube', money(mrr), 'por mês, recorrente', 'ok') + '</div>';
    const dias = Array.from({ length: 14 }, (_, i) => Dd.dia(i - 13)), ser = dias.map((d) => ({ d, v: db().agendamentos.filter((a) => a.data === d && a.status === 'concluido' && a.pagoTipo !== 'clube').reduce((s, a) => s + a.preco - (a.desconto || 0), 0) }));
    h += '<section class="card pad"><div class="ch0"><h2>Serviços avulsos nos últimos 14 dias</h2></div>' + grafico(ser) + '</section>';
    h += '<section class="card"><div class="ch"><h2>Comissões da equipe</h2><span class="note">' + ({ hoje: 'hoje', semana: '7 dias', mes: 'no mês' })[per] + '</span></div><table class="tb"><thead><tr><th>Barbeiro</th><th>Atend.</th><th>Produção</th><th>Comissão</th><th>A pagar</th></tr></thead><tbody>' +
      db().equipe.map((b) => { const x = feitos.filter((a) => a.barbeiro === b.id), f = x.reduce((s, a) => s + a.preco, 0); return '<tr><td>' + av(b) + esc(b.nome) + '</td><td>' + x.length + '</td><td>' + money(f) + '</td><td>' + b.comissao + '%</td><td><b>' + money(f * b.comissao / 100) + '</b></td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="note pad">A produção conta os atendimentos do Clube pelo preço de tabela, para o barbeiro não perder comissão quando atende assinante.</p></section>';
    const fp = { antecipado: 0, pix: 0, cartao: 0, dinheiro: 0 };
    avulsos.forEach((a) => { fp.antecipado += a.pago || 0; const r = a.preco - (a.desconto || 0) - (a.pago || 0); if (r > 0) fp[['pix', 'cartao', 'dinheiro'].indexOf(a.pagto) >= 0 ? a.pagto : 'pix'] += r; });
    const tf = Object.values(fp).reduce((s, v) => s + v, 0) || 1;
    h += '<section class="card pad"><div class="ch0"><h2>Como entrou o dinheiro</h2></div><div class="barra-p">' + Object.keys(fp).map((k, i) => '<span class="bp' + i + '" style="flex:' + (fp[k] || 0.0001) + '"></span>').join('') + '</div><ul class="leg2">' + [['antecipado', 'Pago online ao agendar'], ['pix', 'Pix no balcão'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']].map((x, i) => '<li><i class="bp' + i + '"></i>' + x[1] + '<b>' + money(fp[x[0]]) + '</b><small>' + Math.round(fp[x[0]] / tf * 100) + '%</small></li>').join('') + '</ul><p class="note">Agendado online: ' + (feitos.length ? Math.round(online / feitos.length * 100) : 0) + '% dos atendimentos, sem ocupar o telefone.</p></section>';
    return h;
  }
  function grafico(ser) {
    const W = 640, H = 190, max = Math.max(1, ...ser.map((s) => s.v)), bw = W / ser.length, base = H - 24, alt = base - 22;
    return '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Faturamento por dia">' + [0, .5, 1].map((f) => '<line x1="0" x2="' + W + '" y1="' + (base - alt * f) + '" y2="' + (base - alt * f) + '" class="gl"/>').join('') +
      ser.map((s, i) => { const x = i * bw + bw * .18, w = bw * .64, hh = alt * s.v / max, ho = s.d === hoje(); return '<rect x="' + x + '" y="' + (base - hh) + '" width="' + w + '" height="' + Math.max(hh, s.v ? 2 : 0) + '" rx="3" class="' + (ho ? 'bh' : 'bv') + '"/>' + (s.v && (i % 2 === 1 || ho) ? '<text x="' + (x + w / 2) + '" y="' + (base - hh - 5) + '" class="gv">' + Math.round(s.v) + '</text>' : '') + '<text x="' + (x + w / 2) + '" y="' + (H - 7) + '" class="gm' + (ho ? ' at' : '') + '">' + (ho ? 'hoje' : DSEM[Dd.dsem(s.d)].slice(0, 1).toUpperCase() + Number(s.d.slice(8))) + '</text>'; }).join('') + '</svg>';
  }
  /* ---- clube ---- */
  function viewClube() {
    const subs = db().clientes.filter((c) => c.clube), at = subs.filter((c) => c.clube.status === 'ativo'), pend = subs.filter((c) => c.clube.status === 'pendente');
    const mrr = at.reduce((s, c) => s + plano(c.clube.plano).preco, 0), d0 = Number(hoje().slice(8));
    const prox7 = at.filter((c) => { const d = c.clube.dia - d0; return d >= 0 && d <= 7; });
    let h = '<div class="tit"><div class="kicker">Painel da barbearia</div><h1>Clube de assinatura</h1><p class="note">Cobrança mensal pelo <b>Pix Automático</b>: o cliente autoriza uma vez no app do banco e o valor entra todo mês, sem cartão e sem precisar cobrar.</p></div>';
    h += '<div class="kpis">' + kpi('Assinantes ativos', at.length, pend.length ? pend.length + ' com pendência' : 'nenhuma pendência', 'ok') + kpi('Receita recorrente', money(mrr), 'por mês', 'ok') + kpi('Cobranças em 7 dias', prox7.length, money(prox7.reduce((s, c) => s + plano(c.clube.plano).preco, 0))) + kpi('Por assinante', money(at.length ? mrr / at.length : 0), 'por mês') + '</div>';
    h += '<section class="card"><div class="ch"><h2>Planos</h2><span class="note">valem para novos assinantes</span></div>' + db().planos.map((p) => { const n = at.filter((c) => c.clube.plano === p.id).length; return '<div class="svc"><div class="rb"><b>' + esc(p.nome) + '</b><small>' + esc(p.desc) + ' · ' + n + ' assinante' + (n === 1 ? '' : 's') + ' · ' + money(n * p.preco) + '/mês</small></div><label class="mini"><span>R$/mês</span><input type="number" min="0" step="5" data-campo="plano" data-id="' + p.id + '" value="' + p.preco + '"></label></div>'; }).join('') + '</section>';
    if (pend.length) h += '<section class="card"><div class="ch"><h2>' + ic('sino') + 'Cobranças pendentes</h2></div>' + pend.map((c) => '<div class="lem"><div class="rb"><b>' + esc(c.nome) + '</b><small>' + esc(plano(c.clube.plano).nome) + ' · ' + money(plano(c.clube.plano).preco) + ' · o débito automático não passou (sem saldo ou autorização cancelada)</small></div><a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! A mensalidade do ' + plano(c.clube.plano).nome + ' não foi debitada este mês. Quer que eu mande um Pix para você pagar e continuar com os benefícios? 💈') + '">' + ic('wa') + 'Cobrar</a><button class="btn sm" data-act="clube-pago" data-id="' + c.id + '">Recebido</button></div>').join('') + '</section>';
    h += '<section class="card"><div class="ch"><h2>Assinantes</h2><span class="note">' + subs.length + '</span></div>' + subs.slice().sort((a, b) => a.clube.dia - b.clube.dia).map((c) => { const p = plano(c.clube.plano), u = usosClube(c); return '<div class="cl"><button class="rb" data-act="cli-abrir" data-id="' + c.id + '"><b>' + esc(c.nome) + '</b><small>' + esc(p.nome) + ' · desde ' + br(c.clube.desde) + ' · cobra dia ' + c.clube.dia + ' · usou ' + u + (p.limite ? ' de ' + p.limite : '') + ' este mês</small></button>' + (c.clube.status === 'ativo' ? '<span class="tag ok">em dia</span>' : '<span class="tag bad">pendente</span>') + '</div>'; }).join('') + '</section>';
    return h;
  }
  /* ---- ajustes ---- */
  function viewAjustes() {
    const c = cfgP(), f = cfgF(), r = db().avaliacoes, nm = notaMedia();
    let h = '<div class="tit"><div class="kicker">Painel da barbearia</div><h1>Ajustes</h1><p class="note">Tudo aqui muda na hora a página de agendamento.</p></div>';
    h += '<button class="alerta" data-act="comparar">' + ic('escudo') + '<div><b>Navalha × Booksy</b><small>O que muda para a barbearia, lado a lado.</small></div>' + ic('prox') + '</button>';
    h += '<section class="card pad"><div class="ch0"><h2>' + ic('pix') + 'Pagamento no agendamento</h2><label class="sw" title="Ligar ou desligar"><input type="checkbox" data-cfg="ativo"' + (c.ativo ? ' checked' : '') + ' aria-label="Pagamento no agendamento"><span></span></label></div><p class="note">O cliente paga no Pix ou no cartão na hora de marcar, e o dinheiro cai na conta da barbearia.</p><div class="cfg' + (c.ativo ? '' : ' off') + '">' +
      cfgNum('descontoPix', 'Desconto para quem paga tudo antes', c.descontoPix, '%') + cfgNum('sinal', 'Valor do sinal', c.sinal, 'R$') + cfgNum('horasCancelar', 'Cancelamento com crédito até', c.horasCancelar, 'h antes') + cfgNum('sinalFaltas', 'Sinal obrigatório depois de', c.sinalFaltas, 'faltas') +
      cfgSw('permitirLocal', 'Permitir "pagar na barbearia"', c.permitirLocal) + cfgSw('sinalNovos', 'Pedir sinal na primeira visita', c.sinalNovos) +
      '<label class="cfg-l"><span>Chave Pix da barbearia</span><input data-cfg="chave" value="' + esc(c.chave) + '"></label></div></section>';
    { const pp = cfgPr(); h += '<section class="card pad"><div class="ch0"><h2>' + ic('presente') + 'Promoção em horário vazio</h2><label class="sw"><input type="checkbox" data-promo="ativo"' + (pp.ativo ? ' checked' : '') + ' aria-label="Promoção em horário vazio"><span></span></label></div><p class="note">Desconto só nos dias e horários que costumam ficar parados. Aparece marcado na hora de escolher o horário.</p><div class="cfg' + (pp.ativo ? '' : ' off') + '"><label class="cfg-l"><span>Desconto</span><span class="in-u"><input type="number" min="5" max="50" step="5" data-promo="desconto" value="' + pp.desconto + '"><em>%</em></span></label><div class="cfg-l"><span>Dias</span><span class="dias-p">' + [1, 2, 3, 4, 5, 6].map((d) => '<label><input type="checkbox" data-promo="dia" value="' + d + '"' + (pp.dias.indexOf(d) >= 0 ? ' checked' : '') + '><span>' + DSEM[d] + '</span></label>').join('') + '</span></div><label class="cfg-l"><span>Até</span><input type="time" step="900" data-promo="ate" value="' + pp.ate + '" class="tm"></label></div></section>'; }
    h += '<section class="card"><div class="ch"><h2>' + ic('cal') + 'Horários especiais e folgas</h2><button class="btn sm" data-act="exc-nova">' + ic('mais') + 'Adicionar</button></div>' + (function () { const l = excs().filter((x) => (x.ate || x.de) >= hoje()).sort((a, b) => (a.de < b.de ? -1 : 1)); return l.length ? l.map((x) => '<div class="lem"><div class="rb"><b>' + periodo(x) + ' · ' + esc(descExc(x)) + '</b><small>' + esc(x.motivo || '') + (afetados(x).length ? ' · ' + afetados(x).length + ' horário(s) marcado(s) para remarcar' : '') + '</small></div><button class="btn sm" data-act="exc-del" data-id="' + x.id + '">Remover</button></div>').join('') : '<p class="vazio">Nenhum feriado, folga ou horário especial marcado.</p>'; })() + '<p class="note pad">Feriados, folgas, férias e dias com horário diferente. A página de agendamento já mostra o aviso e só oferece os horários certos.</p></section>';
    { const M = cfgM(), ult = (db().mensagens || []).slice(0, 6), hojeN = (db().mensagens || []).filter((m) => new Date(m.em).toDateString() === new Date().toDateString()).length;
      h += '<section class="card pad"><div class="ch0"><h2>' + ic('wa') + 'Mensagens automáticas no WhatsApp</h2><span class="note">' + hojeN + ' hoje</span></div><p class="note">O cliente recebe cada mensagem sozinho, sem ninguém da barbearia precisar mandar. Toque para editar o texto.</p><div class="msgs">' +
        MSG_TIPOS.map((t) => '<div class="msg-t"><div class="msg-h"><div class="rb"><b>' + t[1] + '</b><small>' + t[2] + '</small></div><label class="sw"><input type="checkbox" data-msg="' + t[0] + '" data-k="ativo"' + (M[t[0]].ativo ? ' checked' : '') + ' aria-label="' + t[1] + '"><span></span></label></div><details><summary>Ver e editar o texto</summary><textarea rows="5" data-msg="' + t[0] + '" data-k="txt">' + esc(M[t[0]].txt) + '</textarea><small class="note">Use {nome}, {servico}, {barbeiro}, {data}, {hora}, {pagamento}, {link} e {google}.</small></details></div>').join('') + '</div>' +
        '<label class="cfg-l gl"><span>Link de avaliação no Google</span><input data-loja="google" value="' + esc(db().loja.google || '') + '"></label><p class="note">Vai na mensagem de agradecimento, para todos os clientes. Mais avaliações no Google fazem a barbearia aparecer mais nas buscas.</p>' + '<h3 class="h3s">Últimas enviadas</h3>' + (ult.length ? '<ul class="log">' + ult.map((m) => '<li><span>' + new Date(m.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Manaus' }) + '</span><div><b>' + esc(cli(m.cliente).nome) + '</b><small>' + esc(MSG_NOME[m.tipo] || m.tipo) + '</small></div><button class="lk" data-act="ver-msg" data-id="' + m.id + '">ver</button></li>').join('') + '</ul>' : '<p class="note">Nenhuma ainda.</p>') + '</section>'; }
    h += '<section class="card pad"><div class="ch0"><h2>' + ic('presente') + 'Cartão fidelidade</h2><label class="sw"><input type="checkbox" data-fid="ativo"' + (f.ativo ? ' checked' : '') + ' aria-label="Cartão fidelidade"><span></span></label></div><div class="cfg' + (f.ativo ? '' : ' off') + '"><label class="cfg-l"><span>A cada</span><span class="in-u"><input type="number" min="2" max="30" data-fid="meta" value="' + f.meta + '"><em>atendimentos</em></span></label><label class="cfg-l"><span>Prêmio</span><input data-fid="premio" value="' + esc(f.premio) + '"></label></div></section>';
    h += '<section class="card pad"><div class="ch0"><h2>' + ic('subir') + 'Trazer clientes do sistema atual</h2></div><p class="note">Envie uma planilha (CSV) com nome e telefone. Os clientes entram aqui prontos para receber lembretes e o link de agendamento.</p><div class="acts"><label class="btn">' + ic('subir') + 'Escolher arquivo CSV<input type="file" accept=".csv,text/csv" id="csv" hidden></label><button class="btn" data-act="csv-exemplo">Usar planilha de exemplo</button></div><div id="csv-res"></div></section>';
    h += '<section class="card"><div class="ch"><h2>Serviços</h2>' + (db().servicos.some((x) => x.precos) ? '<span class="note">preço por barbeiro</span>' : '') + '</div>' + db().servicos.map((s) => '<div class="svc"><label class="sw"><input type="checkbox" data-campo="ativo" data-id="' + s.id + '"' + (s.ativo ? ' checked' : '') + ' aria-label="Ativar ' + esc(s.nome) + '"><span></span></label><div class="rb"><b>' + esc(s.nome) + '</b><small>' + esc(s.desc) + '</small></div>' + (s.precos ? '<button class="btn sm" data-act="precos" data-id="' + s.id + '">' + tabelaCurta(s) + '</button></div>' : '<label class="mini"><span>R$</span><input type="number" min="0" step="5" data-campo="preco" data-id="' + s.id + '" value="' + s.preco + '"></label><label class="mini"><span>min</span><input type="number" min="15" step="15" data-campo="dur" data-id="' + s.id + '" value="' + s.dur + '"></label></div>')).join('') + '</section>';
    h += '<section class="card"><div class="ch"><h2>Equipe</h2></div>' + db().equipe.map((b) => '<div class="svc">' + av(b, true) + '<div class="rb"><b>' + esc(b.nome) + '</b><small>' + b.dias.map((d) => DSEM[d]).join(', ') + ' · ' + b.ini + ' às ' + b.fim + ' · almoço ' + b.almoco[0] + '</small></div><label class="mini"><span>comissão %</span><input type="number" min="0" max="100" step="5" data-campo="comissao" data-id="' + b.id + '" value="' + b.comissao + '"></label></div>').join('') + '</section>';
    h += '<section class="card"><div class="ch"><h2>Avaliações</h2><span class="note">' + nm.toFixed(1).replace('.', ',') + ' de 5 · ' + r.length + '</span></div>' + r.slice(0, 3).map((x) => '<div class="rev"><div class="rev-h"><b>' + esc(x.cliente) + '</b>' + estrelas(x.nota) + '<small>' + br(x.data) + '</small></div><p>' + esc(x.txt) + '</p></div>').join('') + '</section>';
    h += '<section class="card pad demo"><h2>Demonstração</h2><p class="note">Clientes, horários, pagamentos e valores são fictícios e ficam só neste aparelho. O Pix usa chave fictícia e nada é cobrado.</p><div class="acts"><button class="btn" data-act="restaurar">Restaurar dados fictícios</button></div></section>';
    return h;
  }
  const tabelaCurta = (s) => { const v = Object.values(s.precos).map((x) => x[0]), a = Math.min(...v), b = Math.max(...v); return (a === b ? money(a) : money(a) + '–' + money(b)) + ' · editar'; };
  function folhaPrecos(s) {
    folha('<h2>' + esc(s.nome) + '</h2><p class="note">Cada barbeiro tem o seu preço e o seu tempo. Desligue para quem não faz este serviço.</p><div class="tbp">' + db().equipe.map((b) => { const v = s.precos[b.id]; return '<div class="svc">' + av(b) + '<div class="rb"><b>' + esc(b.nome) + '</b></div><label class="sw"><input type="checkbox" data-pb="on" data-s="' + s.id + '" data-b="' + b.id + '"' + (v ? ' checked' : '') + ' aria-label="' + esc(b.nome) + ' faz este serviço"><span></span></label><label class="mini"><span>R$</span><input type="number" min="0" step="5" data-pb="preco" data-s="' + s.id + '" data-b="' + b.id + '" value="' + (v ? v[0] : '') + '"' + (v ? '' : ' disabled') + '></label><label class="mini"><span>min</span><input type="number" min="5" step="5" data-pb="dur" data-s="' + s.id + '" data-b="' + b.id + '" value="' + (v ? v[1] : '') + '"' + (v ? '' : ' disabled') + '></label></div>'; }).join('') + '</div>');
  }
  const cfgNum = (k, l, v, u) => '<label class="cfg-l"><span>' + l + '</span><span class="in-u"><input type="number" min="0" data-cfg="' + k + '" value="' + v + '"><em>' + u + '</em></span></label>';
  const cfgSw = (k, l, v) => '<label class="cfg-l sw-l"><span>' + l + '</span><span class="sw"><input type="checkbox" data-cfg="' + k + '"' + (v ? ' checked' : '') + '><span></span></span></label>';
  function folhaComparar() {
    const L = [
      ['Cliente paga no Pix ou cartão ao agendar', 'Sim: tudo (com desconto) ou só o sinal', 'Não aparece entre os recursos do Booksy Brasil'],
      ['Sinal obrigatório para quem já faltou', 'Automático, depois de N faltas', 'Permite bloquear quem falta (opcional)'],
      ['Cancelou no prazo', 'O valor vira crédito na hora', '—'],
      ['Faltou sem avisar', 'O sinal fica com a barbearia e aparece no caixa', '—'],
      ['Assinatura mensal (clube)', 'Sim, cobrada no Pix Automático', 'Tem assinaturas; Pix não é citado'],
      ['Preço diferente por barbeiro', 'Sim', 'Sim'],
      ['Cliente remarca sozinho', 'Sim, mantendo o que já pagou', 'Sim'],
      ['Promoção em horário vazio', 'Desconto automático nos dias e horas parados', 'Tem descontos em horários vagos'],
      ['Pedido de avaliação no Google', 'Automático, depois do atendimento', 'As avaliações ficam no próprio Booksy'],
      ['Mensagens automáticas', 'WhatsApp: confirmação, lembretes, agradecimento, cancelamento e convite para voltar', 'Lembretes automáticos; WhatsApp não é citado'],
      ['Lista de espera', 'Sim, com aviso no WhatsApp', 'Sim'],
      ['Cartão fidelidade', 'Sim, a cada N atendimentos', 'Não descreve programa de pontos'],
      ['Onde o cliente agenda', 'Página só da sua barbearia', 'App que também é vitrine de outras barbearias'],
      ['Trazer clientes do sistema atual', 'Importação por planilha', '—'],
      ['Preço', 'A definir', 'R$ 99,99/mês + R$ 20 por profissional extra (+ impostos)']
    ];
    folha('<h2>Navalha × Booksy</h2><p class="note">Comparação com o que o Booksy publica no site oficial do Brasil (consultado em novembro de 2026).</p><div class="cmp"><table><thead><tr><th></th><th>Navalha</th><th>Booksy</th></tr></thead><tbody>' + L.map((l) => '<tr><td>' + esc(l[0]) + '</td><td class="nv">' + esc(l[1]) + '</td><td>' + esc(l[2]) + '</td></tr>').join('') + '</tbody></table></div><p class="note">Fontes: biz.booksy.com/pt-br/recursos, /precos e /recursos/marketplace. "—" quer dizer que não encontramos no site.</p>');
  }
  /* importação de clientes (CSV com nome e telefone) */
  function importarCSV(txt) {
    const linhas = txt.replace(/\r/g, '').split('\n').filter((l) => l.trim());
    if (!linhas.length) return { novos: 0, rep: 0 };
    const sep = (linhas[0].match(/;/g) || []).length > (linhas[0].match(/,/g) || []).length ? ';' : ',';
    const cab = linhas[0].toLowerCase().split(sep).map((x) => x.trim().replace(/"/g, ''));
    let iN = cab.findIndex((x) => /nome|name|cliente/.test(x)), iT = cab.findIndex((x) => /tel|fone|celular|whats|phone/.test(x)), ini = 1;
    if (iN < 0 || iT < 0) { iN = 0; iT = 1; ini = 0; }
    let novos = 0, rep = 0;
    linhas.slice(ini).forEach((l) => {
      const c = l.split(sep).map((x) => x.trim().replace(/^"|"$/g, '')), nome = c[iN], tel = c[iT];
      if (!nome || dig(tel).length < 10) return;
      if (db().clientes.some((x) => dig(x.tel) === dig(tel))) { rep++; return; }
      db().clientes.push({ id: Dd.rid(), nome, tel, obs: '', criado: hoje(), importado: true }); novos++;
    });
    salvar(); return { novos, rep };
  }
  const CSV_EXEMPLO = 'Nome;Telefone;Último atendimento\nAlexandre Pimenta;(92) 98800-1001;12/09/2026\nBernardo Queiroga;(92) 98800-1002;03/10/2026\nCláudio Rangel;(92) 98800-1003;28/08/2026\nDênis Albuquerque;(92) 98800-1004;15/10/2026\nEverton Sampaio;(92) 98800-1005;01/11/2026\nFrancisco Holanda;(92) 98800-1006;20/07/2026';

  /* ================================================================ ESTRUTURA ================================================================ */
  const escuro = () => document.documentElement.dataset.tema === 'escuro';
  function topo() {
    return '<header class="hdr"><div class="in"><div class="marca">' + window.NV_LOGO + '<b>Navalha</b></div><button class="tema" data-act="tema" aria-label="' + (escuro() ? 'Usar modo claro' : 'Usar modo escuro') + '" title="' + (escuro() ? 'Modo claro' : 'Modo escuro') + '">' + ic(escuro() ? 'sol' : 'lua') + '</button><div class="modo" role="tablist" aria-label="Escolha o lado">' +
      '<button role="tab" data-act="modo" data-v="cliente" aria-selected="' + (S.modo === 'cliente') + '">' + ic('cal') + '<span>Agendar</span></button><button role="tab" data-act="modo" data-v="painel" aria-selected="' + (S.modo === 'painel') + '">' + ic('loja') + '<span>Painel da barbearia</span></button></div></div></header>';
  }
  function folha(html) {
    fecharFolha(); const o = document.createElement('div'); o.className = 'sheet-bg';
    o.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><button class="sh-x" data-act="fechar" aria-label="Fechar">' + ic('x') + '</button>' + html + '</div>';
    document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('on'));
  }
  function fecharFolha() { const o = $('.sheet-bg'); if (o) o.remove(); }
  function render() {
    const y = window.scrollY;
    const corpo = S.modo === 'cliente' ? viewCliente() : ({ agenda: viewAgenda, clientes: viewClientes, caixa: viewCaixa, clube: viewClube, ajustes: viewAjustes }[S.tab] || viewAgenda)();
    $('#app').innerHTML = topo() + '<main class="in main ' + S.modo + '">' + corpo + '</main>' + (S.modo === 'painel' ? navPainel() : '');
    document.body.classList.toggle('pn', S.modo === 'painel');
    if (render.manter) window.scrollTo(0, y); render.manter = false;
    try { sessionStorage.setItem('nv.s', JSON.stringify({ modo: S.modo, tab: S.tab })); } catch (e) { /* ok */ }
  }
  const rolarAgendar = () => { const e = $('#agendar'); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' }); };
  function acharOuCriar(nome, tel) {
    let c = db().clientes.find((x) => dig(x.tel) === dig(tel));
    if (!c) { c = { id: Dd.rid(), nome, tel, obs: '', criado: hoje(), novo: true }; db().clientes.push(c); }
    return c;
  }
  function avisarFila(a) {
    const e = (db().espera || []).filter((x) => x.ativo && x.data === a.data);
    if (e.length) setTimeout(() => toast(e.length + ' pessoa(s) na lista de espera para esse dia. Avise pela Agenda.'), 900);
  }
  function resImport(r) { return '<p class="pronto">' + ic('ok') + '<span><b>' + r.novos + ' clientes importados</b>' + (r.rep ? ' · ' + r.rep + ' já estavam cadastrados' : '') + '<br><button class="lk" data-act="tab" data-t="clientes">Ver em Clientes</button></span></p>'; }
  function folhaAssinar(p) {
    const cfg = cfgP(), code = Dd.pix({ chave: cfg.chave, nome: cfg.recebedor, cidade: cfg.cidade, valor: p.preco, txid: 'CLUBE' + p.id.toUpperCase(), info: p.nome + ' mensal' });
    folha('<h2>Assinar o ' + esc(p.nome) + '</h2><p class="note">' + esc(p.desc) + ' por <b>' + money(p.preco) + '/mês</b>.</p><form data-form="assinar" data-id="' + p.id + '"><label class="f"><span>Seu nome</span><input name="nome" required value="' + esc(S.res.nome || '') + '"></label><label class="f"><span>WhatsApp</span><input name="tel" type="tel" required value="' + esc(S.res.tel || '') + '"></label>' +
      '<div class="pa"><div class="qr sm">' + window.QR.svg(code, '#171513') + '</div><ol><li>Pague a 1ª mensalidade com este QR no app do banco.</li><li>O banco pergunta se você autoriza as próximas cobranças pelo <b>Pix Automático</b>, todo mês, no mesmo valor.</li><li>Pronto. Para cancelar, é no próprio app do banco.</li></ol></div>' +
      '<button class="btn primary block">Simular autorização no banco</button><p class="note c">Demonstração: chave Pix fictícia, nada é cobrado.</p></form>');
  }

  /* ================================================================ EVENTOS ================================================================ */
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-act]'); if (!a) { if (ev.target.classList.contains('sheet-bg')) fecharFolha(); return; }
    const k = a.dataset.act, id = a.dataset.id, R = S.res;
    const ag = id && db().agendamentos.find((x) => x.id === id);
    switch (k) {
      case 'modo': S.modo = a.dataset.v; if (S.modo === 'painel') S.agDia = hoje(); render(); window.scrollTo(0, 0); break;
      case 'tab': fecharFolha(); S.tab = a.dataset.t; S.busca = ''; render(); window.scrollTo(0, 0); break;
      case 'fechar': fecharFolha(); break;
      case 'tema': { const t = escuro() ? 'claro' : 'escuro'; document.documentElement.dataset.tema = t; try { localStorage.setItem('nv.tema', t); } catch (e) { /* ok */ } render.manter = true; render(); break; }
      case 'r-serv': S.res = { passo: 2, servico: id, nome: R.nome, tel: R.tel }; render(); rolarAgendar(); break;
      case 'r-barb': R.barbeiro = id; R.barbeiroFinal = ''; R.passo = 3; R.data = ''; render(); rolarAgendar(); break;
      case 'r-dia': R.data = a.dataset.v; render.manter = true; render(); break;
      case 'r-hora': {
        R.hora = a.dataset.v; R.barbeiroFinal = a.dataset.b; R.promo = promoDe(R.data, R.hora);
        if (R.remarcar) {
          const x = db().agendamentos.find((y) => y.id === R.remarcar), pb = pr(R.servico, R.barbeiroFinal);
          Object.assign(x, { data: R.data, hora: R.hora, barbeiro: R.barbeiroFinal, servico: R.servico, dur: Math.ceil(pb.dur / 15) * 15, status: 'agendado', lembrado: false, remarcado: (x.remarcado || 0) + 1 });
          if (x.pagoTipo !== 'clube' && x.pagoTipo !== 'total') x.preco = pb.preco;
          enviarMsg('remarcacao', x); salvar('Horário remarcado'); R.feito = x.id; R.passo = 7; R.remarcou = true; delete R.remarcar; render(); rolarAgendar(); break;
        }
        R.passo = 4; render(); rolarAgendar(); break;
      }
      case 'remarcar-meu': {
        if (minutosAte(ag) < cfgP().horasCancelar * 60) { toast('Faltam menos de ' + cfgP().horasCancelar + ' h. Para remarcar, fale com a barbearia.'); break; }
        const c = cli(ag.cliente); S.res = { passo: 3, servico: ag.servico, barbeiro: ag.barbeiro, remarcar: ag.id, nome: c.nome, tel: c.tel, data: '' }; render(); rolarAgendar(); break;
      }
      case 'r-volta': R.passo = Math.max(1, R.passo - 1); if (R.passo < 4) R.hora = ''; if (R.passo < 3) { R.barbeiro = ''; R.barbeiroFinal = ''; } render.manter = true; render(); break;
      case 'r-op': R.op = a.value; render.manter = true; render(); break;
      case 'usar-tel': { const f = a.closest('form'); f.tel.value = a.dataset.v; if (!f.nome.value) f.nome.value = a.dataset.n; break; }
      case 'r-pagar': {
        const s = comPromo(comPreco(serv(R.servico), R.barbeiroFinal || R.barbeiro), R.promo), c = acharOuCriar(R.nome, R.tel), o = opcoes(c, s).find((x) => x.k === R.op && !x.bloqueado);
        if (!o) { toast('Escolha como prefere pagar.'); break; }
        const bid = R.barbeiroFinal || R.barbeiro, dur = Math.ceil(s.dur / 15) * 15;
        if (Dd.livres(bid, R.data, dur).indexOf(R.hora) < 0) { toast('Esse horário acabou de ser ocupado. Escolha outro.'); R.passo = 3; render(); break; }
        const n = { id: Dd.rid(), cliente: c.id, barbeiro: bid, servico: s.id, data: R.data, hora: R.hora, dur, preco: s.preco, promo: R.promo || 0, status: 'agendado', pagto: '', origem: 'online', lembrado: false, meu: true };
        if (o.k === 'clube') { n.pagoTipo = 'clube'; n.pago = 0; }
        else if (o.k === 'total' || o.k === 'sinal') {
          n.pagoTipo = o.k; if (o.k === 'total') n.desconto = Math.round((o.desconto || 0) * 100) / 100;
          const devido = o.k === 'total' ? s.preco - n.desconto : cfgP().sinal;
          if (!o.agora) { n.pago = devido; n.creditoUsado = devido; n.pagoVia = 'credito'; c.credito = Math.round((c.credito - devido) * 100) / 100; }
          else { n.status = 'aguardando'; n.cobrar = o.agora; n.expira = Date.now() + 10 * 60000; }
        }
        db().agendamentos.push(n); salvar();
        if (n.status === 'aguardando') { R.pend = n.id; R.via = 'pix'; R.passo = 6; render(); rolarAgendar(); iniciarRelogio(); }
        else { enviarMsg('confirmacao', n); salvar(); R.feito = n.id; R.passo = 7; render(); rolarAgendar(); }
        break;
      }
      case 'carteira': { a.disabled = true; a.innerHTML = '<i class="spin"></i> Confirmando no celular…'; const v = a.dataset.v; setTimeout(() => { confirmarPagamento(v); toast('Pago ' + viaTxt(v) + ' · horário confirmado'); }, 1300); break; }
      case 'via': R.via = a.dataset.v; render.manter = true; render(); break;
      case 'copiar': { const t = $('#pix-code').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Código Pix copiado'), () => toast('Selecione e copie o código')); break; }
      case 'simular-pago': confirmarPagamento('pix'); toast('Pix recebido · horário confirmado'); break;
      case 'r-desistir': { const p = db().agendamentos.find((x) => x.id === R.pend); if (p) { p.status = 'cancelado'; p.motivo = 'desistiu do pagamento'; } clearInterval(relogio); R.passo = 5; salvar('Horário liberado'); render(); break; }
      case 'r-novo': S.res = { passo: 1, nome: R.nome, tel: R.tel }; delete R.remarcou; render(); rolarAgendar(); break;
      case 'espera': {
        const nome = prompt('Seu nome:', R.nome || ''); if (!nome) break; const tel = prompt('Seu WhatsApp (com DDD):', R.tel || ''); if (!tel || dig(tel).length < 10) { toast('WhatsApp inválido'); break; }
        const c = acharOuCriar(nome, tel); R.nome = nome; R.tel = tel;
        db().espera = (db().espera || []).concat([{ id: Dd.rid(), cliente: c.id, servico: R.servico, data: R.data, ativo: true, em: Date.now() }]);
        salvar('Você está na lista de espera para ' + diaLongo(R.data) + '. Avisamos no WhatsApp se abrir vaga.'); render.manter = true; render(); break;
      }
      case 'ics': ics(ag); break;
      case 'cancelar-meu': {
        const ok = minutosAte(ag) >= cfgP().horasCancelar * 60, c = cli(ag.cliente);
        const txt = ag.pago ? (ok ? 'Cancelar? Os ' + money(ag.pago) + ' pagos viram crédito para o próximo horário.' : 'Faltam menos de ' + cfgP().horasCancelar + ' h. Se cancelar agora, o valor de ' + money(ag.pago) + ' fica com a barbearia. Cancelar mesmo assim?') : 'Cancelar este horário?';
        if (!confirm(txt)) break;
        ag.status = 'cancelado';
        if (ag.pago) { if (ok) c.credito = Math.round(((c.credito || 0) + ag.pago) * 100) / 100; else ag.retido = ag.pago; }
        enviarMsg('cancelamento', ag, c, { credito: ag.pago && ok ? ag.pago : 0 });
        avisarFila(ag); salvar(ag.pago && ok ? 'Cancelado. ' + money(ag.pago) + ' de crédito para o próximo horário.' : 'Horário cancelado. A vaga voltou para a agenda.'); render.manter = true; render(); break;
      }
      case 'ag-dia': S.agDia = Dd.dia(Number(a.dataset.v), S.agDia); render.manter = true; render(); break;
      case 'ag-hoje': S.agDia = hoje(); render.manter = true; render(); break;
      case 'ag-abrir': folhaAg(ag); break;
      case 'confirmar': ag.status = 'confirmado'; salvar('Confirmado'); fecharFolha(); render.manter = true; render(); break;
      case 'concluir': { const p = $('input[name="pagto"]:checked'), r = falta(ag); ag.status = 'concluido'; ag.pagto = ag.pagoTipo === 'clube' ? 'clube' : r ? (p ? p.value : 'pix') : 'antecipado'; const mp = enviarMsg('pos', ag); salvar((r ? 'Atendido · recebido ' + money(r) : 'Atendido · já estava pago') + (mp ? ' · agradecimento enviado no WhatsApp' : '')); fecharFolha(); render.manter = true; render(); break; }
      case 'faltou': ag.status = 'faltou'; if (ag.pago) ag.retido = ag.pago; salvar(ag.pago ? 'Falta registrada · ' + money(ag.pago) + ' ficam com a barbearia' : 'Falta registrada'); fecharFolha(); render.manter = true; render(); break;
      case 'cancelar': if (confirm('Cancelar este horário?' + (ag.pago ? ' O valor pago vira crédito do cliente.' : ''))) { ag.status = 'cancelado'; if (ag.pago) { const c = cli(ag.cliente); c.credito = Math.round(((c.credito || 0) + ag.pago) * 100) / 100; } enviarMsg('cancelamento', ag, null, { credito: ag.pago || 0 }); avisarFila(ag); salvar('Cancelado. O horário ficou livre.'); fecharFolha(); render.manter = true; render(); } break;
      case 'lembrar': ag.lembrado = true; salvar(); setTimeout(() => { render.manter = true; render(); }, 300); break;
      case 'avisar-fila': { const e = (db().espera || []).find((x) => x.id === id); if (e) { e.avisado = Date.now(); salvar(); setTimeout(() => { render.manter = true; render(); }, 300); } break; }
      case 'encaixe': folhaEncaixe(); break;
      case 'remarcar': folhaEncaixe(ag); break;
      case 'encaixe-cli': folhaEncaixe(); { const f = $('form[data-form="encaixe"]'); f.cliente.value = id; } break;
      case 'enc-hora': { const f = a.closest('form'); f.hora.value = a.dataset.v; f.querySelectorAll('.sl').forEach((x) => x.classList.toggle('on', x === a)); break; }
      case 'cli-abrir': folhaCliente(cli(id)); break;
      case 'filtro-cli': S.filtroCli = a.dataset.v; render(); break;
      case 'caixa-per': S.caixaPer = a.dataset.v; render.manter = true; render(); break;
      case 'clube-pago': { const c = cli(id); c.clube.status = 'ativo'; salvar('Mensalidade recebida'); render.manter = true; render(); break; }
      case 'assinar': folhaAssinar(plano(id)); break;
      case 'comparar': folhaComparar(); break;
      case 'precos': folhaPrecos(serv(id)); break;
      case 'exc-nova': folhaExcecao(); break;
      case 'exc-del': { db().excecoes = excs().filter((x) => x.id !== id); salvar('Removido'); render.manter = true; render(); break; }
      case 'ver-msg': { const m = (db().mensagens || []).find((x) => x.id === id); if (m) folha('<h2>' + esc(MSG_NOME[m.tipo] || '') + '</h2><p class="note">Para ' + esc(cli(m.cliente).nome) + ' · ' + esc(cli(m.cliente).tel) + '</p>' + bolha(m)); break; }
      case 'csv-exemplo': { const r = importarCSV(CSV_EXEMPLO); $('#csv-res').innerHTML = resImport(r); break; }
      case 'restaurar': if (confirm('Voltar todos os dados fictícios ao início?')) { Dd.restaurar(); S.res = { passo: 1 }; toast('Dados restaurados'); render(); } break;
    }
  });
  document.addEventListener('submit', (ev) => {
    const f = ev.target, k = f.dataset.form; if (!k) return; ev.preventDefault();
    const g = (n) => String((f[n] && f[n].value) || '').trim();
    if (k === 'dados') {
      if (dig(g('tel')).length < 10) { toast('Confira o WhatsApp (com DDD).'); return; }
      Object.assign(S.res, { nome: g('nome'), tel: g('tel'), passo: 5, op: '' }); render(); rolarAgendar();
    } else if (k === 'cartao') {
      const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Processando…';
      setTimeout(() => { confirmarPagamento('cartao'); toast('Pagamento aprovado · horário confirmado'); }, 1300);
    } else if (k === 'assinar') {
      if (dig(g('tel')).length < 10) { toast('Confira o WhatsApp (com DDD).'); return; }
      const p = plano(f.dataset.id), c = acharOuCriar(g('nome'), g('tel'));
      c.clube = { plano: p.id, desde: hoje(), dia: Math.min(28, Number(hoje().slice(8))), status: 'ativo' }; salvar();
      S.res = { passo: 1, nome: c.nome, tel: c.tel };
      folha('<div class="ok-box"><div class="ok-i">' + ic('ok') + '</div><h2>Bem-vindo ao ' + esc(p.nome) + '!</h2><p>' + money(p.preco) + ' por mês, debitado todo dia ' + c.clube.dia + ' pelo Pix Automático.<br>Agora é só agendar: o serviço sai como <b>incluso no Clube</b>.</p><p class="note">Cancele quando quiser pelo app do seu banco.</p><button class="btn primary" data-act="fechar">Agendar meu horário</button></div>');
      render();
    } else if (k === 'excecao') {
      const x = { id: Dd.rid(), tipo: g('tipo'), barbeiro: g('barbeiro'), de: g('de'), ate: g('ate') && g('ate') >= g('de') ? g('ate') : g('de'), motivo: g('motivo') || (g('tipo') === 'fechado' ? (g('barbeiro') === 'todos' ? 'Fechado' : 'Folga') : 'Horário especial') };
      if (x.tipo === 'aberto') { x.ini = g('ini') || '09:00'; x.fim = g('fim') || '14:00'; if (Dd.mh(x.fim) <= Dd.mh(x.ini)) { toast('O horário de fechar precisa ser depois do de abrir.'); return; } }
      excs().push(x); const n = afetados(x).length; salvar(n ? 'Salvo. ' + n + ' horário(s) já marcado(s) nesse período: remarque pela Agenda.' : 'Salvo. A página de agendamento já foi atualizada.'); fecharFolha(); render.manter = true; render();
    } else if (k === 'encaixe') {
      if (!g('hora')) { toast('Escolha um horário livre.'); return; }
      if (f.dataset.ed) {
        const x = db().agendamentos.find((y) => y.id === f.dataset.ed), pb = pr(g('servico'), g('barbeiro'));
        Object.assign(x, { data: g('data'), hora: g('hora'), barbeiro: g('barbeiro'), servico: g('servico'), dur: Math.ceil(pb.dur / 15) * 15, status: 'agendado', lembrado: false, remarcado: (x.remarcado || 0) + 1 });
        if (x.pagoTipo !== 'clube' && x.pagoTipo !== 'total') x.preco = pb.preco;
        const mm = enviarMsg('remarcacao', x); S.agDia = g('data'); salvar('Remarcado' + (mm ? ' · cliente avisado no WhatsApp' : '')); fecharFolha(); render(); return;
      }
      let cid = g('cliente');
      if (!cid) { if (!g('nome')) { toast('Escolha o cliente ou digite o nome.'); return; } cid = acharOuCriar(g('nome'), g('tel') || ('(92) 9' + Date.now().toString().slice(-8))).id; }
      const s = comPreco(serv(g('servico')), g('barbeiro')), cl = clubeCobre(cli(cid), s.id);
      db().agendamentos.push({ id: Dd.rid(), cliente: cid, barbeiro: g('barbeiro'), servico: s.id, data: g('data'), hora: g('hora'), dur: Math.ceil(s.dur / 15) * 15, preco: s.preco, status: 'confirmado', pagto: '', origem: 'balcão', lembrado: true, pagoTipo: cl && !cl.esgotado ? 'clube' : '' });
      S.agDia = g('data'); S.tab = 'agenda'; salvar('Horário agendado'); fecharFolha(); render();
    }
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'busca') { S.busca = t.value; const p = t.selectionStart; render(); const b = $('#busca'); if (b) { b.focus(); b.setSelectionRange(p, p); } }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target, c = t.dataset.campo;
    if (t.id === 'csv' && t.files[0]) { const fr = new FileReader(); fr.onload = () => { $('#csv-res').innerHTML = resImport(importarCSV(String(fr.result))); }; fr.readAsText(t.files[0]); return; }
    if (t.name === 'tipo' && t.closest('form[data-form="excecao"]')) t.closest('form').classList.toggle('ab', t.value === 'aberto');
    if (t.closest('form[data-form="encaixe"]') && ['servico', 'barbeiro', 'data'].indexOf(t.name) >= 0) slotsEncaixe();
    if (t.dataset.cfg) { const cfg = cfgP(), k = t.dataset.cfg; cfg[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Math.max(0, Number(t.value) || 0) : t.value.trim(); salvar('Ajuste de pagamento salvo'); render.manter = true; render(); return; }
    if (t.dataset.fid) { const f = cfgF(), k = t.dataset.fid; f[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Math.max(2, Number(t.value) || 10) : t.value.trim(); salvar('Ajuste de fidelidade salvo'); render.manter = true; render(); return; }
    if (t.dataset.promo) {
      const pp = cfgPr(), k = t.dataset.promo;
      if (k === 'ativo') pp.ativo = t.checked; else if (k === 'desconto') pp.desconto = Math.max(5, Math.min(50, Number(t.value) || 15)); else if (k === 'ate') pp.ate = t.value || '12:00';
      else if (k === 'dia') { const d = Number(t.value); pp.dias = t.checked ? pp.dias.concat([d]).sort() : pp.dias.filter((x) => x !== d); }
      salvar('Promoção salva'); render.manter = true; render(); return;
    }
    if (t.dataset.loja) { db().loja[t.dataset.loja] = t.value.trim(); salvar('Link salvo'); return; }
    if (t.dataset.msg) { const m = cfgM()[t.dataset.msg]; if (t.dataset.k === 'ativo') m.ativo = t.checked; else m.txt = t.value; salvar('Mensagem salva'); return; }
    if (t.dataset.pb) {
      const s = serv(t.dataset.s), bid = t.dataset.b, cur = s.precos[bid];
      if (t.dataset.pb === 'on') { if (t.checked) s.precos[bid] = cur || [s.preco, s.dur]; else if (Object.keys(s.precos).length > 1) delete s.precos[bid]; else { t.checked = true; toast('Pelo menos um barbeiro precisa fazer o serviço.'); return; } }
      else if (cur) { if (t.dataset.pb === 'preco') cur[0] = Math.max(0, Number(t.value) || 0); else cur[1] = Math.max(5, Number(t.value) || 5); }
      const v = Object.values(s.precos); s.preco = Math.min(...v.map((x) => x[0])); s.dur = Math.min(...v.map((x) => x[1]));
      if (t.dataset.pb === 'on') { const row = t.closest('.svc'), v2 = s.precos[bid]; row.querySelectorAll('input[type=number]').forEach((x) => { x.disabled = !v2; x.value = v2 ? (x.dataset.pb === 'preco' ? v2[0] : v2[1]) : ''; }); }
      salvar(s.nome + ' · ' + barb(bid).nome + ' atualizado'); render.manter = true; render(); return;
    }
    if (!c) return;
    if (c === 'comissao') { const b = db().equipe.find((x) => x.id === t.dataset.id); b.comissao = Math.max(0, Math.min(100, Number(t.value) || 0)); salvar('Comissão do ' + b.nome + ': ' + b.comissao + '%'); return; }
    if (c === 'plano') { const p = plano(t.dataset.id); p.preco = Math.max(0, Number(t.value) || 0); salvar(p.nome + ': ' + money(p.preco) + '/mês'); render.manter = true; render(); return; }
    const s = db().servicos.find((x) => x.id === t.dataset.id); if (!s) return;
    if (c === 'ativo') s.ativo = t.checked; else if (c === 'preco') s.preco = Math.max(0, Number(t.value) || 0); else if (c === 'dur') s.dur = Math.max(15, Math.round((Number(t.value) || 15) / 15) * 15);
    salvar(s.nome + ' atualizado');
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fecharFolha(); });

  /* horários "aguardando Pix" de sessões antigas que passaram do prazo voltam para a agenda */
  db().agendamentos.forEach((a) => { if (a.status === 'aguardando' && (!a.expira || a.expira < Date.now())) { a.status = 'cancelado'; a.motivo = 'pagamento não concluído'; } }); Dd.salvar();
  cfgM(); semearMsgs();
  document.title = db().loja.nome + ' · Agendamento';
  render();
  setInterval(() => { if (S.modo === 'painel' && S.tab === 'agenda' && !$('.sheet-bg')) { render.manter = true; render(); } }, 60000);
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
})();
