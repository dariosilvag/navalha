/* Navalha · dados da demonstração (barbearia fictícia).
   Tudo fica no navegador de quem está vendo (localStorage). As datas e horários são gerados a partir de agora,
   então sempre há agenda cheia hoje, lembretes para amanhã e histórico de caixa. Nomes e telefones são inventados. */
(function (root) {
  'use strict';
  const PERFIL = (/^\/mrkarol/i.test(location.pathname) || /[?&]b=mrkarol/i.test(location.search)) ? 'mrkarol' : 'cortefino';
  const CHAVE = PERFIL === 'mrkarol' ? 'nv.db.mrkarol' : 'nv.db', VERSAO = 7, TZ = 'America/Manaus';
  const pad = (n) => String(n).padStart(2, '0');
  const agoraTZ = () => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()); const g = (t) => p.find((x) => x.type === t).value; return { data: g('year') + '-' + g('month') + '-' + g('day'), min: (Number(g('hour')) % 24) * 60 + Number(g('minute')) }; };
  const hoje = () => agoraTZ().data;
  const minAgora = () => agoraTZ().min;
  const dia = (n, base) => { const d = new Date((base || hoje()) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dsem = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay();
  const difDias = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const hm = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const mh = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
  const rid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

  /* gerador pseudo-aleatório com semente (a demo sai igual para todos) */
  function rng(s) { return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

  const SERVICOS = [
    { id: 's1', nome: 'Corte', preco: 45, dur: 40, desc: 'Máquina e tesoura, lavagem e finalização.' },
    { id: 's2', nome: 'Barba', preco: 35, dur: 30, desc: 'Toalha quente, navalha e balm.' },
    { id: 's3', nome: 'Corte + barba', preco: 70, dur: 70, desc: 'O combo completo, com desconto.' },
    { id: 's4', nome: 'Pezinho', preco: 15, dur: 15, desc: 'Acabamento entre um corte e outro.' },
    { id: 's5', nome: 'Sobrancelha', preco: 15, dur: 15, desc: 'Na navalha ou na pinça.' },
    { id: 's6', nome: 'Pigmentação de barba', preco: 50, dur: 45, desc: 'Preenche falhas e realça o desenho.' },
    { id: 's7', nome: 'Hidratação', preco: 35, dur: 30, desc: 'Tratamento para cabelo e barba.' },
    { id: 's8', nome: 'Corte infantil', preco: 35, dur: 30, desc: 'Até 12 anos, com toda a paciência.' }
  ];
  /* dias: 0 = domingo … 6 = sábado; almoço sem atendimento */
  const EQUIPE = [
    { id: 'b1', nome: 'Léo', apelido: 'Léo Navalha', cor: '#171513', comissao: 50, dias: [1, 2, 3, 4, 5, 6], ini: '09:00', fim: '19:00', almoco: ['12:00', '13:00'], esp: 'Degradê e navalhado', nota: 4.9 },
    { id: 'b2', nome: 'Caio', apelido: 'Caio', cor: '#6A635B', comissao: 45, dias: [1, 2, 3, 4, 5, 6], ini: '10:00', fim: '20:00', almoco: ['13:00', '14:00'], esp: 'Barba e pigmentação', nota: 4.8 },
    { id: 'b3', nome: 'Davi', apelido: 'Davi', cor: '#9C7023', comissao: 40, dias: [2, 3, 4, 5, 6], ini: '09:00', fim: '18:00', almoco: ['12:00', '13:00'], esp: 'Corte social e infantil', nota: 4.7 }
  ];
  const NOMES = ['André Luiz Souza', 'Bruno Carvalho', 'Carlos Eduardo Lima', 'Diego Fernandes', 'Eduardo Martins', 'Felipe Araújo', 'Gabriel Rocha', 'Henrique Costa', 'Igor Almeida', 'João Pedro Silva', 'Kauã Ribeiro', 'Lucas Moreira', 'Matheus Barbosa', 'Nicolas Pinto', 'Otávio Ramos', 'Paulo Vitor Dias', 'Rafael Teixeira', 'Samuel Freitas', 'Thiago Cardoso', 'Vinícius Gomes', 'Wesley Nunes', 'Yuri Campos', 'Arthur (filho do Diego)', 'Renan Batista', 'Marcos Antônio Reis', 'Gustavo Lopes', 'Leandro Prado', 'Rodrigo Mendes'];


  /* ---------- Perfil Barbearia Mr. Karol: serviços, preços e equipe conforme a página pública da barbearia no Booksy (nov/2026).
     Cada barbeiro tem seu preço e duração: precos[barbeiro] = [preço, minutos]. Clientes, agenda e valores de caixa são fictícios. ---------- */
  const K = (k, m, r) => { const o = {}; if (m) o.b1 = m; if (k) o.b2 = k; if (r) { o.b3 = r; o.b4 = r; } return o; };
  const SERV_MK = [
    ['s1', 'Cabelo', 'Corte masculino com acabamento.', K([65, 40], [60, 30], [45, 40])],
    ['s2', 'Barba', 'Barba completa.', K([65, 40], [60, 30], [45, 45])],
    ['s3', 'Cabelo + barba', 'O combo da casa.', K([120, 80], [110, 60], [85, 80])],
    ['s4', 'Acabamento', 'Pezinho e contorno entre um corte e outro.', K([15, 10], [15, 10], [15, 5])],
    ['s5', 'Sobrancelha', 'Na navalha.', K([15, 10], [15, 10], [15, 5])],
    ['s6', 'Cabelo + sobrancelha', '', K([80, 40], [75, 40], [60, 30])],
    ['s7', 'Cabelo + barba + sobrancelha', 'O completo.', K([135, 80], [125, 70], [100, 60])],
    ['s8', 'Barba + sobrancelha', '', K([80, 40], [60, 45], [60, 40])],
    ['s9', 'Barba + acabamento', '', K([80, 40], [60, 35], [60, 30])],
    ['s10', 'Hidratação', 'Tratamento para cabelo.', K([35, 30], [40, 15], [35, 30])],
    ['s11', 'Cabelo + hidratação', '', K([100, 60], [90, 45], [80, 45])],
    ['s12', 'Cabelo + barba + hidratação', '', K([150, 100], [140, 75], [120, 85])],
    ['s13', 'Pigmentação', 'Preenche falhas e realça o desenho.', K([30, 30], [40, 30], [30, 20])],
    ['s14', 'Cabelo + pigmentação', '', K([80, 70], [100, 60], null)],
    ['s15', 'Barba + pigmentação', '', K([100, 70], [100, 50], [75, 45])],
    ['s16', 'Cabelo + barba + pigmentação', '', K([150, 110], [160, 90], [115, 90])],
    ['s17', 'Cabelo + barba + pigmentação + sobrancelha', '', K(null, null, [130, 90])],
    ['s18', 'Alinhamento dos fios (cabelo médio)', 'Tratamento que alinha e relaxa os fios.', K(null, null, [100, 70])],
    ['s19', 'Corte + alinhamento dos fios', '', K(null, null, [145, 90])],
    ['s20', 'Cabelo + barba + alinhamento', '', K(null, null, [185, 120])]
  ].map((x) => { const v = Object.values(x[3]); return { id: x[0], nome: x[1], desc: x[2], precos: x[3], preco: Math.min(...v.map((p) => p[0])), dur: Math.min(...v.map((p) => p[1])) }; });
  const EQUIPE_MK = [
    { id: 'b1', nome: 'Mr. Karol', apelido: 'Karol', cor: '#171513', comissao: 0, dias: [1, 2, 3, 4, 5, 6], ini: '09:30', fim: '18:00', almoco: ['12:00', '14:00'], esp: 'Fundador · tradição desde 1994', nota: 5.0 },
    { id: 'b2', nome: 'Kleiton Carvalho', apelido: 'Kleiton', cor: '#6A635B', comissao: 50, dias: [1, 2, 3, 4, 5, 6], ini: '09:30', fim: '18:00', almoco: ['12:00', '14:00'], esp: 'Cabelo, barba e pigmentação', nota: 5.0 },
    { id: 'b3', nome: 'Rafael Costa', apelido: 'Rafael', cor: '#9C7023', comissao: 45, dias: [1, 2, 3, 4, 5, 6], ini: '09:30', fim: '18:00', almoco: ['12:00', '14:00'], esp: 'Corte, barba e alinhamento dos fios', nota: 5.0 },
    { id: 'b4', nome: 'Fernando Henrique', apelido: 'Fernando', cor: '#3A342E', comissao: 45, dias: [1, 2, 3, 4, 5, 6], ini: '09:30', fim: '18:00', almoco: ['12:00', '14:00'], esp: 'Corte masculino e barba', nota: 5.0 }
  ];
  const P = PERFIL === 'mrkarol' ? {
    servicos: SERV_MK, equipe: EQUIPE_MK, sinal: 30,
    peso: ['s1', 's1', 's1', 's1', 's3', 's3', 's3', 's3', 's2', 's2', 's7', 's7', 's6', 's4', 's5', 's13', 's16', 's10', 's11', 's18', 's15', 's9'],
    planos: [
      { id: 'p1', nome: 'Clube Cabelo', preco: 89, desc: '2 cortes por mês', servicos: ['s1', 's4'], limite: 2, ref: 130 },
      { id: 'p2', nome: 'Clube Cabelo + Barba', preco: 159, desc: '2 combos cabelo + barba por mês', servicos: ['s1', 's2', 's3', 's4', 's5'], limite: 2, ref: 240 },
      { id: 'p3', nome: 'Clube Ilimitado', preco: 229, desc: 'Cabelo, barba e sobrancelha à vontade', servicos: ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'], limite: 0, ref: 480, semana: true }
    ],
    loja: { nome: 'Barbearia Mr. Karol', slogan: 'Tradição desde 1994', end: 'Av. Ramos Ferreira, 1790 · Manaus/AM', tel: '(92) 90000-1994', instagram: '@barbeariamrkarol', nota: 5.0, nAval: 483, politicaFalta: '' },
    pix: { chave: 'pix@mrkarol.demo', recebedor: 'BARBEARIA MR KAROL' },
    avaliacoes: [
      ['Diego', 5, 'Corto com o Kleiton há anos. Agora dá para pagar no Pix na hora de marcar, muito prático.', 'b2'],
      ['Maurício', 5, 'O Mr. Karol é referência em Manaus. Atendimento de primeira.', 'b1'],
      ['Ivan', 5, 'Corte masculino impecável com o Fernando. Pontual.', 'b4'],
      ['Thiago', 5, 'Fiz cabelo, barba e sobrancelha com o Kleiton. Saí outro.', 'b2'],
      ['Leonardo', 5, 'Alinhamento dos fios com o Rafael ficou excelente.', 'b3'],
      ['Afrânio', 5, 'Tradição de verdade. Desde 1994 e continua o melhor.', 'b1'],
      ['Robson', 4, 'Muito bom. O lembrete no WhatsApp me salvou.', 'b3'],
      ['Antonio', 5, 'Ambiente top e atendimento no horário marcado.', 'b4']
    ]
  } : {
    servicos: SERVICOS, equipe: EQUIPE, sinal: 20, peso: ['s1', 's1', 's1', 's3', 's3', 's3', 's2', 's2', 's4', 's5', 's6', 's7', 's8'],
    planos: [
      { id: 'p1', nome: 'Clube Corte', preco: 79, desc: '2 cortes por mês', servicos: ['s1', 's4'], limite: 2, ref: 90 },
      { id: 'p2', nome: 'Clube Barba Feita', preco: 119, desc: '2 combos corte + barba por mês', servicos: ['s1', 's2', 's3', 's4'], limite: 2, ref: 140 },
      { id: 'p3', nome: 'Clube Ilimitado', preco: 169, desc: 'Corte e barba à vontade', servicos: ['s1', 's2', 's3', 's4', 's5'], limite: 0, ref: 280, semana: true }
    ],
    loja: { nome: 'Barbearia Corte Fino', slogan: 'Tradição na navalha', end: 'Rua Exemplo, 250 · Centro · Manaus/AM', tel: '(92) 90000-4000', instagram: '@cortefino.demo', politicaFalta: 'Cancelamentos com até 2 h de antecedência. Duas faltas sem aviso pedem sinal de R$ 20 no próximo agendamento.' },
    pix: { chave: 'pix@cortefino.demo', recebedor: 'BARBEARIA CORTE FINO' }, avaliacoes: null
  };
  /* expediente de um barbeiro num dia, considerando feriados, folgas e aberturas especiais */
  function exped(b, data, exs) {
    if (!b) return null;
    const ex = (exs || []).filter((e) => data >= e.de && data <= (e.ate || e.de) && (e.barbeiro === 'todos' || e.barbeiro === b.id));
    if (ex.some((e) => e.tipo === 'fechado')) return null;
    const ab = ex.find((e) => e.tipo === 'aberto');
    if (ab) return { ini: ab.ini, fim: ab.fim, almoco: ab.almoco || ['00:00', '00:00'], especial: ab };
    return b.dias.indexOf(dsem(data)) >= 0 ? { ini: b.ini, fim: b.fim, almoco: b.almoco } : null;
  }
  function excecoesIniciais() {
    const ano = hoje().slice(0, 4), out = [], futuro = (d) => d > hoje();
    const feriado = ano + '-12-08'; if (futuro(feriado)) out.push({ id: 'e1', tipo: 'fechado', barbeiro: 'todos', de: feriado, ate: feriado, motivo: 'Feriado de Nossa Senhora da Conceição' });
    let natal = ano + '-12-25', dom = natal; while (dsem(dom) !== 0) dom = dia(-1, dom);
    if (PERFIL === 'mrkarol' && futuro(dom)) out.push({ id: 'e2', tipo: 'aberto', barbeiro: 'todos', de: dom, ate: dom, ini: '09:30', fim: '14:00', motivo: 'Domingo especial da semana do Natal' });
    let fd = dia(3); while (dsem(fd) === 0) fd = dia(1, fd);
    out.push({ id: 'e3', tipo: 'fechado', barbeiro: PERFIL === 'mrkarol' ? 'b4' : 'b3', de: fd, ate: fd, motivo: 'Folga' });
    return out;
  }
  /* preço e duração de um serviço com um barbeiro (null se ele não faz) */
  function precoDe(s, bid) { if (!s) return null; if (!s.precos) return { preco: s.preco, dur: s.dur }; const v = s.precos[bid]; return v ? { preco: v[0], dur: v[1] } : null; }

  function semente() {
    const r = rng(20261130), H = hoje(), agoraMin = minAgora(), excecoes = excecoesIniciais();
    /* ~300 clientes: os nomes da lista + combinações inventadas de nome e sobrenome */
    const PRI = ['Adriano', 'Alan', 'Alex', 'Alexandre', 'Anderson', 'Antônio', 'Benício', 'Breno', 'Caio', 'Cauã', 'César', 'Cristiano', 'Daniel', 'Danilo', 'Davi', 'Douglas', 'Elias', 'Emanuel', 'Enzo', 'Erick', 'Fábio', 'Fernando', 'Flávio', 'Francisco', 'Guilherme', 'Hugo', 'Isaac', 'Ítalo', 'Jean', 'Jefferson', 'Jonas', 'Jorge', 'José', 'Juliano', 'Kevin', 'Leonardo', 'Luan', 'Luiz', 'Márcio', 'Mário', 'Maurício', 'Miguel', 'Murilo', 'Natan', 'Pedro', 'Raí', 'Ricardo', 'Robson', 'Sérgio', 'Tiago', 'Vitor', 'Wagner', 'Willian'];
    const SOB = ['Alves', 'Andrade', 'Azevedo', 'Barros', 'Bezerra', 'Braga', 'Brito', 'Castro', 'Cavalcante', 'Correia', 'Cunha', 'Farias', 'Ferreira', 'Garcia', 'Lacerda', 'Leite', 'Macedo', 'Machado', 'Medeiros', 'Melo', 'Miranda', 'Monteiro', 'Neves', 'Oliveira', 'Pacheco', 'Pereira', 'Queiroz', 'Rezende', 'Sales', 'Santana', 'Serra', 'Siqueira', 'Soares', 'Tavares', 'Vasconcelos', 'Viana'];
    const nomes = NOMES.slice(), vistos = {}; nomes.forEach((n) => (vistos[n] = 1));
    while (nomes.length < 300) { const n = PRI[Math.floor(r() * PRI.length)] + ' ' + SOB[Math.floor(r() * SOB.length)]; if (!vistos[n]) { vistos[n] = 1; nomes.push(n); } }
    const clientes = nomes.map((n, i) => ({ id: 'c' + (i + 1), nome: n, tel: '(92) 9' + String(1000 + Math.floor(i / 10)).slice(-4) + '-' + String(4000 + i).slice(-4), nasc: '', obs: i === 0 ? 'Gosta do degradê baixo, máquina 1 nas laterais.' : i === 3 ? 'Sempre traz o filho Arthur.' : '', criado: dia(-400 + i) }));
    /* um terço é cliente fiel (volta mais vezes) */
    const sorteio = clientes.concat(clientes.slice(0, 90));
    const ags = [];
    const pega = (arr) => arr[Math.floor(r() * arr.length)];
    const pesoServ = P.peso;
    const pagto = ['pix', 'pix', 'pix', 'cartao', 'cartao', 'dinheiro'];
    /* clientes "fiéis" voltam a cada 2-4 semanas; alguns sumiram (última visita há 35+ dias) */
    const sumidos = ['c5', 'c9', 'c14', 'c20', 'c26'], ultima = {};
    function preencheDia(d, ate) {
      const ds = dsem(d);
      P.equipe.forEach((b) => {
        const ex = exped(b, d, excecoes); if (!ex) return;
        let t = mh(ex.ini) + (r() < .3 ? 30 : 0); const fim = mh(ex.fim), al = ex.almoco.map(mh);
        while (t < fim) {
          if (t >= al[0] && t < al[1]) { t = al[1]; continue; }
          const ocupa = r() < (d === H ? .78 : d > H ? .45 - Math.min(.3, difDias(H, d) * .04) : .72);
          let sid = pega(pesoServ), k = 0; while (!precoDe(P.servicos.find((x) => x.id === sid), b.id) && k++ < 20) sid = pega(pesoServ);
          const s = P.servicos.find((x) => x.id === sid), pb = precoDe(s, b.id) || { preco: s.preco, dur: s.dur };
          const dur = Math.ceil(pb.dur / 15) * 15; void ds;
          if (ocupa && t + dur <= fim && !(t < al[0] && t + dur > al[0])) {
            const ruim = (x) => (sumidos.indexOf(x.id) >= 0 && difDias(d, H) < 35) || (ultima[x.id] && difDias(ultima[x.id], d) < 12);
            let c = pega(sorteio), tries = 0;
            while (ruim(c) && tries++ < 25) c = pega(sorteio);
            if (ruim(c)) { t += dur; continue; }
            ultima[c.id] = d;
            const passado = d < H || (d === H && t + dur <= (ate == null ? agoraMin : ate));
            const st = passado ? (r() < .06 ? 'faltou' : 'concluido') : (d === H || d === dia(1) ? (r() < .55 ? 'confirmado' : 'agendado') : 'agendado');
            ags.push({ id: 'a' + ags.length, cliente: c.id, barbeiro: b.id, servico: s.id, data: d, hora: hm(t), dur, preco: pb.preco, status: st, pagto: st === 'concluido' ? pega(pagto) : '', origem: r() < .55 ? 'online' : (r() < .5 ? 'whatsapp' : 'balcão'), lembrado: d === dia(1) ? r() < .3 : false });
            t += dur + (r() < .35 ? 15 : 0);
          } else t += 15 + (r() < .5 ? 15 : 0);
        }
      });
    }
    for (let k = -42; k <= 6; k++) preencheDia(dia(k));

    /* Clube (assinatura mensal cobrada pelo Pix Automático) */
    const planos = P.planos.map((p) => Object.assign({}, p));
    const assinantes = clientes.slice(0, 90).filter(() => r() < .42).slice(0, 38);
    assinantes.forEach((c, i) => {
      const p = planos[i % 7 < 3 ? 0 : i % 7 < 6 ? 1 : 2], desde = dia(-Math.floor(20 + r() * 300));
      c.clube = { plano: p.id, desde, dia: Number(desde.slice(8)) > 28 ? 28 : Number(desde.slice(8)), status: i === 5 || i === 17 ? 'pendente' : 'ativo' };
    });
    /* pagamentos: parte de quem agenda online já paga no Pix (total com desconto ou só o sinal); assinantes usam o Clube */
    ags.forEach((a) => {
      const c = clientes.find((x) => x.id === a.cliente);
      const p = c.clube && planos.find((x) => x.id === c.clube.plano);
      if (p && p.servicos.indexOf(a.servico) >= 0 && c.clube.status === 'ativo') { a.pagoTipo = 'clube'; a.pago = 0; if (a.status === 'concluido') a.pagto = 'clube'; return; }
      if (a.origem !== 'online') return;
      const x = r();
      if (x < .42) { a.pagoTipo = 'total'; a.desconto = Math.round(a.preco * .05 * 100) / 100; a.pago = a.preco - a.desconto; a.pagoVia = r() < .82 ? 'pix' : 'cartao'; if (a.status === 'concluido') a.pagto = 'antecipado'; }
      else if (x < .72 && a.preco > P.sinal) { a.pagoTipo = 'sinal'; a.pago = P.sinal; a.pagoVia = 'pix'; }
      if (a.status === 'faltou' && a.pago) a.retido = a.pago;
    });
    const avaliacoes = P.avaliacoes ? P.avaliacoes.map((x, i) => ({ id: 'r' + (i + 1), cliente: x[0], nota: x[1], txt: x[2], barbeiro: x[3], data: dia(-2 - i * 3) })) : [
      { id: 'r1', cliente: 'Felipe Araújo', nota: 5, txt: 'Melhor degradê que já fiz. O Léo é detalhista demais.', barbeiro: 'b1', data: dia(-2) },
      { id: 'r2', cliente: 'Henrique Costa', nota: 5, txt: 'Agendei pelo celular em 1 minuto e fui atendido na hora marcada.', barbeiro: 'b2', data: dia(-4) },
      { id: 'r3', cliente: 'Matheus Barbosa', nota: 4, txt: 'Ótimo atendimento, só o estacionamento que é complicado.', barbeiro: 'b3', data: dia(-6) },
      { id: 'r4', cliente: 'Lucas Moreira', nota: 5, txt: 'Barba com toalha quente é outro nível. Virei cliente fixo.', barbeiro: 'b2', data: dia(-9) },
      { id: 'r5', cliente: 'Diego Fernandes', nota: 5, txt: 'O Davi tem paciência com criança, meu filho adorou.', barbeiro: 'b3', data: dia(-12) },
      { id: 'r6', cliente: 'Gabriel Rocha', nota: 5, txt: 'Ambiente top, café bom e corte melhor ainda.', barbeiro: 'b1', data: dia(-15) },
      { id: 'r7', cliente: 'Igor Almeida', nota: 4, txt: 'Muito bom. O lembrete no WhatsApp ajudou, eu ia esquecer.', barbeiro: 'b1', data: dia(-19) },
      { id: 'r8', cliente: 'Rafael Teixeira', nota: 5, txt: 'Pontual e caprichoso. Recomendo o combo corte + barba.', barbeiro: 'b2', data: dia(-23) }
    ];
    const loja = Object.assign({ google: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(P.loja.nome + ' Manaus') }, P.loja);
    const config = {
      pagamento: { ativo: true, sinal: P.sinal, descontoPix: 5, sinalNovos: false, sinalFaltas: 2, permitirLocal: true, horasCancelar: 2, chave: P.pix.chave, recebedor: P.pix.recebedor, cidade: 'MANAUS' },
      fidelidade: { ativo: true, meta: 10, premio: 'Corte grátis' },
      promo: { ativo: true, desconto: 15, dias: [2, 3], ate: '12:00' }
    };
    return { versao: VERSAO, criado: H, loja, config, planos, servicos: P.servicos.map((s) => Object.assign({ ativo: true }, s, s.precos ? { precos: JSON.parse(JSON.stringify(s.precos)) } : {})), equipe: P.equipe.map((b) => Object.assign({}, b)), clientes, agendamentos: ags, avaliacoes, pix: [], excecoes };
  }

  let db = null;
  function carregar() {
    try { db = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { db = null; }
    /* a demo é gerada a partir do dia de hoje: em outro dia, gera de novo (mantém os agendamentos que o visitante fez) */
    if (!db || db.versao !== VERSAO || db.criado !== hoje()) {
      const meus = db && db.versao === VERSAO ? db.agendamentos.filter((a) => a.meu && a.data >= hoje()) : [];
      const novos = db && db.versao === VERSAO ? db.clientes.filter((c) => c.novo) : [];
      db = semente(); db.clientes = db.clientes.concat(novos); db.agendamentos = db.agendamentos.concat(meus); salvar();
    }
    return db;
  }
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch (e) { /* segue em memória */ } }
  function restaurar() { db = semente(); salvar(); }

  function expediente(bid, data) { return exped(db.equipe.find((x) => x.id === bid), data, db.excecoes); }
  /* horários livres de um barbeiro num dia para uma duração (passo de 15 min) */
  function livres(bid, data, dur, ignorar) {
    const ex = expediente(bid, data); if (!ex) return [];
    const ini = mh(ex.ini), fim = mh(ex.fim), al = ex.almoco.map(mh), out = [];
    const ocup = db.agendamentos.filter((a) => a.barbeiro === bid && a.data === data && a.status !== 'cancelado' && a.id !== ignorar).map((a) => [mh(a.hora), mh(a.hora) + a.dur]);
    const minimo = data === hoje() ? minAgora() + 20 : 0;
    for (let t = ini; t + dur <= fim; t += 15) {
      if (t < minimo) continue;
      if (t < al[1] && t + dur > al[0]) continue;
      if (ocup.some((o) => t < o[1] && t + dur > o[0])) continue;
      out.push(hm(t));
    }
    return out;
  }
  /* Pix "copia e cola" (BR Code estático do Banco Central): campos EMV + CRC16-CCITT */
  function crc16(t) { let c = 0xFFFF; for (let i = 0; i < t.length; i++) { c ^= t.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
  const sem = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .@+_-]/g, '');
  function pix(o) {
    const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
    const conta = f('00', 'br.gov.bcb.pix') + f('01', o.chave) + (o.info ? f('02', sem(o.info).slice(0, 40)) : '');
    let p = f('00', '01') + f('26', conta) + f('52', '0000') + f('53', '986') + (o.valor ? f('54', Number(o.valor).toFixed(2)) : '') + f('58', 'BR') + f('59', sem(o.nome).toUpperCase().slice(0, 25)) + f('60', sem(o.cidade).toUpperCase().slice(0, 15)) + f('62', f('05', sem(o.txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')) + '6304';
    return p + crc16(p);
  }
  root.Dados = { perfil: PERFIL, precoDe, expediente, carregar, salvar, restaurar, get db() { return db; }, hoje, minAgora, dia, dsem, difDias, hm, mh, rid, livres, pad, pix, crc16 };
})(window);
