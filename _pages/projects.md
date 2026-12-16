---
layout: default
title: research
permalink: /research/
description: Interactive Research Atlas & Timeline mapping publications, funded projects, and open-source legal tools across six interconnected streams (2016–2026).
nav: true
nav_order: 2
---

<div class="research-atlas-page">
  <header class="research-atlas-header">
    <div>
      <h1 class="post-title">research</h1>
      <p class="research-atlas-desc">How AI, neurotechnology, and data reshape human rights law — publications, grants, and open tools (2016–2026).</p>
    </div>
    <nav class="research-atlas-nav" aria-label="Related sections">
      <a href="{{ '/publications/' | relative_url }}">All publications <span aria-hidden="true">→</span></a>
      <a href="{{ '/tools/' | relative_url }}">All tools <span aria-hidden="true">→</span></a>
    </nav>
  </header>

  {% include research_map.html %}

  <div class="research-grants-strip" aria-label="Funded project pages">
    <span class="research-grants-label">Funded projects:</span>
    <a href="{{ '/research/neurorights/' | relative_url }}">Neurorights <span>(NCN, 2024–28)</span></a>
    <span class="research-grants-sep" aria-hidden="true">·</span>
    <a href="{{ '/research/goodpractices/' | relative_url }}">Promising practices <span>(2023–24)</span></a>
    <span class="research-grants-sep" aria-hidden="true">·</span>
    <a href="{{ '/research/uncomfortabledata/' | relative_url }}">Uncomfortable data <span>(2020–21)</span></a>
    <span class="research-grants-sep" aria-hidden="true">·</span>
    <a href="{{ '/research/artificialintelligence/' | relative_url }}">Data rights in AI <span>(NCN, 2019–22)</span></a>
  </div>
</div>
