/* Navalha · dados da demonstração (barbearia fictícia).
   Tudo fica no navegador de quem está vendo (localStorage). As datas e horários são gerados a partir de agora,
   então sempre há agenda cheia hoje, lembretes para amanhã e histórico de caixa. Nomes e telefones são inventados. */
(function (root) {
  'use strict';
  const CHAVE = 'nv.db', VERSAO = 4, TZ = 'America/Manaus';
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
    { id: 'b1', nome: 'Léo', apelido: 'Léo Navalha', cor: '#C8963E', comissao: 50, dias: [1, 2, 3, 4, 5, 6], ini: '09:00', fim: '19:00', almoco: ['12:00', '13:00'], esp: 'Degradê e navalhado', nota: 4.9 },
    { id: 'b2', nome: 'Caio', apelido: 'Caio', cor: '#4F8CC9', comissao: 45, dias: [1, 2, 3, 4, 5, 6], ini: '10:00', fim: '20:00', almoco: ['13:00', '14:00'], esp: 'Barba e pigmentação', nota: 4.8 },
    { id: 'b3', nome: 'Davi', apelido: 'Davi', cor: '#5FA36A', comissao: 40, dias: [2, 3, 4, 5, 6], ini: '09:00', fim: '18:00', almoco: ['12:00', '13:00'], esp: 'Corte social e infantil', nota: 4.7 }
  ];
  const NOMES = ['André Luiz Souza', 'Bruno Carvalho', 'Carlos Eduardo Lima', 'Diego Fernandes', 'Eduardo Martins', 'Felipe Araújo', 'Gabriel Rocha', 'Henrique Costa', 'Igor Almeida', 'João Pedro Silva', 'Kauã Ribeiro', 'Lucas Moreira', 'Matheus Barbosa', 'Nicolas Pinto', 'Otávio Ramos', 'Paulo Vitor Dias', 'Rafael Teixeira', 'Samuel Freitas', 'Thiago Cardoso', 'Vinícius Gomes', 'Wesley Nunes', 'Yuri Campos', 'Arthur (filho do Diego)', 'Renan Batista', 'Marcos Antônio Reis', 'Gustavo Lopes', 'Leandro Prado', 'Rodrigo Mendes'];

  function semente() {
    const r = rng(20261130), H = hoje(), agoraMin = minAgora();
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
    const pesoServ = ['s1', 's1', 's1', 's3', 's3', 's3', 's2', 's2', 's4', 's5', 's6', 's7', 's8'];
    const pagto = ['pix', 'pix', 'pix', 'cartao', 'cartao', 'dinheiro'];
    /* clientes "fiéis" voltam a cada 2-4 semanas; alguns sumiram (última visita há 35+ dias) */
    const sumidos = ['c5', 'c9', 'c14', 'c20', 'c26'], ultima = {};
    function preencheDia(d, ate) {
      const ds = dsem(d);
      EQUIPE.forEach((b) => {
        if (b.dias.indexOf(ds) < 0) return;
        let t = mh(b.ini) + (r() < .3 ? 30 : 0); const fim = mh(b.fim), al = b.almoco.map(mh);
        while (t < fim) {
          if (t >= al[0] && t < al[1]) { t = al[1]; continue; }
          const ocupa = r() < (d === H ? .78 : d > H ? .45 - Math.min(.3, difDias(H, d) * .04) : .72);
          const sid = pega(pesoServ), s = SERVICOS.find((x) => x.id === sid);
          const dur = Math.ceil(s.dur / 15) * 15;
          if (ocupa && t + dur <= fim && !(t < al[0] && t + dur > al[0])) {
            const ruim = (x) => (sumidos.indexOf(x.id) >= 0 && difDias(d, H) < 35) || (ultima[x.id] && difDias(ultima[x.id], d) < 12);
            let c = pega(sorteio), tries = 0;
            while (ruim(c) && tries++ < 25) c = pega(sorteio);
            if (ruim(c)) { t += dur; continue; }
            ultima[c.id] = d;
            const passado = d < H || (d === H && t + dur <= (ate == null ? agoraMin : ate));
            const st = passado ? (r() < .06 ? 'faltou' : 'concluido') : (d === H || d === dia(1) ? (r() < .55 ? 'confirmado' : 'agendado') : 'agendado');
            ags.push({ id: 'a' + ags.length, cliente: c.id, barbeiro: b.id, servico: s.id, data: d, hora: hm(t), dur, preco: s.preco, status: st, pagto: st === 'concluido' ? pega(pagto) : '', origem: r() < .55 ? 'online' : (r() < .5 ? 'whatsapp' : 'balcão'), lembrado: d === dia(1) ? r() < .3 : false });
            t += dur + (r() < .35 ? 15 : 0);
          } else t += 15 + (r() < .5 ? 15 : 0);
        }
      });
    }
    for (let k = -42; k <= 6; k++) preencheDia(dia(k));
    const avaliacoes = [
      { id: 'r1', cliente: 'Felipe Araújo', nota: 5, txt: 'Melhor degradê que já fiz. O Léo é detalhista demais.', barbeiro: 'b1', data: dia(-2) },
      { id: 'r2', cliente: 'Henrique Costa', nota: 5, txt: 'Agendei pelo celular em 1 minuto e fui atendido na hora marcada.', barbeiro: 'b2', data: dia(-4) },
      { id: 'r3', cliente: 'Matheus Barbosa', nota: 4, txt: 'Ótimo atendimento, só o estacionamento que é complicado.', barbeiro: 'b3', data: dia(-6) },
      { id: 'r4', cliente: 'Lucas Moreira', nota: 5, txt: 'Barba com toalha quente é outro nível. Virei cliente fixo.', barbeiro: 'b2', data: dia(-9) },
      { id: 'r5', cliente: 'Diego Fernandes', nota: 5, txt: 'O Davi tem paciência com criança, meu filho adorou.', barbeiro: 'b3', data: dia(-12) },
      { id: 'r6', cliente: 'Gabriel Rocha', nota: 5, txt: 'Ambiente top, café bom e corte melhor ainda.', barbeiro: 'b1', data: dia(-15) },
      { id: 'r7', cliente: 'Igor Almeida', nota: 4, txt: 'Muito bom. O lembrete no WhatsApp ajudou, eu ia esquecer.', barbeiro: 'b1', data: dia(-19) },
      { id: 'r8', cliente: 'Rafael Teixeira', nota: 5, txt: 'Pontual e caprichoso. Recomendo o combo corte + barba.', barbeiro: 'b2', data: dia(-23) }
    ];
    const loja = { nome: 'Barbearia Corte Fino', slogan: 'Tradição na navalha', end: 'Rua Exemplo, 250 · Centro · Manaus/AM', tel: '(92) 90000-4000', instagram: '@cortefino.demo', politicaFalta: 'Cancelamentos com até 2 h de antecedência. Duas faltas sem aviso pedem sinal de R$ 20 no próximo agendamento.' };
    return { versao: VERSAO, criado: H, loja, servicos: SERVICOS.map((s) => Object.assign({ ativo: true }, s)), equipe: EQUIPE.map((b) => Object.assign({}, b)), clientes, agendamentos: ags, avaliacoes };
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

  /* horários livres de um barbeiro num dia para uma duração (passo de 15 min) */
  function livres(bid, data, dur, ignorar) {
    const b = db.equipe.find((x) => x.id === bid); if (!b || b.dias.indexOf(dsem(data)) < 0) return [];
    const ini = mh(b.ini), fim = mh(b.fim), al = b.almoco.map(mh), out = [];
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
  root.Dados = { carregar, salvar, restaurar, get db() { return db; }, hoje, minAgora, dia, dsem, difDias, hm, mh, rid, livres, pad };
})(window);
