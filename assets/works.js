/* =========================================================
   works.js — 作品示例数据 + 首页精选 / 作品页筛选渲染
   第一阶段用静态数组，后续可换成 CMS 生成的 JSON
   ========================================================= */
(function () {
  'use strict';

  var WORKS = [
    {
      id: '01', title: '山野茶事', cat: '品牌视觉', year: '2025',
      tags: ['命名', 'Logo', 'VI', '包装'],
      blurb: '为新式茶饮做的品牌系统：从命名到货架，一套能延展到杯套、纸袋、海报的视觉语言。',
      featured: true
    },
    {
      id: '02', title: '面包房 Bakery 42', cat: '品牌视觉', year: '2024',
      tags: ['Logo', '门头', '菜单'],
      blurb: '社区面包店的整套门面视觉：招牌、价签、纸袋统一在同一套字重与留白里。'
    },
    {
      id: '03', title: '岛屿咖啡 · 挂耳系列', cat: '包装设计', year: '2025',
      tags: ['包装结构', '信息层级', '印刷'],
      blurb: '六款风味的挂耳礼盒，用色块区分产区，让顾客在货架上一眼分出轻重。',
      featured: true
    },
    {
      id: '04', title: '精酿啤酒「潮汐」', cat: '包装设计', year: '2024',
      tags: ['酒标', '系列延展'],
      blurb: '以潮汐线为唯一图形的酒标系统，四款酒共用一个母版，换色不换结构。'
    },
    {
      id: '05', title: '社区书店导视', cat: '空间导视', year: '2023',
      tags: ['楼层导视', '图标', '材料'],
      blurb: '两层书店的分区导视：楼层牌、分类牌与地面指引，控制在三种材料以内。'
    },
    {
      id: '06', title: '美术馆展览导视「在场」', cat: '空间导视', year: '2025',
      tags: ['展览视觉', '动线', '印刷'],
      blurb: '临展的整体导视与展签，把展签做成可替换的插卡结构，方便下一档展览复用。',
      featured: true
    },
    {
      id: '07', title: '健康管理 App 界面', cat: '数字界面', year: '2024',
      tags: ['界面规范', '组件库'],
      blurb: '一套面向中年用户的健康记录界面：放大字号、减少层级，把每天要填的东西压到三步。'
    },
    {
      id: '08', title: '城市漫步节视觉', cat: '活动视觉', year: '2025',
      tags: ['主视觉', '海报', '周边'],
      blurb: '两天活动的整体视觉：主海报、路线图、志愿者 T 恤与贴纸共用一套网格。'
    },
    {
      id: '09', title: '独立杂志《半页》插画', cat: '插画', year: '2023',
      tags: ['内页插画', '封面'],
      blurb: '给一本独立杂志做的内页插画与封面，用单色线条保持印刷成本可控。',
      featured: true
    }
  ];

  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function cardHTML(w) {
    return '<article class="work-card">' +
      '<div class="work-thumb">' +
      '<span class="thumb-num">' + esc(w.id) + '</span>' +
      '<span class="thumb-note">示例图像 · 待替换</span>' +
      '</div>' +
      '<div class="work-body">' +
      '<div class="work-meta"><span>' + esc(w.cat) + '</span><span>' + esc(w.year) + '</span></div>' +
      '<h3 class="work-title">' + esc(w.title) + '</h3>' +
      '<p class="work-blurb">' + esc(w.blurb) + '</p>' +
      '<ul class="work-tags">' + w.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '</div></article>';
  }

  /* 首页：精选作品（档案式列表行） */
  function renderFeatured() {
    var mount = document.getElementById('featured-list');
    if (!mount) return;

    var list = WORKS.filter(function (w) { return w.featured; }).slice(0, 4);
    mount.innerHTML = list.map(function (w) {
      return '<a class="archive-row" href="works.html?cat=' + encodeURIComponent(w.cat) + '">' +
        '<span class="archive-idx">' + esc(w.id) + '</span>' +
        '<span class="archive-main"><strong>' + esc(w.title) + '</strong><em>' + esc(w.blurb) + '</em></span>' +
        '<span class="archive-cat">' + esc(w.cat) + '</span>' +
        '<span class="archive-year">' + esc(w.year) + '</span>' +
        '</a>';
    }).join('');
  }

  /* 作品页：分类筛选 + 卡片列表 */
  function renderWorksPage() {
    var grid = document.getElementById('works-grid');
    if (!grid) return;

    var bar = document.getElementById('filter-bar');
    var status = document.getElementById('filter-status');

    var cats = [];
    WORKS.forEach(function (w) { if (cats.indexOf(w.cat) < 0) cats.push(w.cat); });

    var current = '全部';
    var wanted = null;
    try {
      wanted = new URLSearchParams(window.location.search).get('cat');
    } catch (e) { wanted = null; }
    if (wanted && cats.indexOf(wanted) >= 0) current = wanted;

    var chips = [{ name: '全部', n: WORKS.length }].concat(cats.map(function (c) {
      return { name: c, n: WORKS.filter(function (w) { return w.cat === c; }).length };
    }));

    if (bar) {
      bar.innerHTML = chips.map(function (c) {
        return '<button type="button" class="chip' + (c.name === current ? ' is-on' : '') +
          '" data-cat="' + esc(c.name) + '" aria-pressed="' + (c.name === current ? 'true' : 'false') + '">' +
          esc(c.name) + '<span class="chip-count">' + c.n + '</span></button>';
      }).join('');

      bar.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.chip') : null;
        if (!btn) return;
        current = btn.getAttribute('data-cat');
        Array.prototype.forEach.call(bar.querySelectorAll('.chip'), function (el) {
          var on = el === btn;
          el.classList.toggle('is-on', on);
          el.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        paint();
      });
    }

    function paint() {
      var list = current === '全部'
        ? WORKS
        : WORKS.filter(function (w) { return w.cat === current; });

      grid.innerHTML = list.map(cardHTML).join('');
      if (status) {
        status.textContent = '共 ' + list.length + ' 件作品' + (current === '全部' ? '' : ' · ' + current);
      }
    }

    paint();
  }

  renderFeatured();
  renderWorksPage();
})();
