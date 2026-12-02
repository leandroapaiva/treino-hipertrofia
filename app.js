(() => {
  'use strict';

  const PLAN = window.PLANO;
  const STORE_KEY = 'treino-hipertrofia:v1';
  const APP_VERSION = 'v15'; // manter igual ao CACHE do sw.js ('treino-v15')
  const WEEKDAYS = [
    { key: 'seg', nome: 'Segunda', curto: 'SEG' },
    { key: 'ter', nome: 'Terça', curto: 'TER' },
    { key: 'qua', nome: 'Quarta', curto: 'QUA' },
    { key: 'qui', nome: 'Quinta', curto: 'QUI' },
    { key: 'sex', nome: 'Sexta', curto: 'SEX' },
    { key: 'sab', nome: 'Sábado', curto: 'SÁB' },
    { key: 'dom', nome: 'Domingo', curto: 'DOM' }
  ];
  const CYCLE = PLAN.treinos.filter(t => !t.descanso); // sequência de segunda a sábado
  const REST = PLAN.treinos.find(t => t.descanso);      // domingo
  const TREINO_BY_KEY = Object.fromEntries(PLAN.treinos.map(t => [t.key, t]));
  const EQUIP = window.EQUIPAMENTO || {};
  const equipOf = nome => EQUIP[nome] || 'não informado';
  const IMGS = self.IMAGENS || {};
  const imgOf = nome => IMGS[slug(nome)];
  const LEVELS = {
    iniciante: { label: 'Iniciante', help: 'Uma série a menos em cada exercício. Ideal nos primeiros 6 meses de treino — foque em aprender a técnica.' },
    intermediario: { label: 'Intermediário', help: 'Plano padrão. Para quem já treina com regularidade há mais de 6 meses.' },
    avancado: { label: 'Avançado', help: 'Uma série extra nos 2 primeiros exercícios (os mais pesados) de cada dia.' }
  };

  /* ───────────────────────── utilidades ───────────────────────── */
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const kg = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const parseNum = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : NaN; };
  const fmtRest = s => s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s} s`;
  const fmtClock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const ddmm = d => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fromYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  const ICON_SWAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>';
  const ICON_SHARE = '<svg class="share-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

  /* ───────────────────────── datas ───────────────────────── */
  const todayIdx = () => (new Date().getDay() + 6) % 7; // 0 = segunda
  const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const weekKey = () => ymd(mondayOf(new Date()));
  const dateOfDay = i => { const m = mondayOf(new Date()); m.setDate(m.getDate() + i); return m; };

  /* ───────────────────────── estado ───────────────────────── */
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
  }
  const S = Object.assign({ level: 'intermediario', offset: 0, weeks: {}, swaps: {}, weights: {}, bodyWeight: '', installDismissed: false }, load());
  S.health = Object.assign({ auto: false, name: 'Treino no Saúde', helpSeen: false }, S.health);
  S.fb = S.fb || {};           // avaliação de cada exercício por dia: { slug: { 'aaaa-mm-dd': 'facil'|'ok'|'dificil' } }
  S.body = S.body || [];       // peso e medidas: [{ d, peso, cintura, braco, peito, coxa }]
  S.deload = S.deload || [];   // semanas (segunda-feira) marcadas como descarga
  S.modes = S.modes || {};     // tipo de carga por exercício: { id: 'piramide' } (padrão: carga única)
  S.custom = S.custom || [];   // treinos criados pelo usuário: [{ key, nome, alvos: [grupo], ex: [id], arquivado? }]
  S.semana = S.semana || null; // semana montada pelo usuário: 7 chaves de treino (seg → dom); null = sequência padrão
  const MUSC = window.MUSCULOS || { grupos: [], exercicio: {} };
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch { /* sem espaço / modo privado */ } };

  const ui = { tab: 'treino', day: todayIdx(), open: new Set() };

  function dayState(dayKey, wk = weekKey()) {
    S.weeks[wk] = S.weeks[wk] || {};
    S.weeks[wk][dayKey] = S.weeks[wk][dayKey] || { done: {} };
    return S.weeks[wk][dayKey];
  }
  const peekDayState = (dayKey, wk = weekKey()) => (S.weeks[wk] && S.weeks[wk][dayKey]) || { done: {} };
  const hasProgress = st => !!st && (!!st.finished || Object.values(st.done || {}).some(v => Array.isArray(v) ? v.some(Boolean) : !!v));

  /* ───────────────────────── qual treino cai em cada dia ───────────────────────── */
  /** Sequência padrão deslocada por S.offset (segunda a sábado); domingo = descanso. */
  const rotation = i => i === 6 ? REST : CYCLE[(i + (S.offset || 0)) % CYCLE.length];
  /** Treino planejado para o dia: a semana montada pelo usuário ou, sem ela, a sequência padrão. */
  function planned(i) {
    if (S.semana) { const t = treinoByKey(S.semana[i]); return t && !t.arquivado ? t : REST; }
    return rotation(i);
  }
  /** Dia já iniciado (ou trocado à mão) mantém o seu treino; os demais seguem o planejado. */
  function workoutFor(i, wk = weekKey()) {
    const st = S.weeks[wk] && S.weeks[wk][WEEKDAYS[i].key];
    const t = st && st.w && treinoByKey(st.w);
    if (t && (st.pin || hasProgress(st))) return t;
    return planned(i);
  }
  /** Estado do dia para edição, registrando qual treino está sendo feito. */
  function touchDay(i) {
    const t = workoutFor(i);
    const st = dayState(WEEKDAYS[i].key);
    st.w = t.key;
    if (!st.start) st.start = Date.now(); // início do treino = primeira marcação do dia
    return st;
  }
  const dateKeyOf = (wk, i) => { const d = fromYmd(wk); d.setDate(d.getDate() + i); return ymd(d); };
  /** Último treino feito antes de hoje → próximo da sequência. */
  function suggestion() {
    const today = ymd(new Date());
    let last = null;
    Object.keys(S.weeks).forEach(wk => WEEKDAYS.forEach((wd, i) => {
      const st = S.weeks[wk][wd.key];
      const date = dateKeyOf(wk, i);
      if (!hasProgress(st) || date >= today) return;
      const t = workoutFor(i, wk);
      if (CYCLE.includes(t) && (!last || date > last.date)) last = { date, t }; // só treinos do plano
    }));
    if (!last) return null;
    return { last: last.t, date: fromYmd(last.date), next: CYCLE[(CYCLE.indexOf(last.t) + 1) % CYCLE.length] };
  }

  /* ───────────────────────── regras do plano ───────────────────────── */
  const isDeload = (wk = weekKey()) => S.deload.includes(wk);
  function setsFor(ex, pos, isCore, wk = weekKey()) {
    let n = ex.series;
    if (S.level === 'iniciante') n = Math.max(2, n - 1);
    else if (S.level === 'avancado' && !isCore && pos < 2) n += 1;
    if (isDeload(wk)) n = Math.max(1, Math.ceil(n / 2)); // descarga: metade das séries
    return n;
  }
  function variant(ex) {
    const i = S.swaps[ex.id] || 0;
    const a = i > 0 ? ex.alts[i - 1] : null;
    return a ? { nome: a.nome, nota: a.nota, idx: i } : { nome: ex.nome, nota: null, idx: 0 };
  }
  function allExercises() {
    const out = [];
    PLAN.treinos.forEach((d, di) => {
      (d.exercicios || []).forEach((ex, pos) => out.push({ ex, d, di, pos, isCore: false }));
      (d.abdomen || []).forEach((ex, pos) => out.push({ ex, d, di, pos, isCore: true }));
    });
    return out;
  }
  const EX_INDEX = Object.fromEntries(allExercises().map(o => [o.ex.id, o]));

  /** Exercício dentro do treino do dia (a posição e se é abdômen mudam o número de séries). */
  function exCtx(exId, d = workoutFor(ui.day)) {
    for (const [list, isCore] of [[d.exercicios || [], false], [d.abdomen || [], true]]) {
      const pos = list.findIndex(e => e.id === exId);
      if (pos >= 0) return { ex: list[pos], pos, isCore };
    }
    return EX_INDEX[exId];
  }

  /* ───────────────────────── treinos personalizados ───────────────────────── */
  // Grupos musculares (alvos) e a biblioteca de exercícios do plano em cada um
  const ALVOS = (MUSC.alvos || []).map((a, rank) => ({ ...a, rank, ex: a.ex.filter(id => EX_INDEX[id]) }));
  const ALVO_BY_KEY = Object.fromEntries(ALVOS.map(a => [a.key, a]));
  const ALVO_OF = {};
  ALVOS.forEach(a => a.ex.forEach(id => { ALVO_OF[id] = a.key; }));
  // exercício novo no plano sem grupo detalhado: entra no grupo de volume equivalente
  Object.keys(EX_INDEX).forEach(id => {
    if (ALVO_OF[id]) return;
    const g = MUSC.exercicio[id] === 'costas' ? 'costas-espessura' : MUSC.exercicio[id];
    const a = ALVO_BY_KEY[g] || (EX_INDEX[id].isCore ? ALVO_BY_KEY.abdomen : null);
    if (a) { a.ex.push(id); ALVO_OF[id] = a.key; }
  });
  /** Ordem no treino: compostos (descanso longo) primeiro, depois por grupo e preferência. */
  const exRank = id => { const a = ALVO_BY_KEY[ALVO_OF[id]]; return [EX_INDEX[id].ex.desc >= 90 ? 0 : 1, a ? a.rank : 99, a ? a.ex.indexOf(id) : 0]; };
  const byRank = (x, y) => { const a = exRank(x), b = exRank(y); return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; };
  const byAlvo = (a, b) => ALVO_BY_KEY[a].rank - ALVO_BY_KEY[b].rank;

  /** Sugestão para os grupos escolhidos: ~7 exercícios (grupos grandes ganham mais; até 4 por grupo), pesados → leves. */
  function suggestEx(alvos) {
    const main = alvos.filter(k => k !== 'abdomen' && ALVO_BY_KEY[k]);
    const totW = main.reduce((s, k) => s + ALVO_BY_KEY[k].peso, 0);
    const out = [];
    main.forEach(k => {
      const a = ALVO_BY_KEY[k];
      out.push(...a.ex.slice(0, Math.min(a.ex.length, 4, Math.max(1, Math.round(7 * a.peso / totW)))));
    });
    out.sort(byRank);
    if (alvos.includes('abdomen') && ALVO_BY_KEY.abdomen) out.push(...ALVO_BY_KEY.abdomen.ex.slice(0, main.length ? 1 : 3));
    return out;
  }
  const alvosOfEx = ids => [...new Set(ids.map(id => ALVO_OF[id]).filter(Boolean))].sort(byAlvo);
  function customName(ids, alvos) {
    const ks = ids.length ? alvosOfEx(ids) : [...alvos].sort(byAlvo);
    const n = [...new Set(ks.map(k => ALVO_BY_KEY[k].nome.replace(/ \(.*\)$/, '')))];
    return n.length > 3 ? `${n.slice(0, 3).join(' + ')} +${n.length - 3}` : n.join(' + ') || 'Meu treino';
  }
  /** Minutos estimados: séries × (descanso + ~40 s de execução) + aquecimento e alongamento. */
  const estMinutes = exs => Math.max(20, Math.round((exs.reduce((s, e) => s + e.series * ((e.desc || 60) + 40), 0) / 60 + 12) / 5) * 5);

  /** Monta o treino completo (aquecimento → exercícios → abdômen → cardio → alongamento) a partir do que o usuário escolheu. */
  function buildCustom(def) {
    const ids = def.ex.filter(id => EX_INDEX[id]);
    const exs = ids.map(id => EX_INDEX[id].ex);
    const ks = alvosOfEx(ids);
    const has = r => ks.some(k => ALVO_BY_KEY[k].regiao === r);
    const aquecimento = [{ nome: 'Cardio leve', det: '5 min de bike, esteira ou elíptico em ritmo leve' }];
    if (has('sup')) aquecimento.push({ nome: 'Mobilidade de ombros', det: 'Rotação com bastão ou elástico — 2 × 15' });
    if (ks.some(k => /^(costas|trapezio|ombro-posterior)/.test(k))) aquecimento.push({ nome: 'Abertura com elástico', det: 'Band pull-apart — 2 × 15' });
    if (has('inf')) aquecimento.push({ nome: 'Agachamento sem peso', det: '2 × 15' });
    if (ks.includes('posterior') || ks.includes('gluteos')) aquecimento.push({ nome: 'Mobilidade de quadril', det: '“Bom dia” sem peso — 2 × 10' });
    if (exs.some(e => e.carga !== false && ALVO_OF[e.id] !== 'abdomen')) aquecimento.push({ nome: 'Séries de aproximação', det: 'No primeiro exercício: 1 × 12 bem leve e 1 × 6 com ~60% da carga de trabalho' });
    const seen = new Set(), alongamento = [];
    ks.forEach(k => { const s = ALVO_BY_KEY[k].alongar; if (s && !seen.has(s.nome)) { seen.add(s.nome); alongamento.push(s); } });
    if (!alongamento.length) alongamento.push({ nome: 'Alongamento geral', det: '5 min: quadril, ombros e coluna' });
    const count = {}; ids.forEach(id => { count[ALVO_OF[id]] = (count[ALVO_OF[id]] || 0) + 1; });
    const top = [...ks].sort((a, b) => (count[b] - count[a]) || byAlvo(a, b))[0]; // grupo com mais exercícios
    const min = estMinutes(exs);
    return {
      key: def.key, custom: true, arquivado: !!def.arquivado,
      titulo: def.nome, tag: top ? ALVO_BY_KEY[top].curto : 'Treino',
      foco: ks.map(k => ALVO_BY_KEY[k].nome).join(' · ') || 'Treino personalizado',
      duracao: `${min}–${min + 10} min`,
      aquecimento,
      exercicios: exs.filter(e => ALVO_OF[e.id] !== 'abdomen'),
      abdomen: exs.filter(e => ALVO_OF[e.id] === 'abdomen'),
      cardio: { nome: 'Cardio leve (opcional)', det: has('inf') ? 'Se quiser, 10 min de caminhada leve.' : '10 min de caminhada na esteira inclinada ou bike, ritmo leve.' },
      alongamento
    };
  }
  let CUSTOM = {};
  const rebuildCustom = () => { CUSTOM = Object.fromEntries(S.custom.map(d => [d.key, buildCustom(d)])); };
  rebuildCustom();
  const treinoByKey = k => TREINO_BY_KEY[k] || CUSTOM[k];
  const activeCustom = () => S.custom.filter(d => !d.arquivado).map(d => CUSTOM[d.key]);

  /** Lista ordenada de "unidades" do dia: cada item de checklist ou cada série. */
  function units(d, wk) {
    if (d.descanso) return d.itens.map((_, i) => ({ key: 'r' + i, el: 'r' + i }));
    const u = [];
    d.aquecimento.forEach((_, i) => u.push({ key: 'w' + i, el: 'w' + i }));
    d.exercicios.forEach((ex, pos) => { for (let s = 0; s < setsFor(ex, pos, false, wk); s++) u.push({ key: ex.id, set: s, el: ex.id }); });
    (d.abdomen || []).forEach((ex, pos) => { for (let s = 0; s < setsFor(ex, pos, true, wk); s++) u.push({ key: ex.id, set: s, el: ex.id }); });
    if (d.cardio) u.push({ key: 'cardio', el: 'cardio' });
    d.alongamento.forEach((_, i) => u.push({ key: 's' + i, el: 's' + i }));
    return u;
  }
  const unitDone = (st, u) => u.set === undefined ? !!st.done[u.key] : !!(st.done[u.key] && st.done[u.key][u.set]);

  function progress(di, wk) {
    const d = workoutFor(di, wk);
    const st = peekDayState(WEEKDAYS[di].key, wk);
    const us = units(d, wk);
    const done = us.filter(u => unitDone(st, u)).length;
    const pct = us.length ? Math.round((done / us.length) * 100) : 0;
    const next = us.find(u => !unitDone(st, u));
    return { done, total: us.length, pct, next, finished: !!st.finished || pct === 100 };
  }

  /* ───────────────────────── weights (cargas) ───────────────────────── */
  function weightLog(name) { return S.weights[slug(name)]; }
  function setWeight(name, value) {
    const k = slug(name);
    const today = ymd(new Date());
    const rec = S.weights[k] || (S.weights[k] = { nome: name, log: [] });
    const i = rec.log.findIndex(e => e.d === today);
    if (isNaN(value) || value <= 0) { if (i >= 0) rec.log.splice(i, 1); }
    else if (i >= 0) { rec.log[i].w = value; delete rec.log[i].sets; }
    else rec.log.push({ d: today, w: value });
    rec.log.sort((a, b) => a.d.localeCompare(b.d));
    if (!rec.log.length) delete S.weights[k];
    save();
  }

  /* ───────────────────────── progressão de carga (sobrecarga progressiva) ───────────────────────── */
  const FEEDBACK = [['dificil', 'Pesado'], ['ok', 'Na medida'], ['facil', 'Fácil']];
  const roundTo = (v, step) => Math.round(v / step) * step;
  /** Incremento típico: halteres 2 kg, barra/Smith 2,5 kg, máquinas e polias ~5%. */
  function loadStep(name, w) {
    const eq = equipOf(name).toLowerCase();
    if (eq.includes('halter')) return 2;
    if (eq.includes('barra') || eq.includes('smith')) return 2.5;
    return Math.max(2.5, roundTo(w * 0.05, 2.5));
  }
  /** Sugestão de carga para hoje, a partir da última carga e de como foi ("Pesado / Na medida / Fácil"). */
  function loadAdvice(name) {
    const rec = weightLog(name);
    if (!rec) return null;
    const today = ymd(new Date());
    const past = rec.log.filter(e => e.d !== today);
    if (!past.length) return null;
    const prev = past[past.length - 1];
    const fbs = S.fb[slug(name)] || {};
    const f = fbs[prev.d];
    const step = loadStep(name, prev.w);
    if (isDeload()) return { w: roundTo(prev.w * 0.6, 0.5), dir: 'down', txt: 'semana de descarga: ~60% da carga' };
    if (f === 'facil') return { w: prev.w + step, dir: 'up', txt: `suba ${kg(step)} kg — da última vez foi fácil` };
    if (f === 'dificil') {
      const before = past.length > 1 ? fbs[past[past.length - 2].d] : null;
      if (before === 'dificil') return { w: Math.max(step, roundTo(prev.w * 0.9, 0.5)), dir: 'down', txt: 'pesado 2 vezes seguidas: reduza ~10% e capriche na técnica' };
      return { w: prev.w, dir: 'same', txt: 'mantenha — da última vez foi pesado' };
    }
    if (f === 'ok') return { w: prev.w, dir: 'same', txt: 'mantenha e tente +1 repetição por série' };
    return { w: prev.w, dir: 'same', txt: 'repita a carga e tente fazer mais repetições' };
  }
  /* ───────────────────────── pirâmide (carga por série) ───────────────────────── */
  const modeOf = exId => (S.modes[exId] === 'piramide' ? 'piramide' : 'unica');
  const loadRound = name => (equipOf(name).toLowerCase().includes('halter') ? 2 : 2.5);
  /** Salva a carga de cada série; a mais pesada vira a carga do dia (evolução, recordes e sugestão). */
  function setWeightSets(name, sets) {
    const clean = sets.map(v => (v > 0 ? v : null));
    const top = Math.max(0, ...clean.filter(Boolean));
    const k = slug(name), today = ymd(new Date());
    const rec = S.weights[k] || (S.weights[k] = { nome: name, log: [] });
    const i = rec.log.findIndex(e => e.d === today);
    if (!top) { if (i >= 0) rec.log.splice(i, 1); }
    else {
      const entry = { d: today, w: top, sets: clean };
      if (i >= 0) rec.log[i] = entry; else rec.log.push(entry);
    }
    rec.log.sort((a, b) => a.d.localeCompare(b.d));
    if (!rec.log.length) delete S.weights[k];
    save();
    return top;
  }
  /** Cargas sugeridas por série: repete o seu padrão da última pirâmide deslocado pela sugestão;
   *  sem histórico de pirâmide, sobe ~5% por série até a carga sugerida. */
  function pyramidPlan(name, n, adv) {
    const rec = weightLog(name);
    const today = ymd(new Date());
    const prev = rec && [...rec.log].reverse().find(e => e.d !== today);
    const top = adv ? adv.w : prev ? prev.w : 0;
    if (!top) return null;
    const r = loadRound(name);
    if (prev && prev.sets && prev.sets.some(Boolean)) {
      const delta = top - prev.w;
      return Array.from({ length: n }, (_, i) => {
        const base = prev.sets[Math.min(i, prev.sets.length - 1)] || prev.w;
        return Math.max(r, roundTo(isDeload() ? base * 0.6 : base + delta, 0.5));
      });
    }
    return Array.from({ length: n }, (_, i) => Math.max(r, roundTo(top * (1 - 0.05 * (n - 1 - i)), r)));
  }
  const fmtLoads = e => (e.sets && e.sets.some(Boolean) ? e.sets.filter(Boolean).map(kg).join(' / ') : kg(e.w));

  const bestLoad = (name, exceptDate) => {
    const rec = weightLog(name);
    return rec ? Math.max(0, ...rec.log.filter(e => e.d !== exceptDate).map(e => e.w)) : 0;
  };

  /* ───────────────────────── render: treino ───────────────────────── */
  function installBanner() {
    const ua = navigator.userAgent;
    const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    if (!isIOS || standalone || S.installDismissed) return '';
    return `<div class="install">
      <div>📲 <b>Instale no iPhone:</b> toque em ${ICON_SHARE} <b>Compartilhar</b> e depois em <b>“Adicionar à Tela de Início”</b>. Funciona offline na academia.</div>
      <button class="x" data-dismiss-install aria-label="Fechar">×</button>
    </div>`;
  }

  function header(d, di, p) {
    const isToday = di === todayIdx();
    const nEx = d.descanso ? 0 : d.exercicios.length + (d.abdomen || []).length;
    return `<header class="hero">
      <div class="hero-text">
        <div class="eyebrow">${isToday ? '<span class="today-pill">Hoje</span>' : ''}${WEEKDAYS[di].nome} · ${ddmm(dateOfDay(di))}</div>
        <h1>${esc(d.titulo)}</h1>
        <div class="focus">${esc(d.foco)}</div>
        <div class="chips">
          <span class="chip">⏱ ${esc(d.duracao)}</span>
          ${nEx ? `<span class="chip">${nEx} exercícios</span>` : '<span class="chip">Recuperação</span>'}
          ${isDeload() && nEx ? '<span class="chip">📉 Descarga</span>' : ''}
          ${di >= todayIdx() ? `<button class="chip chip-btn" data-pick-workout>⇄ ${d.descanso ? 'Quero treinar' : 'Trocar treino'}</button>` : ''}
          ${d.custom && !d.arquivado ? `<button class="chip chip-btn" data-cx-edit="${d.key}">✎ Editar treino</button>` : ''}
        </div>
      </div>
      <div class="ring" id="ring" style="--p:${p.pct}"><span>${p.pct}%<small>feito</small></span></div>
    </header>`;
  }

  function dayStrip() {
    const t = todayIdx();
    return `<nav class="days" aria-label="Dias da semana">${WEEKDAYS.map((wd, i) => {
      const d = workoutFor(i);
      const p = progress(i);
      const cls = ['day', i === ui.day && 'sel', i === t && 'today', p.finished && !d.descanso && 'done'].filter(Boolean).join(' ');
      return `<button class="${cls}" data-day="${i}" aria-label="${wd.nome} — ${esc(d.titulo)}">
        <span class="dw">${wd.curto}</span><span class="dn">${dateOfDay(i).getDate()}</span><span class="dt">${esc(d.tag)}</span>
      </button>`;
    }).join('')}</nav>`;
  }

  function checkItem(key, item, st) {
    return `<button class="check ${st.done[key] ? 'on' : ''}" data-check="${key}" data-el="${key}">
      <span class="box"></span><span class="ct"><b>${esc(item.nome)}</b><small>${esc(item.det)}</small></span>
    </button>`;
  }

  function exerciseCard(ex, num, pos, isCore, st) {
    const v = variant(ex);
    const n = setsFor(ex, pos, isCore);
    const arr = st.done[ex.id] || [];
    const complete = Array.from({ length: n }, (_, i) => !!arr[i]).every(Boolean);
    const skipped = complete && !!(st.skip && st.skip[ex.id]); // pulado: esconde "Como foi?"
    const hasLoad = ex.carga !== false;
    const today = ymd(new Date());
    let loadHtml = '', fbHtml = '';
    if (hasLoad) {
      const rec = weightLog(v.nome);
      const todayEntry = rec && rec.log.find(e => e.d === today);
      const prev = rec && [...rec.log].reverse().find(e => e.d !== today);
      const prevFb = prev && (S.fb[slug(v.nome)] || {})[prev.d];
      const adv = loadAdvice(v.nome);
      const best = bestLoad(v.nome);
      const arrow = adv ? { up: '↑', down: '↓', same: '=' }[adv.dir] : '';
      const pyr = modeOf(ex.id) === 'piramide';
      const lastTxt = prev
        ? `Última: <b>${fmtLoads(prev)} kg</b> em ${ddmm(fromYmd(prev.d))}${prevFb ? ` (${FEEDBACK.find(f => f[0] === prevFb)[1].toLowerCase()})` : ''}${best > prev.w ? ` · recorde ${kg(best)} kg` : ''}`
        : 'Anote a carga para acompanhar sua evolução';
      const modeRow = `<div class="mode-row">
          <div class="seg seg-sm" role="radiogroup" aria-label="Tipo de carga">
            <button role="radio" aria-checked="${!pyr}" class="${pyr ? '' : 'on'}" data-mode="${ex.id}" data-v="unica">Carga única</button>
            <button role="radio" aria-checked="${pyr}" class="${pyr ? 'on' : ''}" data-mode="${ex.id}" data-v="piramide">Pirâmide</button>
          </div>
          <button class="help-btn" data-mode-help aria-label="Como funcionam carga única e pirâmide">?</button>
        </div>`;
      let inputs, advTxt = '';
      if (pyr) {
        const plan = pyramidPlan(v.nome, n, adv);
        const vals = todayEntry && todayEntry.sets ? todayEntry.sets : [];
        inputs = `<div class="pyr">${Array.from({ length: n }, (_, i) => `<label class="pyr-cell"><small>${i + 1}ª série</small><span class="load"><input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" data-wset="${ex.id}" data-i="${i}" value="${vals[i] ? kg(vals[i]) : ''}" placeholder="${plan ? kg(plan[i]) : '—'}"> kg</span></label>`).join('')}</div>`;
        if (adv && plan) advTxt = `🎯 Hoje: <b>${plan.map(kg).join(' → ')} kg ${arrow}</b> · ${esc(adv.txt)}`;
      } else {
        inputs = `<label class="load">Carga <input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" data-weight="${ex.id}" value="${todayEntry ? kg(todayEntry.w) : ''}" placeholder="${adv ? kg(adv.w) : '—'}"> kg</label>`;
        if (adv) advTxt = `🎯 Hoje: <b>${kg(adv.w)} kg ${arrow}</b> · ${esc(adv.txt)}`;
      }
      loadHtml = `<div class="ex-foot">
        ${modeRow}
        ${inputs}
        <span class="last">${lastTxt}</span>
        ${advTxt ? `<div class="advice ${adv.dir}">${advTxt}</div>` : ''}
      </div>`;
      const fbNow = (S.fb[slug(v.nome)] || {})[today];
      fbHtml = `<div class="fb" role="group" aria-label="Como foi este exercício?">
        <span>Como foi?</span>
        ${FEEDBACK.map(([k, label]) => `<button class="fb-btn ${fbNow === k ? 'on' : ''}" data-fb="${ex.id}" data-v="${k}" aria-pressed="${fbNow === k}">${label}</button>`).join('')}
      </div>`;
    }
    const video = `https://www.youtube.com/results?search_query=${encodeURIComponent('como fazer ' + v.nome + ' execução correta')}`;
    const img = imgOf(v.nome);
    const tips = v.idx === 0 ? ex.dicas : null;
    return `<article class="ex ${complete ? 'complete' : ''}" id="ex-${ex.id}" data-el="${ex.id}">
      <div class="ex-head">
        ${img
          ? `<button class="ex-thumb" data-img="${ex.id}" aria-label="Ver ilustração de ${esc(v.nome)}"><img src="${img}" alt="" loading="lazy" decoding="async" width="66" height="88"><span class="ex-num">${num}</span></button>`
          : `<span class="ex-num">${num}</span>`}
        <div class="ex-title">
          <h3>${esc(v.nome)}</h3>
          ${v.idx ? `<div class="swapped">Derivação de: ${esc(ex.nome)}</div>` : ''}
          <div class="ex-meta">${esc(ex.musc)} · <b>${n} × ${esc(ex.reps)}</b> · descanso&nbsp;${fmtRest(ex.desc)}</div>
          <div class="equip">Equipamento: <b>${esc(equipOf(v.nome))}</b></div>
        </div>
        ${ex.alts && ex.alts.length ? `<button class="alts-btn" data-alts="${ex.id}" aria-label="Ver derivações de ${esc(ex.nome)}">${ICON_SWAP}<span>Trocar</span></button>` : ''}
      </div>
      <div class="sets" role="group" aria-label="Séries">
        ${Array.from({ length: n }, (_, i) => `<button class="set ${arr[i] ? 'on' : ''}" data-set="${ex.id}" data-i="${i}" aria-label="Série ${i + 1}" aria-pressed="${!!arr[i]}"><b><span>${i + 1}</span></b><small>${esc(ex.reps.replace(' cada perna', '').replace(' cada lado', ''))}</small></button>`).join('')}
        <button class="skip-btn skip-ex" data-skip-ex="${ex.id}">${complete ? 'Desfazer' : 'Pular'}</button>
      </div>
      ${skipped ? '' : fbHtml}
      ${loadHtml}
      <details class="how" data-how="${ex.id}" ${ui.open.has(ex.id) ? 'open' : ''}>
        <summary>Como fazer</summary>
        ${v.nota ? `<p class="alt-note">${esc(v.nota)}</p>` : ''}
        ${tips ? `<ul>${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        <a class="video" href="${video}" target="_blank" rel="noopener">▶ Ver vídeo de execução</a>
      </details>
    </article>`;
  }

  function block(step, title, aside, inner, complete) {
    return `<section class="block ${complete ? 'complete' : ''}">
      <div class="block-h"><span class="step">${complete ? '✓' : step}</span><h2>${title}</h2>${aside ? `<small>${aside}</small>` : ''}</div>
      ${inner}
    </section>`;
  }

  function renderTreino() {
    const di = ui.day;
    const d = workoutFor(di);
    const st = peekDayState(WEEKDAYS[di].key);
    const p = progress(di);
    let html = installBanner() + deloadBanner() + header(d, di, p) + dayStrip();

    if (d.descanso) {
      html += block(1, 'Checklist do descanso', '', `<div class="list">${d.itens.map((it, i) => checkItem('r' + i, it, st)).join('')}</div>`, d.itens.every((_, i) => st.done['r' + i]));
      html += `<div class="note">💡 <b>Por que descansar?</b> No treino você cria o estímulo; o crescimento acontece nas horas de descanso, com comida e sono. Treinar 7 dias seguidos atrapalha a recuperação e o ganho de massa.</div>`;
    } else {
      const doneAll = (keys) => keys.every(k => st.done[k]);
      const exDone = (ex, pos, core) => { const a = st.done[ex.id] || []; return Array.from({ length: setsFor(ex, pos, core) }, (_, i) => !!a[i]).every(Boolean); };
      let step = 1;
      const warmDone = doneAll(d.aquecimento.map((_, i) => 'w' + i));
      html += block(step++, 'Aquecimento', `5–10 min <button class="skip-btn" data-skip-block="w">${warmDone ? 'Desfazer' : 'Pular'}</button>`,
        `<div class="list">${d.aquecimento.map((it, i) => checkItem('w' + i, it, st)).join('')}</div>`,
        warmDone);
      let num = 1;
      if (d.exercicios.length) {
        html += block(step++, 'Treino principal', 'pesados → leves',
          d.exercicios.map((ex, pos) => exerciseCard(ex, num++, pos, false, st)).join(''),
          d.exercicios.every((ex, pos) => exDone(ex, pos, false)));
      }
      if (d.abdomen && d.abdomen.length) {
        html += block(step++, 'Abdômen', '',
          d.abdomen.map((ex, pos) => exerciseCard(ex, num++, pos, true, st)).join(''),
          d.abdomen.every((ex, pos) => exDone(ex, pos, true)));
      }
      if (d.cardio) {
        html += block(step++, 'Cardio leve', '10 min', `<div class="list">${checkItem('cardio', d.cardio, st)}</div>`, !!st.done.cardio);
      }
      const stretchDone = doneAll(d.alongamento.map((_, i) => 's' + i));
      html += block(step++, 'Alongamento', `5 min <button class="skip-btn" data-skip-block="s">${stretchDone ? 'Desfazer' : 'Pular'}</button>`,
        `<div class="list">${d.alongamento.map((it, i) => checkItem('s' + i, it, st)).join('')}</div>`,
        stretchDone);
      html += `<div id="finish-area">${finishArea(di)}</div>`;
    }

    $('#view').innerHTML = html;
    markNext();
  }

  /** Destaca a próxima etapa pendente (“AGORA”). */
  function markNext() {
    $$('.next').forEach(el => el.classList.remove('next'));
    if (ui.tab !== 'treino') return;
    const p = progress(ui.day);
    if (!p.next || p.finished) return;
    const el = $(`[data-el="${p.next.el}"]`);
    if (el) el.classList.add('next');
  }

  /** Atualiza só os indicadores (sem redesenhar a tela inteira). */
  function refreshIndicators() {
    const p = progress(ui.day);
    const ring = $('#ring');
    if (ring) { ring.style.setProperty('--p', p.pct); ring.querySelector('span').innerHTML = `${p.pct}%<small>feito</small>`; }
    $$('.day').forEach((b, i) => b.classList.toggle('done', progress(i).finished && !workoutFor(i).descanso));
    const fa = $('#finish-area');
    if (fa) fa.innerHTML = finishArea(ui.day);
    // etapas completas
    $$('.block').forEach((b, i) => {
      const items = $$('.check', b);
      const sets = $$('.set', b);
      const all = [...items, ...sets];
      const complete = all.length > 0 && all.every(x => x.classList.contains('on'));
      b.classList.toggle('complete', complete);
      const stepEl = $('.step', b);
      if (stepEl) stepEl.textContent = complete ? '✓' : String(i + 1);
    });
    // mantém o rótulo Pular/Desfazer certo quando os itens são marcados à mão
    const dNow = workoutFor(ui.day), stNow = peekDayState(WEEKDAYS[ui.day].key);
    $$('[data-skip-block]').forEach(b => {
      const pre = b.dataset.skipBlock;
      const list = pre === 'w' ? dNow.aquecimento : dNow.alongamento;
      b.textContent = list.every((_, i) => stNow.done[pre + i]) ? 'Desfazer' : 'Pular';
    });
    $$('.ex').forEach(card => {
      const s = $$('.set', card);
      const complete = s.length > 0 && s.every(x => x.classList.contains('on'));
      card.classList.toggle('complete', complete);
      const sk = $('[data-skip-ex]', card);
      if (sk) sk.textContent = complete ? 'Desfazer' : 'Pular';
    });
    markNext();
  }

  /* ───────────────────────── render: progresso ───────────────────────── */
  const fmtPct = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

  /** Situação de um dia do calendário (qualquer semana). */
  function dayInfo(date) {
    const wk = ymd(mondayOf(date));
    const i = (date.getDay() + 6) % 7;
    const t = workoutFor(i, wk);
    const p = progress(i, wk);
    const st = S.weeks[wk] && S.weeks[wk][WEEKDAYS[i].key];
    return { wk, i, t, rest: !!t.descanso, finished: p.finished && !t.descanso, started: hasProgress(st) };
  }
  function firstActivity() {
    let first = null;
    Object.keys(S.weeks).forEach(wk => WEEKDAYS.forEach((wd, i) => {
      if (!hasProgress(S.weeks[wk][wd.key])) return;
      const dk = dateKeyOf(wk, i);
      if (!first || dk < first) first = dk;
    }));
    return first ? fromYmd(first) : null;
  }
  /** Dias concluídos, sequência e frequência desde o primeiro treino registrado. Descanso não conta nem quebra a sequência. */
  function consistency() {
    const first = firstActivity();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const out = { done: 0, planned: 0, rate: null, streak: 0, best: 0 };
    if (!first) return out;
    let run = 0;
    for (const d = new Date(first); d <= today; d.setDate(d.getDate() + 1)) {
      const info = dayInfo(d);
      if (info.rest) continue;
      if (info.finished) { out.done++; out.planned++; run++; out.best = Math.max(out.best, run); }
      else if (d.getTime() !== today.getTime()) { out.planned++; run = 0; } // hoje ainda em aberto não quebra
    }
    out.streak = run;
    out.rate = out.planned ? Math.round((out.done / out.planned) * 100) : null;
    return out;
  }
  /** Ganho de força = variação média da carga (1º registro → último) nos exercícios com 2+ registros. */
  function strength() {
    const rows = Object.values(S.weights).filter(r => r.log && r.log.length >= 2).map(r => {
      const a = r.log[0].w, b = r.log[r.log.length - 1].w;
      return { nome: r.nome, a, b, pct: ((b - a) / a) * 100 };
    });
    if (!rows.length) return null;
    return {
      n: rows.length,
      avg: rows.reduce((s, r) => s + r.pct, 0) / rows.length,
      best: rows.reduce((m, r) => (r.pct > m.pct ? r : m)),
      up: rows.filter(r => r.b > r.a).length
    };
  }
  function calendarHtml(weeks = 8) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const first = firstActivity();
    const start = mondayOf(today); start.setDate(start.getDate() - (weeks - 1) * 7);
    const rows = [];
    for (let w = 0; w < weeks; w++) {
      const cells = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(start); d.setDate(start.getDate() + w * 7 + i);
        const info = dayInfo(d);
        let cls, state;
        if (d > today) { cls = 'future'; state = 'ainda não chegou'; }
        else if (!first || d < first) { cls = 'off'; state = 'antes do primeiro treino'; }
        else if (info.rest) { cls = 'rest'; state = 'descanso'; }
        else if (info.finished) { cls = 'done'; state = 'concluído'; }
        else if (info.started) { cls = 'partial'; state = 'começou, não concluiu'; }
        else if (d.getTime() === today.getTime()) { cls = 'off'; state = 'hoje, ainda em aberto'; }
        else { cls = 'miss'; state = 'não treinou'; }
        if (d.getTime() === today.getTime()) cls += ' today';
        const label = `${WEEKDAYS[i].nome} ${ddmm(d)} — ${info.t.titulo}: ${state}`;
        cells.push(`<span class="cell ${cls}" title="${esc(label)}" aria-label="${esc(label)}">${cls.startsWith('done') ? '✓' : d.getDate()}</span>`);
      }
      const monday = new Date(start); monday.setDate(start.getDate() + w * 7);
      rows.push(`<div class="cal-row"><small>${ddmm(monday)}</small>${cells.join('')}</div>`);
    }
    return `<div class="cal" role="group" aria-label="Calendário de treinos das últimas ${weeks} semanas">
      <div class="cal-row cal-head"><small></small>${WEEKDAYS.map(wd => `<span>${wd.curto}</span>`).join('')}</div>
      ${rows.join('')}
    </div>
    <div class="cal-legend">
      <span><i class="cell done"></i>concluído</span><span><i class="cell partial"></i>começou</span>
      <span><i class="cell miss"></i>não treinou</span><span><i class="cell rest"></i>descanso</span>
    </div>`;
  }

  /* ───────────────────────── semana de descarga ───────────────────────── */
  /** Semanas completas seguidas (antes desta) com 3+ treinos concluídos, desde a última descarga. */
  function trainedWeeksInRow() {
    let n = 0;
    const monday = mondayOf(new Date());
    for (let w = 1; w <= 52; w++) {
      const d = new Date(monday); d.setDate(d.getDate() - 7 * w);
      const wk = ymd(d);
      if (isDeload(wk)) break;
      const done = WEEKDAYS.filter((_, i) => !workoutFor(i, wk).descanso && progress(i, wk).finished).length;
      if (done < 3) break; // semana fraca/parada já funciona como descanso
      n++;
    }
    return n;
  }
  const DELOAD_AFTER = 6;
  function deloadBanner() {
    const wk = weekKey();
    if (isDeload(wk)) {
      return `<div class="banner">📉 <div><b>Semana de descarga.</b> Metade das séries e ~60% das cargas: o corpo se recupera e você volta mais forte na semana que vem.</div>
        <button class="x" data-deload-off aria-label="Encerrar a descarga">×</button></div>`;
    }
    const n = trainedWeeksInRow();
    if (n < DELOAD_AFTER || S.deloadDismissed === wk) return '';
    return `<div class="banner">📉 <div><b>${n} semanas seguidas de treino.</b> Hora de uma semana de descarga: metade das séries e ~60% das cargas, para recuperar as articulações e continuar crescendo.
      <div class="btn-row"><button class="btn btn-accent" data-deload-on>Fazer descarga esta semana</button><button class="btn" data-deload-later>Agora não</button></div></div></div>`;
  }

  /* ───────────────────────── volume semanal por músculo ───────────────────────── */
  function weeklyVolume(wk = weekKey()) {
    const vol = Object.fromEntries(MUSC.grupos.map(g => [g.key, { done: 0, plan: 0 }]));
    WEEKDAYS.forEach((wd, i) => {
      const t = workoutFor(i, wk);
      if (t.descanso) return;
      const st = peekDayState(wd.key, wk);
      const add = (ex, pos, core) => {
        const g = vol[MUSC.exercicio[ex.id]];
        if (!g) return;
        const n = setsFor(ex, pos, core, wk);
        const a = st.done[ex.id] || [];
        g.plan += n;
        g.done += Array.from({ length: n }, (_, k) => !!a[k]).filter(Boolean).length;
      };
      t.exercicios.forEach((ex, pos) => add(ex, pos, false));
      (t.abdomen || []).forEach((ex, pos) => add(ex, pos, true));
    });
    return vol;
  }
  function volumeHtml() {
    const vol = weeklyVolume();
    const f = S.level === 'iniciante' ? 0.7 : 1;
    const rows = MUSC.grupos.map(g => {
      const min = Math.round(g.min * f), max = Math.round(g.max * f), v = vol[g.key];
      const scale = Math.max(max * 1.15, v.plan, v.done) || 1;
      const pct = x => `${((x / scale) * 100).toFixed(1)}%`;
      const status = isDeload() ? 'descarga' : v.done > max ? 'acima da faixa' : v.done >= min ? 'na faixa ✓' : `faltam ${min - v.done} p/ a faixa`;
      return `<div class="vol-row">
        <div class="vol-top"><b>${g.nome}</b><span><b>${v.done}</b> de ${v.plan} · ${status}</span></div>
        <div class="vol-track" role="img" aria-label="${g.nome}: ${v.done} séries feitas de ${v.plan} planejadas; faixa ${min} a ${max}">
          <i class="vol-band" style="left:${pct(min)};width:${pct(max - min)}"></i>
          <i class="vol-fill" style="width:${pct(v.done)}"></i>
          <i class="vol-plan" style="left:${pct(v.plan)}"></i>
        </div>
      </div>`;
    }).join('');
    return `<div class="vol">${rows}</div>
      <p class="vol-legend"><span><i class="lg-fill"></i>séries feitas nesta semana</span><span><i class="lg-band"></i>faixa recomendada${f < 1 ? ' (iniciante)' : ''}</span><span><i class="lg-plan"></i>total do plano</span></p>`;
  }

  /* ───────────────────────── peso corporal e medidas ───────────────────────── */
  const BODY_FIELDS = [['peso', 'Peso', 'kg'], ['cintura', 'Cintura', 'cm'], ['braco', 'Braço', 'cm'], ['peito', 'Peito', 'cm'], ['coxa', 'Coxa', 'cm']];
  const DAY_MS = 864e5;
  /** Ritmo de ganho (regressão linear das pesagens dos últimos 28 dias). */
  function bodyRate() {
    const pts = S.body.filter(e => e.peso > 0);
    if (pts.length < 2) return null;
    const last = pts[pts.length - 1];
    const lastD = fromYmd(last.d);
    const recent = pts.filter(e => (lastD - fromYmd(e.d)) / DAY_MS <= 28);
    if (recent.length < 2) return null;
    const x0 = fromYmd(recent[0].d);
    const xs = recent.map(e => (fromYmd(e.d) - x0) / DAY_MS), ys = recent.map(e => e.peso);
    if (xs[xs.length - 1] < 6) return null; // precisa de pelo menos ~1 semana
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    const perWeek = slope * 7;
    return { perWeek, pct: (perWeek / last.peso) * 100 };
  }
  function rateAdvice(pct) {
    if (pct < 0) return ['bad', 'Você está perdendo peso. Para ganhar massa, coma ~300 kcal a mais por dia.'];
    if (pct < 0.1) return ['warn', 'Peso parado. Acrescente ~250 kcal por dia (ex.: um shake com banana e aveia).'];
    if (pct < 0.25) return ['warn', 'Ganho lento. Acrescente ~150 kcal por dia.'];
    if (pct <= 0.5) return ['ok', 'No ritmo ideal para ganhar massa com pouca gordura. Mantenha!'];
    if (pct <= 0.75) return ['warn', 'Um pouco rápido. Tire ~150 kcal por dia para ganhar menos gordura.'];
    return ['bad', 'Rápido demais: boa parte tende a ser gordura. Tire ~250 kcal por dia.'];
  }
  const signed = (v, unit) => `${v >= 0 ? '+' : '−'}${kg(Math.abs(v))}${unit}`;
  function bodyHtml() {
    const today = ymd(new Date());
    const todayEntry = S.body.find(e => e.d === today) || {};
    const pesos = S.body.filter(e => e.peso > 0);
    let head;
    if (pesos.length) {
      const first = pesos[0], last = pesos[pesos.length - 1];
      const days = Math.round((fromYmd(today) - fromYmd(last.d)) / DAY_MS);
      const rate = bodyRate();
      const [cls, txt] = rate ? rateAdvice(rate.pct) : [];
      head = `<div class="body-top">
          <div><small>Peso corporal</small><b class="big2">${kg(last.peso)} kg</b>
            <span>${pesos.length > 1 ? `${signed(last.peso - first.peso, ' kg')} desde ${ddmm(fromYmd(first.d))}` : `registrado em ${ddmm(fromYmd(last.d))}`}</span></div>
          ${spark(pesos.slice(-12).map(e => e.peso))}
        </div>
        ${rate
          ? `<p class="rate ${cls}"><b>Ritmo: ${signed(rate.perWeek, ' kg')}/semana (${fmtPct(rate.pct)})</b> — ${txt}</p>`
          : '<p class="rate">Pese-se 1× por semana para ver o ritmo de ganho. Ideal para ganhar massa: +0,25% a +0,5% do peso por semana.</p>'}
        ${days >= 7 ? `<p class="rate warn">Última pesagem há ${days} dias. Pese-se hoje, de manhã e em jejum.</p>` : ''}`;
    } else {
      head = '<p class="rate">Registre o peso 1× por semana (de manhã, em jejum) e as medidas 1× por mês. Assim dá para saber se o que você está ganhando é músculo ou gordura.</p>';
    }
    const meas = BODY_FIELDS.slice(1).map(([k, label]) => {
      const pts = S.body.filter(e => e[k] > 0);
      if (!pts.length) return '';
      const a = pts[0][k], b = pts[pts.length - 1][k];
      return `<span>${label} <b>${kg(b)} cm</b>${pts.length > 1 ? ` (${signed(b - a, '')})` : ''}</span>`;
    }).filter(Boolean).join('');
    const cint = S.body.filter(e => e.cintura > 0);
    const waistUp = cint.length > 1 && cint[cint.length - 1].cintura - cint[0].cintura >= 3;
    return `<section class="body-card">
      ${head}
      ${meas ? `<div class="measures">${meas}</div>` : ''}
      ${waistUp ? '<p class="rate warn">A cintura subiu 3 cm ou mais desde o início. Se braço e peito não estão acompanhando, reduza um pouco as calorias.</p>' : ''}
      <details class="body-form" ${ui.open.has('body') ? 'open' : ''} data-how="body">
        <summary>Registrar peso e medidas de hoje</summary>
        <div class="body-grid">${BODY_FIELDS.map(([k, label, unit]) => `<label><span>${label}</span><span class="load"><input type="text" inputmode="decimal" autocomplete="off" data-body="${k}" value="${todayEntry[k] ? kg(todayEntry[k]) : ''}" placeholder="—"> ${unit}</span></label>`).join('')}</div>
        <button class="btn btn-accent" data-body-save>Salvar</button>
        <p class="seg-help">Cintura: na altura do umbigo. Braço: contraído, na parte mais alta. Coxa: no meio, entre o joelho e o quadril.</p>
      </details>
    </section>`;
  }
  function saveBody() {
    const today = ymd(new Date());
    const vals = {};
    $$('[data-body]').forEach(inp => { const v = parseNum(inp.value); if (v > 0) vals[inp.dataset.body] = v; });
    if (!Object.keys(vals).length) { toast('Preencha pelo menos um campo'); return; }
    const i = S.body.findIndex(e => e.d === today);
    if (i >= 0) Object.assign(S.body[i], vals); else S.body.push({ d: today, ...vals });
    S.body.sort((a, b) => a.d.localeCompare(b.d));
    if (vals.peso) S.bodyWeight = String(vals.peso).replace('.', ','); // atualiza a calculadora de Dicas
    save();
    ui.open.delete('body');
    renderProgresso();
    toast('Medidas salvas');
  }

  /* ───────────────────────── resumo para o personal + backup ───────────────────────── */
  function buildReport() {
    const wk = weekKey();
    const c = consistency(), f = strength(), vol = weeklyVolume(wk), rate = bodyRate();
    const days = WEEKDAYS.map((wd, i) => ({ wd, t: workoutFor(i, wk), p: progress(i, wk) })).filter(x => !x.t.descanso);
    const L = [`🏋️ Resumo do treino — semana de ${ddmm(dateOfDay(0))} a ${ddmm(dateOfDay(6))}${isDeload(wk) ? ' (descarga)' : ''}`, ''];
    L.push(`✅ Treinos: ${days.filter(x => x.p.finished).length}/${days.length} nesta semana · ${c.done} no total · frequência ${c.rate === null ? '—' : c.rate + '%'} · ${c.streak} ${c.streak === 1 ? 'dia seguido' : 'dias seguidos'}`);
    days.forEach(x => L.push(`   ${x.p.finished ? '✔' : x.p.done ? '◐' : '○'} ${x.wd.nome}: ${x.t.titulo}`));
    if (f) L.push(`💪 Força: ${fmtPct(f.avg)} em média (${f.n} exercícios) · destaque ${f.best.nome}: ${kg(f.best.a)} → ${kg(f.best.b)} kg`);
    const pesos = S.body.filter(e => e.peso > 0);
    if (pesos.length) L.push(`⚖️ Peso: ${kg(pesos[pesos.length - 1].peso)} kg${rate ? ` · ritmo ${signed(rate.perWeek, ' kg')}/semana (${fmtPct(rate.pct)})` : ''}`);
    const from = ymd(dateOfDay(0)), to = ymd(dateOfDay(6));
    const loads = Object.entries(S.weights).flatMap(([k, r]) => r.log.filter(e => e.d >= from && e.d <= to).slice(-1)
      .map(e => `   • ${r.nome}: ${fmtLoads(e)} kg${e.sets && e.sets.some(Boolean) ? ' (pirâmide)' : ''}${(S.fb[k] || {})[e.d] ? ` (${FEEDBACK.find(x => x[0] === S.fb[k][e.d])[1].toLowerCase()})` : ''}`));
    if (loads.length) { L.push('📈 Cargas da semana:'); L.push(...loads); }
    L.push(`📊 Séries por músculo (feitas/plano): ${MUSC.grupos.map(g => `${g.nome} ${vol[g.key].done}/${vol[g.key].plan}`).join(' · ')}`);
    return L.join('\n');
  }
  async function shareReport() {
    const text = buildReport();
    window.__ultimoResumo = text; // usado nos testes
    try {
      if (navigator.share) { await navigator.share({ title: 'Resumo do treino', text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Resumo copiado — cole no WhatsApp'); }
    catch { toast('Não foi possível compartilhar neste aparelho'); }
  }
  async function exportBackup() {
    const json = JSON.stringify({ app: 'treino-hipertrofia', versao: APP_VERSION, exportadoEm: new Date().toISOString(), dados: S });
    window.__ultimoBackup = json; // usado nos testes
    const name = `treino-backup-${ymd(new Date())}.json`;
    const file = new File([json], name, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Backup do treino' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('Backup salvo');
  }
  async function importBackup(file) {
    try {
      const obj = JSON.parse(await file.text());
      const data = obj && obj.dados ? obj.dados : obj;
      if (!data || typeof data !== 'object' || typeof data.weeks !== 'object') throw new Error('formato');
      const when = obj.exportadoEm ? ddmm(new Date(obj.exportadoEm)) : 'arquivo';
      if (!confirm(`Restaurar o backup de ${when}? Os dados atuais deste aparelho serão substituídos.`)) return;
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
      location.reload();
    } catch {
      toast('Arquivo inválido: escolha um backup exportado pelo app');
    }
  }

  function renderProgresso() {
    const wk = weekKey();
    const trainingDays = WEEKDAYS.map((_, i) => i).filter(i => !workoutFor(i, wk).descanso);
    const weekDone = trainingDays.filter(i => progress(i, wk).finished).length;
    const c = consistency();
    const f = strength();

    const forca = f ? `
      <small>Ganho de força</small>
      <b class="big">${fmtPct(f.avg)}</b>
      <span>média de ${f.n} exercício${f.n > 1 ? 's' : ''} · do 1º registro de carga ao último · ${f.up} ${f.up === 1 ? 'subiu' : 'subiram'}</span>
      <div class="kpi-best">Maior evolução: <b>${esc(f.best.nome)}</b> — ${kg(f.best.a)} → ${kg(f.best.b)} kg (${fmtPct(f.best.pct)})</div>`
      : `
      <small>Ganho de força</small>
      <b class="big">—</b>
      <span>Anote a carga do mesmo exercício em pelo menos 2 treinos (campo “Carga”) para medir.</span>`;

    const lifts = Object.values(S.weights).filter(r => r.log && r.log.length)
      .sort((a, b) => b.log[b.log.length - 1].d.localeCompare(a.log[a.log.length - 1].d));
    const liftHtml = lifts.length ? lifts.map(r => {
      const first = r.log[0].w, last = r.log[r.log.length - 1].w, diff = last - first;
      const lastD = fromYmd(r.log[r.log.length - 1].d);
      const best = Math.max(...r.log.map(e => e.w));
      return `<div class="lift">
        <div class="lift-info"><b>${esc(r.nome)}</b><small>${r.log.length} registro${r.log.length > 1 ? 's' : ''} · último em ${ddmm(lastD)}${r.log.length > 1 ? ` · 🏆 recorde ${kg(best)} kg` : ''}</small></div>
        ${spark(r.log.slice(-10).map(e => e.w))}
        <div class="lift-val"><b>${kg(last)} kg</b>${r.log.length > 1 ? `<span class="${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : ''}${kg(diff)} kg (${fmtPct((diff / first) * 100)})</span>` : ''}</div>
      </div>`;
    }).join('') : `<div class="empty">Anote a carga nos exercícios (campo “Carga”) e a sua evolução aparece aqui.</div>`;

    $('#view').innerHTML = `
      <header class="page-h"><h1>Progresso</h1><p>Sua consistência e a evolução da sua força</p></header>
      <section class="kpi-hero">${forca}</section>
      <div class="stats stats-4">
        <div class="stat"><b>${weekDone}/${trainingDays.length}</b><small>treinos nesta semana</small></div>
        <div class="stat"><b>${c.done}</b><small>dias de treino concluídos</small></div>
        <div class="stat"><b>${c.streak}</b><small>dias seguidos${c.best > c.streak ? ` · recorde ${c.best}` : ''}</small></div>
        <div class="stat"><b>${c.rate === null ? '—' : c.rate + '%'}</b><small>frequência (concluídos ÷ planejados)</small></div>
      </div>
      <div class="block-h"><h2>Séries por músculo</h2><small>esta semana${isDeload(wk) ? ' · descarga' : ''}</small></div>
      ${volumeHtml()}
      <div class="block-h"><h2>Corpo</h2><small>peso e medidas</small></div>
      ${bodyHtml()}
      <div class="block-h"><h2>Calendário de treinos</h2><small>últimas 8 semanas</small></div>
      ${calendarHtml(8)}
      <div class="block-h"><h2>Evolução das cargas</h2></div>
      ${liftHtml}
      <button class="finish share-btn" data-share-report>📤 Enviar resumo da semana para o personal</button>
      <p class="disclaimer">Abre o compartilhamento do iPhone (WhatsApp, e-mail…) com treinos, cargas, peso e séries da semana.</p>
    `;
  }

  function spark(vals) {
    if (vals.length < 2) return '<svg class="spark" viewBox="0 0 64 28"></svg>';
    const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
    const pts = vals.map((v, i) => [2 + (i * 60) / (vals.length - 1), 25 - ((v - min) / span) * 22]);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const lp = pts[pts.length - 1];
    return `<svg class="spark" viewBox="0 0 64 28" aria-hidden="true"><path d="${d}"/><circle cx="${lp[0].toFixed(1)}" cy="${lp[1].toFixed(1)}" r="2.5"/></svg>`;
  }

  /* ───────────────────────── render: dicas ───────────────────────── */
  function calcOut() {
    const w = parseNum(S.bodyWeight);
    if (!(w > 30 && w < 300)) return `<div><b>—</b><small>proteína/dia</small></div><div><b>—</b><small>água/dia</small></div><div><b>—</b><small>ganho/semana</small></div>`;
    return `<div><b>${Math.round(w * 1.6)}–${Math.round(w * 2.2)} g</b><small>proteína/dia</small></div>
      <div><b>${kg(w * 0.035)} L</b><small>água/dia</small></div>
      <div><b>${kg(w * 0.0025)}–${kg(w * 0.005)} kg</b><small>ganho/semana</small></div>`;
  }

  function renderDicas() {
    $('#view').innerHTML = `
      <header class="page-h"><h1>Dicas</h1><p>O que faz o músculo crescer de verdade</p></header>

      <section class="tip">
        <h3>🧮 Sua meta diária</h3>
        <div class="calc-row"><label for="bw">Seu peso corporal</label>
          <span class="load"><input id="bw" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" data-bodyweight value="${esc(S.bodyWeight)}" placeholder="75"> kg</span></div>
        <div class="calc-out" id="calc-out">${calcOut()}</div>
      </section>

      <section class="tip">
        <h3>🗓️ Como o plano funciona</h3>
        <ul>
          <li>Divisão <b>Empurrar / Puxar / Pernas</b>, repetida 2× na semana: cada músculo é treinado <b>2 vezes por semana</b> — a frequência mais eficiente para hipertrofia.</li>
          <li>A ordem de cada dia é sempre: <b>aquecimento → exercícios pesados (compostos) → isolados → abdômen → cardio leve → alongamento</b>.</li>
          <li>Aparelho ocupado? Toque em <b>Trocar</b> e escolha uma derivação — mesmo músculo, mesmas séries.</li>
          <li>Quer começar por outro treino (ex.: fez peito no sábado e hoje quer costas e bíceps)? Toque em <b>⇄ Trocar treino</b> no topo do dia — os dias seguintes continuam a sequência.</li>
          <li><b>Domingo é descanso.</b> Perdeu um dia? Use <b>Trocar treino</b> para continuar de onde parou; não tente compensar fazendo dois treinos no mesmo dia.</li>
        </ul>
      </section>

      <section class="tip">
        <h3>📈 Progressão de carga (o segredo)</h3>
        <ul>
          <li>Use a <b>dupla progressão</b>: em um exercício de 3 × 8–10, escolha uma carga que permita 8 repetições.</li>
          <li>Quando conseguir <b>10 repetições em todas as séries</b>, aumente a carga (2–5%, ou 1–2 kg nos halteres) e volte para 8.</li>
          <li>Anote a carga no app em todo treino. Ao terminar as séries, responda <b>“Como foi?”</b> (Pesado / Na medida / Fácil): no treino seguinte o app mostra <b>🎯 a carga sugerida</b> para hoje.</li>
          <li>Em cada exercício você escolhe <b>Carga única</b> (a mesma em todas as séries, recomendado) ou <b>Pirâmide</b> (a carga sobe a cada série). Toque no <b>?</b> do cartão para ver como funciona cada um.</li>
          <li>Acompanhe em <b>Progresso → Séries por músculo</b> se cada grupo está recebendo volume suficiente na semana (faixas de referência para hipertrofia).</li>
        </ul>
      </section>

      <section class="tip">
        <h3>🔥 Quanto esforço?</h3>
        <ul>
          <li>Termine cada série com <b>1–2 repetições “sobrando”</b> — perto da falha, mas com técnica perfeita.</li>
          <li>Iniciantes: deixe <b>2–3 repetições sobrando</b> nas primeiras semanas.</li>
          <li>Respeite o descanso: <b>2–3 min</b> nos exercícios pesados e <b>60–90 s</b> nos isolados. O cronômetro começa sozinho quando você marca a série.</li>
        </ul>
      </section>

      <section class="tip">
        <h3>🍽️ Alimentação para ganhar massa</h3>
        <ul>
          <li>Coma <b>300–500 kcal acima</b> do que você gasta (superávit leve — evita ganhar gordura demais).</li>
          <li>Proteína: <b>1,6–2,2 g por kg</b> de peso por dia, dividida em 3–5 refeições (carnes, ovos, frango, peixe, laticínios, whey).</li>
          <li>Carboidratos dão energia para treinar pesado: arroz, feijão, batata, aveia, pão, frutas.</li>
          <li>Faça uma refeição 1–2 h antes do treino e outra com proteína + carboidrato depois.</li>
          <li>Pese-se 1× por semana, no mesmo horário. Meta: ganhar <b>0,25–0,5% do peso por semana</b>. Se o peso não subir em 2 semanas, acrescente ~200 kcal por dia.</li>
        </ul>
      </section>

      <section class="tip">
        <h3>😴 Sono e recuperação</h3>
        <ul>
          <li>Durma <b>7–9 horas</b>. Pouco sono reduz força e ganho de massa.</li>
          <li>A cada <b>6–8 semanas</b>, faça 1 semana de <b>descarga</b>: mesmos exercícios com ~60% das cargas, ou metade das séries.</li>
        </ul>
      </section>

      <section class="tip">
        <h3>⚠️ Segurança</h3>
        <ul>
          <li>Dor aguda ou nas articulações: <b>pare o exercício</b>. Dor muscular nos dias seguintes é normal.</li>
          <li>Peça ao professor da academia para conferir sua técnica antes de aumentar a carga.</li>
          <li>Se possível, faça avaliação com médico, profissional de educação física e nutricionista.</li>
        </ul>
      </section>

      <section class="tip">
        <h3>📅 Sua semana</h3>
        <div class="order">${WEEKDAYS.map((wd, i) => { const t = planned(i); return `<div class="${i === todayIdx() ? 'is-today' : ''}"><span>${wd.curto}</span><b>${esc(t.titulo)}</b><small>${esc(t.tag)}</small></div>`; }).join('')}</div>
        <p class="seg-help">Para mudar só um dia, toque em <b>⇄ Trocar treino</b> no próprio dia.</p>
        <div class="btn-stack">
          <button class="btn btn-accent" data-week-open>📅 Montar minha semana</button>
          <button class="btn" data-cx-new data-from="dicas">＋ Criar treino escolhendo os músculos</button>
          ${S.offset || S.semana ? '<button class="btn" data-reset-order>↺ Voltar à ordem padrão do plano</button>' : ''}
        </div>
        ${(() => { const mine = activeCustom(); return mine.length ? `<h4 class="set-h">Seus treinos</h4>
          <div class="my-list">${mine.map(t => `<div class="my-item">
            <div class="my-text"><b>${esc(t.titulo)}</b><span>${esc(t.foco)}</span><small>${t.exercicios.length + t.abdomen.length} exercícios · ⏱ ${esc(t.duracao)}</small></div>
            <button class="btn my-edit" data-cx-edit="${t.key}" data-from="dicas" aria-label="Editar o treino ${esc(t.titulo)}">✎ Editar</button>
          </div>`).join('')}</div>` : ''; })()}
      </section>

      <section class="tip">
        <h3>⚙️ Ajustes</h3>
        <h4 class="set-h first">Seu nível de treino</h4>
        <div class="seg" role="radiogroup" aria-label="Nível">
          ${Object.entries(LEVELS).map(([k, v]) => `<button role="radio" aria-checked="${S.level === k}" class="${S.level === k ? 'on' : ''}" data-level="${k}">${v.label}</button>`).join('')}
        </div>
        <p class="seg-help">${LEVELS[S.level].help}</p>
        <h4 class="set-h">App Saúde</h4>
        <label class="switch-row"><input type="checkbox" switch data-health-auto ${S.health.auto ? 'checked' : ''}><span>Enviar automaticamente ao concluir o treino</span></label>
        <p class="seg-help">Usa um atalho do app Atalhos, configurado uma vez. Sem isso ligado, dá para enviar à mão no fim de cada treino.</p>
        <div class="btn-stack"><button class="btn" data-health-help>Como configurar o atalho</button></div>
        <h4 class="set-h">Semana de descarga</h4>
        <label class="switch-row"><input type="checkbox" switch data-deload-toggle ${isDeload() ? 'checked' : ''}><span>Esta semana é de descarga (metade das séries, ~60% da carga)</span></label>
        <p class="seg-help">Semanas seguidas de treino: <b>${trainedWeeksInRow()}</b>. O app sugere a descarga a partir de ${DELOAD_AFTER} semanas.</p>
        <h4 class="set-h">Backup dos seus dados</h4>
        <p class="seg-help" style="margin-top:0">Treinos, cargas e medidas ficam só neste iPhone. Exporte de vez em quando: se trocar de celular ou reinstalar o app, é só restaurar.</p>
        <div class="btn-pair"><button class="btn" data-export>Exportar backup</button><button class="btn" data-import>Restaurar backup</button></div>
        <input type="file" id="import-file" accept="application/json,.json" hidden>
        <h4 class="set-h">Atualização</h4>
        <p class="seg-help" style="margin-top:0">Versão instalada: <b>${APP_VERSION}</b>. Com internet, o app se atualiza sozinho ao abrir. Se algo parecer desatualizado, force:</p>
        <div class="btn-stack"><button class="btn" data-force-update>Forçar atualização</button></div>
        <h4 class="set-h">Recomeçar</h4>
        <div class="btn-stack">
          <button class="btn" data-reset-week>Zerar checks da semana</button>
          <button class="btn danger" data-reset-all>Apagar todos os dados</button>
        </div>
      </section>

      <p class="disclaimer">Plano orientativo de hipertrofia. Não substitui a orientação de um profissional de educação física ou de saúde. · Versão ${APP_VERSION}</p>
    `;
  }

  /* ───────────────────────── navegação ───────────────────────── */
  function render() {
    $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === ui.tab));
    if (ui.tab === 'treino') renderTreino();
    else if (ui.tab === 'progresso') renderProgresso();
    else renderDicas();
  }

  /* ───────────────────────── derivações ───────────────────────── */
  function openAlts(exId) {
    const { ex, pos, isCore } = exCtx(exId);
    const cur = S.swaps[exId] || 0;
    const opt = (i, nome, nota, orig) => {
      const img = imgOf(nome);
      return `<button class="opt ${cur === i ? 'on' : ''}" data-pick="${exId}" data-i="${i}">
      <span class="radio"></span>${img ? `<img class="opt-img" src="${img}" alt="" loading="lazy" decoding="async" width="54" height="72">` : ''}<span class="ct"><b>${esc(nome)}${orig ? '<span class="tag-orig">PLANO</span>' : ''}</b><small><b class="eq">${esc(equipOf(nome))}</b> — ${esc(nota)}</small></span>
    </button>`;
    };
    $('#sheet-body').innerHTML = `
      <h3 id="sheet-title">Derivações</h3>
      <p class="sub">Aparelho ocupado ou quer variar? Escolha outra versão — mesmo músculo, mesmas séries (${setsFor(ex, pos, isCore)} × ${esc(ex.reps)}).</p>
      ${opt(0, ex.nome, 'Exercício original do plano', true)}
      ${ex.alts.map((a, i) => opt(i + 1, a.nome, a.nota, false)).join('')}
    `;
    $('#sheet').hidden = false;
  }
  const closeSheet = () => { $('#sheet').hidden = true; ui.draft = null; };

  /* ───────────────────────── ilustração ampliada ───────────────────────── */
  function openImage(exId) {
    const { ex } = EX_INDEX[exId];
    const v = variant(ex);
    const src = imgOf(v.nome);
    if (!src) return;
    const tips = v.idx === 0 ? ex.dicas : null;
    $('#sheet-body').innerHTML = `
      <img class="sheet-img" src="${src}" alt="Ilustração: ${esc(v.nome)}">
      <h3 id="sheet-title">${esc(v.nome)}</h3>
      <p class="sub">${esc(ex.musc)} · Equipamento: <b>${esc(equipOf(v.nome))}</b></p>
      ${v.nota ? `<p class="alt-note">${esc(v.nota)}</p>` : ''}
      ${tips ? `<ul class="sheet-tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <button class="btn sheet-close" data-close-sheet>Fechar</button>
    `;
    $('#sheet').hidden = false;
    $('.sheet-panel').scrollTop = 0;
  }

  /* ───────────────────────── conclusão do treino + app Saúde ───────────────────────── */
  const isIOSDevice = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  /** Duração do treino em minutos (primeira marcação → conclusão); estimativa do plano se faltar dado. */
  function workoutMinutes(di, wk = weekKey()) {
    const st = peekDayState(WEEKDAYS[di].key, wk);
    const est = parseInt(workoutFor(di, wk).duracao, 10) || 60;
    if (!st.start) return { min: est, est: true };
    const min = Math.round(((st.end || Date.now()) - st.start) / 60000);
    return min >= 5 && min <= 240 ? { min, est: false } : { min: est, est: true };
  }

  function finishArea(di) {
    if (workoutFor(di).descanso) return '';
    const p = progress(di);
    const st = peekDayState(WEEKDAYS[di].key);
    let html = `<button class="finish ${p.finished ? 'is-done' : ''}" data-finish>${p.finished ? '✓ Treino concluído — bom trabalho!' : 'Concluir treino'}</button>`;
    if (p.finished) {
      const { min, est } = workoutMinutes(di);
      html += `<div class="health-row">
        <span>⏱ ${min} min${est ? ' (estimado)' : ''}</span>
        <button class="health-btn ${st.health ? 'sent' : ''}" data-health>${st.health ? '✓ Enviado ao Saúde · reenviar' : '❤ Enviar ao Saúde'}</button>
      </div>`;
    }
    return html;
  }

  /** Abre o atalho do app Atalhos que grava o treino no Saúde (precisa ser chamado num toque). */
  function sendToHealth(di) {
    const { min } = workoutMinutes(di);
    const url = `shortcuts://run-shortcut?name=${encodeURIComponent(S.health.name)}&input=text&text=${min}`;
    window.__ultimoAtalho = url; // usado nos testes
    const st = touchDay(di);
    st.health = Date.now();
    save();
    const fa = $('#finish-area');
    if (fa) fa.innerHTML = finishArea(di);
    if (!isIOSDevice()) { toast('O envio ao Saúde funciona só no iPhone'); return; }
    toast(`Enviando ${min} min ao Saúde…`);
    location.href = url;
  }

  /** Depois de qualquer mudança no dia: detecta conclusão (registra fim, envia ao Saúde) ou reabertura. */
  function afterDayChange(wasFinished) {
    const p = progress(ui.day);
    const d = workoutFor(ui.day);
    if (!wasFinished && p.finished) {
      if (d.descanso) { toast('Recuperação em dia! 😴'); return; }
      const st = touchDay(ui.day);
      st.end = Date.now();
      st.finished = true; // trava como concluído (mudar nível/descarga depois não reabre o dia)
      save();
      stopTimer();
      if (S.health.auto && !st.health) { sendToHealth(ui.day); return; }
      toast('Treino concluído! 💪');
    } else if (wasFinished && !p.finished) {
      const st = peekDayState(WEEKDAYS[ui.day].key);
      if (st.end) { delete st.end; save(); }
    }
  }

  function openModeHelp() {
    $('#sheet-body').innerHTML = `
      <h3 id="sheet-title">Carga única ou pirâmide?</h3>
      <p class="sub">Você escolhe em cada exercício, no próprio cartão, e pode trocar quando quiser.</p>
      <div class="mode-help">
        <h4>Carga única (séries retas) <span class="tag-orig">RECOMENDADO</span></h4>
        <ul>
          <li>A mesma carga em todas as séries de trabalho. Ex.: <b>4 × 60 kg</b>.</li>
          <li>Todas as séries ficam perto da falha (1–2 repetições sobrando): é o que mais estimula o músculo a crescer.</li>
          <li>Evoluir é simples: quando fizer o topo da faixa (ex.: 8 de 6–8) em todas as séries, a carga sobe.</li>
          <li>O “esquenta” com carga leve já vem antes, nas séries de aproximação do aquecimento.</li>
        </ul>
        <h4>Pirâmide crescente</h4>
        <ul>
          <li>A carga sobe a cada série. Ex.: <b>50 → 55 → 57,5 → 60 kg</b> (cerca de 5–10% por série).</li>
          <li>Mais repetições nas séries leves e menos na pesada, sempre dentro da faixa do exercício. Nas primeiras, pare com 3–4 repetições sobrando; na última, com 1–2.</li>
          <li>Boa para exercícios pesados (supino, agachamento, leg press) se você gosta de “ir sentindo” a carga — ou quando a 1ª série sai fácil demais.</li>
          <li>Anote a carga de cada série. A <b>última, a mais pesada</b>, é a que conta na evolução, nos recordes e na sugestão do próximo treino.</li>
        </ul>
        <h4>Como o app sugere a carga</h4>
        <ul>
          <li>Ao terminar as séries, responda <b>“Como foi?”</b>: <b>Fácil</b> → sobe; <b>Na medida</b> → mantém e busca +1 repetição; <b>Pesado</b> → mantém (pesado 2× seguidas → reduz ~10%).</li>
          <li>Na pirâmide, a sugestão repete o seu padrão de subida e desloca todas as séries juntas.</li>
        </ul>
      </div>
      <button class="btn sheet-close" data-close-sheet>Entendi</button>
    `;
    $('#sheet').hidden = false;
    $('.sheet-panel').scrollTop = 0;
  }

  function openHealthHelp() {
    S.health.helpSeen = true; save();
    $('#sheet-body').innerHTML = `
      <h3 id="sheet-title">Enviar treinos ao app Saúde</h3>
      <p class="sub">O iPhone não deixa web apps gravarem direto no Saúde. O caminho é um atalho do app <b>Atalhos</b>, criado uma única vez:</p>
      <ol class="sheet-steps">
        <li>Abra o app <b>Atalhos</b> e toque em <b>+</b> para criar um atalho novo.</li>
        <li>Toque no nome no topo → <b>Renomear</b> e digite exatamente: <code>${esc(S.health.name)}</code></li>
        <li>Toque em <b>Adicionar Ação</b>, busque <b>Registrar Treino</b> (em inglês: <i>Log Workout</i>) e toque nela.</li>
        <li>Na ação, toque no tipo de treino e escolha <b>Treino de Força Tradicional</b>.</li>
        <li>Toque em <b>Duração</b>, escolha a variável <b>Entrada do Atalho</b> e a unidade <b>min</b>.</li>
        <li>Toque em <b>OK</b>. Na primeira vez, permita que o Atalhos grave <b>Treinos</b> no Saúde.</li>
      </ol>
      <p class="sub">Com <b>“Enviar automaticamente ao concluir”</b> ligado, ao terminar o treino o iPhone abre o Atalhos por um instante e grava a duração no Saúde. Para voltar, toque em <b>◀ Treino</b> no canto superior esquerdo. Também dá para enviar à mão pelo botão <b>❤ Enviar ao Saúde</b> no fim do treino.</p>
      <button class="btn sheet-close" data-close-sheet>Entendi</button>
    `;
    $('#sheet').hidden = false;
    $('.sheet-panel').scrollTop = 0;
  }

  /* ───────────────────────── trocar treino do dia ───────────────────────── */
  const quandoTxt = i => i === todayIdx() ? 'hoje' : `${i >= 5 ? 'no' : 'na'} ${WEEKDAYS[i].nome.toLowerCase()}`;
  const openSheet = () => { $('#sheet').hidden = false; $('.sheet-panel').scrollTop = 0; };

  function openWorkoutPicker(i) {
    const cur = workoutFor(i);
    const sug = suggestion();
    const opt = (t, extra) => `<button class="opt ${t.key === cur.key ? 'on' : ''}" data-workout="${t.key}" data-for="${i}">
      <span class="radio"></span><span class="ct"><b>${esc(t.titulo)}${extra || ''}</b><small>${esc(t.foco)}</small></span>
    </button>`;
    const mine = activeCustom();
    const sub = S.semana
      ? 'A troca vale só para este dia. Para mudar a semana toda, use <b>Montar minha semana</b>.'
      : i === 6
        ? 'Domingo é dia de descanso, mas se quiser treinar, escolha o treino. Com um treino do plano, a segunda-feira continua a sequência.'
        : 'Com um treino do plano, os dias seguintes continuam a sequência Empurrar → Puxar → Pernas. Os seus treinos valem só para este dia.';
    $('#sheet-body').innerHTML = `
      <h3 id="sheet-title">Qual treino você vai fazer ${quandoTxt(i)}?</h3>
      <p class="sub">${sub}${sug ? `<br>Último treino do plano: <b>${esc(sug.last.titulo)}</b> em ${ddmm(sug.date)}.` : ''}</p>
      ${mine.length ? `<p class="pick-h">Seus treinos</p>
        ${mine.map(t => `<div class="opt-row">${opt(t)}<button class="opt-edit" data-cx-edit="${t.key}" data-for="${i}" aria-label="Editar ${esc(t.titulo)}">✎</button></div>`).join('')}` : ''}
      <button class="btn cx-new" data-cx-new data-for="${i}">＋ Criar treino escolhendo os músculos</button>
      <p class="pick-h">Plano</p>
      ${CYCLE.map(t => opt(t, sug && sug.next === t ? '<span class="tag-orig">SUGERIDO</span>' : '')).join('')}
      ${opt(REST, '')}
      <button class="btn cx-week" data-week-open>📅 Montar minha semana</button>
    `;
    openSheet();
  }

  function applyWorkout(i, key) {
    const chosen = treinoByKey(key);
    if (!chosen) return;
    const wd = WEEKDAYS[i];
    if (workoutFor(i).key === key) { closeSheet(); return; }
    if (hasProgress(peekDayState(wd.key)) &&
        !confirm('Você já marcou itens neste dia. Trocar o treino vai desmarcá-los. Continuar?')) return;
    const st = dayState(wd.key);
    st.done = {}; st.finished = false; delete st.skip;
    delete st.w; delete st.pin;
    const dia = i === todayIdx() ? 'Hoje' : wd.nome;
    let msg;
    if (!S.semana && CYCLE.includes(chosen)) {
      // sequência padrão: um treino do plano reorganiza a semana
      if (i === 6) {
        // treino extra no domingo: fixa só o domingo e a segunda continua a sequência
        st.w = chosen.key; st.pin = true;
        S.offset = (CYCLE.indexOf(chosen) + 1) % CYCLE.length;
      } else {
        S.offset = ((CYCLE.indexOf(chosen) - i) % CYCLE.length + CYCLE.length) % CYCLE.length;
      }
      msg = `${dia}: ${chosen.titulo} — semana reorganizada`;
    } else {
      // treino próprio, descanso ou semana montada: muda só este dia
      if (planned(i).key !== key) { st.w = chosen.key; st.pin = true; }
      msg = chosen.descanso ? `${dia}: descanso 😴` : `${dia}: ${chosen.titulo}`;
    }
    save(); closeSheet();
    ui.open.clear();
    render(); window.scrollTo(0, 0);
    toast(msg);
  }

  /* ───────────────────────── criar / editar treino ───────────────────────── */
  /** from: de onde veio ('picker' volta para a escolha do dia, 'week' para a semana; outro valor só fecha). */
  function openCustomEditor(key, forDay, from) {
    const def = key && S.custom.find(c => c.key === key);
    ui.draft = def
      ? { key, nome: def.nome, alvos: [...def.alvos], ex: def.ex.filter(id => EX_INDEX[id]), touched: true, forDay, from, adding: false, all: false }
      : { key: null, nome: '', alvos: [], ex: [], touched: false, forDay, from, adding: false, all: false };
    renderCustomEditor();
    openSheet();
  }

  function renderCustomEditor() {
    const D = ui.draft, panel = $('.sheet-panel'), y = panel.scrollTop;
    const chip = a => { const on = D.alvos.includes(a.key); return `<button class="cx-chip ${on ? 'on' : ''}" data-cx-alvo="${a.key}" aria-pressed="${on}">${esc(a.nome)}</button>`; };
    const region = (r, label) => {
      const list = ALVOS.filter(a => a.regiao === r && a.ex.length);
      return list.length ? `<p class="cx-region">${label}</p><div class="cx-chips">${list.map(chip).join('')}</div>` : '';
    };
    const exs = D.ex.map(id => EX_INDEX[id].ex);
    const sets = exs.reduce((s, e) => s + e.series, 0);
    const min = estMinutes(exs);
    const row = (id, i) => {
      const ex = EX_INDEX[id].ex, v = variant(ex), img = imgOf(v.nome), a = ALVO_BY_KEY[ALVO_OF[id]];
      return `<div class="cx-row">
        ${img ? `<img class="cx-img" src="${img}" alt="" loading="lazy" decoding="async" width="36" height="48">` : '<span class="cx-img"></span>'}
        <span class="ct"><b>${esc(v.nome)}</b><small>${a ? `${esc(a.nome)} · ` : ''}${ex.series} × ${esc(ex.reps)}</small></span>
        <span class="cx-actions">
          <button data-cx-move="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir ${esc(v.nome)}">↑</button>
          <button data-cx-move="${i}" data-dir="1" ${i === D.ex.length - 1 ? 'disabled' : ''} aria-label="Descer ${esc(v.nome)}">↓</button>
          <button data-cx-del="${i}" aria-label="Remover ${esc(v.nome)}">✕</button>
        </span>
      </div>`;
    };
    let lib = '';
    if (D.adding) {
      const groups = ALVOS.filter(a => D.all || !D.alvos.length || D.alvos.includes(a.key));
      const items = groups.map(a => {
        const free = a.ex.filter(id => !D.ex.includes(id));
        if (!free.length) return '';
        return `<p class="cx-region">${esc(a.nome)}</p>${free.map(id => {
          const ex = EX_INDEX[id].ex, v = variant(ex);
          return `<button class="cx-add" data-cx-add="${id}" aria-label="Adicionar ${esc(v.nome)}"><span class="ct"><b>${esc(v.nome)}</b><small>${ex.series} × ${esc(ex.reps)} · ${esc(equipOf(v.nome))}</small></span><span class="cx-plus" aria-hidden="true">＋</span></button>`;
        }).join('')}`;
      }).join('');
      lib = `<div class="cx-lib">
        ${items || '<p class="seg-help">Todos os exercícios desses grupos já estão no treino.</p>'}
        ${D.alvos.length ? `<button class="link-btn" data-cx-all>${D.all ? 'Mostrar só os músculos escolhidos' : 'Mostrar todos os músculos'}</button>` : ''}
      </div>`;
    }
    // principal fica na barra fixa do rodapé; as opções secundárias (e excluir) ficam no fim do conteúdo
    const useNow = D.forDay != null && !D.key;
    const primary = useNow
      ? `<button class="btn btn-accent" data-cx-save="use">Salvar e usar ${quandoTxt(D.forDay)}</button>`
      : `<button class="btn btn-accent" data-cx-save="only">${D.key ? 'Salvar alterações' : 'Salvar treino'}</button>`;
    const extra = [
      useNow ? `<button class="btn" data-cx-save="only">Salvar sem usar ${quandoTxt(D.forDay)}</button>` : '',
      D.key ? '<button class="btn danger" data-cx-remove>Excluir este treino</button>' : ''
    ].join('');
    $('#sheet-body').innerHTML = `
      <h3 id="sheet-title">${D.key ? 'Editar treino' : 'Novo treino'}</h3>
      <p class="sub">Escolha os músculos que quer treinar — quantos quiser. O app sugere os exercícios (pesados → leves) e você ajusta como preferir.</p>
      <label class="cx-name"><span>Nome do treino</span>
        <input type="text" id="cx-name" maxlength="40" enterkeyhint="done" autocomplete="off" value="${esc(D.nome)}" placeholder="${esc(customName(D.ex, D.alvos))}">
      </label>
      <p class="cx-h">O que você vai treinar?</p>
      ${region('sup', 'Superiores')}${region('inf', 'Inferiores')}${region('core', 'Core')}
      <p class="cx-h">Exercícios${D.ex.length ? `<small>${D.ex.length} · ${sets} séries · ⏱ ~${min}–${min + 10} min</small>` : ''}</p>
      ${D.ex.length ? `<div class="cx-list">${D.ex.map(row).join('')}</div>` : '<p class="seg-help cx-empty">Toque nos músculos acima para ver a sugestão de exercícios.</p>'}
      <button class="btn cx-addbtn" data-cx-adding aria-expanded="${D.adding}">${D.adding ? 'Fechar a lista' : '＋ Adicionar exercício'}</button>
      ${lib}
      ${extra ? `<div class="cx-extra">${extra}</div>` : ''}
      <div class="sheet-actions">
        <button class="btn" data-cx-cancel>Cancelar</button>
        ${primary}
      </div>`;
    panel.scrollTop = y;
  }

  /** Liga/desliga um músculo. Antes de qualquer ajuste manual, refaz a sugestão inteira; depois, só soma ou tira aquele grupo. */
  function toggleAlvo(k) {
    const D = ui.draft;
    const on = !D.alvos.includes(k);
    D.alvos = on ? [...D.alvos, k].sort(byAlvo) : D.alvos.filter(x => x !== k);
    if (!D.touched) D.ex = suggestEx(D.alvos);
    else if (on) D.ex.push(...suggestEx(D.alvos).filter(id => ALVO_OF[id] === k && !D.ex.includes(id)));
    else D.ex = D.ex.filter(id => ALVO_OF[id] !== k);
    renderCustomEditor();
  }

  function leaveEditor(D) {
    ui.draft = null;
    if (D.from === 'picker' && D.forDay != null) { render(); openWorkoutPicker(D.forDay); return; }
    if (D.from === 'week') { openWeekEditor(ui.weekDraft); return; }
    closeSheet();
    const y = window.scrollY; render(); window.scrollTo(0, y);
  }

  function saveCustom(use) {
    const D = ui.draft;
    if (!D.ex.length) { toast('Escolha pelo menos um exercício'); return; }
    const nome = D.nome.trim() || customName(D.ex, D.alvos);
    let def = D.key && S.custom.find(c => c.key === D.key);
    if (def) Object.assign(def, { nome, alvos: D.alvos, ex: D.ex });
    else { def = { key: 'u' + Date.now().toString(36), nome, alvos: D.alvos, ex: D.ex, criado: ymd(new Date()) }; S.custom.push(def); }
    save(); rebuildCustom();
    if (use) { ui.draft = null; closeSheet(); applyWorkout(D.forDay, def.key); render(); return; }
    toast(D.key ? 'Treino atualizado' : `Treino “${nome}” criado`);
    leaveEditor(D);
  }

  function removeCustom() {
    const D = ui.draft, def = S.custom.find(c => c.key === D.key);
    if (!def) return;
    const inWeek = S.semana && S.semana.includes(def.key);
    if (!confirm(`Excluir o treino “${def.nome}”?${inWeek ? ' Os dias da sua semana com ele passam a ser descanso.' : ''} O histórico dos dias já treinados continua salvo.`)) return;
    def.arquivado = true; // some das listas, mas os dias já feitos continuam mostrando o treino
    if (S.semana) S.semana = S.semana.map(k => (k === def.key ? REST.key : k));
    Object.values(S.weeks).forEach(w => Object.values(w).forEach(st => {
      if (st.w === def.key && !hasProgress(st)) { delete st.w; delete st.pin; }
    }));
    save(); rebuildCustom();
    toast('Treino excluído');
    leaveEditor(D);
  }

  /* ───────────────────────── montar a semana ───────────────────────── */
  function weekSummary(keys) {
    const rest = keys.filter(k => { const t = treinoByKey(k); return !t || t.descanso; }).length;
    const train = 7 - rest;
    let text = `${train} ${train === 1 ? 'dia' : 'dias'} de treino · ${rest} de descanso`;
    if (!rest) text += ' — ⚠️ sem descanso: o músculo cresce na recuperação, reserve ao menos 1 dia.';
    else if (train < 3) text += ' — ⚠️ com menos de 3 treinos por semana o ganho de massa fica mais lento.';
    return { text, warn: !rest || train < 3 };
  }
  function showWeekSummary() {
    const el = $('#wk-sum'), s = weekSummary(ui.weekDraft);
    el.textContent = s.text;
    el.classList.toggle('warn', s.warn);
  }

  function openWeekEditor(draft) {
    ui.weekDraft = draft || (S.semana ? [...S.semana] : WEEKDAYS.map((_, i) => planned(i).key));
    const mine = activeCustom();
    const select = i => {
      const v = ui.weekDraft[i];
      const o = t => `<option value="${t.key}" ${t.key === v ? 'selected' : ''}>${esc(t.titulo)}</option>`;
      return `<select data-week-day="${i}" aria-label="Treino de ${WEEKDAYS[i].nome}">
        ${mine.length ? `<optgroup label="Seus treinos">${mine.map(o).join('')}</optgroup>` : ''}
        <optgroup label="Plano">${CYCLE.map(o).join('')}</optgroup>
        <option value="${REST.key}" ${v === REST.key ? 'selected' : ''}>Descanso</option>
      </select>`;
    };
    $('#sheet-body').innerHTML = `
      <h3 id="sheet-title">Minha semana</h3>
      <p class="sub">Escolha o treino de cada dia, de segunda a domingo. Vale para todas as semanas — no próprio dia, ainda dá para trocar só aquele dia em ⇄ Trocar treino.</p>
      <div class="wk-list">${WEEKDAYS.map((wd, i) => `<label class="wk-row ${i === todayIdx() ? 'is-today' : ''}"><span>${wd.nome}</span>${select(i)}</label>`).join('')}</div>
      <p class="wk-sum" id="wk-sum" aria-live="polite"></p>
      <div class="cx-extra">
        <button class="btn cx-new" data-cx-new data-from="week">＋ Criar treino escolhendo os músculos</button>
        ${S.semana || S.offset ? '<button class="btn" data-week-reset>↺ Voltar à sequência padrão do plano</button>' : ''}
      </div>
      <div class="sheet-actions">
        <button class="btn" data-close-sheet>Cancelar</button>
        <button class="btn btn-accent" data-week-save>Salvar semana</button>
      </div>`;
    showWeekSummary();
    openSheet();
  }

  /** Ao mudar a semana, dias trocados à mão e ainda não iniciados voltam a seguir o planejado. */
  function clearPins() {
    const wk0 = weekKey();
    Object.keys(S.weeks).forEach(wk => {
      if (wk < wk0) return;
      Object.values(S.weeks[wk]).forEach(st => { if (st.pin && !hasProgress(st)) { delete st.pin; delete st.w; } });
    });
  }

  /* ───────────────────────── cronômetro de descanso ───────────────────────── */
  const T = { end: 0, total: 0, raf: 0, title: '', endedAt: 0, wake: null, audio: null, alarm: 0 };
  const ALARM_MS = 15000; // o aviso repete até um toque na tela ou por 15 s
  const UPD = { pending: false, reloading: false };

  function unlockAudio() {
    try {
      if (!T.audio) T.audio = new (window.AudioContext || window.webkitAudioContext)();
      if (T.audio.state === 'suspended') T.audio.resume();
    } catch { /* sem áudio */ }
  }
  function beep() {
    const ctx = T.audio;
    if (!ctx) return;
    try {
      [0, 0.22, 0.44].forEach((t, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = i === 2 ? 1320 : 880;
        g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.6, ctx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
      });
    } catch { /* ignore */ }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator && !T.wake) T.wake = await navigator.wakeLock.request('screen');
      if (!on && T.wake) { await T.wake.release(); T.wake = null; }
    } catch { T.wake = null; }
  }

  function startTimer(seconds, title) {
    T.total = seconds; T.end = Date.now() + seconds * 1000; T.title = title; T.endedAt = 0;
    const el = $('#timer');
    el.hidden = false; el.classList.remove('ended');
    $('#timer-title').textContent = title;
    keepAwake(true);
    cancelAnimationFrame(T.raf);
    tick();
  }
  /** Fim do descanso: bipe repetido + borda da tela piscando até um toque (iPhone não deixa web apps vibrarem). */
  function alarmStart() {
    alarmStop();
    beep();
    document.body.classList.add('rest-over');
    T.alarm = setInterval(() => {
      if (Date.now() - T.endedAt > ALARM_MS) { alarmStop(); return; }
      beep();
    }, 1600);
  }
  function alarmStop() {
    if (T.alarm) { clearInterval(T.alarm); T.alarm = 0; }
    document.body.classList.remove('rest-over');
  }
  function stopTimer() {
    cancelAnimationFrame(T.raf);
    alarmStop();
    T.end = 0;
    $('#timer').hidden = true;
    keepAwake(false);
    if (UPD.pending) { UPD.pending = false; setTimeout(() => location.reload(), 400); } // atualização que esperou o descanso
  }
  function tick() {
    if (!T.end) return;
    const left = Math.max(0, Math.ceil((T.end - Date.now()) / 1000));
    $('#timer-time').textContent = fmtClock(left);
    $('#timer-fill').style.transform = `scaleX(${T.total ? Math.max(0, (T.end - Date.now()) / (T.total * 1000)) : 0})`;
    if (left <= 0 && !T.endedAt) {
      T.endedAt = Date.now();
      $('#timer').classList.add('ended');
      $('#timer-title').textContent = 'Bora! Próxima série 💪 (toque para silenciar)';
      alarmStart();
    }
    if (T.endedAt && Date.now() - T.endedAt > ALARM_MS) { stopTimer(); return; }
    T.raf = requestAnimationFrame(tick);
  }

  /* ───────────────────────── toast ───────────────────────── */
  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  /* ───────────────────────── eventos ───────────────────────── */
  document.addEventListener('click', e => {
    const t = e.target.closest('button, [data-close-sheet]');
    if (!t) return;
    const d = workoutFor(ui.day);

    if (t.dataset.skipBlock !== undefined) {
      const pre = t.dataset.skipBlock;                       // 'w' = aquecimento, 's' = alongamento
      const items = pre === 'w' ? d.aquecimento : d.alongamento;
      const was = progress(ui.day).finished;
      const st = touchDay(ui.day);
      const keys = items.map((_, i) => pre + i);
      const on = !keys.every(k => st.done[k]);
      keys.forEach(k => { st.done[k] = on; });
      if (!on) st.finished = false;
      save();
      toast(`${pre === 'w' ? 'Aquecimento' : 'Alongamento'} ${on ? 'pulado' : 'reativado'}`);
      afterDayChange(was);
      const y = window.scrollY; render(); window.scrollTo(0, y);
      return;
    }
    // treinos personalizados
    const forOf = () => (t.dataset.for !== undefined ? +t.dataset.for : null);
    if (t.dataset.cxNew !== undefined) { openCustomEditor(null, forOf(), t.dataset.from || (forOf() != null ? 'picker' : null)); return; }
    if (t.dataset.cxEdit !== undefined) { openCustomEditor(t.dataset.cxEdit, forOf(), t.dataset.from || (forOf() != null ? 'picker' : null)); return; }
    if (ui.draft && t.closest('#sheet-body')) {
      const D = ui.draft;
      if (t.dataset.cxAlvo) { toggleAlvo(t.dataset.cxAlvo); return; }
      if (t.dataset.cxMove !== undefined) {
        const i = +t.dataset.cxMove, j = i + +t.dataset.dir;
        if (j >= 0 && j < D.ex.length) { [D.ex[i], D.ex[j]] = [D.ex[j], D.ex[i]]; D.touched = true; renderCustomEditor(); }
        return;
      }
      if (t.dataset.cxDel !== undefined) { D.ex.splice(+t.dataset.cxDel, 1); D.touched = true; renderCustomEditor(); return; }
      if (t.dataset.cxAdd) {
        const id = t.dataset.cxAdd, k = ALVO_OF[id];
        if (!D.ex.includes(id)) D.ex.push(id);
        if (k && !D.alvos.includes(k)) D.alvos = [...D.alvos, k].sort(byAlvo);
        D.touched = true; renderCustomEditor();
        toast(`${variant(EX_INDEX[id].ex).nome}: adicionado no fim`);
        return;
      }
      if (t.dataset.cxAdding !== undefined) { D.adding = !D.adding; renderCustomEditor(); return; }
      if (t.dataset.cxAll !== undefined) { D.all = !D.all; renderCustomEditor(); return; }
      if (t.dataset.cxSave) { saveCustom(t.dataset.cxSave === 'use'); return; }
      if (t.dataset.cxCancel !== undefined) { leaveEditor(D); return; }
      if (t.dataset.cxRemove !== undefined) { removeCustom(); return; }
    }
    if (t.dataset.weekOpen !== undefined) { openWeekEditor(); return; }
    if (t.dataset.weekSave !== undefined) {
      S.semana = [...ui.weekDraft]; S.offset = 0;
      clearPins(); save(); closeSheet();
      ui.open.clear(); render();
      toast('Semana salva 📅');
      return;
    }
    if (t.dataset.weekReset !== undefined) {
      if (!confirm('Voltar à sequência padrão do plano (Empurrar → Puxar → Pernas, domingo de descanso)?')) return;
      S.semana = null; S.offset = 0;
      clearPins(); save(); closeSheet(); render();
      toast('Sequência padrão restaurada');
      return;
    }

    if (t.dataset.health !== undefined) { sendToHealth(ui.day); return; }
    if (t.dataset.forceUpdate !== undefined) { forceUpdate(); return; }

    // tipo de carga do exercício: única ou pirâmide
    if (t.dataset.mode !== undefined) {
      if (t.dataset.v === 'piramide') S.modes[t.dataset.mode] = 'piramide'; else delete S.modes[t.dataset.mode];
      save();
      const y = window.scrollY; render(); window.scrollTo(0, y);
      toast(t.dataset.v === 'piramide' ? 'Pirâmide: anote a carga de cada série' : 'Carga única: a mesma carga em todas as séries');
      return;
    }
    if (t.dataset.modeHelp !== undefined) { openModeHelp(); return; }

    // avaliação do exercício → sugestão de carga na próxima vez
    if (t.dataset.fb !== undefined) {
      const { ex } = EX_INDEX[t.dataset.fb];
      const name = variant(ex).nome, k = slug(name), today = ymd(new Date());
      const map = S.fb[k] || (S.fb[k] = {});
      if (map[today] === t.dataset.v) delete map[today]; else map[today] = t.dataset.v;
      if (!Object.keys(map).length) delete S.fb[k];
      save();
      t.parentElement.querySelectorAll('.fb-btn').forEach(b => {
        const on = map[today] === b.dataset.v;
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      });
      const msg = { facil: 'Anotado: na próxima, a carga sobe 💪', ok: 'Anotado: na próxima, mantém e busca +1 repetição', dificil: 'Anotado: na próxima, mantém a carga' };
      if (map[today]) toast(msg[map[today]]);
      return;
    }
    if (t.dataset.deloadOn !== undefined) {
      if (!isDeload()) S.deload.push(weekKey());
      save(); render(); toast('Semana de descarga ativada');
      return;
    }
    if (t.dataset.deloadOff !== undefined) {
      S.deload = S.deload.filter(w => w !== weekKey());
      S.deloadDismissed = weekKey();
      save(); render(); toast('Descarga encerrada');
      return;
    }
    if (t.dataset.deloadLater !== undefined) { S.deloadDismissed = weekKey(); save(); render(); return; }
    if (t.dataset.bodySave !== undefined) { saveBody(); return; }
    if (t.dataset.shareReport !== undefined) { shareReport(); return; }
    if (t.dataset.export !== undefined) { exportBackup(); return; }
    if (t.dataset.import !== undefined) { $('#import-file').click(); return; }
    if (t.dataset.healthHelp !== undefined) { openHealthHelp(); return; }
    if (t.dataset.img !== undefined) { openImage(t.dataset.img); return; }
    if (t.dataset.pickWorkout !== undefined) { openWorkoutPicker(ui.day); return; }
    if (t.dataset.workout) { applyWorkout(+t.dataset.for, t.dataset.workout); return; }
    if (t.dataset.resetOrder !== undefined) {
      if (S.semana && !confirm('Voltar à sequência padrão do plano? A semana que você montou será descartada (seus treinos continuam salvos).')) return;
      S.offset = 0; S.semana = null; clearPins(); save(); renderDicas(); toast('Ordem padrão restaurada');
      return;
    }

    if (t.dataset.tab) { ui.tab = t.dataset.tab; if (ui.tab === 'treino') ui.day = ui.day; render(); window.scrollTo(0, 0); return; }
    if (t.dataset.day !== undefined) { ui.day = +t.dataset.day; ui.open.clear(); render(); window.scrollTo(0, 0); return; }

    // pular exercício inteiro (marca todas as séries, sem cronômetro) ou desfazer
    if (t.dataset.skipEx !== undefined) {
      const exId = t.dataset.skipEx;
      const { ex, pos, isCore } = exCtx(exId);
      const n = setsFor(ex, pos, isCore);
      const was = progress(ui.day).finished;
      const st = touchDay(ui.day);
      const arr = st.done[exId] || (st.done[exId] = []);
      const on = !Array.from({ length: n }, (_, i) => !!arr[i]).every(Boolean);
      for (let i = 0; i < n; i++) arr[i] = on;
      st.skip = st.skip || {};
      if (on) st.skip[exId] = true; else delete st.skip[exId];
      if (!on) st.finished = false;
      save();
      toast(`${variant(ex).nome} ${on ? 'pulado' : 'reativado'}`);
      afterDayChange(was);
      const y = window.scrollY; render(); window.scrollTo(0, y);
      return;
    }

    if (t.dataset.set !== undefined) {
      unlockAudio();
      const exId = t.dataset.set, i = +t.dataset.i;
      const was = progress(ui.day).finished;
      const st = touchDay(ui.day);
      const arr = st.done[exId] || (st.done[exId] = []);
      arr[i] = !arr[i];
      if (st.skip) delete st.skip[exId]; // marcar/desmarcar à mão desfaz o pulo
      if (!arr[i]) st.finished = false;
      save();
      t.classList.toggle('on', arr[i]);
      t.setAttribute('aria-pressed', String(arr[i]));
      afterDayChange(was);
      refreshIndicators();
      if (arr[i] && !progress(ui.day).finished) {
        const { ex, pos, isCore } = exCtx(exId);
        const n = setsFor(ex, pos, isCore);
        const doneCount = Array.from({ length: n }, (_, k) => !!arr[k]).filter(Boolean).length;
        if (doneCount === n) {
          startTimer(ex.desc, 'Descanso · próximo exercício');
          const next = $('.ex.next, .check.next');
          if (next) setTimeout(() => next.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
        } else {
          startTimer(ex.desc, `Descanso · próxima: série ${doneCount + 1}/${n}`);
        }
      }
      return;
    }

    if (t.dataset.check !== undefined) {
      const was = progress(ui.day).finished;
      const st = touchDay(ui.day);
      const k = t.dataset.check;
      st.done[k] = !st.done[k];
      if (!st.done[k]) st.finished = false;
      save();
      t.classList.toggle('on', st.done[k]);
      afterDayChange(was);
      refreshIndicators();
      return;
    }

    if (t.dataset.finish !== undefined) {
      const p = progress(ui.day);
      if (p.finished && p.pct === 100) { toast('Desmarque uma série para reabrir o treino'); return; }
      const st = touchDay(ui.day);
      st.finished = !p.finished;
      save();
      afterDayChange(p.finished);
      refreshIndicators();
      return;
    }

    if (t.dataset.alts !== undefined) { openAlts(t.dataset.alts); return; }
    if (t.dataset.pick !== undefined) {
      const i = +t.dataset.i;
      if (i === 0) delete S.swaps[t.dataset.pick]; else S.swaps[t.dataset.pick] = i;
      save(); closeSheet();
      const y = window.scrollY; render(); window.scrollTo(0, y);
      toast(i === 0 ? 'Voltou para o exercício do plano' : 'Exercício trocado');
      return;
    }
    if (t.dataset.closeSheet !== undefined) { closeSheet(); return; }

    if (t.dataset.timer) {
      const v = t.dataset.timer;
      if (v === 'skip') { stopTimer(); return; }
      const delta = parseInt(v, 10);
      T.end = Math.max(Date.now() + 1000, T.end + delta * 1000);
      T.total = Math.max(T.total + delta, 1);
      T.endedAt = 0; $('#timer').classList.remove('ended');
      return;
    }

    if (t.dataset.dismissInstall !== undefined) { S.installDismissed = true; save(); render(); return; }

    if (t.dataset.level) { S.level = t.dataset.level; save(); renderDicas(); toast(`Nível: ${LEVELS[S.level].label}`); return; }
    if (t.dataset.resetWeek !== undefined) {
      if (confirm('Desmarcar todas as séries e itens desta semana? As cargas anotadas continuam salvas.')) {
        delete S.weeks[weekKey()]; save(); toast('Semana zerada');
      }
      return;
    }
    if (t.dataset.resetAll !== undefined) {
      if (confirm('Apagar TODOS os dados (checks, cargas, trocas e ajustes)? Isso não pode ser desfeito.')) {
        localStorage.removeItem(STORE_KEY); location.reload();
      }
      return;
    }
  });

  // Qualquer toque silencia o aviso de fim de descanso
  document.addEventListener('pointerdown', () => {
    if (!T.alarm) return;
    alarmStop();
    $('#timer-title').textContent = 'Bora! Próxima série 💪';
  }, true);

  // Cargas e peso corporal
  document.addEventListener('change', e => {
    const inp = e.target;
    if (inp.dataset.weekDay !== undefined && ui.weekDraft) {
      ui.weekDraft[+inp.dataset.weekDay] = inp.value;
      showWeekSummary();
      return;
    }
    if (inp.dataset.healthAuto !== undefined) {
      S.health.auto = inp.checked; save();
      toast(inp.checked ? 'Envio automático ao Saúde ligado' : 'Envio automático ao Saúde desligado');
      if (inp.checked && !S.health.helpSeen) openHealthHelp();
      return;
    }
    if (inp.dataset.deloadToggle !== undefined) {
      if (inp.checked) { if (!isDeload()) S.deload.push(weekKey()); }
      else { S.deload = S.deload.filter(w => w !== weekKey()); S.deloadDismissed = weekKey(); }
      save();
      toast(inp.checked ? 'Semana de descarga ativada' : 'Descarga desligada');
      return;
    }
    if (inp.dataset.wset) {
      const { ex } = EX_INDEX[inp.dataset.wset];
      const name = variant(ex).nome;
      const v = parseNum(inp.value);
      inp.value = isNaN(v) || v <= 0 ? '' : kg(v);
      const prevBest = bestLoad(name, ymd(new Date()));
      const top = setWeightSets(name, $$('[data-wset]', inp.closest('.ex')).map(x => parseNum(x.value)));
      if (v > 0) toast(prevBest > 0 && v === top && top > prevBest ? `🏆 Novo recorde: ${kg(top)} kg!` : `${+inp.dataset.i + 1}ª série: ${kg(v)} kg`);
      return;
    }
    if (inp.id === 'import-file') {
      if (inp.files && inp.files[0]) importBackup(inp.files[0]);
      inp.value = '';
      return;
    }
    if (inp.dataset.weight) {
      const { ex } = EX_INDEX[inp.dataset.weight];
      const name = variant(ex).nome;
      const v = parseNum(inp.value);
      const prevBest = bestLoad(name, ymd(new Date()));
      setWeight(name, v);
      inp.value = isNaN(v) || v <= 0 ? '' : kg(v);
      if (!isNaN(v) && v > 0) toast(prevBest > 0 && v > prevBest ? `🏆 Novo recorde: ${kg(v)} kg!` : `Carga salva: ${kg(v)} kg`);
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'cx-name' && ui.draft) { ui.draft.nome = e.target.value; return; }
    if (e.target.dataset.bodyweight !== undefined) {
      S.bodyWeight = e.target.value; save();
      $('#calc-out').innerHTML = calcOut();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input')) e.target.blur();
    if (e.key === 'Escape') closeSheet();
  });
  // Lembra quais “Como fazer” estão abertos
  document.addEventListener('toggle', e => {
    const el = e.target;
    if (el.dataset && el.dataset.how) { el.open ? ui.open.add(el.dataset.how) : ui.open.delete(el.dataset.how); }
  }, true);

  // Ao voltar para o app (ex.: tela bloqueada), atualiza dia/semana e o cronômetro
  let lastWeek = weekKey(), lastDay = todayIdx();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (T.end) { keepAwake(true); tick(); }
    if (weekKey() !== lastWeek || todayIdx() !== lastDay) {
      lastWeek = weekKey(); lastDay = todayIdx(); ui.day = lastDay; render();
    }
  });

  render();

  /* ───────────────────────── offline + atualização automática (service worker) ───────────────────────── */
  function applyUpdate() {
    if (T.end) { UPD.pending = true; toast('Nova versão baixada — aplica ao fim do descanso'); return; }
    toast('Atualizando para a versão nova…');
    setTimeout(() => location.reload(), 600);
  }

  /** Botão "Forçar atualização": baixa tudo de novo do servidor. Cargas, checks e ajustes ficam salvos. */
  async function forceUpdate() {
    if (!navigator.onLine) { toast('Sem internet — conecte para atualizar'); return; }
    toast('Baixando a versão mais nova…');
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) {
        await reg.update(); // se houver sw.js novo, ele instala e a página recarrega sozinha
        const sw = reg.active;
        if (sw) {
          // pede ao service worker para baixar tudo de novo (já guardando para o offline)
          await new Promise(resolve => {
            const done = () => { navigator.serviceWorker.removeEventListener('message', onMsg); resolve(); };
            const onMsg = ev => { if (ev.data === 'refreshed') done(); };
            navigator.serviceWorker.addEventListener('message', onMsg);
            sw.postMessage('refresh');
            setTimeout(done, 30000);
          });
        }
      }
    } catch { /* recarrega mesmo assim */ }
    location.reload();
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // primeira instalação não precisa recarregar; troca de versão sim
      if (!hadController || UPD.reloading) return;
      UPD.reloading = true;
      applyUpdate();
    });
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    // No iPhone o app costuma ser "retomado" sem recarregar: ao voltar para ele, procura versão nova.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
    });
  }
})();
