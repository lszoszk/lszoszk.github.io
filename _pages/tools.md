---
layout: page
permalink: /tools/
title: tools
seo_title: "Human Rights Legal Research Tools | Łukasz Szoszkiewicz"
seo_description: "Explore research tools for UN human rights documents, ECtHR case law, voting records, treaty drafting history and formalization of law in Lean 4."
description: Open-source applications and research infrastructure for working with human rights law as data.
nav: true
nav_order: 3
---

<p class="tools-lead">I build public research tools that make complex human rights sources searchable, citable, and reusable. Each tool keeps the primary source visible and publishes its code or data pipeline.</p>

{% include search_callout.html %}

<div class="tools-grid">
  {% assign sorted_tools = site.tools | sort: "importance" %}
  {% for tool in sorted_tools %}
    {% include tools_card.html %}
  {% endfor %}
</div>

<div class="tools-footer-note">
  <strong>Looking for the code?</strong>
  Every card links directly to its repository. The complete development history is also available on <a href="https://github.com/lszoszk">GitHub</a>.
</div>
