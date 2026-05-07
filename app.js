/* =================================================================
   CHAMA BOX · app.js
   Vanilla JS. Sin frameworks. localStorage. PWA.
   ================================================================= */
(function () {
  'use strict';

  // ============================================================
  // CONSTANTS
  // ============================================================
  const STORAGE_KEY = 'chamaBox:v1';
  const VERSION = '1.0.0';

  const CLIENT_LEVELS = ['principiante', 'intermedio', 'avanzado'];
  const CLIENT_OBJECTIVES = ['Fuerza', 'Hipertrofia', 'Recomposición', 'Movilidad', 'Salud', 'Rendimiento deportivo'];
  const CLIENT_STATUS = ['activo', 'pendiente', 'inactivo'];
  const PAYMENT_STATUS = ['al día', 'pendiente', 'atrasado'];
  const ROUTINE_FOCUS = ['Fuerza', 'Hipertrofia', 'Recomposición', 'Movilidad', 'Prevención lesiones', 'Mixto'];
  const UPGRADE_STATUS = ['planeado', 'comprado', 'instalado'];

  const DAYS_LABELS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const DAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  const R3_TYPES = {
    combustible: 'Combustible',
    km: 'Kilometraje',
    aceite: 'Aceite',
    neumaticos: 'Neumáticos',
    cadena: 'Cadena',
    frenos: 'Frenos',
    papeles: 'Papeles / Seguro',
    observacion: 'Observación'
  };

  const SUPPL_DEFAULTS = ['Creatina', 'Magnesio', 'Omega 3', 'Multivitamínico', 'Whey'];

  const HABIT_DEFAULTS = [
    'Entrenar',
    'Tomar agua (2L+)',
    'Ordenar el box',
    'Revisar pagos',
    'Responder clientes',
    'Comer bien',
    'Dormir 7h+',
    'Revisar la R3'
  ];

  const QUOTES = [
    'Hoy no se negocia con la flojera.',
    'El cuerpo no se construye con excusas, lamentablemente.',
    'Entrenar fuerza es simple. Lo difícil es no comportarse como NPC.',
    'La disciplina también paga arriendo.',
    'Hoy toca ordenar el box, no contemplar el caos como filósofo barato.',
    'La R3 también come plata. Qué sorpresa, otra máquina con necesidades.',
    'Agua tomada. El cuerpo agradece esta rareza evolutiva.',
    'El músculo no improvisa. Tampoco la billetera.',
    'Series no, ejecutadas. La diferencia es el resultado.',
    'Cliente atrasado detectado. Diplomacia o violencia administrativa.'
  ];

  const COMPLETION_LINES = [
    'Hecho. Una excusa menos en el sistema.',
    'Operación completada. El cuerpo registró el dato.',
    'Cierre limpio. El día rinde cuenta.',
    'Marcado. La disciplina cobra interés compuesto.',
    'Pendiente eliminado. Próximo objetivo en la mira.'
  ];

  // ============================================================
  // DEFAULT STATE
  // ============================================================
  function defaultState() {
    return {
      version: VERSION,
      config: {
        ownerName: 'Brayan Morales',
        boxName: 'Chama Box',
        defaultFee: 50000,
        payday: 5,
        motoModel: 'Yamaha R3',
        motoPlate: '',
        habitsList: HABIT_DEFAULTS.slice(),
        supplements: SUPPL_DEFAULTS.slice()
      },
      clients: [],
      routines: [],
      payments: [],
      habitsByDate: {},
      nutritionByDate: {},
      dailyMetrics: {},
      moto: { odometer: null, entries: [], upgrades: [], routes: [] },
      stats: { habitStreak: 0, habitBest: 0, lastHabitStreakDate: null },
      ui: {
        currentTab: 'dashboard',
        cliFilter: 'todos',
        cliSearch: '',
        rutCliFilter: '',
        pagFilter: 'mes',
        boxDay: null,
        r3Tab: 'bitacora',
        quoteIdx: 0
      }
    };
  }

  let STATE = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { STATE = defaultState(); saveState(); return; }
      STATE = mergeDefaults(defaultState(), JSON.parse(raw));
    } catch (e) {
      console.warn('Chama Box: estado corrupto, regenerando.', e);
      STATE = defaultState(); saveState();
    }
  }

  function mergeDefaults(def, loaded) {
    const out = Object.assign({}, def, loaded);
    out.config = Object.assign({}, def.config, loaded.config || {});
    if (!out.config.habitsList || !out.config.habitsList.length) out.config.habitsList = def.config.habitsList;
    if (!out.config.supplements || !out.config.supplements.length) out.config.supplements = def.config.supplements;
    out.moto = Object.assign({}, def.moto, loaded.moto || {});
    out.moto.entries = out.moto.entries || [];
    out.moto.upgrades = out.moto.upgrades || [];
    out.moto.routes = out.moto.routes || [];
    out.stats = Object.assign({}, def.stats, loaded.stats || {});
    out.ui = Object.assign({}, def.ui, loaded.ui || {});
    out.clients = loaded.clients || [];
    out.routines = loaded.routines || [];
    out.payments = loaded.payments || [];
    out.habitsByDate = loaded.habitsByDate || {};
    out.nutritionByDate = loaded.nutritionByDate || {};
    out.dailyMetrics = loaded.dailyMetrics || {};
    return out;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); }
    catch (e) { console.error('Error guardando.', e); toast('Error guardando datos.', 'fire'); }
  }

  // ============================================================
  // HELPERS
  // ============================================================
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function uid() { return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8); }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function monthKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function dayOfWeek() {
    const js = new Date().getDay();
    return js === 0 ? 6 : js - 1;
  }
  function yesterdayKey() {
    const y = new Date(); y.setDate(y.getDate() - 1);
    return y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
  }

  function fmt(n) {
    if (n == null || isNaN(n)) return '$0';
    const sign = n < 0 ? '-' : '';
    return sign + '$' + Math.abs(Math.round(n)).toLocaleString('es-CL');
  }

  function escapeHTML(s) {
    if (s == null) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(n, mn, mx) { return Math.max(mn, Math.min(mx, n)); }

  function timeAgo(ts) {
    if (!ts) return '—';
    const m = Math.floor((Date.now() - ts) / 60000);
    if (m < 1) return 'recién';
    if (m < 60) return 'hace ' + m + ' min';
    const h = Math.floor(m / 60);
    if (h < 24) return 'hace ' + h + ' h';
    const d = Math.floor(h / 24);
    if (d < 30) return 'hace ' + d + ' d';
    return 'hace ' + Math.floor(d / 30) + ' mes';
  }
  function fmtDate(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' }) + ' · ' + d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  }

  // ============================================================
  // TOAST + MODAL
  // ============================================================
  let toastTimer = null;
  function toast(msg, kind) {
    const el = $('#toast'); const txt = $('#toast-text');
    if (!el) return;
    txt.textContent = msg;
    el.classList.remove('is-fire', 'is-ok');
    if (kind === 'fire') el.classList.add('is-fire');
    if (kind === 'ok') el.classList.add('is-ok');
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function openModal(title, html, onSetup) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    $('#modal').classList.remove('hidden');
    if (typeof onSetup === 'function') onSetup($('#modal-body'));
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    $('#modal').classList.add('hidden');
    $('#modal-body').innerHTML = '';
    document.body.style.overflow = '';
  }
  function confirmAsync(message, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const html = `
        <p style="color:var(--text); font-size:14.5px; line-height:1.5;">${escapeHTML(message)}</p>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:8px;">
          <button class="cta cta--ghost" data-cancel type="button">${escapeHTML(opts.cancel || 'Cancelar')}</button>
          <button class="cta cta--danger" data-ok type="button">${escapeHTML(opts.ok || 'Confirmar')}</button>
        </div>`;
      openModal(opts.title || 'Confirmar', html, (root) => {
        $('[data-ok]', root).addEventListener('click', () => { closeModal(); resolve(true); });
        $('[data-cancel]', root).addEventListener('click', () => { closeModal(); resolve(false); });
      });
    });
  }

  // Modal secundario (para editor de ejercicios sobre el modal de rutina)
  function openSecondaryModal(title, html, onSetup) {
    const overlay = document.createElement('div');
    overlay.className = 'modal';
    overlay.style.zIndex = '95';
    overlay.innerHTML = `
      <div class="modal__back" data-sec-close></div>
      <div class="modal__sheet">
        <div class="modal__head">
          <h2>${escapeHTML(title)}</h2>
          <button class="x" data-sec-close aria-label="Cerrar">✕</button>
        </div>
        <div class="modal__body">${html}</div>
      </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.querySelectorAll('[data-sec-close]').forEach(b => b.addEventListener('click', close));
    if (typeof onSetup === 'function') onSetup(overlay.querySelector('.modal__body'), close);
    return close;
  }

  // ============================================================
  // CALCS
  // ============================================================
  function activeClients() { return STATE.clients.filter(c => c.status === 'activo'); }
  function clientById(id) { return STATE.clients.find(c => c.id === id); }
  function routinesByClient(id) { return STATE.routines.filter(r => r.clientId === id); }

  function expectedThisMonth() {
    return activeClients().reduce((s, c) => s + (Number(c.fee) || 0), 0);
  }
  function receivedThisMonth() {
    const mk = monthKey();
    return STATE.payments
      .filter(p => p.month === mk && p.status === 'al día')
      .reduce((s, p) => s + Number(p.amount || 0), 0);
  }
  function clientPaymentStatusThisMonth(clientId) {
    const mk = monthKey();
    const pays = STATE.payments.filter(p => p.clientId === clientId && p.month === mk);
    if (!pays.length) return 'pendiente';
    if (pays.find(p => p.status === 'al día')) return 'al día';
    if (pays.find(p => p.status === 'atrasado')) return 'atrasado';
    return 'pendiente';
  }
  function isClientLate(client) {
    if (client.status !== 'activo') return false;
    const mk = monthKey();
    const pays = STATE.payments.filter(p => p.clientId === client.id && p.month === mk);
    if (pays.some(p => p.status === 'al día')) return false;
    return new Date().getDate() > (STATE.config.payday || 5);
  }
  function lateCount() { return activeClients().filter(c => isClientLate(c)).length; }

  function todayClients(dayIdx) {
    const day = dayIdx == null ? dayOfWeek() : dayIdx;
    const list = [];
    STATE.clients.forEach(c => {
      if (c.status !== 'activo') return;
      (c.schedule || []).forEach(s => {
        if (Number(s.day) === day) list.push({ client: c, time: s.time || '' });
      });
    });
    list.sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
    return list;
  }

  // ============================================================
  // HABITS
  // ============================================================
  function ensureHabitsToday() {
    const k = todayKey();
    if (!STATE.habitsByDate[k]) {
      STATE.habitsByDate[k] = {
        items: STATE.config.habitsList.map((label, i) => ({ id: 'h' + i, label, done: false }))
      };
      saveState();
    } else {
      // reconciliar si cambió la lista de hábitos en config
      const cur = STATE.habitsByDate[k].items;
      const newList = STATE.config.habitsList.map((label, i) => {
        const ex = cur.find(x => x.label === label);
        return ex || { id: 'h' + i, label, done: false };
      });
      if (newList.length !== cur.length || newList.some((x, i) => !cur[i] || x.label !== cur[i].label)) {
        STATE.habitsByDate[k].items = newList;
        saveState();
      }
    }
  }
  function habitsTodayPct() {
    ensureHabitsToday();
    const it = STATE.habitsByDate[todayKey()].items;
    if (!it.length) return 0;
    return it.filter(x => x.done).length / it.length;
  }
  function updateHabitStreak() {
    const it = STATE.habitsByDate[todayKey()].items;
    if (!it.length || !it.every(x => x.done)) return;
    const today = todayKey();
    if (STATE.stats.lastHabitStreakDate === today) return;
    STATE.stats.habitStreak = (STATE.stats.lastHabitStreakDate === yesterdayKey()) ? (STATE.stats.habitStreak + 1) : 1;
    if (STATE.stats.habitStreak > STATE.stats.habitBest) STATE.stats.habitBest = STATE.stats.habitStreak;
    STATE.stats.lastHabitStreakDate = today;
  }
  function checkHabitStreakBreak() {
    if (!STATE.stats.lastHabitStreakDate) return;
    const last = STATE.stats.lastHabitStreakDate;
    if (last === todayKey() || last === yesterdayKey()) return;
    STATE.stats.habitStreak = 0;
  }
  function habitsThisWeekCount() {
    const today = new Date();
    const dow = today.getDay();
    const offset = dow === 0 ? 6 : dow - 1;
    const monday = new Date(today); monday.setDate(today.getDate() - offset);
    let cnt = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday); d.setDate(monday.getDate() + i);
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const data = STATE.habitsByDate[k];
      if (data && data.items.length && data.items.every(x => x.done)) cnt++;
    }
    return cnt;
  }

  // ============================================================
  // NUTRITION + METRICS
  // ============================================================
  function ensureNutritionToday() {
    const k = todayKey();
    if (!STATE.nutritionByDate[k]) {
      STATE.nutritionByDate[k] = { water: 0, meals: [], suppls: {} };
      saveState();
    }
  }
  function ensureMetricsToday() {
    const k = todayKey();
    if (!STATE.dailyMetrics[k]) STATE.dailyMetrics[k] = { energy: null, sleep: null };
  }

  // ============================================================
  // NAVIGATION
  // ============================================================
  function navTo(tab) {
    if (!tab) return;
    if (tab === 'garage') {
      $('#drawer').classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      return;
    }
    $$('.view').forEach(v => v.classList.add('hidden'));
    const target = $('.view[data-view="' + tab + '"]');
    if (!target) return;
    target.classList.remove('hidden');
    STATE.ui.currentTab = tab;
    saveState();

    $$('.tab').forEach(t => t.classList.remove('is-active'));
    const mainTabs = ['dashboard', 'clientes', 'rutinas', 'pagos'];
    if (mainTabs.includes(tab)) {
      const btn = $('.tab[data-tab="' + tab + '"]');
      if (btn) btn.classList.add('is-active');
    } else {
      $('#tab-garage').classList.add('is-active');
    }
    $('#drawer').classList.add('hidden');
    document.body.style.overflow = '';

    const subs = {
      dashboard: 'Performance OS',
      clientes: 'Clientes · Gestión',
      rutinas: 'Rutinas · Programación',
      pagos: 'Pagos · Cobranzas',
      'box-mode': 'Box Mode · Agenda',
      r3: 'Yamaha R3',
      nutricion: 'Nutrición · Suplementos',
      habitos: 'Disciplina · Hábitos',
      config: 'Configuración'
    };
    $('#hud-sub').textContent = subs[tab] || '';

    renderView(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderView(tab) {
    switch (tab) {
      case 'dashboard': renderDashboard(); break;
      case 'clientes': renderClientes(); break;
      case 'rutinas': renderRutinas(); break;
      case 'pagos': renderPagos(); break;
      case 'box-mode': renderBoxMode(); break;
      case 'r3': renderR3(); break;
      case 'nutricion': renderNutricion(); break;
      case 'habitos': renderHabitos(); break;
      case 'config': renderConfig(); break;
    }
  }
  function renderAll() { renderHeader(); renderView(STATE.ui.currentTab || 'dashboard'); }

  // ============================================================
  // RENDER: HEADER
  // ============================================================
  function renderHeader() {
    const lc = lateCount();
    const pill = $('#system-pill'); const lbl = $('#system-pill-label');
    if (lc > 0) {
      pill.classList.add('is-fire');
      lbl.textContent = lc + ' ATRASADO' + (lc > 1 ? 'S' : '');
    } else {
      pill.classList.remove('is-fire');
      lbl.textContent = 'EN LÍNEA';
    }
  }

  // ============================================================
  // RENDER: DASHBOARD
  // ============================================================
  function renderDashboard() {
    ensureMetricsToday();
    ensureNutritionToday();
    ensureHabitsToday();

    const now = new Date();
    $('#hero-time').textContent = now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    $('#hero-date').textContent = now.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });

    const name = (STATE.config.ownerName || 'Brayan').split(' ')[0];
    const tags = ['el cuerpo no negocia.', 'la disciplina cobra.', 'sin excusas.', 'el box te espera.'];
    const idx = STATE.ui.quoteIdx || 0;
    $('#hero-hello').innerHTML = escapeHTML(name) + ', <span>' + escapeHTML(tags[idx % tags.length]) + '</span>';
    $('#hero-quote').textContent = QUOTES[idx % QUOTES.length];

    const m = STATE.dailyMetrics[todayKey()];
    $('#m-energy-val').textContent = m.energy != null ? m.energy : '—';
    $('#m-sleep-val').textContent = m.sleep != null ? m.sleep : '—';
    const nut = STATE.nutritionByDate[todayKey()];
    $('#m-water-val').textContent = nut.water || 0;

    const list = todayClients();
    const tc = $('#today-clients');
    if (!list.length) {
      tc.innerHTML = '<div class="today-clients__empty">Sin clientes agendados hoy. La calma antes del set.</div>';
    } else {
      tc.innerHTML = list.map(({ client, time }) => {
        const status = clientPaymentStatusThisMonth(client.id);
        const pillCls = status === 'al día' ? 'today-row__pill--ok' : (status === 'atrasado' ? 'today-row__pill--danger' : 'today-row__pill--warn');
        return `
          <div class="today-row" data-cli-id="${client.id}">
            <span class="today-row__time">${escapeHTML(time || '—')}</span>
            <div>
              <div class="today-row__name">${escapeHTML(client.name)}</div>
              <div class="today-row__meta">${escapeHTML(client.objective || '')} · ${escapeHTML(client.level || '')}</div>
            </div>
            <span class="today-row__pill ${pillCls}">${escapeHTML(status)}</span>
          </div>`;
      }).join('');
      tc.querySelectorAll('.today-row').forEach(r => {
        r.addEventListener('click', () => openClientDetailModal(r.dataset.cliId));
      });
    }

    const exp = expectedThisMonth();
    const rec = receivedThisMonth();
    const pend = exp - rec;
    $('#pay-expected').textContent = fmt(exp);
    $('#pay-received').textContent = fmt(rec);
    $('#pay-pending').textContent = fmt(pend);
    const pct = exp > 0 ? clamp((rec / exp) * 100, 0, 100) : 0;
    const bar = $('#pay-bar');
    bar.style.width = pct + '%';
    bar.parentElement.classList.remove('bar--ok', 'bar--warn', 'bar--fire');
    if (pct >= 80) bar.parentElement.classList.add('bar--ok');
    else if (pct < 50 && exp > 0) bar.parentElement.classList.add('bar--fire');
    const lc = lateCount();
    $('#pay-sub').textContent = lc > 0 ? (lc + ' cliente' + (lc > 1 ? 's' : '') + ' atrasado' + (lc > 1 ? 's' : '')) : 'Cobranza al día.';

    renderSysCards();
  }

  function renderSysCards() {
    const total = STATE.clients.length;
    const active = activeClients().length;
    $('#cli-status').textContent = active;
    $('#cli-line').textContent = total === 0 ? 'Sin clientes registrados.' : (active + ' activo' + (active !== 1 ? 's' : '') + ' de ' + total);
    $('#cli-bar').style.width = total > 0 ? Math.round((active / total) * 100) + '%' : '0%';

    const lc = lateCount();
    const pagCard = $('.syscard[data-goto="pagos"]');
    pagCard.classList.remove('is-ok', 'is-warn', 'is-danger');
    if (active === 0) {
      $('#pag-status').textContent = '—';
      $('#pag-line').textContent = 'Sin clientes activos.';
      $('#pag-bar').style.width = '0%';
    } else if (lc === 0) {
      pagCard.classList.add('is-ok');
      $('#pag-status').textContent = '0';
      $('#pag-line').textContent = 'Cobranza al día.';
      $('#pag-bar').style.width = '100%';
    } else {
      pagCard.classList.add('is-danger');
      $('#pag-status').textContent = lc;
      $('#pag-line').textContent = 'Atrasados detectados.';
      $('#pag-bar').style.width = clamp(100 - (lc / Math.max(1, active)) * 100, 0, 100) + '%';
    }

    const hp = habitsTodayPct();
    const items = STATE.habitsByDate[todayKey()].items;
    const done = items.filter(x => x.done).length;
    $('#hab-status').textContent = done + '/' + items.length;
    let line = 'Sin marcar.';
    if (hp === 1) line = 'Día completo. Disciplina ejecutada.';
    else if (hp >= 0.5) line = 'Avanzando. La inercia se rinde.';
    else if (hp > 0) line = 'Algo es algo.';
    $('#hab-line').textContent = line;
    $('#hab-bar').style.width = (hp * 100) + '%';
    const habCard = $('.syscard[data-goto="habitos"]');
    habCard.classList.remove('is-ok', 'is-warn', 'is-danger');
    if (hp === 1) habCard.classList.add('is-ok');
    else if (hp < 0.3) habCard.classList.add('is-warn');

    const motoCard = $('.syscard[data-goto="r3"]');
    motoCard.classList.remove('is-ok', 'is-warn', 'is-danger');
    const status = computeMotoStatus();
    $('#moto-status').textContent = status.label;
    $('#moto-line').textContent = status.line;
    $('#moto-bar').style.width = status.pct + '%';
    if (status.level === 'ok') motoCard.classList.add('is-ok');
    if (status.level === 'warn') motoCard.classList.add('is-warn');
    if (status.level === 'danger') motoCard.classList.add('is-danger');
  }

  function computeMotoStatus() {
    const entries = STATE.moto.entries;
    if (!entries.length) return { label: 'Sin datos', line: 'Aún no hay registros.', pct: 40, level: 'warn' };
    const lastFuel = entries.filter(e => e.type === 'combustible').sort((a, b) => b.createdAt - a.createdAt)[0];
    const lastOil = entries.filter(e => e.type === 'aceite').sort((a, b) => b.createdAt - a.createdAt)[0];
    const dF = lastFuel ? Math.floor((Date.now() - lastFuel.createdAt) / 86400000) : 999;
    const dO = lastOil ? Math.floor((Date.now() - lastOil.createdAt) / 86400000) : 999;
    let pct = 100, level = 'ok', label = 'Operativa', line = 'La máquina respira.';
    if (dF > 14 || dO > 90) { pct = 65; level = 'warn'; label = 'Revisar pronto'; line = 'Combustible o aceite cerca del límite.'; }
    if (dF > 30 || dO > 180) { pct = 35; level = 'danger'; label = 'Atención urgente'; line = 'La R3 exige mantención.'; }
    return { label, line, pct, level };
  }

  // ============================================================
  // METRICS modals (energía, sueño, agua)
  // ============================================================
  function openEnergyModal() {
    ensureMetricsToday();
    const cur = STATE.dailyMetrics[todayKey()].energy;
    const html = `
      <p style="color:var(--text-dim); font-size:13px;">¿Cómo viene la energía hoy?</p>
      <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:8px; margin-top:10px;">
        ${[1, 2, 3, 4, 5].map(n => `<button class="cta cta--small" data-energy="${n}" type="button" style="${cur === n ? 'background:rgba(0,184,255,0.35);' : ''}">${n}</button>`).join('')}
      </div>
      <p class="hint" style="text-align:center;margin-top:12px;">1 = funcionando con voluntad · 5 = listo para la guerra</p>`;
    openModal('Energía hoy', html, (root) => {
      root.querySelectorAll('[data-energy]').forEach(b => {
        b.addEventListener('click', () => {
          STATE.dailyMetrics[todayKey()].energy = Number(b.dataset.energy);
          saveState(); closeModal(); toast('Energía registrada.', 'ok'); renderAll();
        });
      });
    });
  }
  function openSleepModal() {
    ensureMetricsToday();
    const cur = STATE.dailyMetrics[todayKey()].sleep;
    const html = `
      <label class="field">
        <span>Horas de sueño anoche</span>
        <input type="number" id="sleep-input" min="0" max="14" step="0.5" value="${cur != null ? cur : 7}"/>
      </label>
      <button class="cta" id="save-sleep" type="button">GUARDAR</button>`;
    openModal('Sueño', html, (root) => {
      $('#save-sleep', root).addEventListener('click', () => {
        const v = Number($('#sleep-input', root).value);
        if (isNaN(v) || v < 0) { toast('Valor inválido.', 'fire'); return; }
        STATE.dailyMetrics[todayKey()].sleep = v;
        saveState(); closeModal(); toast('Sueño registrado.', 'ok'); renderAll();
      });
    });
  }
  function addWaterGlass() {
    ensureNutritionToday();
    STATE.nutritionByDate[todayKey()].water += 1;
    saveState();
    toast('Agua tomada. El cuerpo agradece esta rareza evolutiva.', 'ok');
    renderAll();
  }

  // ============================================================
  // RENDER: CLIENTES
  // ============================================================
  function renderClientes() {
    const filter = STATE.ui.cliFilter || 'todos';
    $$('[data-cli-filter]').forEach(b => b.classList.toggle('is-active', b.dataset.cliFilter === filter));
    const search = ($('#cli-search') ? $('#cli-search').value : (STATE.ui.cliSearch || '')).toLowerCase().trim();

    let list = STATE.clients.slice();
    if (filter === 'activo') list = list.filter(c => c.status === 'activo');
    if (filter === 'pendiente') list = list.filter(c => c.status === 'pendiente');
    if (filter === 'atrasado') list = list.filter(c => isClientLate(c));
    if (search) list = list.filter(c => (c.name || '').toLowerCase().includes(search));
    list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

    const cont = $('#clients-list');
    if (!list.length) {
      cont.innerHTML = '<div class="list-empty"><div class="list-empty__title">Sin clientes acá.</div><div class="list-empty__sub">Agrega uno. El box no se llena solo.</div></div>';
      return;
    }

    cont.innerHTML = list.map(c => {
      const ps = clientPaymentStatusThisMonth(c.id);
      const pc = ps === 'al día' ? 'tag--ok' : (ps === 'atrasado' ? 'tag--danger' : 'tag--warn');
      const sched = (c.schedule || []).map(s => DAYS_SHORT[Number(s.day)] + ' ' + (s.time || '')).join(' · ');
      return `
        <article class="item" data-id="${c.id}">
          <div class="item__main">
            <div class="item__title">${escapeHTML(c.name)}</div>
            <div class="item__meta">
              <span class="tag tag--accent">${escapeHTML(c.objective || '—')}</span>
              <span class="tag">${escapeHTML(c.level || '—')}</span>
              <span class="tag ${pc}">${escapeHTML(ps)}</span>
              <span class="tag">${fmt(c.fee)}</span>
            </div>
            ${sched ? `<div class="item__notes">${escapeHTML(sched)}</div>` : ''}
            ${c.restrictions ? `<div class="item__notes"><strong style="color:var(--warn);font-family:var(--font-mono);font-size:10.5px;letter-spacing:0.16em;">RESTRICCIONES ▸</strong> ${escapeHTML(c.restrictions)}</div>` : ''}
            ${c.notes ? `<div class="item__notes">${escapeHTML(c.notes)}</div>` : ''}
          </div>
          <div class="item__actions">
            <button class="iconbtn iconbtn--ok" data-pay-cli type="button" aria-label="Registrar pago">$</button>
            <div style="display:flex; gap:6px;">
              <button class="iconbtn" data-edit-cli type="button" aria-label="Editar">✎</button>
              <button class="iconbtn iconbtn--danger" data-del-cli type="button" aria-label="Eliminar">✕</button>
            </div>
          </div>
        </article>`;
    }).join('');

    cont.querySelectorAll('[data-edit-cli]').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); openClientModal(b.closest('.item').dataset.id); });
    });
    cont.querySelectorAll('[data-del-cli]').forEach(b => {
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = b.closest('.item').dataset.id;
        const ok = await confirmAsync('¿Eliminar cliente, sus rutinas y sus pagos?', { ok: 'Eliminar' });
        if (!ok) return;
        STATE.clients = STATE.clients.filter(x => x.id !== id);
        STATE.routines = STATE.routines.filter(r => r.clientId !== id);
        STATE.payments = STATE.payments.filter(p => p.clientId !== id);
        saveState(); toast('Cliente eliminado.'); renderAll();
      });
    });
    cont.querySelectorAll('[data-pay-cli]').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); openPaymentModal(null, b.closest('.item').dataset.id); });
    });
  }

  function openClientModal(editId) {
    const editing = editId ? clientById(editId) : null;
    const sched = editing ? JSON.parse(JSON.stringify(editing.schedule || [])) : [];

    const renderSchedRows = () => sched.map((s, i) => `
      <div class="sched-row" data-sched-i="${i}">
        <select data-sched-day>
          ${DAYS_LABELS.map((lbl, di) => `<option value="${di}" ${Number(s.day) === di ? 'selected' : ''}>${lbl}</option>`).join('')}
        </select>
        <input type="time" data-sched-time value="${escapeHTML(s.time || '')}"/>
        <button class="iconbtn iconbtn--danger" data-sched-del type="button" aria-label="Eliminar">✕</button>
      </div>`).join('');

    const html = `
      <div class="form">
        <label class="field">
          <span>Nombre</span>
          <input type="text" name="name" required value="${escapeHTML(editing ? editing.name : '')}"/>
        </label>
        <div class="field-row">
          <label class="field">
            <span>Objetivo</span>
            <select name="objective">
              ${CLIENT_OBJECTIVES.map(o => `<option value="${o}" ${editing && editing.objective === o ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>Nivel</span>
            <select name="level">
              ${CLIENT_LEVELS.map(l => `<option value="${l}" ${editing && editing.level === l ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="field-row">
          <label class="field">
            <span>Frec. semanal</span>
            <input type="number" name="frequency" min="1" max="7" value="${editing ? (editing.frequency || 3) : 3}"/>
          </label>
          <label class="field">
            <span>Cuota mensual</span>
            <input type="number" name="fee" min="0" step="1000" value="${editing ? editing.fee : (STATE.config.defaultFee || 50000)}"/>
          </label>
        </div>
        <div class="field">
          <span>Estado</span>
          <div class="radios">
            ${CLIENT_STATUS.map(s => `<label><input type="radio" name="status" value="${s}" ${(editing && editing.status === s) || (!editing && s === 'activo') ? 'checked' : ''}/>${s}</label>`).join('')}
          </div>
        </div>
        <label class="field">
          <span>Lesiones / restricciones</span>
          <textarea name="restrictions" rows="2">${escapeHTML(editing ? (editing.restrictions || '') : '')}</textarea>
        </label>
        <label class="field">
          <span>Notas rápidas</span>
          <textarea name="notes" rows="2">${escapeHTML(editing ? (editing.notes || '') : '')}</textarea>
        </label>
        <div class="field">
          <span>Horarios (día + hora)</span>
          <div id="sched-rows" class="schedule-editor">${renderSchedRows()}</div>
          <button class="cta cta--small" id="add-sched" type="button" style="margin-top:8px; width:100%;">+ Agregar horario</button>
        </div>
        <button class="cta" data-save type="button">${editing ? 'GUARDAR CAMBIOS' : 'CREAR CLIENTE'}</button>
      </div>`;

    openModal(editing ? 'Editar cliente' : 'Nuevo cliente', html, (root) => {
      const cont = $('#sched-rows', root);
      const refresh = () => { cont.innerHTML = renderSchedRows(); attach(); };
      const attach = () => {
        cont.querySelectorAll('[data-sched-del]').forEach(b => b.addEventListener('click', () => {
          sched.splice(Number(b.closest('.sched-row').dataset.schedI), 1); refresh();
        }));
        cont.querySelectorAll('[data-sched-day]').forEach(s => s.addEventListener('change', () => {
          sched[Number(s.closest('.sched-row').dataset.schedI)].day = Number(s.value);
        }));
        cont.querySelectorAll('[data-sched-time]').forEach(s => s.addEventListener('change', () => {
          sched[Number(s.closest('.sched-row').dataset.schedI)].time = s.value;
        }));
      };
      attach();
      $('#add-sched', root).addEventListener('click', () => { sched.push({ day: 0, time: '18:00' }); refresh(); });

      $('[data-save]', root).addEventListener('click', () => {
        const name = root.querySelector('[name=name]').value.trim();
        if (!name) { toast('Falta el nombre.', 'fire'); return; }
        const data = {
          name,
          objective: root.querySelector('[name=objective]').value,
          level: root.querySelector('[name=level]').value,
          frequency: Number(root.querySelector('[name=frequency]').value) || 3,
          fee: Number(root.querySelector('[name=fee]').value) || 0,
          status: root.querySelector('[name=status]:checked').value,
          restrictions: root.querySelector('[name=restrictions]').value.trim(),
          notes: root.querySelector('[name=notes]').value.trim(),
          schedule: sched.slice()
        };
        if (editing) Object.assign(editing, data);
        else STATE.clients.push(Object.assign({ id: uid(), createdAt: Date.now() }, data));
        saveState(); closeModal();
        toast(editing ? 'Cliente actualizado.' : 'Cliente registrado.', 'ok');
        renderAll();
      });
    });
  }

  function openClientDetailModal(id) {
    const c = clientById(id);
    if (!c) return;
    const status = clientPaymentStatusThisMonth(id);
    const sched = (c.schedule || []).map(s => DAYS_LABELS[Number(s.day)] + ' ' + (s.time || '')).join(' · ');
    const ruts = routinesByClient(id);
    const html = `
      <div class="form">
        <div class="kv">
          <div class="kv__row" style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed rgba(255,255,255,0.06);"><span style="color:var(--text-dim);">Objetivo</span><strong>${escapeHTML(c.objective || '—')}</strong></div>
          <div class="kv__row" style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed rgba(255,255,255,0.06);"><span style="color:var(--text-dim);">Nivel</span><strong>${escapeHTML(c.level || '—')}</strong></div>
          <div class="kv__row" style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed rgba(255,255,255,0.06);"><span style="color:var(--text-dim);">Frecuencia</span><strong>${c.frequency || '—'}× / sem</strong></div>
          <div class="kv__row" style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed rgba(255,255,255,0.06);"><span style="color:var(--text-dim);">Cuota</span><strong>${fmt(c.fee)}</strong></div>
          <div class="kv__row" style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed rgba(255,255,255,0.06);"><span style="color:var(--text-dim);">Pago mes</span><strong style="color:${status === 'al día' ? 'var(--ok)' : (status === 'atrasado' ? 'var(--danger)' : 'var(--warn)')};">${escapeHTML(status)}</strong></div>
          <div class="kv__row" style="display:flex;justify-content:space-between;padding:8px 0;"><span style="color:var(--text-dim);">Rutinas</span><strong>${ruts.length}</strong></div>
        </div>
        ${sched ? `<p class="hint">${escapeHTML(sched)}</p>` : ''}
        ${c.restrictions ? `<p class="item__notes" style="background:rgba(255,180,0,0.06);padding:10px;border-radius:8px;border:1px solid rgba(255,180,0,0.3);"><strong style="color:var(--warn);">Restricciones:</strong> ${escapeHTML(c.restrictions)}</p>` : ''}
        ${c.notes ? `<p class="item__notes">${escapeHTML(c.notes)}</p>` : ''}
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <button class="cta cta--ghost" id="edit-cli" type="button">EDITAR</button>
          <button class="cta cta--ok" id="pay-cli" type="button">+ PAGO</button>
        </div>
        <button class="cta" id="rut-cli" type="button">VER RUTINAS</button>
      </div>`;
    openModal(c.name, html, (root) => {
      $('#edit-cli', root).addEventListener('click', () => { closeModal(); openClientModal(id); });
      $('#pay-cli', root).addEventListener('click', () => { closeModal(); openPaymentModal(null, id); });
      $('#rut-cli', root).addEventListener('click', () => {
        closeModal();
        STATE.ui.rutCliFilter = id;
        saveState();
        navTo('rutinas');
      });
    });
  }

  // ============================================================
  // RENDER: RUTINAS
  // ============================================================
  function renderRutinas() {
    const sel = $('#rut-cli-filter');
    if (sel) {
      const cur = STATE.ui.rutCliFilter || '';
      sel.innerHTML = '<option value="">Todos los clientes</option>' +
        STATE.clients.map(c => `<option value="${c.id}" ${cur === c.id ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('');
    }
    const filterId = STATE.ui.rutCliFilter;
    let list = STATE.routines.slice();
    if (filterId) list = list.filter(r => r.clientId === filterId);
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const cont = $('#routines-list');
    if (!list.length) {
      cont.innerHTML = '<div class="list-empty"><div class="list-empty__title">Sin rutinas.</div><div class="list-empty__sub">Programa el trabajo. El cuerpo necesita instrucciones.</div></div>';
      return;
    }
    cont.innerHTML = list.map(r => {
      const cli = clientById(r.clientId);
      const days = (r.days || []).length;
      const totalEx = (r.days || []).reduce((s, d) => s + ((d.exercises || []).length), 0);
      return `
        <article class="item item--clickable" data-id="${r.id}">
          <div class="item__main">
            <div class="item__title">${escapeHTML(r.name)}</div>
            <div class="item__meta">
              <span class="tag tag--accent">${escapeHTML(cli ? cli.name : 'Sin cliente')}</span>
              <span class="tag">${days} día${days !== 1 ? 's' : ''}</span>
              <span class="tag">${totalEx} ej.</span>
              ${r.focus ? `<span class="tag">${escapeHTML(r.focus)}</span>` : ''}
            </div>
          </div>
          <div class="item__actions">
            <button class="iconbtn" data-edit-rut type="button" aria-label="Editar">✎</button>
            <button class="iconbtn iconbtn--danger" data-del-rut type="button" aria-label="Eliminar">✕</button>
          </div>
        </article>`;
    }).join('');

    cont.querySelectorAll('.item').forEach(it => {
      it.addEventListener('click', (e) => {
        if (e.target.closest('.iconbtn')) return;
        openRoutineDetail(it.dataset.id);
      });
    });
    cont.querySelectorAll('[data-edit-rut]').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); openRoutineModal(b.closest('.item').dataset.id); });
    });
    cont.querySelectorAll('[data-del-rut]').forEach(b => {
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = b.closest('.item').dataset.id;
        const ok = await confirmAsync('¿Eliminar esta rutina?', { ok: 'Eliminar' });
        if (!ok) return;
        STATE.routines = STATE.routines.filter(r => r.id !== id);
        saveState(); toast('Rutina eliminada.'); renderAll();
      });
    });
  }

  function openRoutineDetail(id) {
    const r = STATE.routines.find(x => x.id === id);
    if (!r) return;
    const cli = clientById(r.clientId);
    const html = `
      <div class="form">
        <p class="hint">Cliente: <strong style="color:var(--accent);">${escapeHTML(cli ? cli.name : '—')}</strong> · Foco: <strong style="color:var(--accent);">${escapeHTML(r.focus || '—')}</strong></p>
        ${(r.days || []).map((d, di) => `
          <div class="panel" style="padding:12px;">
            <div class="panel__head" style="margin-bottom:8px;"><span class="panel__eyebrow">DÍA ${di + 1} · ${escapeHTML(d.name || '')}</span></div>
            <div class="exercises-list">
              ${(d.exercises || []).map(ex => `
                <div class="exercise-row">
                  <div>
                    <div class="exercise-row__name">${escapeHTML(ex.name)}</div>
                    <div class="exercise-row__meta">
                      ${ex.sets || '?'}×${escapeHTML(ex.reps || '?')} · ${escapeHTML(ex.load || '—')} · RPE ${ex.rpe || '—'} · desc ${escapeHTML(ex.rest || '—')}
                    </div>
                    ${ex.notes ? `<div class="item__notes">${escapeHTML(ex.notes)}</div>` : ''}
                  </div>
                </div>`).join('')}
              ${!d.exercises || !d.exercises.length ? '<p class="hint">Sin ejercicios.</p>' : ''}
            </div>
          </div>`).join('')}
        <button class="cta" id="edit-rut" type="button">EDITAR RUTINA</button>
      </div>`;
    openModal(r.name, html, (root) => {
      $('#edit-rut', root).addEventListener('click', () => { closeModal(); openRoutineModal(id); });
    });
  }

  function openRoutineModal(editId) {
    if (!STATE.clients.length) { toast('Crea un cliente primero.', 'fire'); return; }

    const editing = editId ? STATE.routines.find(r => r.id === editId) : null;
    // Draft local al modal
    const draft = editing ? JSON.parse(JSON.stringify(editing)) : {
      id: uid(),
      clientId: STATE.ui.rutCliFilter || STATE.clients[0].id,
      name: '',
      focus: 'Hipertrofia',
      days: [{ name: 'Día 1', exercises: [] }],
      createdAt: Date.now()
    };

    const renderDays = () => draft.days.map((d, di) => `
      <div class="panel" style="padding:12px; margin-bottom:8px;" data-day-i="${di}">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <input type="text" data-day-name placeholder="Día ${di + 1}" value="${escapeHTML(d.name || '')}" style="flex:1;background:transparent;border:none;color:var(--accent);font-family:var(--font-display);font-weight:700;font-size:14px;letter-spacing:0.06em;text-transform:uppercase;outline:none;border-bottom:1px solid var(--border);padding:4px 0;"/>
          <button class="iconbtn iconbtn--danger" data-del-day type="button" aria-label="Eliminar día">✕</button>
        </div>
        <div class="exercises-list">
          ${(d.exercises || []).map((ex, ei) => `
            <div class="exercise-row" data-ex-i="${ei}">
              <div>
                <div class="exercise-row__name">${escapeHTML(ex.name)}</div>
                <div class="exercise-row__meta">${ex.sets || '?'}×${escapeHTML(ex.reps || '?')} · ${escapeHTML(ex.load || '—')} · RPE ${ex.rpe || '—'} · desc ${escapeHTML(ex.rest || '—')}</div>
                ${ex.notes ? `<div class="item__notes">${escapeHTML(ex.notes)}</div>` : ''}
              </div>
              <div style="display:flex; gap:6px;">
                <button class="iconbtn" data-edit-ex type="button" aria-label="Editar">✎</button>
                <button class="iconbtn iconbtn--danger" data-del-ex type="button" aria-label="Eliminar">✕</button>
              </div>
            </div>`).join('')}
        </div>
        <button class="cta cta--small" data-add-ex type="button" style="margin-top:8px; width:100%;">+ Ejercicio</button>
      </div>`).join('');

    const html = `
      <div class="form">
        <label class="field">
          <span>Nombre de la rutina</span>
          <input type="text" id="rut-name" value="${escapeHTML(draft.name)}" placeholder="ej. Push/Pull/Legs · semana 4"/>
        </label>
        <div class="field-row">
          <label class="field">
            <span>Cliente</span>
            <select id="rut-cli">
              ${STATE.clients.map(c => `<option value="${c.id}" ${draft.clientId === c.id ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>Foco</span>
            <select id="rut-focus">
              ${ROUTINE_FOCUS.map(f => `<option value="${f}" ${draft.focus === f ? 'selected' : ''}>${f}</option>`).join('')}
            </select>
          </label>
        </div>
        <div id="rut-days">${renderDays()}</div>
        <button class="cta cta--small" id="add-day" type="button" style="width:100%;">+ Agregar día</button>
        <button class="cta" id="save-rut" type="button">${editing ? 'GUARDAR CAMBIOS' : 'CREAR RUTINA'}</button>
      </div>`;

    openModal(editing ? 'Editar rutina' : 'Nueva rutina', html, (root) => {
      const refresh = () => { $('#rut-days', root).innerHTML = renderDays(); attachDayEvents(); };

      const attachDayEvents = () => {
        $$('[data-day-name]', root).forEach(inp => {
          inp.addEventListener('input', () => {
            draft.days[Number(inp.closest('[data-day-i]').dataset.dayI)].name = inp.value;
          });
        });
        $$('[data-del-day]', root).forEach(b => b.addEventListener('click', async () => {
          if (draft.days.length <= 1) { toast('Debe haber al menos 1 día.', 'fire'); return; }
          const ok = await confirmAsync('¿Eliminar este día y sus ejercicios?', { ok: 'Eliminar' });
          if (!ok) return;
          draft.days.splice(Number(b.closest('[data-day-i]').dataset.dayI), 1);
          refresh();
        }));
        $$('[data-add-ex]', root).forEach(b => b.addEventListener('click', () => {
          const i = Number(b.closest('[data-day-i]').dataset.dayI);
          openExerciseEditor(null, (ex) => {
            if (!draft.days[i].exercises) draft.days[i].exercises = [];
            draft.days[i].exercises.push(ex);
            refresh();
          });
        }));
        $$('[data-edit-ex]', root).forEach(b => b.addEventListener('click', () => {
          const di = Number(b.closest('[data-day-i]').dataset.dayI);
          const ei = Number(b.closest('[data-ex-i]').dataset.exI);
          openExerciseEditor(draft.days[di].exercises[ei], (ex) => {
            draft.days[di].exercises[ei] = ex;
            refresh();
          });
        }));
        $$('[data-del-ex]', root).forEach(b => b.addEventListener('click', () => {
          const di = Number(b.closest('[data-day-i]').dataset.dayI);
          const ei = Number(b.closest('[data-ex-i]').dataset.exI);
          draft.days[di].exercises.splice(ei, 1);
          refresh();
        }));
      };
      attachDayEvents();

      $('#add-day', root).addEventListener('click', () => {
        draft.days.push({ name: 'Día ' + (draft.days.length + 1), exercises: [] });
        refresh();
      });

      $('#save-rut', root).addEventListener('click', () => {
        const name = $('#rut-name', root).value.trim();
        if (!name) { toast('Falta el nombre.', 'fire'); return; }
        draft.name = name;
        draft.clientId = $('#rut-cli', root).value;
        draft.focus = $('#rut-focus', root).value;
        if (editing) {
          const idx = STATE.routines.findIndex(r => r.id === editing.id);
          STATE.routines[idx] = draft;
        } else {
          STATE.routines.push(draft);
        }
        saveState(); closeModal();
        toast(editing ? 'Rutina actualizada.' : 'Rutina creada.', 'ok');
        renderAll();
      });
    });
  }

  function openExerciseEditor(current, onSave) {
    const ex = current || { name: '', sets: 4, reps: '8-10', load: '', rpe: 7, rest: '90s', notes: '' };
    const html = `
      <div class="form">
        <label class="field">
          <span>Ejercicio</span>
          <input type="text" id="ex-name" value="${escapeHTML(ex.name)}" placeholder="ej. Press banca"/>
        </label>
        <div class="field-row3">
          <label class="field"><span>Series</span><input type="number" id="ex-sets" min="1" value="${ex.sets || 4}"/></label>
          <label class="field"><span>Reps</span><input type="text" id="ex-reps" value="${escapeHTML(ex.reps || '')}"/></label>
          <label class="field"><span>Carga</span><input type="text" id="ex-load" value="${escapeHTML(ex.load || '')}"/></label>
        </div>
        <div class="field-row">
          <label class="field"><span>RPE (1-10)</span><input type="number" id="ex-rpe" min="1" max="10" step="0.5" value="${ex.rpe || 7}"/></label>
          <label class="field"><span>Descanso</span><input type="text" id="ex-rest" value="${escapeHTML(ex.rest || '')}"/></label>
        </div>
        <label class="field">
          <span>Observaciones</span>
          <textarea id="ex-notes" rows="2">${escapeHTML(ex.notes || '')}</textarea>
        </label>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <button class="cta cta--ghost" id="ex-cancel" type="button">CANCELAR</button>
          <button class="cta" id="ex-save" type="button">GUARDAR</button>
        </div>
      </div>`;
    const close = openSecondaryModal(current ? 'Editar ejercicio' : 'Nuevo ejercicio', html, (root, doClose) => {
      $('#ex-cancel', root).addEventListener('click', () => doClose());
      $('#ex-save', root).addEventListener('click', () => {
        const name = $('#ex-name', root).value.trim();
        if (!name) { toast('Falta el nombre.', 'fire'); return; }
        onSave({
          name,
          sets: Number($('#ex-sets', root).value) || 4,
          reps: $('#ex-reps', root).value.trim(),
          load: $('#ex-load', root).value.trim(),
          rpe: Number($('#ex-rpe', root).value) || null,
          rest: $('#ex-rest', root).value.trim(),
          notes: $('#ex-notes', root).value.trim()
        });
        doClose();
      });
    });
  }

  // ============================================================
  // RENDER: PAGOS
  // ============================================================
  function renderPagos() {
    const exp = expectedThisMonth();
    const rec = receivedThisMonth();
    const pend = exp - rec;
    $('#p-active-count').textContent = activeClients().length;
    $('#p-expected').textContent = fmt(exp);
    $('#p-received').textContent = fmt(rec);
    $('#p-pending').textContent = fmt(pend);
    const pct = exp > 0 ? clamp((rec / exp) * 100, 0, 100) : 0;
    const bar = $('#p-bar');
    bar.style.width = pct + '%';
    bar.parentElement.classList.remove('bar--ok', 'bar--warn', 'bar--fire');
    if (pct >= 80) bar.parentElement.classList.add('bar--ok');
    else if (pct < 50 && exp > 0) bar.parentElement.classList.add('bar--fire');

    const filter = STATE.ui.pagFilter || 'mes';
    $$('[data-pag-filter]').forEach(b => b.classList.toggle('is-active', b.dataset.pagFilter === filter));

    let list = STATE.payments.slice();
    const mk = monthKey();
    if (filter === 'mes') list = list.filter(p => p.month === mk);
    if (filter === 'atrasados') list = list.filter(p => p.status === 'atrasado');
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const cont = $('#payments-list');
    if (!list.length) {
      cont.innerHTML = '<div class="list-empty"><div class="list-empty__title">Sin pagos.</div><div class="list-empty__sub">Registra el primero cuando entre.</div></div>';
      return;
    }

    cont.innerHTML = list.map(p => {
      const cli = clientById(p.clientId);
      const sc = p.status === 'al día' ? 'tag--ok' : (p.status === 'atrasado' ? 'tag--danger' : 'tag--warn');
      return `
        <article class="item" data-id="${p.id}">
          <div class="item__main">
            <div class="item__title">${escapeHTML(cli ? cli.name : 'Cliente eliminado')}</div>
            <div class="item__meta">
              <span class="tag ${sc}">${escapeHTML(p.status)}</span>
              <span class="tag">${escapeHTML(p.month || '—')}</span>
              ${p.paidDate ? `<span class="tag tag--accent">${escapeHTML(p.paidDate)}</span>` : ''}
            </div>
            ${p.notes ? `<div class="item__notes">${escapeHTML(p.notes)}</div>` : ''}
          </div>
          <div class="item__actions">
            <span class="item__amount">${fmt(p.amount)}</span>
            <div style="display:flex; gap:6px;">
              <button class="iconbtn" data-edit-pay type="button" aria-label="Editar">✎</button>
              <button class="iconbtn iconbtn--danger" data-del-pay type="button" aria-label="Eliminar">✕</button>
            </div>
          </div>
        </article>`;
    }).join('');

    cont.querySelectorAll('[data-edit-pay]').forEach(b => b.addEventListener('click', () => openPaymentModal(b.closest('.item').dataset.id)));
    cont.querySelectorAll('[data-del-pay]').forEach(b => {
      b.addEventListener('click', async () => {
        const id = b.closest('.item').dataset.id;
        const ok = await confirmAsync('¿Eliminar este pago?', { ok: 'Eliminar' });
        if (!ok) return;
        STATE.payments = STATE.payments.filter(x => x.id !== id);
        saveState(); toast('Pago eliminado.'); renderAll();
      });
    });
  }

  function openPaymentModal(editId, defaultClientId) {
    if (!STATE.clients.length) { toast('Crea un cliente primero.', 'fire'); return; }
    const editing = editId ? STATE.payments.find(p => p.id === editId) : null;
    const cliId = editing ? editing.clientId : (defaultClientId || STATE.clients[0].id);
    const cli = clientById(cliId);
    const html = `
      <div class="form">
        <label class="field">
          <span>Cliente</span>
          <select name="clientId">
            ${STATE.clients.map(c => `<option value="${c.id}" ${cliId === c.id ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('')}
          </select>
        </label>
        <div class="field-row">
          <label class="field">
            <span>Monto (CLP)</span>
            <input type="number" name="amount" min="0" step="1000" value="${editing ? editing.amount : (cli ? cli.fee : STATE.config.defaultFee)}"/>
          </label>
          <label class="field">
            <span>Mes</span>
            <input type="month" name="month" value="${editing ? editing.month : monthKey()}"/>
          </label>
        </div>
        <div class="field">
          <span>Estado</span>
          <div class="radios">
            ${PAYMENT_STATUS.map(s => `<label><input type="radio" name="status" value="${s}" ${(editing && editing.status === s) || (!editing && s === 'al día') ? 'checked' : ''}/>${s}</label>`).join('')}
          </div>
        </div>
        <label class="field">
          <span>Fecha de pago</span>
          <input type="date" name="paidDate" value="${editing ? (editing.paidDate || '') : todayKey()}"/>
        </label>
        <label class="field">
          <span>Notas</span>
          <textarea name="notes" rows="2">${escapeHTML(editing ? (editing.notes || '') : '')}</textarea>
        </label>
        <button class="cta" data-save type="button">${editing ? 'GUARDAR CAMBIOS' : 'REGISTRAR PAGO'}</button>
      </div>`;
    openModal(editing ? 'Editar pago' : 'Nuevo pago', html, (root) => {
      $('[data-save]', root).addEventListener('click', () => {
        const data = {
          clientId: root.querySelector('[name=clientId]').value,
          amount: Number(root.querySelector('[name=amount]').value) || 0,
          month: root.querySelector('[name=month]').value,
          status: root.querySelector('[name=status]:checked').value,
          paidDate: root.querySelector('[name=paidDate]').value,
          notes: root.querySelector('[name=notes]').value.trim()
        };
        if (!data.amount) { toast('Monto inválido.', 'fire'); return; }
        if (editing) Object.assign(editing, data);
        else STATE.payments.push(Object.assign({ id: uid(), createdAt: Date.now() }, data));
        saveState(); closeModal();
        toast(editing ? 'Pago actualizado.' : 'Pago registrado.', 'ok');
        renderAll();
      });
    });
  }

  // ============================================================
  // RENDER: BOX MODE
  // ============================================================
  function renderBoxMode() {
    let day = STATE.ui.boxDay;
    if (day == null) day = dayOfWeek();
    $$('[data-box-day]').forEach(b => b.classList.toggle('is-active', Number(b.dataset.boxDay) === day));
    $('#box-sub').textContent = DAYS_LABELS[day] + ' · agenda táctica';

    const list = todayClients(day);
    const cont = $('#box-list');
    if (!list.length) {
      cont.innerHTML = '<div class="list-empty"><div class="list-empty__title">Sin clientes este día.</div><div class="list-empty__sub">Día libre. La R3 te llama.</div></div>';
      return;
    }
    cont.innerHTML = list.map(({ client, time }) => {
      const status = clientPaymentStatusThisMonth(client.id);
      const sc = status === 'al día' ? 'tag--ok' : (status === 'atrasado' ? 'tag--danger' : 'tag--warn');
      const ruts = routinesByClient(client.id);
      const last = ruts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
      return `
        <article class="item item--clickable" data-cli-id="${client.id}">
          <div class="item__main">
            <div class="item__title">${escapeHTML(time || '—')} · ${escapeHTML(client.name)}</div>
            <div class="item__meta">
              <span class="tag tag--accent">${escapeHTML(client.objective || '—')}</span>
              <span class="tag">${escapeHTML(client.level || '—')}</span>
              <span class="tag ${sc}">${escapeHTML(status)}</span>
              ${last ? `<span class="tag">Rutina: ${escapeHTML(last.name)}</span>` : '<span class="tag tag--warn">Sin rutina</span>'}
            </div>
            ${client.restrictions ? `<div class="item__notes"><strong style="color:var(--warn);font-family:var(--font-mono);font-size:10.5px;letter-spacing:0.16em;">RESTRICCIONES ▸</strong> ${escapeHTML(client.restrictions)}</div>` : ''}
            ${client.notes ? `<div class="item__notes">${escapeHTML(client.notes)}</div>` : ''}
          </div>
        </article>`;
    }).join('');
    cont.querySelectorAll('.item').forEach(it => {
      it.addEventListener('click', () => openClientDetailModal(it.dataset.cliId));
    });
  }

  // ============================================================
  // RENDER: R3
  // ============================================================
  function renderR3() {
    const tab = STATE.ui.r3Tab || 'bitacora';
    $$('[data-r3-tab]').forEach(b => b.classList.toggle('is-active', b.dataset.r3Tab === tab));
    $$('[data-r3-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.r3Pane !== tab));

    const status = computeMotoStatus();
    $('#moto-state-text').textContent = status.label.toLowerCase();

    const lastFuel = STATE.moto.entries.filter(e => e.type === 'combustible').sort((a, b) => b.createdAt - a.createdAt)[0];
    const lastKm = STATE.moto.entries.filter(e => e.type === 'km').sort((a, b) => b.createdAt - a.createdAt)[0];
    const lastOil = STATE.moto.entries.filter(e => e.type === 'aceite').sort((a, b) => b.createdAt - a.createdAt)[0];
    $('#r3-km').textContent = lastKm ? Number(lastKm.value).toLocaleString('es-CL') : '—';
    $('#r3-fuel').textContent = lastFuel ? timeAgo(lastFuel.createdAt) : '—';
    $('#r3-oil').textContent = lastOil ? timeAgo(lastOil.createdAt) : '—';

    const mk = monthKey();
    const spent = STATE.moto.entries
      .filter(e => e.amount && new Date(e.createdAt).toISOString().slice(0, 7) === mk)
      .reduce((s, e) => s + Number(e.amount), 0);
    const upgSpent = STATE.moto.upgrades
      .filter(u => u.cost && u.createdAt && new Date(u.createdAt).toISOString().slice(0, 7) === mk)
      .reduce((s, u) => s + Number(u.cost), 0);
    $('#r3-spent').textContent = fmt(spent + upgSpent);

    if (tab === 'bitacora') renderR3Log();
    if (tab === 'upgrades') renderR3Upgrades();
    if (tab === 'rutas') renderR3Routes();
  }

  function renderR3Log() {
    const cont = $('#r3-log');
    if (!STATE.moto.entries.length) {
      cont.innerHTML = '<div class="list-empty"><div class="list-empty__title">Sin registros.</div><div class="list-empty__sub">La máquina espera.</div></div>';
      return;
    }
    const sorted = STATE.moto.entries.slice().sort((a, b) => b.createdAt - a.createdAt);
    cont.innerHTML = sorted.map(e => `
      <article class="item" data-id="${e.id}">
        <div class="item__main">
          <div class="item__title">${escapeHTML(R3_TYPES[e.type] || e.type)}</div>
          <div class="item__meta">
            ${e.value ? `<span class="tag tag--accent">${escapeHTML(String(e.value))}</span>` : ''}
            ${e.amount ? `<span class="tag">${fmt(e.amount)}</span>` : ''}
            <span class="tag">${fmtDate(e.createdAt)}</span>
          </div>
          ${e.notes ? `<div class="item__notes">${escapeHTML(e.notes)}</div>` : ''}
        </div>
        <div class="item__actions">
          <button class="iconbtn iconbtn--danger" data-del-r3 type="button" aria-label="Eliminar">✕</button>
        </div>
      </article>`).join('');
    cont.querySelectorAll('[data-del-r3]').forEach(b => {
      b.addEventListener('click', async () => {
        const id = b.closest('.item').dataset.id;
        const ok = await confirmAsync('¿Eliminar registro?', { ok: 'Eliminar' });
        if (!ok) return;
        STATE.moto.entries = STATE.moto.entries.filter(x => x.id !== id);
        saveState(); toast('Registro eliminado.'); renderAll();
      });
    });
  }

  function renderR3Upgrades() {
    const cont = $('#r3-upgrades');
    if (!STATE.moto.upgrades.length) {
      cont.innerHTML = '<div class="list-empty"><div class="list-empty__title">Sin upgrades.</div><div class="list-empty__sub">La fantasía es legal.</div></div>';
      return;
    }
    cont.innerHTML = STATE.moto.upgrades.map(u => {
      const sc = u.status === 'instalado' ? 'tag--ok' : (u.status === 'comprado' ? 'tag--warn' : 'tag--accent');
      return `
        <article class="item" data-id="${u.id}">
          <div class="item__main">
            <div class="item__title">${escapeHTML(u.name)}</div>
            <div class="item__meta">
              <span class="tag ${sc}">${escapeHTML(u.status)}</span>
              ${u.cost ? `<span class="tag">${fmt(u.cost)}</span>` : ''}
            </div>
            ${u.notes ? `<div class="item__notes">${escapeHTML(u.notes)}</div>` : ''}
          </div>
          <div class="item__actions">
            <button class="iconbtn" data-edit-up type="button" aria-label="Editar">✎</button>
            <button class="iconbtn iconbtn--danger" data-del-up type="button" aria-label="Eliminar">✕</button>
          </div>
        </article>`;
    }).join('');
    cont.querySelectorAll('[data-edit-up]').forEach(b => b.addEventListener('click', () => openUpgradeModal(b.closest('.item').dataset.id)));
    cont.querySelectorAll('[data-del-up]').forEach(b => {
      b.addEventListener('click', async () => {
        const id = b.closest('.item').dataset.id;
        const ok = await confirmAsync('¿Eliminar upgrade?', { ok: 'Eliminar' });
        if (!ok) return;
        STATE.moto.upgrades = STATE.moto.upgrades.filter(x => x.id !== id);
        saveState(); toast('Upgrade eliminado.'); renderAll();
      });
    });
  }

  function renderR3Routes() {
    const cont = $('#r3-routes');
    if (!STATE.moto.routes.length) {
      cont.innerHTML = '<div class="list-empty"><div class="list-empty__title">Sin rutas.</div><div class="list-empty__sub">La carretera espera.</div></div>';
      return;
    }
    const sorted = STATE.moto.routes.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    cont.innerHTML = sorted.map(r => `
      <article class="item" data-id="${r.id}">
        <div class="item__main">
          <div class="item__title">${escapeHTML(r.name)}</div>
          <div class="item__meta">
            ${r.date ? `<span class="tag tag--accent">${escapeHTML(r.date)}</span>` : ''}
            ${r.distance ? `<span class="tag">${escapeHTML(String(r.distance))} km</span>` : ''}
          </div>
          ${r.notes ? `<div class="item__notes">${escapeHTML(r.notes)}</div>` : ''}
        </div>
        <div class="item__actions">
          <button class="iconbtn iconbtn--danger" data-del-rt type="button" aria-label="Eliminar">✕</button>
        </div>
      </article>`).join('');
    cont.querySelectorAll('[data-del-rt]').forEach(b => {
      b.addEventListener('click', async () => {
        const id = b.closest('.item').dataset.id;
        const ok = await confirmAsync('¿Eliminar ruta?', { ok: 'Eliminar' });
        if (!ok) return;
        STATE.moto.routes = STATE.moto.routes.filter(x => x.id !== id);
        saveState(); toast('Ruta eliminada.'); renderAll();
      });
    });
  }

  function openR3AddModal(type) {
    const label = R3_TYPES[type] || type;
    const isKm = type === 'km';
    const isFuel = type === 'combustible';
    const valLabel = isKm ? 'Kilometraje (km)' : (isFuel ? 'Litros / detalle' : 'Detalle');
    const showAmount = !isKm;
    const html = `
      <div class="form">
        <label class="field">
          <span>${valLabel}</span>
          <input type="${isKm ? 'number' : 'text'}" name="value"/>
        </label>
        ${showAmount ? `<label class="field"><span>Costo (CLP)</span><input type="number" name="amount" min="0" step="500"/></label>` : ''}
        <label class="field">
          <span>Notas</span>
          <textarea name="notes" rows="2"></textarea>
        </label>
        <button class="cta" data-save type="button">REGISTRAR</button>
      </div>`;
    openModal('+ ' + label, html, (root) => {
      $('[data-save]', root).addEventListener('click', () => {
        const value = root.querySelector('[name=value]').value.trim();
        const amount = showAmount ? (Number(root.querySelector('[name=amount]').value) || 0) : 0;
        const notes = root.querySelector('[name=notes]').value.trim();
        STATE.moto.entries.push({ id: uid(), type, value, amount, notes, createdAt: Date.now() });
        saveState(); closeModal(); toast(label + ' registrado.', 'ok'); renderAll();
      });
    });
  }

  function openUpgradeModal(editId) {
    const editing = editId ? STATE.moto.upgrades.find(u => u.id === editId) : null;
    const html = `
      <div class="form">
        <label class="field">
          <span>Upgrade</span>
          <input type="text" name="name" required value="${escapeHTML(editing ? editing.name : '')}" placeholder="ej. Escape Akrapovic, slider, etc."/>
        </label>
        <div class="field">
          <span>Estado</span>
          <div class="radios">
            ${UPGRADE_STATUS.map(s => `<label><input type="radio" name="status" value="${s}" ${(editing && editing.status === s) || (!editing && s === 'planeado') ? 'checked' : ''}/>${s}</label>`).join('')}
          </div>
        </div>
        <label class="field">
          <span>Costo (CLP)</span>
          <input type="number" name="cost" min="0" step="1000" value="${editing ? (editing.cost || '') : ''}"/>
        </label>
        <label class="field">
          <span>Notas</span>
          <textarea name="notes" rows="2">${escapeHTML(editing ? (editing.notes || '') : '')}</textarea>
        </label>
        <button class="cta" data-save type="button">${editing ? 'GUARDAR CAMBIOS' : 'AGREGAR UPGRADE'}</button>
      </div>`;
    openModal(editing ? 'Editar upgrade' : 'Nuevo upgrade', html, (root) => {
      $('[data-save]', root).addEventListener('click', () => {
        const name = root.querySelector('[name=name]').value.trim();
        if (!name) { toast('Falta el nombre.', 'fire'); return; }
        const data = {
          name,
          status: root.querySelector('[name=status]:checked').value,
          cost: Number(root.querySelector('[name=cost]').value) || 0,
          notes: root.querySelector('[name=notes]').value.trim()
        };
        if (editing) Object.assign(editing, data);
        else STATE.moto.upgrades.push(Object.assign({ id: uid(), createdAt: Date.now() }, data));
        saveState(); closeModal(); toast(editing ? 'Upgrade actualizado.' : 'Upgrade agregado.', 'ok'); renderAll();
      });
    });
  }

  function openRouteModal() {
    const html = `
      <div class="form">
        <label class="field">
          <span>Nombre / destino</span>
          <input type="text" name="name" required placeholder="ej. Subida a Farellones"/>
        </label>
        <div class="field-row">
          <label class="field">
            <span>Fecha</span>
            <input type="date" name="date" value="${todayKey()}"/>
          </label>
          <label class="field">
            <span>Distancia (km)</span>
            <input type="number" name="distance" min="0" step="1"/>
          </label>
        </div>
        <label class="field">
          <span>Notas</span>
          <textarea name="notes" rows="3" placeholder="ruta, clima, hallazgos…"></textarea>
        </label>
        <button class="cta" data-save type="button">REGISTRAR RUTA</button>
      </div>`;
    openModal('Nueva ruta', html, (root) => {
      $('[data-save]', root).addEventListener('click', () => {
        const name = root.querySelector('[name=name]').value.trim();
        if (!name) { toast('Falta el nombre.', 'fire'); return; }
        STATE.moto.routes.push({
          id: uid(), name,
          date: root.querySelector('[name=date]').value,
          distance: Number(root.querySelector('[name=distance]').value) || 0,
          notes: root.querySelector('[name=notes]').value.trim(),
          createdAt: Date.now()
        });
        saveState(); closeModal(); toast('Ruta registrada.', 'ok'); renderAll();
      });
    });
  }

  // ============================================================
  // RENDER: NUTRICIÓN
  // ============================================================
  function renderNutricion() {
    ensureNutritionToday();
    const data = STATE.nutritionByDate[todayKey()];
    $('#nut-fecha').textContent = new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });

    const totalProtein = (data.meals || []).reduce((s, m) => s + (Number(m.protein) || 0), 0);
    $('#nut-prot').textContent = totalProtein;
    $('#nut-water').textContent = data.water || 0;
    $('#nut-meals').textContent = (data.meals || []).filter(m => m.type === 'comida').length;

    const sList = $('#suppl-list');
    sList.innerHTML = STATE.config.supplements.map(name => {
      const taken = !!data.suppls[name];
      return `<div class="suppl ${taken ? 'is-done' : ''}" data-suppl="${escapeHTML(name)}"><span class="suppl__check"></span><span class="suppl__lbl">${escapeHTML(name)}</span></div>`;
    }).join('');
    sList.querySelectorAll('.suppl').forEach(s => {
      s.addEventListener('click', () => {
        const name = s.dataset.suppl;
        data.suppls[name] = !data.suppls[name];
        saveState();
        if (data.suppls[name]) {
          if (name === 'Creatina') toast('Creatina registrada. El músculo aplaude en silencio.', 'ok');
          else toast(name + ' registrado.', 'ok');
        }
        renderAll();
      });
    });

    const log = $('#nut-log');
    if (!data.meals.length && !data.water) {
      log.innerHTML = '<div class="list-empty"><div class="list-empty__title">Sin registros aún.</div><div class="list-empty__sub">El día rinde cuenta hacia las 22:00.</div></div>';
      return;
    }
    const sorted = (data.meals || []).slice().sort((a, b) => b.ts - a.ts);
    log.innerHTML = sorted.map(m => `
      <article class="item" data-id="${m.id}">
        <div class="item__main">
          <div class="item__title">${escapeHTML(m.item)}</div>
          <div class="item__meta">
            <span class="tag tag--accent">${escapeHTML(m.type)}</span>
            ${m.protein ? `<span class="tag">${m.protein}g prot</span>` : ''}
            <span class="tag">${new Date(m.ts).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          ${m.notes ? `<div class="item__notes">${escapeHTML(m.notes)}</div>` : ''}
        </div>
        <div class="item__actions">
          <button class="iconbtn iconbtn--danger" data-del-meal type="button" aria-label="Eliminar">✕</button>
        </div>
      </article>`).join('');
    log.querySelectorAll('[data-del-meal]').forEach(b => {
      b.addEventListener('click', async () => {
        const id = b.closest('.item').dataset.id;
        const ok = await confirmAsync('¿Eliminar registro?', { ok: 'Eliminar' });
        if (!ok) return;
        data.meals = data.meals.filter(x => x.id !== id);
        saveState(); toast('Eliminado.'); renderAll();
      });
    });
  }

  function openMealModal(type) {
    const label = type === 'proteina' ? 'Proteína (shake/snack)' : 'Comida';
    const defaultProt = type === 'proteina' ? 25 : 30;
    const html = `
      <div class="form">
        <label class="field">
          <span>¿Qué comiste?</span>
          <input type="text" name="item" required placeholder="ej. Pechuga + arroz · whey + plátano"/>
        </label>
        <div class="field-row">
          <label class="field">
            <span>Proteína (g)</span>
            <input type="number" name="protein" min="0" step="1" value="${defaultProt}"/>
          </label>
          <label class="field">
            <span>Hora</span>
            <input type="time" name="time" value="${new Date().toTimeString().slice(0, 5)}"/>
          </label>
        </div>
        <label class="field">
          <span>Notas</span>
          <textarea name="notes" rows="2"></textarea>
        </label>
        <button class="cta" data-save type="button">REGISTRAR</button>
      </div>`;
    openModal('+ ' + label, html, (root) => {
      $('[data-save]', root).addEventListener('click', () => {
        const item = root.querySelector('[name=item]').value.trim();
        if (!item) { toast('Falta el detalle.', 'fire'); return; }
        const protein = Number(root.querySelector('[name=protein]').value) || 0;
        const time = root.querySelector('[name=time]').value;
        const notes = root.querySelector('[name=notes]').value.trim();
        const [h, mn] = (time || '12:00').split(':').map(Number);
        const ts = new Date(); ts.setHours(h, mn, 0, 0);
        ensureNutritionToday();
        STATE.nutritionByDate[todayKey()].meals.push({
          id: uid(), type: type === 'proteina' ? 'proteína' : 'comida', item, protein, notes, ts: ts.getTime()
        });
        saveState(); closeModal(); toast('Registrado.', 'ok'); renderAll();
      });
    });
  }

  // ============================================================
  // RENDER: HÁBITOS
  // ============================================================
  function renderHabitos() {
    ensureHabitsToday();
    const data = STATE.habitsByDate[todayKey()];
    $('#hab-fecha').textContent = new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    const list = $('#habits-list');
    list.innerHTML = data.items.map(it => `
      <li class="check ${it.done ? 'is-done' : ''}" data-id="${it.id}">
        <span class="check__box"></span>
        <span class="check__label">${escapeHTML(it.label)}</span>
      </li>`).join('');
    list.querySelectorAll('.check').forEach(li => {
      li.addEventListener('click', () => {
        const item = data.items.find(x => x.id === li.dataset.id);
        if (!item) return;
        item.done = !item.done;
        if (item.done) {
          updateHabitStreak();
          toast(COMPLETION_LINES[Math.floor(Math.random() * COMPLETION_LINES.length)], 'ok');
        }
        saveState(); renderAll();
      });
    });

    const done = data.items.filter(i => i.done).length;
    const tot = data.items.length;
    const pct = tot > 0 ? (done / tot) * 100 : 0;
    $('#habits-bar-big').style.width = pct + '%';
    let hint = 'Sin marcar. La inercia gana por ahora.';
    if (pct === 100) hint = 'Día perfecto. La disciplina cobra interés.';
    else if (pct >= 60) hint = 'Avanzando. El sistema responde.';
    else if (pct >= 20) hint = 'Algo es algo.';
    $('#habits-hint').textContent = hint;

    $('#hab-streak').textContent = STATE.stats.habitStreak;
    $('#hab-best').textContent = STATE.stats.habitBest;
    $('#hab-week').textContent = habitsThisWeekCount();
  }

  function resetHabitsToday() {
    STATE.habitsByDate[todayKey()] = {
      items: STATE.config.habitsList.map((label, i) => ({ id: 'h' + i, label, done: false }))
    };
    saveState();
  }

  // ============================================================
  // RENDER: CONFIG
  // ============================================================
  function renderConfig() {
    const f = $('#config-form');
    const c = STATE.config;
    f.elements['ownerName'].value = c.ownerName || '';
    f.elements['boxName'].value = c.boxName || '';
    f.elements['defaultFee'].value = c.defaultFee || 0;
    f.elements['payday'].value = c.payday || 5;
    f.elements['motoModel'].value = c.motoModel || '';
    f.elements['motoPlate'].value = c.motoPlate || '';
    f.elements['habitsList'].value = (c.habitsList || []).join('\n');
  }

  function saveConfig(e) {
    e.preventDefault();
    const f = e.target;
    const c = STATE.config;
    c.ownerName = f.elements['ownerName'].value.trim() || 'Brayan Morales';
    c.boxName = f.elements['boxName'].value.trim() || 'Chama Box';
    c.defaultFee = Number(f.elements['defaultFee'].value) || 0;
    c.payday = clamp(Number(f.elements['payday'].value) || 5, 1, 31);
    c.motoModel = f.elements['motoModel'].value.trim();
    c.motoPlate = f.elements['motoPlate'].value.trim();
    const habits = f.elements['habitsList'].value.split('\n').map(s => s.trim()).filter(Boolean);
    if (habits.length) c.habitsList = habits;
    saveState(); toast('Configuración guardada.', 'ok'); renderAll();
  }

  async function resetAll() {
    const ok1 = await confirmAsync('Esto borra TODO: clientes, pagos, rutinas, hábitos, nutrición, moto, configuración. ¿Seguro?', { ok: 'BORRAR TODO' });
    if (!ok1) return;
    const ok2 = await confirmAsync('Última confirmación. No hay vuelta atrás.', { ok: 'SÍ, BORRAR' });
    if (!ok2) return;
    localStorage.removeItem(STORAGE_KEY);
    STATE = defaultState();
    saveState();
    toast('Sistema reseteado.', 'ok');
    navTo('dashboard');
  }

  // ============================================================
  // EVENTS
  // ============================================================
  function bindEvents() {
    // Tab bar
    $$('.tab').forEach(t => t.addEventListener('click', () => navTo(t.dataset.tab)));

    // Drawer
    $$('.drawer__item').forEach(it => it.addEventListener('click', () => navTo(it.dataset.tab)));
    $('#drawer-close').addEventListener('click', () => {
      $('#drawer').classList.add('hidden');
      document.body.style.overflow = '';
    });
    $('#drawer').addEventListener('click', (e) => {
      if (e.target === $('#drawer')) {
        $('#drawer').classList.add('hidden');
        document.body.style.overflow = '';
      }
    });

    // data-goto delegation
    document.addEventListener('click', (e) => {
      const goto = e.target.closest('[data-goto]');
      if (goto) navTo(goto.dataset.goto);
    });

    // Modal close
    $$('[data-modal-close]').forEach(el => el.addEventListener('click', closeModal));

    // Dashboard quick metrics
    $('#m-energy').addEventListener('click', openEnergyModal);
    $('#m-sleep').addEventListener('click', openSleepModal);
    $('#m-water').addEventListener('click', addWaterGlass);

    // Clientes
    $('#btn-add-client').addEventListener('click', () => openClientModal());
    $$('[data-cli-filter]').forEach(b => b.addEventListener('click', () => {
      STATE.ui.cliFilter = b.dataset.cliFilter;
      saveState(); renderClientes();
    }));
    $('#cli-search').addEventListener('input', (e) => {
      STATE.ui.cliSearch = e.target.value;
      renderClientes();
    });

    // Rutinas
    $('#btn-add-routine').addEventListener('click', () => openRoutineModal());
    $('#rut-cli-filter').addEventListener('change', (e) => {
      STATE.ui.rutCliFilter = e.target.value;
      saveState(); renderRutinas();
    });

    // Pagos
    $('#btn-add-payment').addEventListener('click', () => openPaymentModal());
    $$('[data-pag-filter]').forEach(b => b.addEventListener('click', () => {
      STATE.ui.pagFilter = b.dataset.pagFilter;
      saveState(); renderPagos();
    }));

    // Box mode
    $$('[data-box-day]').forEach(b => b.addEventListener('click', () => {
      STATE.ui.boxDay = Number(b.dataset.boxDay);
      saveState(); renderBoxMode();
    }));

    // R3
    $$('[data-r3-tab]').forEach(b => b.addEventListener('click', () => {
      STATE.ui.r3Tab = b.dataset.r3Tab;
      saveState(); renderR3();
    }));
    $$('[data-r3-add]').forEach(b => b.addEventListener('click', () => openR3AddModal(b.dataset.r3Add)));
    $('#btn-add-upgrade').addEventListener('click', () => openUpgradeModal());
    $('#btn-add-route').addEventListener('click', openRouteModal);

    // Nutrición
    $$('[data-nut-add]').forEach(b => b.addEventListener('click', () => openMealModal(b.dataset.nutAdd)));
    $('#btn-water-plus').addEventListener('click', addWaterGlass);

    // Hábitos
    $('#btn-hab-reset').addEventListener('click', async () => {
      const ok = await confirmAsync('¿Reiniciar hábitos del día?', { ok: 'Reiniciar' });
      if (!ok) return;
      resetHabitsToday();
      toast('Hábitos reiniciados.');
      renderAll();
    });

    // Config
    $('#config-form').addEventListener('submit', saveConfig);
    $('#btn-reset').addEventListener('click', resetAll);

    // Live clock for dashboard
    setInterval(() => {
      if (STATE.ui.currentTab === 'dashboard') {
        const now = new Date();
        const t = $('#hero-time');
        if (t) t.textContent = now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
      }
    }, 30000);

    // Esc
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('#modal').classList.contains('hidden')) closeModal();
        else if (!$('#drawer').classList.contains('hidden')) {
          $('#drawer').classList.add('hidden');
          document.body.style.overflow = '';
        }
      }
    });
  }

  // ============================================================
  // SERVICE WORKER
  // ============================================================
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js')
        .catch(err => console.warn('SW failed:', err));
    });
  }

  // ============================================================
  // INIT
  // ============================================================
  function init() {
    loadState();
    ensureHabitsToday();
    ensureNutritionToday();
    ensureMetricsToday();
    checkHabitStreakBreak();
    saveState();
    bindEvents();
    navTo(STATE.ui.currentTab || 'dashboard');
    renderAll();
    registerSW();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
