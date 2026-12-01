(() => {
  'use strict';

  const PLAN = window.PLANO;
  const STORE_KEY = 'treino-hipertrofia:v1';
  const APP_VERSION = 'v11'; // manter igual ao CACHE do sw.js ('treino-v11')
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
  /** Dia já iniciado mantém o treino que foi feito nele; os demais seguem a sequência. */
  function workoutFor(i, wk = weekKey()) {
    const st = S.weeks[wk] && S.weeks[wk][WEEKDAYS[i].key];
    if (st && st.w && TREINO_BY_KEY[st.w] && (st.pin || hasProgress(st))) return TREINO_BY_KEY[st.w];
    return rotation(i);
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
      if (!t.descanso && (!last || date > last.date)) last = { date, t };
    }));
    if (!last) return null;
    return { last: last.t, date: fromYmd(last.date), next: CYCLE[(CYCLE.indexOf(last.t) + 1) % CYCLE.length] };
  }

  /* ───────────────────────── regras do plano ───────────────────────── */
  function setsFor(ex, pos, isCore) {
    let n = ex.series;
    if (S.level === 'iniciante') n = Math.max(2, n - 1);
    else if (S.level === 'avancado' && !isCore && pos < 2) n += 1;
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

  /** Lista ordenada de "unidades" do dia: cada item de checklist ou cada série. */
  function units(d) {
    if (d.descanso) return d.itens.map((_, i) => ({ key: 'r' + i, el: 'r' + i }));
    const u = [];
    d.aquecimento.forEach((_, i) => u.push({ key: 'w' + i, el: 'w' + i }));
    d.exercicios.forEach((ex, pos) => { for (let s = 0; s < setsFor(ex, pos, false); s++) u.push({ key: ex.id, set: s, el: ex.id }); });
    (d.abdomen || []).forEach((ex, pos) => { for (let s = 0; s < setsFor(ex, pos, true); s++) u.push({ key: ex.id, set: s, el: ex.id }); });
    if (d.cardio) u.push({ key: 'cardio', el: 'cardio' });
    d.alongamento.forEach((_, i) => u.push({ key: 's' + i, el: 's' + i }));
    return u;
  }
  const unitDone = (st, u) => u.set === undefined ? !!st.done[u.key] : !!(st.done[u.key] && st.done[u.key][u.set]);

  function progress(di, wk) {
    const d = workoutFor(di, wk);
    const st = peekDayState(WEEKDAYS[di].key, wk);
    const us = units(d);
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
    else if (i >= 0) rec.log[i].w = value;
    else rec.log.push({ d: today, w: value });
    rec.log.sort((a, b) => a.d.localeCompare(b.d));
    if (!rec.log.length) delete S.weights[k];
    save();
  }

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
          ${di >= todayIdx() ? `<button class="chip chip-btn" data-pick-workout>⇄ ${d.descanso ? 'Quero treinar' : 'Trocar treino'}</button>` : ''}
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
    const hasLoad = ex.carga !== false;
    let loadHtml = '';
    if (hasLoad) {
      const rec = weightLog(v.nome);
      const today = ymd(new Date());
      const todayEntry = rec && rec.log.find(e => e.d === today);
      const prev = rec && [...rec.log].reverse().find(e => e.d !== today);
      loadHtml = `<div class="ex-foot">
        <label class="load">Carga <input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" data-weight="${ex.id}" value="${todayEntry ? kg(todayEntry.w) : ''}" placeholder="${prev ? kg(prev.w) : '—'}"> kg</label>
        <span class="last">${prev ? `Última: <b>${kg(prev.w)} kg</b> em ${ddmm(fromYmd(prev.d))}` : 'Anote a carga para acompanhar sua evolução'}</span>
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
      </div>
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
    let html = installBanner() + header(d, di, p) + dayStrip();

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
      html += block(step++, 'Treino principal', 'pesados → leves',
        d.exercicios.map((ex, pos) => exerciseCard(ex, num++, pos, false, st)).join(''),
        d.exercicios.every((ex, pos) => exDone(ex, pos, false)));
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
      card.classList.toggle('complete', s.length > 0 && s.every(x => x.classList.contains('on')));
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
      return `<div class="lift">
        <div class="lift-info"><b>${esc(r.nome)}</b><small>${r.log.length} registro${r.log.length > 1 ? 's' : ''} · último em ${ddmm(lastD)}</small></div>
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
      <div class="block-h"><h2>Calendário de treinos</h2><small>últimas 8 semanas</small></div>
      ${calendarHtml(8)}
      <div class="block-h"><h2>Evolução das cargas</h2></div>
      ${liftHtml}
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
          <li>Anote a carga no app em todo treino — o número “Última” mostra o que você deve tentar superar.</li>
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
        <h3>⚙️ Ajustes</h3>
        <p style="margin-bottom:10px">Seu nível de treino</p>
        <div class="seg" role="radiogroup" aria-label="Nível">
          ${Object.entries(LEVELS).map(([k, v]) => `<button role="radio" aria-checked="${S.level === k}" class="${S.level === k ? 'on' : ''}" data-level="${k}">${v.label}</button>`).join('')}
        </div>
        <p class="seg-help">${LEVELS[S.level].help}</p>
        <p style="margin:18px 0 10px">Ordem da semana</p>
        <div class="order">${WEEKDAYS.map((wd, i) => { const t = rotation(i); return `<div><span>${wd.curto}</span><b>${esc(t.titulo)}</b><small>${esc(t.tag)}</small></div>`; }).join('')}</div>
        <p class="seg-help">Para mudar, toque em <b>⇄ Trocar treino</b> no dia desejado.</p>
        ${S.offset ? '<div class="btn-row"><button class="btn" data-reset-order>Voltar à ordem padrão (segunda = Empurrar A)</button></div>' : ''}
        <p style="margin:18px 0 10px">App Saúde</p>
        <label class="switch-row"><input type="checkbox" switch data-health-auto ${S.health.auto ? 'checked' : ''}><span>Enviar automaticamente ao concluir o treino</span></label>
        <p class="seg-help">Usa um atalho do app Atalhos, configurado uma vez. Sem isso ligado, dá para enviar à mão no fim de cada treino.</p>
        <div class="btn-row"><button class="btn" data-health-help>Como configurar o atalho</button></div>
        <p style="margin:18px 0 6px">Atualização</p>
        <p class="seg-help" style="margin-top:0">Versão instalada: <b>${APP_VERSION}</b>. Com internet, o app se atualiza sozinho ao abrir. Se algo parecer desatualizado, force:</p>
        <div class="btn-row"><button class="btn" data-force-update>Forçar atualização</button></div>
        <div class="btn-row">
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
    const { ex, pos, isCore } = EX_INDEX[exId];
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
  const closeSheet = () => { $('#sheet').hidden = true; };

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
      save();
      stopTimer();
      if (S.health.auto && !st.health) { sendToHealth(ui.day); return; }
      toast('Treino concluído! 💪');
    } else if (wasFinished && !p.finished) {
      const st = peekDayState(WEEKDAYS[ui.day].key);
      if (st.end) { delete st.end; save(); }
    }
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
  function openWorkoutPicker(i) {
    const cur = workoutFor(i);
    const sug = suggestion();
    const quando = i === todayIdx() ? 'hoje' : `${i >= 5 ? 'no' : 'na'} ${WEEKDAYS[i].nome.toLowerCase()}`;
    const opt = (t, extra) => `<button class="opt ${t === cur ? 'on' : ''}" data-workout="${t.key}" data-for="${i}">
      <span class="radio"></span><span class="ct"><b>${esc(t.titulo)}${extra || ''}</b><small>${esc(t.foco)}</small></span>
    </button>`;
    $('#sheet-body').innerHTML = `
      <h3 id="sheet-title">Qual treino você vai fazer ${quando}?</h3>
      <p class="sub">${i === 6
        ? 'Domingo é dia de descanso, mas se quiser treinar, escolha o treino. A segunda-feira continua a sequência.'
        : 'Os dias seguintes continuam a sequência Empurrar → Puxar → Pernas. O domingo segue como descanso.'}
        ${sug ? `<br>Último treino registrado: <b>${esc(sug.last.titulo)}</b> em ${ddmm(sug.date)}.` : ''}</p>
      ${CYCLE.map(t => opt(t, sug && sug.next === t ? '<span class="tag-orig">SUGERIDO</span>' : '')).join('')}
      ${i === 6 ? opt(REST, '') : ''}
    `;
    $('#sheet').hidden = false;
  }

  function applyWorkout(i, key) {
    const chosen = TREINO_BY_KEY[key];
    const wd = WEEKDAYS[i];
    if (workoutFor(i) === chosen) { closeSheet(); return; }
    if (hasProgress(peekDayState(wd.key)) &&
        !confirm('Você já marcou itens neste dia. Trocar o treino vai desmarcá-los. Continuar?')) return;
    const st = dayState(wd.key);
    st.done = {}; st.finished = false;
    delete st.w; delete st.pin;
    if (i === 6) {
      if (!chosen.descanso) {
        // treino extra no domingo: fixa só o domingo e a segunda continua a sequência
        st.w = chosen.key; st.pin = true;
        S.offset = (CYCLE.indexOf(chosen) + 1) % CYCLE.length;
      }
    } else {
      S.offset = ((CYCLE.indexOf(chosen) - i) % CYCLE.length + CYCLE.length) % CYCLE.length;
    }
    save(); closeSheet();
    ui.open.clear();
    render(); window.scrollTo(0, 0);
    toast(chosen.descanso ? 'Domingo de descanso 😴' : `${i === todayIdx() ? 'Hoje' : wd.nome}: ${chosen.titulo} — semana reorganizada`);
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
    if (t.dataset.health !== undefined) { sendToHealth(ui.day); return; }
    if (t.dataset.forceUpdate !== undefined) { forceUpdate(); return; }
    if (t.dataset.healthHelp !== undefined) { openHealthHelp(); return; }
    if (t.dataset.img !== undefined) { openImage(t.dataset.img); return; }
    if (t.dataset.pickWorkout !== undefined) { openWorkoutPicker(ui.day); return; }
    if (t.dataset.workout) { applyWorkout(+t.dataset.for, t.dataset.workout); return; }
    if (t.dataset.resetOrder !== undefined) {
      S.offset = 0; save(); renderDicas(); toast('Ordem padrão restaurada');
      return;
    }

    if (t.dataset.tab) { ui.tab = t.dataset.tab; if (ui.tab === 'treino') ui.day = ui.day; render(); window.scrollTo(0, 0); return; }
    if (t.dataset.day !== undefined) { ui.day = +t.dataset.day; ui.open.clear(); render(); window.scrollTo(0, 0); return; }

    if (t.dataset.set !== undefined) {
      unlockAudio();
      const exId = t.dataset.set, i = +t.dataset.i;
      const was = progress(ui.day).finished;
      const st = touchDay(ui.day);
      const arr = st.done[exId] || (st.done[exId] = []);
      arr[i] = !arr[i];
      if (!arr[i]) st.finished = false;
      save();
      t.classList.toggle('on', arr[i]);
      t.setAttribute('aria-pressed', String(arr[i]));
      afterDayChange(was);
      refreshIndicators();
      if (arr[i] && !progress(ui.day).finished) {
        const { ex, pos, isCore } = EX_INDEX[exId];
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
    if (inp.dataset.healthAuto !== undefined) {
      S.health.auto = inp.checked; save();
      toast(inp.checked ? 'Envio automático ao Saúde ligado' : 'Envio automático ao Saúde desligado');
      if (inp.checked && !S.health.helpSeen) openHealthHelp();
      return;
    }
    if (inp.dataset.weight) {
      const { ex } = EX_INDEX[inp.dataset.weight];
      const v = parseNum(inp.value);
      setWeight(variant(ex).nome, v);
      inp.value = isNaN(v) || v <= 0 ? '' : kg(v);
      if (!isNaN(v) && v > 0) toast(`Carga salva: ${kg(v)} kg`);
    }
  });
  document.addEventListener('input', e => {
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
