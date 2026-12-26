/* =========================================================
   quote.js — 报价页逻辑
   读取 data/quote_items.json 与 data/site.json
   → 渲染选项 → 实时计算 → 生成报价单 / 复制 / 打印
   ========================================================= */
(function () {
  'use strict';

  var QUOTE_URL = 'data/quote_items.json';
  var SITE_URL = 'data/site.json';

  function $(id) { return document.getElementById(id); }

  var ui = {
    baseList: $('base-list'),
    addonList: $('addon-list'),
    alert: $('data-alert'),
    alertTitle: $('data-alert-title'),
    alertBody: $('data-alert-body'),
    summaryItems: $('summary-items'),
    summaryCount: $('summary-count'),
    subtotal: $('subtotal'),
    saved: $('saved'),
    discount: $('discount'),
    discountHint: $('discount-hint'),
    totalLine: $('total-line'),
    extraNote: $('summary-note'),
    sheet: $('quote-sheet'),
    sheetMeta: $('sheet-meta'),
    sheetBody: $('sheet-body'),
    sheetNote: $('sheet-note'),
    btnGenerate: $('btn-generate'),
    btnCopy: $('btn-copy'),
    btnPrint: $('btn-print'),
    toast: $('toast')
  };

  if (!ui.baseList || !ui.addonList) return;

  var state = {
    items: [],
    site: {},
    baseId: null,
    addons: {},
    discount: 1,
    discountOk: true
  };

  /* ---------------- 工具 ---------------- */
  function yuan(n) {
    var v = Math.round(Number(n) || 0);
    return '¥' + v.toLocaleString('zh-CN');
  }

  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function fetchJson(url) {
    return fetch(url + '?v=' + Date.now(), { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status + ' · ' + url);
      return res.json();
    });
  }

  function toast(msg) {
    if (!ui.toast) return;
    ui.toast.textContent = msg;
    ui.toast.classList.add('is-on');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () { ui.toast.classList.remove('is-on'); }, 2600);
  }

  /* ---------------- 数据整理 ---------------- */
  function normalize(raw) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.items) ? raw.items : []);
    var out = [];

    list.forEach(function (it, i) {
      if (!it) return;
      var title = String(it.title || '').trim();
      if (!title) return;
      if (it.active === false) return; // 未启用：前台不显示

      var price = Number(it.price);
      if (!isFinite(price) || price < 0) price = 0;

      var order = Number(it.order);
      if (!isFinite(order)) order = 999;

      out.push({
        id: it.id ? String(it.id) : 'item' + i,
        title: title,
        type: it.type === '基础套餐' ? '基础套餐' : '附加项',
        price: price,
        description: it.description ? String(it.description) : '',
        order: order
      });
    });

    out.sort(function (a, b) {
      return a.order - b.order || a.title.localeCompare(b.title, 'zh-Hans-CN');
    });

    return out;
  }

  /* ---------------- 渲染选项 ---------------- */
  function optionCard(item, kind, checked) {
    var label = document.createElement('label');
    label.className = 'option option--' + kind + (checked ? ' is-on' : '');

    var input = document.createElement('input');
    input.type = kind === 'base' ? 'radio' : 'checkbox';
    input.name = kind === 'base' ? 'base-package' : 'addon-item';
    input.value = item.id;
    input.checked = !!checked;

    var control = document.createElement('span');
    control.className = 'control';
    control.setAttribute('aria-hidden', 'true');

    var body = document.createElement('span');
    body.className = 'option-body';

    var head = document.createElement('span');
    head.className = 'option-head';

    var title = document.createElement('span');
    title.className = 'option-title';
    title.textContent = item.title;

    var price = document.createElement('span');
    price.className = 'option-price';
    price.textContent = yuan(item.price);

    head.appendChild(title);
    head.appendChild(price);
    body.appendChild(head);

    if (item.description) {
      var desc = document.createElement('span');
      desc.className = 'option-desc';
      desc.textContent = item.description;
      body.appendChild(desc);
    }

    label.appendChild(input);
    label.appendChild(control);
    label.appendChild(body);
    return label;
  }

  function renderBase() {
    var bases = state.items.filter(function (it) { return it.type === '基础套餐'; });
    ui.baseList.innerHTML = '';
    if (!bases.length) {
      ui.baseList.innerHTML = '<p class="empty-note">暂无基础套餐，请到 /admin/ 后台添加。</p>';
      state.baseId = null;
      return;
    }
    bases.forEach(function (it, i) {
      ui.baseList.appendChild(optionCard(it, 'base', i === 0));
    });
    state.baseId = bases[0].id;
  }

  function renderAddons() {
    var addons = state.items.filter(function (it) { return it.type === '附加项'; });
    ui.addonList.innerHTML = '';
    if (!addons.length) {
      ui.addonList.innerHTML = '<p class="empty-note">暂无附加项，请到 /admin/ 后台添加。</p>';
      return;
    }
    addons.forEach(function (it) {
      ui.addonList.appendChild(optionCard(it, 'addon', false));
    });
  }

  function syncCheckStates(listEl) {
    Array.prototype.forEach.call(listEl.querySelectorAll('.option'), function (el) {
      var input = el.querySelector('input');
      if (input) el.classList.toggle('is-on', input.checked);
    });
  }

  /* ---------------- 计算 ---------------- */
  function compute() {
    var base = null;
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].id === state.baseId) { base = state.items[i]; break; }
    }

    var addons = state.items.filter(function (it) {
      return it.type === '附加项' && state.addons[it.id];
    });

    var subtotal = (base ? base.price : 0) + addons.reduce(function (s, it) { return s + it.price; }, 0);
    var rate = state.discountOk ? state.discount : 1;
    var total = Math.round(subtotal * rate);

    return {
      base: base,
      addons: addons,
      subtotal: subtotal,
      rate: rate,
      total: total,
      saved: subtotal - total,
      count: (base ? 1 : 0) + addons.length
    };
  }

  /* ---------------- 摘要渲染 ---------------- */
  function renderSummary() {
    var r = compute();

    ui.summaryCount.textContent = '已选 ' + r.count + ' 项';

    ui.summaryItems.innerHTML = '';
    if (!r.count) {
      ui.summaryItems.innerHTML = '<li class="summary-empty">还没有选择项目，先挑一个基础套餐。</li>';
    } else {
      if (r.base) {
        ui.summaryItems.appendChild(summaryRow('基础', r.base.title, r.base.price));
      }
      r.addons.forEach(function (it) {
        ui.summaryItems.appendChild(summaryRow('附加', it.title, it.price));
      });
    }

    ui.subtotal.textContent = yuan(r.subtotal);
    ui.saved.textContent = state.discountOk && r.saved > 0 ? '−' + yuan(r.saved) : '¥0';

    var amount = state.discountOk ? yuan(r.total) : '¥ —';
    ui.totalLine.innerHTML =
      '预估报价：<strong class="amount">' + esc(amount) + '</strong> 起，' +
      '<span class="soft">最终报价以需求确认后为准。</span>';

    if (!state.discountOk) {
      ui.extraNote.textContent = '折扣系数无效，总价已暂停计算。';
    } else if (r.subtotal > 0) {
      ui.extraNote.textContent = r.saved > 0
        ? '原价合计 ' + yuan(r.subtotal) + '，按 ' + fmtRate(r.rate) + ' 折扣后省 ' + yuan(r.saved) + '。'
        : '当前未使用折扣（系数 1.00）。';
    } else {
      ui.extraNote.textContent = '';
    }

    if (ui.sheet && ui.sheet.classList.contains('is-open')) buildSheet(true);
  }

  function summaryRow(type, title, price) {
    var li = document.createElement('li');
    li.className = 'summary-item';

    var t = document.createElement('span');
    t.className = 'si-type';
    t.textContent = type;

    var n = document.createElement('span');
    n.className = 'si-title';
    n.textContent = title;

    var p = document.createElement('span');
    p.className = 'si-price';
    p.textContent = yuan(price);

    li.appendChild(t);
    li.appendChild(n);
    li.appendChild(p);
    return li;
  }

  function fmtRate(v) {
    return (Math.round(v * 1000) / 1000).toFixed(2);
  }

  /* ---------------- 折扣输入 ---------------- */
  function bindDiscount() {
    if (!ui.discount) return;

    ui.discount.addEventListener('input', function () {
      var raw = ui.discount.value.trim();

      if (raw === '') { // 留空视为原价
        state.discount = 1;
        state.discountOk = true;
        setDiscountError(false, '留空按原价计算；也可输入 0.01–1 之间的小数，例如 0.85。');
        renderSummary();
        return;
      }

      var v = Number(raw);
      if (!isFinite(v) || v <= 0 || v > 1) {
        state.discountOk = false;
        setDiscountError(true, '请输入 0.01–1 之间的系数，例如 0.85 表示 85 折。');
      } else {
        state.discount = v;
        state.discountOk = true;
        setDiscountError(false, '已按 ' + fmtRate(v) + ' 计算。1 = 原价。');
      }
      renderSummary();
    });

    ui.discount.addEventListener('blur', function () {
      if (!state.discountOk) return;
      ui.discount.value = fmtRate(state.discount);
    });
  }

  function setDiscountError(isError, msg) {
    if (ui.discount) ui.discount.classList.toggle('is-error', isError);
    if (ui.discountHint) {
      ui.discountHint.textContent = msg;
      ui.discountHint.classList.toggle('is-error', isError);
    }
  }

  /* ---------------- 报价单 ---------------- */
  function sheetTable(rows) {
    return '<table class="sheet-table"><thead><tr>' +
      '<th>项目</th><th>说明</th><th class="num">金额</th>' +
      '</tr></thead><tbody>' +
      rows.map(function (x) {
        return '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.desc || '—') +
          '</td><td class="num">' + esc(yuan(x.price)) + '</td></tr>';
      }).join('') +
      '</tbody></table>';
  }

  function sheetText(r, meta, contact) {
    var lines = [];
    lines.push('设计服务报价单');
    lines.push('编号：' + meta.no + '　日期：' + meta.iso);
    lines.push('--------------------------------');

    if (r.base) {
      lines.push('【基础套餐】');
      lines.push('· ' + r.base.title + '　' + yuan(r.base.price));
      if (r.base.description) lines.push('  ' + r.base.description);
      lines.push('');
    }

    if (r.addons.length) {
      lines.push('【附加项】');
      r.addons.forEach(function (it) {
        lines.push('· ' + it.title + '　' + yuan(it.price));
        if (it.description) lines.push('  ' + it.description);
      });
      lines.push('');
    }

    lines.push('--------------------------------');
    lines.push('小计：' + yuan(r.subtotal));
    lines.push('折扣系数：' + fmtRate(r.rate));
    lines.push('优惠金额：' + (r.saved > 0 ? '-' + yuan(r.saved) : '¥0'));
    lines.push('预估报价：' + yuan(r.total) + ' 起');
    lines.push('最终报价以需求确认后为准。');

    if (contact) {
      lines.push('');
      lines.push('联系：' + contact);
    }
    if (state.site.quote_note) {
      lines.push('');
      lines.push('说明：' + state.site.quote_note);
    }
    return lines.join('\n');
  }

  function buildSheet(silent) {
    var r = compute();

    if (!state.discountOk) {
      if (!silent) toast('折扣系数无效，请先修正后再生成');
      return null;
    }
    if (!r.count) {
      if (!silent) toast('请先至少选择一个报价项目');
      return null;
    }

    var now = new Date();
    var meta = {
      iso: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()),
      no: 'Q-' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) +
        '-' + pad(now.getHours()) + pad(now.getMinutes())
    };

    var html = '';
    if (r.base) {
      html += '<div class="sheet-block"><h3>基础套餐</h3>' +
        sheetTable([{ name: r.base.title, desc: r.base.description, price: r.base.price }]) + '</div>';
    }
    if (r.addons.length) {
      html += '<div class="sheet-block"><h3>附加项</h3>' +
        sheetTable(r.addons.map(function (it) {
          return { name: it.title, desc: it.description, price: it.price };
        })) + '</div>';
    }

    html += '<div class="sheet-totals">' +
      '<div><span>小计</span><span>' + esc(yuan(r.subtotal)) + '</span></div>' +
      '<div><span>折扣系数</span><span>' + esc(fmtRate(r.rate)) + '</span></div>' +
      '<div><span>优惠金额</span><span>' + esc(r.saved > 0 ? '−' + yuan(r.saved) : '¥0') + '</span></div>' +
      '<div class="sheet-total"><span>预估报价</span><span>' + esc(yuan(r.total)) + ' 起</span></div>' +
      '</div>' +
      '<p class="sheet-note">最终报价以需求确认后为准。' +
      (state.site.quote_note ? ' ' + esc(state.site.quote_note) : '') + '</p>';

    if (ui.sheetBody) ui.sheetBody.innerHTML = html;
    if (ui.sheetMeta) {
      ui.sheetMeta.innerHTML = '<p>编号：' + esc(meta.no) + '</p><p>日期：' + esc(meta.iso) + '</p>';
    }

    var contact = contactLine();
    if (ui.sheetNote) {
      ui.sheetNote.textContent = contact ? '联系：' + contact + '　｜　本报价为预估价，最终以双方确认的需求为准。' : '';
    }

    if (ui.sheet) ui.sheet.classList.add('is-open');

    return { text: sheetText(r, meta, contact), r: r };
  }

  function contactLine() {
    var parts = [];
    if (state.site.wechat) parts.push('微信 ' + state.site.wechat);
    if (state.site.email) parts.push('邮箱 ' + state.site.email);
    return parts.join('　｜　');
  }

  /* ---------------- 复制 / 打印 ---------------- */
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-2000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        if (legacyCopy(text)) return;
        throw new Error('copy failed');
      });
    }
    if (legacyCopy(text)) return Promise.resolve();
    return Promise.reject(new Error('copy failed'));
  }

  function bindActions() {
    if (ui.btnGenerate) {
      ui.btnGenerate.addEventListener('click', function () {
        var sheet = buildSheet();
        if (!sheet) return;
        toast('报价单已生成');
        if (ui.sheet) {
          ui.sheet.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    if (ui.btnCopy) {
      ui.btnCopy.addEventListener('click', function () {
        var sheet = buildSheet();
        if (!sheet) return;
        copyText(sheet.text).then(function () {
          toast('已复制报价单，可直接粘贴给客户');
        }).catch(function () {
          toast('复制失败，请手动选中报价单内容复制');
        });
      });
    }

    if (ui.btnPrint) {
      ui.btnPrint.addEventListener('click', function () {
        var sheet = buildSheet();
        if (!sheet) return;
        setTimeout(function () { window.print(); }, 80);
      });
    }
  }

  /* ---------------- 交互绑定 ---------------- */
  function bindOptions() {
    ui.baseList.addEventListener('change', function (e) {
      var input = e.target;
      if (!input || input.type !== 'radio') return;
      state.baseId = input.value;
      syncCheckStates(ui.baseList);
      renderSummary();
    });

    ui.addonList.addEventListener('change', function (e) {
      var input = e.target;
      if (!input || input.type !== 'checkbox') return;
      if (input.checked) state.addons[input.value] = true;
      else delete state.addons[input.value];
      syncCheckStates(ui.addonList);
      renderSummary();
    });
  }

  /* ---------------- 启动 ---------------- */
  function showAlert(err) {
    if (!ui.alert) return;
    ui.alert.hidden = false;
    if (ui.alertTitle) ui.alertTitle.textContent = '报价数据没能读出来';
    if (ui.alertBody) {
      ui.alertBody.textContent = '错误信息：' + (err && err.message ? err.message : '未知错误') +
        '。如果你是用 file:// 直接双击打开的本地文件，浏览器会拦截 JSON 读取；请用本地服务器预览（例如 npx serve 或 python -m http.server），或部署到 GitHub Pages 后访问。';
    }
  }

  function boot(rawQuote, site) {
    state.site = site || {};
    state.items = normalize(rawQuote);

    if (!state.items.length) {
      showAlert(new Error('data/quote_items.json 里没有可用项目（可能都被停用了）'));
      return;
    }

    renderBase();
    renderAddons();
    bindOptions();
    bindDiscount();
    bindActions();
    syncCheckStates(ui.baseList);
    renderSummary();
  }

  Promise.all([
    fetchJson(QUOTE_URL),
    fetchJson(SITE_URL).catch(function () { return {}; })
  ]).then(function (res) {
    boot(res[0], res[1]);
  }).catch(function (err) {
    showAlert(err);
  });
})();
