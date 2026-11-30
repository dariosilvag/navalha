/* Navalha · agendamento de barbearia (demonstração).
   Dois lados no mesmo app: a página do cliente (agendar) e o painel da barbearia (agenda, lembretes, clientes, caixa).
   O que o cliente agenda aparece na hora no painel, porque os dois usam os mesmos dados (dados.js). */
(function () {
  'use strict';
  const Dd = window.Dados; Dd.carregar();
  const db = () => Dd.db;
  const S = { modo: 'cliente', tab: 'agenda', res: { passo: 1 }, agDia: Dd.hoje(), busca: '', filtroCli: 'todos', caixaPer: 'mes' };
  try { const o = JSON.parse(sessionStorage.getItem('nv.s') || '{}'); if (o.modo) S.modo = o.modo; if (o.tab) S.tab = o.tab; } catch (e) { /* ok */ }

  /* ---------------- utilitários ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const money = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: (Number(v) || 0) % 1 ? 2 : 0 });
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
  const ativos = () => db().agendamentos.filter((a) => a.status !== 'cancelado');
  const durTxt = (m) => (m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'min' : '') : m + ' min');
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); }
  function salvar(msg) { Dd.salvar(); if (msg) toast(msg); }
  const notaMedia = () => { const r = db().avaliacoes; return r.length ? (r.reduce((s, x) => s + x.nota, 0) / r.length) : 0; };
  const estrelas = (n) => '<span class="stars" aria-label="' + n + ' de 5">' + '★★★★★'.slice(0, Math.round(n)) + '<i>' + '★★★★★'.slice(0, 5 - Math.round(n)) + '</i></span>';

  const P = {
    agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', clientes: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5 6-5s5.4 1.6 6 5"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16 14.6c2.6.1 4.3 1.6 4.8 4.4"/>',
    caixa: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>', servicos: '<circle cx="6" cy="7" r="2.6"/><circle cx="6" cy="17" r="2.6"/><path d="M8.2 8.4 20 17M8.2 15.6 20 7"/>', avaliacoes: '<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7.9-5.6-4-3.9 5.6-.8z"/>',
    wa: '<path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9.2 8.6c.2-.5.5-.6.8-.6h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c.4.9 1.2 1.8 2.2 2.3l.6-.6c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.6 0 1-.8 1.8-1.9 1.8-3 0-5.6-2.6-5.6-5.6 0-.3.1-.5.2-.7z"/>',
    voltar: '<path d="M15 5l-7 7 7 7"/>', prox: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', mais: '<path d="M12 5v14M5 12h14"/>',
    relogio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>', busca: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>', loja: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 11.5V20h13v-8.5M10 20v-5h4v5"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v4M10 15h4"/>', volta: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>', ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'
  };
  const ic = (n, c) => '<svg class="i' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || '') + '</svg>';
  const av = (b, g) => '<span class="av' + (g ? ' g' : '') + '" style="background:' + b.cor + '">' + esc(b.nome[0]) + '</span>';

  /* ilustração da fachada (no lugar de foto) */
  const CAPA = '<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2622"/><stop offset="1" stop-color="#141210"/></linearGradient></defs><rect width="400" height="170" fill="url(#cg)"/>' +
    '<rect x="70" y="40" width="260" height="130" fill="#221E1A"/><rect x="70" y="40" width="260" height="26" fill="#C8963E"/><text x="200" y="58" text-anchor="middle" font-family="Georgia,serif" font-size="15" font-weight="700" fill="#141210" letter-spacing="3">BARBEARIA</text>' +
    '<rect x="88" y="80" width="105" height="90" fill="#3B5266" opacity=".55"/><rect x="207" y="80" width="105" height="90" fill="#3B5266" opacity=".55"/><rect x="88" y="80" width="105" height="90" fill="none" stroke="#C8963E" stroke-width="2"/><rect x="207" y="80" width="105" height="90" fill="none" stroke="#C8963E" stroke-width="2"/>' +
    '<g transform="translate(118 108)"><rect x="0" y="22" width="44" height="8" rx="2" fill="#7A2E2E"/><rect x="6" y="2" width="32" height="22" rx="6" fill="#9C3A3A"/><rect x="18" y="30" width="8" height="24" fill="#888"/></g><g transform="translate(238 108)"><rect x="0" y="22" width="44" height="8" rx="2" fill="#7A2E2E"/><rect x="6" y="2" width="32" height="22" rx="6" fill="#9C3A3A"/><rect x="18" y="30" width="8" height="24" fill="#888"/></g>' +
    '<g transform="translate(40 60)"><rect x="0" y="0" width="14" height="100" rx="7" fill="#fff"/><path d="M0 10 14 0M0 30 14 20M0 50 14 40M0 70 14 60M0 90 14 80" stroke="#C0392B" stroke-width="5"/><path d="M0 20 14 10M0 40 14 30M0 60 14 50M0 80 14 70" stroke="#2D5FA8" stroke-width="5"/><rect x="-3" y="-6" width="20" height="8" rx="3" fill="#C8963E"/><rect x="-3" y="98" width="20" height="8" rx="3" fill="#C8963E"/></g>' +
    '<g transform="translate(346 60)"><rect x="0" y="0" width="14" height="100" rx="7" fill="#fff"/><path d="M0 10 14 0M0 30 14 20M0 50 14 40M0 70 14 60M0 90 14 80" stroke="#C0392B" stroke-width="5"/><path d="M0 20 14 10M0 40 14 30M0 60 14 50M0 80 14 70" stroke="#2D5FA8" stroke-width="5"/><rect x="-3" y="-6" width="20" height="8" rx="3" fill="#C8963E"/><rect x="-3" y="98" width="20" height="8" rx="3" fill="#C8963E"/></g></svg>';

  /* ================================================================ CLIENTE ================================================================ */
  function aberto() {
    const ds = Dd.dsem(hoje()), m = Dd.minAgora(), ts = db().equipe.filter((b) => b.dias.indexOf(ds) >= 0);
    if (!ts.length) return { ab: false, txt: 'Fechado hoje' };
    const ini = Math.min(...ts.map((b) => Dd.mh(b.ini))), fim = Math.max(...ts.map((b) => Dd.mh(b.fim)));
    return m >= ini && m < fim ? { ab: true, txt: 'Aberto agora · fecha às ' + Dd.hm(fim) } : { ab: false, txt: m < ini ? 'Abre às ' + Dd.hm(ini) : 'Fechado agora · abre amanhã' };
  }
  function viewCliente() {
    const L = db().loja, R = S.res, ab = aberto(), nm = notaMedia(), meus = db().agendamentos.filter((a) => a.meu && a.status !== 'cancelado' && a.data >= hoje()).sort((a, b) => (a.data + a.hora < b.data + b.hora ? -1 : 1));
    let h = '<div class="capa">' + CAPA + '<div class="capa-tx"><h1>' + esc(L.nome) + '</h1><p>' + estrelas(nm) + ' <b>' + nm.toFixed(1).replace('.', ',') + '</b> · ' + db().avaliacoes.length + ' avaliações</p></div></div>';
    h += '<div class="loja-info"><span class="' + (ab.ab ? 'ab' : 'fe') + '">' + ic('relogio') + ab.txt + '</span><span>' + ic('pin') + esc(L.end) + '</span></div>';
    if (meus.length) h += '<section class="card"><div class="ch"><h2>Seus horários</h2></div>' + meus.map((a) => '<div class="meu"><div><b>' + esc(serv(a.servico).nome) + ' com ' + esc(barb(a.barbeiro).nome) + '</b><small>' + diaLongo(a.data) + ' às ' + a.hora + '</small></div><button class="btn sm" data-act="cancelar-meu" data-id="' + a.id + '">Cancelar</button></div>').join('') + '</section>';
    h += '<section class="card book" id="agendar"><div class="passos">' + ['Serviço', 'Profissional', 'Horário', 'Confirmar'].map((t, i) => '<span class="' + (R.passo === i + 1 ? 'on' : R.passo > i + 1 ? 'feito' : '') + '"><i>' + (R.passo > i + 1 ? ic('ok') : i + 1) + '</i>' + t + '</span>').join('') + '</div>' + passo() + '</section>';
    h += '<section class="card"><div class="ch"><h2>Equipe</h2></div><div class="equipe">' + db().equipe.map((b) => '<div class="eq">' + av(b, true) + '<b>' + esc(b.nome) + '</b><small>' + esc(b.esp) + '</small><small class="nt">★ ' + b.nota.toFixed(1).replace('.', ',') + '</small></div>').join('') + '</div></section>';
    h += '<section class="card"><div class="ch"><h2>Avaliações</h2><span class="note">' + nm.toFixed(1).replace('.', ',') + ' de 5</span></div>' + db().avaliacoes.slice(0, 5).map((r) => '<div class="rev"><div class="rev-h"><b>' + esc(primeiro(r.cliente)) + '</b>' + estrelas(r.nota) + '<small>' + br(r.data) + ' · com ' + esc(barb(r.barbeiro).nome) + '</small></div><p>' + esc(r.txt) + '</p></div>').join('') + '</section>';
    h += '<section class="card pad sobre"><h2>Funcionamento</h2><ul>' + [1, 2, 3, 4, 5, 6, 0].map((d) => { const ts = db().equipe.filter((b) => b.dias.indexOf(d) >= 0); return '<li' + (d === Dd.dsem(hoje()) ? ' class="hj"' : '') + '><span>' + DSEML[d] + '</span><b>' + (ts.length ? Dd.hm(Math.min(...ts.map((b) => Dd.mh(b.ini)))) + ' às ' + Dd.hm(Math.max(...ts.map((b) => Dd.mh(b.fim)))) : 'fechado') + '</b></li>'; }).join('') + '</ul><p class="note">' + esc(L.politicaFalta) + '</p></section>';
    return h;
  }
  function passo() {
    const R = S.res;
    if (R.passo === 1) return '<div class="lista-serv">' + db().servicos.filter((s) => s.ativo).map((s) => '<button class="sv" data-act="r-serv" data-id="' + s.id + '"><div><b>' + esc(s.nome) + '</b><small>' + esc(s.desc) + '</small><small class="dur">' + ic('relogio') + durTxt(s.dur) + '</small></div><span class="pr">' + money(s.preco) + '</span></button>').join('') + '</div>';
    const s = serv(R.servico);
    const resumo = '<div class="resumo"><span>' + esc(s.nome) + ' · ' + money(s.preco) + '</span>' + (R.barbeiro ? '<span>' + (R.barbeiro === 'qualquer' ? 'Sem preferência' : esc(barb(R.barbeiro).nome)) + '</span>' : '') + (R.hora ? '<span>' + br(R.data) + ' às ' + R.hora + '</span>' : '') + '<button class="lk" data-act="r-volta">' + ic('voltar') + 'Voltar</button></div>';
    if (R.passo === 2) {
      return resumo + '<div class="lista-bar"><button class="bb" data-act="r-barb" data-id="qualquer"><span class="av g qq">' + ic('clientes') + '</span><div><b>Sem preferência</b><small>O primeiro horário livre</small></div></button>' +
        db().equipe.map((b) => { const prox = proxLivre(b.id, s.dur); return '<button class="bb" data-act="r-barb" data-id="' + b.id + '">' + av(b, true) + '<div><b>' + esc(b.nome) + '</b><small>' + esc(b.esp) + ' · ★ ' + b.nota.toFixed(1).replace('.', ',') + '</small><small class="lv">' + (prox ? 'Próximo livre: ' + (prox.data === hoje() ? 'hoje' : prox.data === Dd.dia(1) ? 'amanhã' : DSEM[Dd.dsem(prox.data)] + ' ' + br(prox.data)) + ' às ' + prox.hora : 'Sem horários') + '</small></div></button>'; }).join('') + '</div>';
    }
    if (R.passo === 3) {
      const dias = Array.from({ length: 14 }, (_, i) => Dd.dia(i));
      if (!R.data) R.data = (dias.find((d) => slots(d).length) || dias[0]);
      const sl = slots(R.data), grupos = [['Manhã', 0, 720], ['Tarde', 720, 1080], ['Noite', 1080, 1440]];
      return resumo + '<div class="dias">' + dias.map((d) => { const n = slots(d).length; return '<button class="dd' + (d === R.data ? ' on' : '') + (n ? '' : ' off') + '" data-act="r-dia" data-v="' + d + '"' + (n ? '' : ' disabled') + '><small>' + (d === hoje() ? 'hoje' : DSEM[Dd.dsem(d)]) + '</small><b>' + Number(d.slice(8)) + '</b><small>' + (n ? n + ' vagas' : 'lotado') + '</small></button>'; }).join('') + '</div>' +
        '<p class="dia-l">' + diaLongo(R.data, true) + '</p>' + (sl.length ? grupos.map((g) => { const x = sl.filter((t) => Dd.mh(t.hora) >= g[1] && Dd.mh(t.hora) < g[2]); return x.length ? '<div class="gr"><small>' + g[0] + '</small><div class="slots">' + x.map((t) => '<button class="sl" data-act="r-hora" data-v="' + t.hora + '" data-b="' + t.b + '">' + t.hora + '</button>').join('') + '</div></div>' : ''; }).join('') : '<p class="vazio">Sem horários neste dia. Escolha outro.</p>');
    }
    if (R.passo === 4) {
      const b = barb(R.barbeiroFinal || R.barbeiro);
      return resumo + '<div class="conf"><div class="conf-c">' + av(b, true) + '<div><b>' + esc(s.nome) + ' com ' + esc(b.nome) + '</b><small>' + diaLongo(R.data) + ' · ' + R.hora + ' às ' + Dd.hm(Dd.mh(R.hora) + s.dur) + '</small><small>' + money(s.preco) + ' · pague na barbearia (Pix, cartão ou dinheiro)</small></div></div>' +
        '<form data-form="reserva"><label class="f"><span>Seu nome</span><input name="nome" autocomplete="name" required value="' + esc(R.nome || '') + '" placeholder="Como te chamamos?"></label><label class="f"><span>WhatsApp</span><input name="tel" type="tel" inputmode="tel" autocomplete="tel" required value="' + esc(R.tel || '') + '" placeholder="(92) 90000-0000"></label>' +
        '<p class="note">Você recebe a confirmação e um lembrete no dia anterior. ' + esc(db().loja.politicaFalta) + '</p><button class="btn primary block">Confirmar agendamento</button></form></div>';
    }
    if (R.passo === 5) {
      const a = db().agendamentos.find((x) => x.id === R.feito), b = barb(a.barbeiro), sv = serv(a.servico), L = db().loja;
      return '<div class="ok-box"><div class="ok-i">' + ic('ok') + '</div><h2>Agendado!</h2><p><b>' + esc(sv.nome) + '</b> com <b>' + esc(b.nome) + '</b><br>' + diaLongo(a.data) + ' às ' + a.hora + '</p>' +
        '<div class="acts c"><button class="btn" data-act="ics" data-id="' + a.id + '">' + ic('cal') + 'Pôr na agenda</button><a class="btn wa" target="_blank" rel="noopener" href="' + wa(L.tel, 'Olá! Acabei de agendar ' + sv.nome + ' com o ' + b.nome + ' para ' + diaLongo(a.data) + ' às ' + a.hora + '. Nome: ' + cli(a.cliente).nome + '.') + '">' + ic('wa') + 'Avisar a barbearia</a></div>' +
        '<button class="lk" data-act="r-novo">' + ic('mais') + 'Fazer outro agendamento</button><p class="note dica">Dica para a apresentação: toque em <b>Painel da barbearia</b> no topo e veja este horário aparecer na agenda do ' + esc(b.nome) + '.</p></div>';
    }
    return '';
  }
  function proxLivre(bid, dur) { for (let i = 0; i < 14; i++) { const d = Dd.dia(i), l = Dd.livres(bid, d, Math.ceil(dur / 15) * 15); if (l.length) return { data: d, hora: l[0] }; } return null; }
  function slots(data) {
    const R = S.res, dur = Math.ceil(serv(R.servico).dur / 15) * 15;
    if (R.barbeiro !== 'qualquer') return Dd.livres(R.barbeiro, data, dur).map((h) => ({ hora: h, b: R.barbeiro }));
    const m = {}; db().equipe.forEach((b) => Dd.livres(b.id, data, dur).forEach((h) => { if (!m[h]) m[h] = b.id; }));
    return Object.keys(m).sort().map((h) => ({ hora: h, b: m[h] }));
  }
  function ics(a) {
    const s = serv(a.servico), b = barb(a.barbeiro), L = db().loja, f = (d, m) => d.replace(/-/g, '') + 'T' + Dd.hm(m).replace(':', '') + '00';
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Navalha demo//PT', 'BEGIN:VEVENT', 'UID:' + a.id + '@navalha.demo', 'DTSTART;TZID=America/Manaus:' + f(a.data, Dd.mh(a.hora)), 'DTEND;TZID=America/Manaus:' + f(a.data, Dd.mh(a.hora) + a.dur), 'SUMMARY:' + s.nome + ' com ' + b.nome + ' (' + L.nome + ')', 'LOCATION:' + L.end, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Lembrete', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const u = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })), l = document.createElement('a'); l.href = u; l.download = 'agendamento-barbearia.ics'; document.body.appendChild(l); l.click(); l.remove();
  }

  /* ================================================================ PAINEL ================================================================ */
  const TABS = [['agenda', 'Agenda'], ['clientes', 'Clientes'], ['caixa', 'Caixa'], ['servicos', 'Serviços'], ['avaliacoes', 'Avaliações']];
  function navPainel() {
    const amanha = ativos().filter((a) => a.data === Dd.dia(1) && !a.lembrado && a.status === 'agendado').length;
    return '<nav class="nav" aria-label="Painel">' + TABS.map((t) => '<button data-act="tab" data-t="' + t[0] + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[0]) + '<span>' + t[1] + '</span>' + (t[0] === 'agenda' && amanha ? '<b class="bdg">' + amanha + '</b>' : '') + '</button>').join('') + '</nav>';
  }
  const ST = { agendado: ['Agendado', ''], confirmado: ['Confirmado', 'ok'], concluido: ['Atendido', 'done'], faltou: ['Faltou', 'bad'], cancelado: ['Cancelado', 'bad'] };
  /* ---- agenda ---- */
  function viewAgenda() {
    const d = S.agDia, ds = Dd.dsem(d), ags = ativos().filter((a) => a.data === d), equipe = db().equipe.filter((b) => b.dias.indexOf(ds) >= 0 || ags.some((a) => a.barbeiro === b.id));
    const fat = ags.filter((a) => a.status !== 'faltou').reduce((s, a) => s + a.preco, 0), feitos = ags.filter((a) => a.status === 'concluido');
    let livresN = 0; equipe.forEach((b) => (livresN += Dd.livres(b.id, d, 30).length));
    const amanha = ativos().filter((a) => a.data === Dd.dia(1) && (a.status === 'agendado' || a.status === 'confirmado')).sort((a, b) => (a.hora < b.hora ? -1 : 1));
    let h = '<div class="tit row2"><div><div class="kicker">Painel da barbearia</div><h1>Agenda</h1></div><button class="btn primary" data-act="encaixe">' + ic('mais') + 'Encaixe</button></div>';
    h += '<div class="dnav"><button class="btn ico" data-act="ag-dia" data-v="-1" aria-label="Dia anterior">' + ic('voltar') + '</button><div class="dnav-t"><b>' + diaLongo(d) + '</b>' + (d !== hoje() ? '<button class="lk" data-act="ag-hoje">ir para hoje</button>' : '') + '</div><button class="btn ico" data-act="ag-dia" data-v="1" aria-label="Próximo dia">' + ic('prox') + '</button></div>';
    h += '<div class="kpis">' + kpi('Agendados', ags.length, feitos.length + ' atendidos') + kpi('Previsto no dia', money(fat), money(feitos.reduce((s, a) => s + a.preco, 0)) + ' já recebidos', 'ok') + kpi('Horários livres', livresN ? '~' + Math.round(livresN / 2) : 0, 'de 30 min', livresN ? '' : 'warn') + kpi('Faltas', ags.filter((a) => a.status === 'faltou').length, 'no dia', ags.some((a) => a.status === 'faltou') ? 'bad' : '') + '</div>';
    if (!equipe.length) h += '<section class="card"><p class="vazio">Barbearia fechada neste dia.</p></section>';
    else {
      const ini = Math.min(...equipe.map((b) => Dd.mh(b.ini))), fim = Math.max(...equipe.map((b) => Dd.mh(b.fim))), PX = 1.5, agora = Dd.minAgora();
      h += '<div class="grade-ag" style="--cols:' + equipe.length + '"><div class="horas" style="height:' + (fim - ini) * PX + 'px">' + Array.from({ length: Math.ceil((fim - ini) / 60) }, (_, i) => '<span style="top:' + (i * 60 * PX) + 'px">' + Dd.hm(ini + i * 60) + '</span>').join('') + '</div>' +
        equipe.map((b) => '<div class="colb"><div class="colb-h">' + av(b) + '<b>' + esc(b.nome) + '</b><small>' + ags.filter((a) => a.barbeiro === b.id).length + '</small></div><div class="trilho" style="height:' + (fim - ini) * PX + 'px">' +
          Array.from({ length: Math.ceil((fim - ini) / 60) }, (_, i) => '<i class="lh" style="top:' + (i * 60 * PX) + 'px"></i>').join('') +
          '<div class="alm" style="top:' + (Dd.mh(b.almoco[0]) - ini) * PX + 'px;height:' + (Dd.mh(b.almoco[1]) - Dd.mh(b.almoco[0])) * PX + 'px">almoço</div>' +
          (d === hoje() && agora > ini && agora < fim ? '<div class="agora" style="top:' + (agora - ini) * PX + 'px"></div>' : '') +
          ags.filter((a) => a.barbeiro === b.id).map((a) => { const c = cli(a.cliente), s = serv(a.servico); return '<button class="bl ' + a.status + '" style="top:' + (Dd.mh(a.hora) - ini) * PX + 'px;height:' + (a.dur * PX - 3) + 'px;--c:' + b.cor + '" data-act="ag-abrir" data-id="' + a.id + '"><b>' + a.hora + ' ' + esc(primeiro(c.nome)) + '</b><small>' + esc(s.nome) + '</small>' + (a.meu ? '<em>novo · online</em>' : '') + '</button>'; }).join('') + '</div></div>').join('') + '</div>';
      h += '<p class="note leg"><i class="lg agendado"></i>agendado <i class="lg confirmado"></i>confirmado <i class="lg concluido"></i>atendido <i class="lg faltou"></i>faltou</p>';
    }
    h += '<section class="card"><div class="ch"><h2>' + ic('sino') + 'Lembretes de amanhã</h2><span class="note">' + amanha.filter((a) => a.lembrado || a.status === 'confirmado').length + ' de ' + amanha.length + ' avisados</span></div>' +
      (amanha.length ? amanha.map((a) => { const c = cli(a.cliente), s = serv(a.servico), b = barb(a.barbeiro), feito = a.lembrado || a.status === 'confirmado';
        return '<div class="lem"><div class="rb"><b>' + a.hora + ' · ' + esc(c.nome) + '</b><small>' + esc(s.nome) + ' com ' + esc(b.nome) + '</small></div>' + (feito ? '<span class="tag ok">' + ic('ok') + (a.status === 'confirmado' ? 'confirmado' : 'avisado') + '</span>' : '<a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! Lembrete da ' + db().loja.nome + ': amanhã às ' + a.hora + ', ' + s.nome + ' com o ' + b.nome + '. Responda 1 para confirmar ou 2 para remarcar. 💈') + '" data-act="lembrar" data-id="' + a.id + '">' + ic('wa') + 'Lembrar</a>') + '</div>'; }).join('') + '<p class="note pad">Lembrete no dia anterior é o que mais reduz falta. Na versão completa, eles saem sozinhos.</p>' : '<p class="vazio">Nenhum horário amanhã.</p>') + '</section>';
    return h;
  }
  function kpi(r, v, d, tom) { return '<div class="kpi' + (tom ? ' ' + tom : '') + '"><span>' + r + '</span><b>' + v + '</b><small>' + d + '</small></div>'; }
  function folhaAg(a) {
    const c = cli(a.cliente), s = serv(a.servico), b = barb(a.barbeiro), st = ST[a.status];
    const hist = db().agendamentos.filter((x) => x.cliente === a.cliente && x.status === 'concluido' && x.data < a.data).length;
    let h = '<div class="fh">' + av(b, true) + '<div><h2>' + esc(c.nome) + '</h2><small>' + a.hora + ' às ' + Dd.hm(Dd.mh(a.hora) + a.dur) + ' · ' + diaLongo(a.data) + '</small></div></div>' +
      '<div class="lin"><span>Serviço</span><b>' + esc(s.nome) + ' · ' + money(a.preco) + '</b></div><div class="lin"><span>Barbeiro</span><b>' + esc(b.nome) + '</b></div><div class="lin"><span>Situação</span><span class="tag ' + st[1] + '">' + st[0] + '</span>' + (a.pagto ? '<small>pago no ' + ({ pix: 'Pix', cartao: 'cartão', dinheiro: 'dinheiro' }[a.pagto]) + '</small>' : '') + '</div>' +
      '<div class="lin"><span>Cliente</span><small>' + (hist ? hist + ' visita' + (hist > 1 ? 's' : '') + ' antes desta' : 'primeira vez 🎉') + ' · veio por ' + esc(a.origem) + '</small></div>' + (c.obs ? '<p class="obs">' + esc(c.obs) + '</p>' : '');
    if (a.status === 'agendado' || a.status === 'confirmado') {
      h += '<div class="f"><span>Recebimento</span><div class="seg wrap" id="pg">' + [['pix', 'Pix'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']].map((x, i) => '<label><input type="radio" name="pagto" value="' + x[0] + '"' + (i ? '' : ' checked') + '><span>' + x[1] + '</span></label>').join('') + '</div></div>' +
        '<div class="acts"><button class="btn primary" data-act="concluir" data-id="' + a.id + '">' + ic('ok') + 'Atendido · ' + money(a.preco) + '</button>' + (a.status === 'agendado' ? '<button class="btn" data-act="confirmar" data-id="' + a.id + '">Marcar confirmado</button>' : '') + '</div>' +
        '<div class="acts"><a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! Tudo certo para ' + (a.data === hoje() ? 'hoje' : diaLongo(a.data)) + ' às ' + a.hora + '? 💈') + '">' + ic('wa') + 'WhatsApp</a><button class="btn sm" data-act="faltou" data-id="' + a.id + '">Faltou</button><button class="btn sm" data-act="cancelar" data-id="' + a.id + '">Cancelar</button></div>';
    } else if (a.status === 'faltou') h += '<div class="acts"><a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! Sentimos sua falta hoje às ' + a.hora + '. Quer remarcar? Tenho horários amanhã. 💈') + '">' + ic('wa') + 'Oferecer remarcação</a></div>';
    folha(h);
  }
  function folhaEncaixe() {
    const opts = (arr, v) => arr.map((o) => '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
    folha('<h2>Encaixe / novo horário</h2><form data-form="encaixe"><div class="fg">' +
      '<label class="f w12"><span>Cliente</span><select name="cliente">' + opts([['', '— cliente novo —']].concat(db().clientes.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => [c.id, c.nome]))) + '</select></label>' +
      '<label class="f w6"><span>Nome (se novo)</span><input name="nome"></label><label class="f w6"><span>WhatsApp (se novo)</span><input name="tel" type="tel"></label>' +
      '<label class="f w12"><span>Serviço</span><select name="servico">' + opts(db().servicos.map((s) => [s.id, s.nome + ' · ' + money(s.preco)]), 's1') + '</select></label>' +
      '<label class="f w6"><span>Barbeiro</span><select name="barbeiro">' + opts(db().equipe.map((b) => [b.id, b.nome]), 'b1') + '</select></label><label class="f w6"><span>Dia</span><input name="data" type="date" value="' + S.agDia + '"></label>' +
      '<div class="f w12"><span>Horário livre</span><div class="slots" id="enc-sl"></div></div></div><input type="hidden" name="hora"><div class="acts"><button class="btn primary block">Agendar</button></div></form>');
    slotsEncaixe();
  }
  function slotsEncaixe() {
    const f = $('form[data-form="encaixe"]'); if (!f) return;
    const dur = Math.ceil(serv(f.servico.value).dur / 15) * 15, l = Dd.livres(f.barbeiro.value, f.data.value, dur);
    f.hora.value = '';
    $('#enc-sl').innerHTML = l.length ? l.map((h) => '<button type="button" class="sl" data-act="enc-hora" data-v="' + h + '">' + h + '</button>').join('') : '<p class="note">Sem horário livre nesse dia para esse barbeiro.</p>';
  }
  /* ---- clientes ---- */
  function statsCliente(c) {
    const vs = db().agendamentos.filter((a) => a.cliente === c.id && a.status === 'concluido').sort((a, b) => (a.data < b.data ? 1 : -1));
    const prox = db().agendamentos.find((a) => a.cliente === c.id && a.data >= hoje() && (a.status === 'agendado' || a.status === 'confirmado'));
    const faltas = db().agendamentos.filter((a) => a.cliente === c.id && a.status === 'faltou').length;
    const ult = vs[0] ? vs[0].data : '', dias = ult ? Dd.difDias(ult, hoje()) : null;
    let freq = null; if (vs.length >= 2) freq = Math.round(Dd.difDias(vs[vs.length - 1].data, vs[0].data) / (vs.length - 1));
    return { vs, n: vs.length, gasto: vs.reduce((s, a) => s + a.preco, 0), ult, dias, prox, faltas, freq, fav: vs.length ? barb(vs[0].barbeiro) : null };
  }
  function viewClientes() {
    const q = S.busca.trim().toLowerCase();
    const lista = db().clientes.map((c) => ({ c, s: statsCliente(c) })).filter((x) => !q || (x.c.nome + ' ' + x.c.tel).toLowerCase().indexOf(q) >= 0);
    const sumidos = lista.filter((x) => !x.s.prox && x.s.dias != null && x.s.dias >= 30);
    const f = S.filtroCli, mostra = (f === 'sumidos' ? sumidos : f === 'faltas' ? lista.filter((x) => x.s.faltas) : lista).sort((a, b) => (f === 'sumidos' ? b.s.dias - a.s.dias : b.s.gasto - a.s.gasto));
    let h = '<div class="tit"><div class="kicker">Painel da barbearia</div><h1>Clientes</h1></div>';
    if (sumidos.length) h += '<button class="alerta" data-act="filtro-cli" data-v="sumidos">' + ic('volta') + '<div><b>' + sumidos.length + ' clientes sumidos</b><small>Não voltam há 30 dias ou mais e não têm horário marcado. Uma mensagem traz boa parte de volta.</small></div>' + ic('prox') + '</button>';
    h += '<label class="busca">' + ic('busca') + '<input id="busca" type="search" placeholder="Buscar por nome ou telefone" value="' + esc(S.busca) + '"></label>';
    h += '<div class="filtros">' + [['todos', 'Todos · ' + lista.length], ['sumidos', 'Sumidos · ' + sumidos.length], ['faltas', 'Com faltas']].map((x) => '<button data-act="filtro-cli" data-v="' + x[0] + '"' + (f === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>';
    const total = mostra.length; mostra.splice(q ? 80 : 60);
    h += '<section class="card">' + mostra.map((x) => { const c = x.c, s = x.s;
      return '<div class="cl"><button class="rb" data-act="cli-abrir" data-id="' + c.id + '"><b>' + esc(c.nome) + (c.novo ? ' <span class="tag ok">novo</span>' : '') + '</b><small>' + (s.n ? s.n + ' visitas · ' + money(s.gasto) + ' · última ' + (s.dias === 0 ? 'hoje' : 'há ' + s.dias + ' dias') : 'ainda sem visitas') + (s.freq ? ' · volta a cada ~' + s.freq + ' dias' : '') + '</small>' + (s.prox ? '<small class="pv">Próximo: ' + br(s.prox.data) + ' às ' + s.prox.hora + '</small>' : '') + '</button>' +
        (f === 'sumidos' ? '<a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Fala, ' + primeiro(c.nome) + '! Faz um tempinho que você não aparece aqui na ' + db().loja.nome + '. Bora dar aquele trato? Essa semana tem horário com o ' + (s.fav ? s.fav.nome : 'pessoal') + '. 💈') + '">' + ic('wa') + 'Chamar</a>' : (s.faltas ? '<span class="tag bad">' + s.faltas + ' falta' + (s.faltas > 1 ? 's' : '') + '</span>' : '')) + '</div>'; }).join('') + (mostra.length ? '' : '<p class="vazio">Nenhum cliente aqui.</p>') + (total > mostra.length ? '<p class="note pad">Mostrando ' + mostra.length + ' de ' + total + '. Use a busca para achar os outros.</p>' : '') + '</section>';
    return h;
  }
  function folhaCliente(c) {
    const s = statsCliente(c);
    folha('<h2>' + esc(c.nome) + '</h2><p class="note">' + esc(c.tel) + '</p><div class="kpis k3">' + kpi('Visitas', s.n, s.freq ? 'a cada ~' + s.freq + ' dias' : '—') + kpi('Gasto total', money(s.gasto), 'ticket ' + money(s.n ? s.gasto / s.n : 0), 'ok') + kpi('Faltas', s.faltas, s.faltas >= 2 ? 'pedir sinal' : '—', s.faltas >= 2 ? 'bad' : '') + '</div>' +
      (c.obs ? '<p class="obs">' + esc(c.obs) + '</p>' : '') + '<div class="acts"><a class="btn wa" target="_blank" rel="noopener" href="' + wa(c.tel, 'Oi, ' + primeiro(c.nome) + '! ') + '">' + ic('wa') + 'WhatsApp</a><button class="btn" data-act="encaixe-cli" data-id="' + c.id + '">' + ic('mais') + 'Agendar</button></div>' +
      '<h3>Histórico</h3><ul class="hist">' + s.vs.slice(0, 12).map((a) => '<li><span>' + br(a.data) + '</span><b>' + esc(serv(a.servico).nome) + '</b><small>' + esc(barb(a.barbeiro).nome) + ' · ' + money(a.preco) + '</small></li>').join('') + (s.vs.length ? '' : '<li><small>Sem atendimentos ainda.</small></li>') + '</ul>');
  }
  /* ---- caixa ---- */
  function viewCaixa() {
    const H = hoje(), per = S.caixaPer, ini = per === 'hoje' ? H : per === 'semana' ? Dd.dia(-6) : H.slice(0, 8) + '01';
    const feitos = db().agendamentos.filter((a) => a.status === 'concluido' && a.data >= ini && a.data <= H), tot = feitos.reduce((s, a) => s + a.preco, 0);
    const marc = db().agendamentos.filter((a) => a.data >= ini && a.data <= H && a.status !== 'cancelado' && (a.status === 'concluido' || a.status === 'faltou')), faltas = marc.filter((a) => a.status === 'faltou');
    const online = feitos.filter((a) => a.origem === 'online').length;
    let h = '<div class="tit row2"><div><div class="kicker">Painel da barbearia</div><h1>Caixa</h1></div><div class="seg">' + [['hoje', 'Hoje'], ['semana', '7 dias'], ['mes', 'Mês']].map((x) => '<button data-act="caixa-per" data-v="' + x[0] + '"' + (per === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div></div>';
    h += '<div class="kpis">' + kpi('Faturamento', money(tot), feitos.length + ' atendimentos', 'ok') + kpi('Ticket médio', money(feitos.length ? tot / feitos.length : 0), 'por atendimento') + kpi('Taxa de faltas', (marc.length ? Math.round(faltas.length / marc.length * 100) : 0) + '%', faltas.length + ' faltas · ' + money(faltas.reduce((s, a) => s + a.preco, 0)) + ' perdidos', faltas.length ? 'bad' : '') + kpi('Agendado online', (feitos.length ? Math.round(online / feitos.length * 100) : 0) + '%', 'sem ocupar o telefone') + '</div>';
    const dias = Array.from({ length: 14 }, (_, i) => Dd.dia(i - 13)), ser = dias.map((d) => ({ d, v: db().agendamentos.filter((a) => a.data === d && a.status === 'concluido').reduce((s, a) => s + a.preco, 0) }));
    h += '<section class="card pad"><div class="ch0"><h2>Faturamento dos últimos 14 dias</h2></div>' + grafico(ser) + '</section>';
    h += '<section class="card"><div class="ch"><h2>Comissões da equipe</h2><span class="note">' + ({ hoje: 'hoje', semana: '7 dias', mes: 'no mês' })[per] + '</span></div><table class="tb"><thead><tr><th>Barbeiro</th><th>Atend.</th><th>Faturou</th><th>Comissão</th><th>A pagar</th></tr></thead><tbody>' +
      db().equipe.map((b) => { const x = feitos.filter((a) => a.barbeiro === b.id), f = x.reduce((s, a) => s + a.preco, 0); return '<tr><td>' + av(b) + esc(b.nome) + '</td><td>' + x.length + '</td><td>' + money(f) + '</td><td>' + b.comissao + '%</td><td><b>' + money(f * b.comissao / 100) + '</b></td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="note pad">Fica para a barbearia: <b>' + money(db().equipe.reduce((s, b) => s + feitos.filter((a) => a.barbeiro === b.id).reduce((t, a) => t + a.preco, 0) * (100 - b.comissao) / 100, 0)) + '</b></p></section>';
    const fp = { pix: 0, cartao: 0, dinheiro: 0 }; feitos.forEach((a) => (fp[a.pagto] = (fp[a.pagto] || 0) + a.preco));
    h += '<section class="card pad"><div class="ch0"><h2>Formas de pagamento</h2></div><div class="barra-p">' + Object.keys(fp).map((k, i) => '<span class="bp' + i + '" style="flex:' + (fp[k] || 0.0001) + '"></span>').join('') + '</div><ul class="leg2">' + [['pix', 'Pix'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']].map((x, i) => '<li><i class="bp' + i + '"></i>' + x[1] + '<b>' + money(fp[x[0]]) + '</b><small>' + (tot ? Math.round(fp[x[0]] / tot * 100) : 0) + '%</small></li>').join('') + '</ul></section>';
    const porServ = db().servicos.map((s) => ({ s, n: feitos.filter((a) => a.servico === s.id).length, v: feitos.filter((a) => a.servico === s.id).reduce((t, a) => t + a.preco, 0) })).filter((x) => x.n).sort((a, b) => b.v - a.v);
    const mx = Math.max(1, ...porServ.map((x) => x.v));
    h += '<section class="card pad"><div class="ch0"><h2>Serviços que mais faturam</h2></div>' + porServ.map((x) => '<div class="hb"><span>' + esc(x.s.nome) + '<small>' + x.n + '×</small></span><div><i style="width:' + (x.v / mx * 100) + '%"></i></div><b>' + money(x.v) + '</b></div>').join('') + '</section>';
    return h;
  }
  function grafico(ser) {
    const W = 640, H = 190, max = Math.max(1, ...ser.map((s) => s.v)), bw = W / ser.length, base = H - 24, alt = base - 22;
    return '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Faturamento por dia">' + [0, .5, 1].map((f) => '<line x1="0" x2="' + W + '" y1="' + (base - alt * f) + '" y2="' + (base - alt * f) + '" class="gl"/>').join('') +
      ser.map((s, i) => { const x = i * bw + bw * .18, w = bw * .64, hh = alt * s.v / max, ho = s.d === hoje(); return '<rect x="' + x + '" y="' + (base - hh) + '" width="' + w + '" height="' + Math.max(hh, s.v ? 2 : 0) + '" rx="3" class="' + (ho ? 'bh' : 'bv') + '"/>' + (s.v && (i % 2 === 1 || ho) ? '<text x="' + (x + w / 2) + '" y="' + (base - hh - 5) + '" class="gv">' + Math.round(s.v) + '</text>' : '') + '<text x="' + (x + w / 2) + '" y="' + (H - 7) + '" class="gm' + (ho ? ' at' : '') + '">' + (ho ? 'hoje' : DSEM[Dd.dsem(s.d)].slice(0, 1).toUpperCase() + Number(s.d.slice(8))) + '</text>'; }).join('') + '</svg>';
  }
  /* ---- serviços ---- */
  function viewServicos() {
    let h = '<div class="tit"><div class="kicker">Painel da barbearia</div><h1>Serviços e equipe</h1><p class="note">Mudanças aparecem na hora na página de agendamento.</p></div>';
    h += '<section class="card">' + db().servicos.map((s) => '<div class="svc"><label class="sw"><input type="checkbox" data-campo="ativo" data-id="' + s.id + '"' + (s.ativo ? ' checked' : '') + '><span></span></label><div class="rb"><b>' + esc(s.nome) + '</b><small>' + esc(s.desc) + '</small></div><label class="mini"><span>R$</span><input type="number" min="0" step="5" data-campo="preco" data-id="' + s.id + '" value="' + s.preco + '"></label><label class="mini"><span>min</span><input type="number" min="15" step="15" data-campo="dur" data-id="' + s.id + '" value="' + s.dur + '"></label></div>').join('') + '</section>';
    h += '<section class="card"><div class="ch"><h2>Equipe</h2></div>' + db().equipe.map((b) => '<div class="svc">' + av(b, true) + '<div class="rb"><b>' + esc(b.nome) + '</b><small>' + b.dias.map((d) => DSEM[d]).join(', ') + ' · ' + b.ini + ' às ' + b.fim + ' · almoço ' + b.almoco[0] + '</small></div><label class="mini"><span>comissão %</span><input type="number" min="0" max="100" step="5" data-campo="comissao" data-id="' + b.id + '" value="' + b.comissao + '"></label></div>').join('') + '</section>';
    h += '<section class="card pad demo"><h2>Demonstração</h2><p class="note">Clientes, horários e valores são fictícios e ficam só neste aparelho. A agenda é gerada de novo a cada dia.</p><div class="acts"><button class="btn" data-act="restaurar">Restaurar dados fictícios</button></div></section>';
    return h;
  }
  /* ---- avaliações ---- */
  function viewAvaliacoes() {
    const r = db().avaliacoes, nm = notaMedia(), cont = [5, 4, 3, 2, 1].map((n) => r.filter((x) => x.nota === n).length);
    let h = '<div class="tit"><div class="kicker">Painel da barbearia</div><h1>Avaliações</h1></div>';
    h += '<section class="card pad aval"><div class="big"><b>' + nm.toFixed(1).replace('.', ',') + '</b>' + estrelas(nm) + '<small>' + r.length + ' avaliações</small></div><div class="dist">' + cont.map((n, i) => '<div><span>' + (5 - i) + '★</span><i><em style="width:' + (r.length ? n / r.length * 100 : 0) + '%"></em></i><small>' + n + '</small></div>').join('') + '</div></section>';
    const sem = db().agendamentos.filter((a) => a.status === 'concluido' && a.data >= Dd.dia(-2)).slice(-4);
    if (sem.length) h += '<section class="card"><div class="ch"><h2>Pedir avaliação</h2><span class="note">atendidos nos últimos 2 dias</span></div>' + sem.map((a) => { const c = cli(a.cliente); return '<div class="lem"><div class="rb"><b>' + esc(c.nome) + '</b><small>' + esc(serv(a.servico).nome) + ' com ' + esc(barb(a.barbeiro).nome) + ' · ' + br(a.data) + '</small></div><a class="btn wa sm" target="_blank" rel="noopener" href="' + wa(c.tel, 'Valeu pela visita, ' + primeiro(c.nome) + '! Se curtiu o corte, deixa sua avaliação pra gente? Leva 10 segundos. ⭐') + '">' + ic('wa') + 'Pedir</a></div>'; }).join('') + '</section>';
    h += '<section class="card">' + r.map((x) => '<div class="rev"><div class="rev-h"><b>' + esc(x.cliente) + '</b>' + estrelas(x.nota) + '<small>' + br(x.data) + ' · com ' + esc(barb(x.barbeiro).nome) + '</small></div><p>' + esc(x.txt) + '</p></div>').join('') + '</section>';
    return h;
  }

  /* ================================================================ ESTRUTURA ================================================================ */
  function topo() {
    return '<header class="hdr"><div class="in"><div class="marca">' + window.NV_LOGO + '<b>Navalha</b></div><div class="modo" role="tablist" aria-label="Escolha o lado">' +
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
    const corpo = S.modo === 'cliente' ? viewCliente() : ({ agenda: viewAgenda, clientes: viewClientes, caixa: viewCaixa, servicos: viewServicos, avaliacoes: viewAvaliacoes }[S.tab] || viewAgenda)();
    $('#app').innerHTML = topo() + '<main class="in main ' + S.modo + '">' + corpo + '</main>' + (S.modo === 'painel' ? navPainel() : '');
    document.body.classList.toggle('pn', S.modo === 'painel');
    if (render.manter) window.scrollTo(0, y); render.manter = false;
    try { sessionStorage.setItem('nv.s', JSON.stringify({ modo: S.modo, tab: S.tab })); } catch (e) { /* ok */ }
  }
  const rolarAgendar = () => { const e = $('#agendar'); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' }); };

  /* ================================================================ EVENTOS ================================================================ */
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-act]'); if (!a) { if (ev.target.classList.contains('sheet-bg')) fecharFolha(); return; }
    const k = a.dataset.act, id = a.dataset.id, R = S.res;
    const ag = id && db().agendamentos.find((x) => x.id === id);
    switch (k) {
      case 'modo': S.modo = a.dataset.v; if (S.modo === 'painel') S.agDia = hoje(); render(); window.scrollTo(0, 0); break;
      case 'tab': S.tab = a.dataset.t; S.busca = ''; render(); window.scrollTo(0, 0); break;
      case 'fechar': fecharFolha(); break;
      case 'r-serv': S.res = { passo: 2, servico: id }; render(); rolarAgendar(); break;
      case 'r-barb': R.barbeiro = id; R.passo = 3; R.data = ''; render(); rolarAgendar(); break;
      case 'r-dia': R.data = a.dataset.v; render.manter = true; render(); break;
      case 'r-hora': R.hora = a.dataset.v; R.barbeiroFinal = a.dataset.b; R.passo = 4; render(); rolarAgendar(); break;
      case 'r-volta': R.passo = Math.max(1, R.passo - 1); if (R.passo < 4) R.hora = ''; if (R.passo < 3) R.barbeiro = ''; render.manter = true; render(); break;
      case 'r-novo': S.res = { passo: 1, nome: R.nome, tel: R.tel }; render(); rolarAgendar(); break;
      case 'ics': ics(ag); break;
      case 'cancelar-meu': if (confirm('Cancelar este horário?')) { ag.status = 'cancelado'; salvar('Horário cancelado. A vaga voltou para a agenda.'); render.manter = true; render(); } break;
      case 'ag-dia': S.agDia = Dd.dia(Number(a.dataset.v), S.agDia); render.manter = true; render(); break;
      case 'ag-hoje': S.agDia = hoje(); render.manter = true; render(); break;
      case 'ag-abrir': folhaAg(ag); break;
      case 'confirmar': ag.status = 'confirmado'; salvar('Confirmado'); fecharFolha(); render.manter = true; render(); break;
      case 'concluir': { const p = $('input[name="pagto"]:checked'); ag.status = 'concluido'; ag.pagto = p ? p.value : 'pix'; salvar('Atendimento registrado · ' + money(ag.preco)); fecharFolha(); render.manter = true; render(); break; }
      case 'faltou': ag.status = 'faltou'; salvar('Falta registrada'); fecharFolha(); render.manter = true; render(); break;
      case 'cancelar': if (confirm('Cancelar este horário?')) { ag.status = 'cancelado'; salvar('Cancelado. O horário ficou livre.'); fecharFolha(); render.manter = true; render(); } break;
      case 'lembrar': ag.lembrado = true; salvar(); setTimeout(() => { render.manter = true; render(); }, 300); break;
      case 'encaixe': folhaEncaixe(); break;
      case 'encaixe-cli': folhaEncaixe(); { const f = $('form[data-form="encaixe"]'); f.cliente.value = id; } break;
      case 'enc-hora': { const f = a.closest('form'); f.hora.value = a.dataset.v; f.querySelectorAll('.sl').forEach((x) => x.classList.toggle('on', x === a)); break; }
      case 'cli-abrir': folhaCliente(cli(id)); break;
      case 'filtro-cli': S.filtroCli = a.dataset.v; render(); break;
      case 'caixa-per': S.caixaPer = a.dataset.v; render.manter = true; render(); break;
      case 'restaurar': if (confirm('Voltar todos os dados fictícios ao início?')) { Dd.restaurar(); S.res = { passo: 1 }; toast('Dados restaurados'); render(); } break;
    }
  });
  document.addEventListener('submit', (ev) => {
    const f = ev.target, k = f.dataset.form; if (!k) return; ev.preventDefault();
    const g = (n) => String((f[n] && f[n].value) || '').trim();
    if (k === 'reserva') {
      const R = S.res, nome = g('nome'), tel = g('tel');
      if (dig(tel).length < 10) { toast('Confira o WhatsApp (com DDD).'); return; }
      const bid = R.barbeiroFinal || R.barbeiro, s = serv(R.servico), dur = Math.ceil(s.dur / 15) * 15;
      if (Dd.livres(bid, R.data, dur).indexOf(R.hora) < 0) { toast('Esse horário acabou de ser ocupado. Escolha outro.'); R.passo = 3; render(); return; }
      let c = db().clientes.find((x) => dig(x.tel) === dig(tel));
      if (!c) { c = { id: Dd.rid(), nome, tel, obs: '', criado: hoje(), novo: true }; db().clientes.push(c); }
      const a = { id: Dd.rid(), cliente: c.id, barbeiro: bid, servico: s.id, data: R.data, hora: R.hora, dur, preco: s.preco, status: 'agendado', pagto: '', origem: 'online', lembrado: false, meu: true };
      db().agendamentos.push(a); Object.assign(R, { passo: 5, feito: a.id, nome, tel }); salvar(); render(); rolarAgendar();
    } else if (k === 'encaixe') {
      if (!g('hora')) { toast('Escolha um horário livre.'); return; }
      let cid = g('cliente');
      if (!cid) { if (!g('nome')) { toast('Escolha o cliente ou digite o nome.'); return; } const c = { id: Dd.rid(), nome: g('nome'), tel: g('tel'), obs: '', criado: hoje(), novo: true }; db().clientes.push(c); cid = c.id; }
      const s = serv(g('servico'));
      db().agendamentos.push({ id: Dd.rid(), cliente: cid, barbeiro: g('barbeiro'), servico: s.id, data: g('data'), hora: g('hora'), dur: Math.ceil(s.dur / 15) * 15, preco: s.preco, status: 'confirmado', pagto: '', origem: 'balcão', lembrado: true });
      S.agDia = g('data'); S.tab = 'agenda'; salvar('Horário agendado'); fecharFolha(); render();
    }
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'busca') { S.busca = t.value; const p = t.selectionStart; render(); const b = $('#busca'); if (b) { b.focus(); b.setSelectionRange(p, p); } }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target, c = t.dataset.campo;
    if (t.closest('form[data-form="encaixe"]') && ['servico', 'barbeiro', 'data'].indexOf(t.name) >= 0) slotsEncaixe();
    if (!c) return;
    if (c === 'comissao') { const b = db().equipe.find((x) => x.id === t.dataset.id); b.comissao = Math.max(0, Math.min(100, Number(t.value) || 0)); salvar('Comissão do ' + b.nome + ': ' + b.comissao + '%'); return; }
    const s = db().servicos.find((x) => x.id === t.dataset.id); if (!s) return;
    if (c === 'ativo') s.ativo = t.checked; else if (c === 'preco') s.preco = Math.max(0, Number(t.value) || 0); else if (c === 'dur') s.dur = Math.max(15, Math.round((Number(t.value) || 15) / 15) * 15);
    salvar(s.nome + ' atualizado');
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fecharFolha(); });

  render();
  /* atualiza a agenda a cada minuto (linha do "agora") */
  setInterval(() => { if (S.modo === 'painel' && S.tab === 'agenda' && !$('.sheet-bg')) { render.manter = true; render(); } }, 60000);
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
})();
