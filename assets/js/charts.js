/* SMART EXAM MASTER — kutubxonasiz SVG grafiklar (yorug‘/qorong‘i rejimga CSS o‘zgaruvchilari orqali moslashadi).
 * Har bir grafikda hover/touch tooltip va ekran o‘quvchilari uchun jadval ko‘rinishi bor. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});
  const esc = (s) => SEM.util.escapeHtml(s);

  function attachTip(container) {
    let tip = container.querySelector('.chart-tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; tip.hidden = true; container.appendChild(tip); }
    return tip;
  }

  /** Vaqt bo‘yicha natijalar: bitta seriya chiziqli grafik (0–100%) */
  function lineChart(container, points, opts = {}) {
    const W = Math.max(300, Math.min(900, container.clientWidth || 640)), H = opts.height || 220, pl = 36, pr = 12, pt = 14, pb = 26;
    if (!points.length) { container.innerHTML = `<div class="empty small">${esc(opts.empty || 'Hali ma’lumot yo‘q')}</div>`; return; }
    const n = points.length;
    const x = (i) => pl + (n === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (n - 1));
    const y = (v) => pt + (1 - v / 100) * (H - pt - pb);
    let grid = '';
    [0, 25, 50, 75, 100].forEach((v) => {
      grid += `<line class="${v === 0 ? 'baseline' : 'gridline'}" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/>` +
        `<text class="axis" x="${pl - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`;
    });
    const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
    const area = `${path}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
    const step = Math.max(1, Math.ceil(n / 6));
    let xl = '';
    points.forEach((p, i) => { if (i % step === 0 || i === n - 1) xl += `<text class="axis" x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(p.short || i + 1)}</text>`; });
    const dots = n <= 40 ? points.map((p, i) => `<circle class="dot" cx="${x(i)}" cy="${y(p.value)}" r="4"/>`).join('') : '';
    const last = points[n - 1];
    const lastLabel = `<text class="lbl" x="${Math.min(x(n - 1), W - pr - 4)}" y="${y(last.value) - 10}" text-anchor="${n === 1 ? 'middle' : 'end'}">${last.value}%</text>`;
    const hits = points.map((p, i) => {
      const w = n === 1 ? W - pl - pr : (W - pl - pr) / (n - 1);
      return `<rect class="hit" data-i="${i}" x="${x(i) - w / 2}" y="${pt}" width="${w}" height="${H - pt - pb}"/>`;
    }).join('');
    container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || 'Grafik')}">
      <g>${grid}</g><path class="area" d="${area}"/><path class="line" d="${path}"/>
      <line class="crosshair" x1="0" x2="0" y1="${pt}" y2="${H - pb}" visibility="hidden"/>
      ${dots}${lastLabel}${xl}<g>${hits}</g></svg>`;
    const svg = container.querySelector('svg');
    const tip = attachTip(container);
    const cross = svg.querySelector('.crosshair');
    const show = (i) => {
      const p = points[i];
      const rect = svg.getBoundingClientRect();
      const sx = rect.width / W;
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      tip.innerHTML = `<b>${p.value}%</b> · ${esc(p.tip || '')}`;
      tip.style.left = Math.max(60, Math.min(rect.width - 60, x(i) * sx)) + 'px';
      tip.style.top = (y(p.value) * sx) + 'px';
      tip.hidden = false;
    };
    const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
    svg.addEventListener('pointermove', (e) => { const h = e.target.closest('.hit'); if (h) show(+h.dataset.i); });
    svg.addEventListener('pointerdown', (e) => { const h = e.target.closest('.hit'); if (h) show(+h.dataset.i); });
    svg.addEventListener('pointerleave', hide);
  }

  /** Ikki rejimni taqqoslash: gorizontal ustunlar, bitta o‘q (0–100%) */
  function compareBars(container, rows) {
    const W = Math.max(300, Math.min(900, container.clientWidth || 640)), rowH = 46, pl = 120, pr = 56, H = rows.length * rowH + 24;
    const x = (v) => pl + (v / 100) * (W - pl - pr);
    let g = '';
    [0, 50, 100].forEach((v) => { g += `<line class="${v === 0 ? 'baseline' : 'gridline'}" x1="${x(v)}" x2="${x(v)}" y1="4" y2="${H - 20}"/><text class="axis" x="${x(v)}" y="${H - 4}" text-anchor="middle">${v}%</text>`; });
    rows.forEach((r, i) => {
      const cy = 8 + i * rowH;
      const v = r.value == null ? 0 : r.value;
      const w = Math.max(r.value == null ? 0 : 4, x(v) - x(0));
      g += `<text class="axis" x="${pl - 10}" y="${cy + 20}" text-anchor="end" style="font-size:12px">${esc(r.label)}</text>`;
      g += `<rect class="${r.cls}" x="${x(0)}" y="${cy + 6}" width="${w}" height="22" rx="4"><title>${esc(r.label)}: ${r.value == null ? 'ma’lumot yo‘q' : r.value + '%'}</title></rect>`;
      g += `<text class="lbl" x="${x(0) + w + 8}" y="${cy + 22}">${r.value == null ? '—' : r.value + '%'}</text>`;
    });
    container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rejimlar taqqoslanishi">${g}</svg>`;
  }

  /** Natijalar ulushi: segmentli gorizontal chiziq + afsona (holat ranglari + yorliq) */
  function outcomeBar(t) {
    const total = t.correct + t.partial + t.wrong + t.unanswered;
    if (!total) return '<div class="empty small">Hali yakunlangan test yo‘q</div>';
    const seg = (v, cls, label) => v ? `<span class="${cls}" style="width:${(v / total) * 100}%" title="${label}: ${v}"></span>` : '';
    const pct = (v) => Math.round((v / total) * 100);
    return `<div class="seg-bar" role="img" aria-label="To‘g‘ri ${t.correct}, qisman ${t.partial}, noto‘g‘ri ${t.wrong}, javobsiz ${t.unanswered}">
      ${seg(t.correct, 'seg-good', 'To‘g‘ri')}${seg(t.partial, 'seg-warn', 'Qisman')}${seg(t.wrong, 'seg-bad', 'Noto‘g‘ri')}${seg(t.unanswered, 'seg-none', 'Javobsiz')}</div>
      <div class="seg-legend">
        <div><i class="seg-good"></i>${SEM.ui.icon('check')} To‘g‘ri <b>${t.correct} · ${pct(t.correct)}%</b></div>
        <div><i class="seg-warn"></i>Qisman <b>${t.partial} · ${pct(t.partial)}%</b></div>
        <div><i class="seg-bad"></i>${SEM.ui.icon('x')} Noto‘g‘ri <b>${t.wrong} · ${pct(t.wrong)}%</b></div>
        <div><i class="seg-none"></i>Javobsiz <b>${t.unanswered} · ${pct(t.unanswered)}%</b></div>
      </div>`;
  }

  /** Halqa ko‘rinishidagi umumiy foiz */
  function ring(percent, tone, sub) {
    const r = 62, c = 2 * Math.PI * r;
    const color = tone === 'good' ? 'var(--good-fill)' : tone === 'warn' ? 'var(--warn-fill)' : 'var(--bad-fill)';
    return `<div class="ring"><svg viewBox="0 0 150 150" aria-hidden="true"><circle class="ring-bg" cx="75" cy="75" r="${r}" fill="none" stroke-width="12"/>
      <circle class="ring-fg" cx="75" cy="75" r="${r}" fill="none" stroke="${color}" stroke-width="12" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - percent / 100)}"/></svg>
      <div class="ring-label"><div><b>${percent}%</b><small>${esc(sub || '')}</small></div></div></div>`;
  }

  /** Savollar bo‘yicha o‘zlashtirish issiqlik xaritasi (ketma-ket ko‘k shkala) */
  function heatClass(p) {
    if (!p || !p.attempts) return '';
    const m = p.mastery;
    if (m >= 90) return 'h5';
    if (m >= 75) return 'h4';
    if (m >= 50) return 'h3';
    if (m >= 25) return 'h2';
    return 'h1';
  }
  function heatmap(questions, progressMap) {
    const cells = questions.map((q) => {
      const p = progressMap.get(q.id);
      const t = p && p.attempts ? `#${q.id}: o‘zlashtirish ${p.mastery}% (${p.attempts} urinish)` : `#${q.id}: ishlanmagan`;
      return `<button type="button" class="${heatClass(p)}" data-action="open-question" data-id="${q.id}" title="${esc(t)}" aria-label="${esc(t)}">${q.id}</button>`;
    }).join('');
    return `<div class="heat">${cells}</div>
      <div class="heat-scale"><span>Ishlanmagan</span><i style="background:var(--surface-2)"></i>
      <span style="margin-left:8px">0%</span><i style="background:#cce3fd"></i><i style="background:#84b9f3"></i><i style="background:#338ced"></i><i style="background:#1b64be"></i><i style="background:#0e3d7e"></i><span>100%</span></div>`;
  }

  SEM.charts = { lineChart, compareBars, outcomeBar, ring, heatmap };
})(typeof window !== 'undefined' ? window : globalThis);
