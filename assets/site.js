/* =========================================================
   site.js — 读取 data/site.json，把网站标题 / 联系方式
   填到页面里带 data-* 标记的位置（后台改完刷新即生效）
   ========================================================= */
(function () {
  'use strict';

  var picks = {
    title: '[data-site-title]',
    wechat: '[data-site-wechat]',
    email: '[data-site-email]',
    year: '[data-year]'
  };

  var label = document.querySelector('meta[name="page-label"]');

  Array.prototype.forEach.call(document.querySelectorAll(picks.year), function (el) {
    el.textContent = new Date().getFullYear();
  });

  fetch('data/site.json?v=' + Date.now(), { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) throw new Error('site.json ' + res.status);
      return res.json();
    })
    .then(function (site) {
      if (!site || typeof site !== 'object') return;

      if (site.site_title) {
        Array.prototype.forEach.call(document.querySelectorAll(picks.title), function (el) {
          el.textContent = site.site_title;
        });
        document.title = site.site_title + (label && label.content ? ' · ' + label.content : '');
      }

      if (site.wechat) {
        Array.prototype.forEach.call(document.querySelectorAll(picks.wechat), function (el) {
          el.textContent = site.wechat;
        });
      }

      if (site.email) {
        Array.prototype.forEach.call(document.querySelectorAll(picks.email), function (el) {
          el.textContent = site.email;
          if (el.tagName === 'A') el.setAttribute('href', 'mailto:' + site.email);
        });
      }
    })
    .catch(function () {
      /* 读不到 site.json 时保留 HTML 里的默认文案，不影响页面显示 */
    });
})();
