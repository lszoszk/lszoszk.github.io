---
layout: page
permalink: /publications/
title: publications
description: Journal articles, books, chapters, and reports on human rights law, AI, neurotechnology, and data governance.
nav: true
nav_order: 1
---
<!-- _pages/publications.md -->
<div class="pub-search-bar">
  <input id="pub-search" class="pub-search-input" type="search" placeholder="Filter publications by title, author, venue, or abstract…" aria-label="Filter publications" />
  <span id="pub-search-count" class="pub-search-count" aria-live="polite"></span>
</div>

<div class="publications" id="publications-list">

{% bibliography -f {{ site.scholar.bibliography }} %}

</div>

<script>
(function () {
  var input = document.getElementById('pub-search');
  var countEl = document.getElementById('pub-search-count');
  var root = document.getElementById('publications-list');
  if (!input || !root) return;

  var lists = Array.prototype.slice.call(root.querySelectorAll('ol.bibliography'));
  var items = Array.prototype.slice.call(root.querySelectorAll('ol.bibliography > li'));
  var fold = function (s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  };
  var texts = items.map(function (li) { return fold(li.textContent); });

  function filter() {
    var words = fold(input.value).split(/\s+/).filter(Boolean);
    var shown = 0;
    items.forEach(function (li, i) {
      var ok = words.every(function (w) { return texts[i].indexOf(w) !== -1; });
      li.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    lists.forEach(function (ol) {
      var anyVisible = Array.prototype.some.call(ol.children, function (li) {
        return li.style.display !== 'none';
      });
      ol.style.display = anyVisible ? '' : 'none';
      var heading = ol.previousElementSibling;
      if (heading && heading.classList.contains('bibliography')) {
        heading.style.display = anyVisible ? '' : 'none';
      }
    });
    countEl.textContent = words.length ? (shown + ' of ' + items.length) : (items.length + ' publications');
  }

  input.addEventListener('input', filter);
  filter();
})();
</script>
