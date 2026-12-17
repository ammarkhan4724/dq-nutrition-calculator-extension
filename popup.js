(() => {
  const BASE_URL = 'https://www.thequeendairymenu.us/dairy-queen-calculator';
  const STORE_KEY = 'dq-ext-tray-v1';

  const $ = (id) => document.getElementById(id);
  let ITEMS = [];
  let bySlug = new Map();
  let activeCat = 'all';
  let tray = [];

  const money = (n) => `$${n.toFixed(2)}`;
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          tray = arr.filter((l) => bySlug.has(l.slug) && bySlug.get(l.slug).sizes[l.zi] && l.q > 0);
        }
      }
    } catch { /* ignore */ }
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(tray)); } catch { /* ignore */ }
  }

  function encodeHash() {
    return tray.map((l) => `${l.slug}.${l.zi}.${l.q}`).join(',');
  }

  function addItem(slug, zi) {
    const existing = tray.find((l) => l.slug === slug && l.zi === zi);
    if (existing) existing.q += 1;
    else tray.push({ slug, zi, q: 1 });
    renderTray();
  }

  function stepQty(idx, delta) {
    tray[idx].q += delta;
    if (tray[idx].q <= 0) tray.splice(idx, 1);
    renderTray();
  }

  function renderTray() {
    save();
    let price = 0, cal = 0, pro = 0, carb = 0, fat = 0, sug = 0, sod = 0, count = 0;
    const ul = $('tray-list');
    ul.innerHTML = '';

    tray.forEach((line, idx) => {
      const item = bySlug.get(line.slug);
      const sz = item.sizes[line.zi];
      price += sz.p * line.q;
      cal += sz.cal * line.q;
      count += line.q;
      if (!sz.est) {
        pro += (sz.pro || 0) * line.q;
        carb += (sz.carb || 0) * line.q;
        fat += (sz.fat || 0) * line.q;
        sug += (sz.sug || 0) * line.q;
        sod += (sz.sod || 0) * line.q;
      }

      const li = document.createElement('li');
      li.className = 'tray-line';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'tray-line-name';
      nameSpan.textContent = sz.l !== 'Regular' ? `${item.name} (${sz.l})` : item.name;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'tray-line-meta';
      metaSpan.textContent = `${money(sz.p * line.q)} · ${fmt(sz.cal * line.q)} cal`;

      const qtyWrap = document.createElement('span');
      qtyWrap.className = 'qty-wrap';

      const minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'qty-btn';
      minus.textContent = '−';
      minus.addEventListener('click', () => stepQty(idx, -1));

      const qNum = document.createElement('span');
      qNum.textContent = String(line.q);

      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'qty-btn';
      plus.textContent = '+';
      plus.addEventListener('click', () => stepQty(idx, 1));

      qtyWrap.append(minus, qNum, plus);
      li.append(nameSpan, metaSpan, qtyWrap);
      ul.appendChild(li);
    });

    $('tray').hidden = tray.length === 0;
    $('tray-count').textContent = `Your Tray (${count})`;
    $('t-price').textContent = money(price);
    $('t-cal').textContent = fmt(cal);
    $('m-pro').textContent = `${fmt(pro)}g`;
    $('m-carb').textContent = `${fmt(carb)}g`;
    $('m-fat').textContent = `${fmt(fat)}g`;
    $('m-sug').textContent = `${fmt(sug)}g`;
    $('m-sod').textContent = `${fmt(sod)}mg`;

    const hash = encodeHash();
    $('open-full').href = hash ? `${BASE_URL}#o=${hash}` : BASE_URL;
  }

  function renderMenu() {
    const q = $('search').value.trim().toLowerCase();
    const officialOnly = $('official-only').checked;
    const ul = $('menu-list');
    ul.innerHTML = '';

    const filtered = ITEMS.filter((it) => {
      if (activeCat !== 'all' && it.cat !== activeCat) return false;
      if (officialOnly && !it.sizes.some((s) => !s.est)) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.cat.toLowerCase().includes(q)) return false;
      return true;
    });

    $('item-count').textContent = `${filtered.length} items`;
    $('empty').hidden = filtered.length > 0;

    filtered.forEach((it) => {
      const li = document.createElement('li');
      li.className = 'item-row';

      const top = document.createElement('div');
      top.className = 'item-top';

      const name = document.createElement('span');
      name.className = 'item-name';
      name.textContent = it.name;

      const allOfficial = it.sizes.every((s) => !s.est);
      const badge = document.createElement('span');
      badge.className = allOfficial ? 'badge badge-ok' : 'badge badge-est';
      badge.textContent = allOfficial ? 'Official DQ' : 'Est. cal';

      top.append(name, badge);

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      let getSizeIdx = () => 0;
      if (it.sizes.length > 1) {
        const sel = document.createElement('select');
        sel.className = 'size-sel';
        it.sizes.forEach((s, i) => {
          const opt = document.createElement('option');
          opt.value = String(i);
          const proTxt = !s.est && typeof s.pro === 'number' ? ` · ${s.pro}g pro` : '';
          opt.textContent = `${s.l} · ${money(s.p)} · ${s.est ? '~' : ''}${fmt(s.cal)} cal${proTxt}`;
          sel.appendChild(opt);
        });
        getSizeIdx = () => Number(sel.value);
        actions.appendChild(sel);
      } else {
        const s = it.sizes[0];
        const span = document.createElement('span');
        span.className = 'one-size';
        const proTxt = !s.est && typeof s.pro === 'number' ? ` · ${s.pro}g pro` : '';
        span.textContent = `${money(s.p)} · ${s.est ? '~' : ''}${fmt(s.cal)} cal${proTxt}`;
        actions.appendChild(span);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'add-btn';
      btn.textContent = 'Add +';
      btn.addEventListener('click', () => {
        addItem(it.slug, getSizeIdx());
        btn.textContent = 'Added ✓';
        setTimeout(() => { btn.textContent = 'Add +'; }, 700);
      });

      actions.appendChild(btn);
      li.append(top, actions);
      ul.appendChild(li);
    });
  }

  async function init() {
    const res = await fetch('items.json');
    ITEMS = (await res.json()).sort((a, b) => a.name.localeCompare(b.name));
    bySlug = new Map(ITEMS.map((i) => [i.slug, i]));

    loadSaved();
    renderMenu();
    renderTray();

    $('search').addEventListener('input', renderMenu);
    $('official-only').addEventListener('change', renderMenu);
    $('btn-clear').addEventListener('click', () => { tray = []; renderTray(); });

    document.querySelectorAll('#tabs .tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeCat = tab.dataset.cat;
        document.querySelectorAll('#tabs .tab').forEach((t) => t.classList.toggle('is-on', t === tab));
        renderMenu();
      });
    });
  }

  init();
})();
