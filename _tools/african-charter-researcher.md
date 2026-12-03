---
layout: page
title: African Charter Researcher
description: Paragraph-level search of the decisions of the African Commission, the African Court and the African Committee of Experts on the Rights and Welfare of the Child, with findings of violation, themes, a citation network and a Check of the citations in a draft
img: assets/img/tools/african-charter-researcher.jpg
importance: 4.5
kicker: African case law
status: Public beta
tags:
  - Paragraph search
  - Citation graph
  - Findings of violation
  - Legal analytics
app: https://lszoszk.github.io/african-charter-researcher/
github: https://github.com/lszoszk/african-charter-researcher
mcp: https://github.com/lszoszk/mcp-banjul
giscus_comments: true
---

<p class="project-intro">An independent search engine for the African human rights system at the level of the paragraph. It covers the decisions of the African Commission on Human and Peoples' Rights, the judgments, rulings, orders and advisory opinions of the African Court on Human and Peoples' Rights and the decisions of the African Committee of Experts on the Rights and Welfare of the Child (ACERWC), as well as the general comments of both bodies and the guidelines, concluding observations and resolutions of the Commission. The PDF published by each body remains the authoritative source and is linked from every paragraph. Until December 2026 the tool was called Banjul Researcher.</p>

<div class="project-actions">
  <a class="project-action primary" href="https://lszoszk.github.io/african-charter-researcher/">Open African Charter Researcher</a>
  <a class="project-action" href="https://lszoszk.github.io/african-charter-researcher/#check">Check citations</a>
  <a class="project-action" href="https://github.com/lszoszk/mcp-banjul">MCP server</a>
</div>

<div class="project-metrics">
  <div><strong>1,106</strong><span>decisions and separate opinions</span></div>
  <div><strong>653</strong><span>general comments, guidelines, concluding observations and resolutions</span></div>
  <div><strong>1988–2026</strong><span>checked monthly for new decisions</span></div>
</div>

{% include figure.html path="assets/img/tools/african-charter-researcher.jpg" title="African Charter Researcher: paragraphs of the Court's judgments for the search “free legal assistance” with a violation of Article 7." class="img-fluid rounded z-depth-1 tool-detail-image" %}

## What it does

- Searches 88,983 paragraphs with keywords, phrases and Boolean operators, as in HUDOC, and filters them by body, respondent State, article and finding, theme, kind of document and year. A side drawer shows each paragraph in its context, with a ready citation.
- Gives the findings of violation of each decision. For the Court they are read from the operative part, while for the Commission and the ACERWC a language model reads the whole decision and ties every finding to a paragraph and a verbatim quotation, which a script checks against the text.
- Tags every decision with themes from a list of 39 (for instance death penalty, land and natural resources or exhaustion of local remedies), each resting on a quotation from the decision.
- Shows what each decision cites and the later decisions that cite it (2,643 citing pairs), including the general comments and guidelines, for instance the Robben Island Guidelines or the Luanda Guidelines.
- Keeps the documents published only in French in their French text, and all 57 of them can also be read in an unofficial English machine translation, clearly labelled.
- Check compares the citations and quotations in a pasted text with the decisions.

## Use with Claude and other AI assistants

- <a href="https://github.com/lszoszk/mcp-banjul">mcp-banjul</a>: the same search as an MCP server (hosted, so a connector can be added without installing anything), which lets Claude or another assistant quote the decisions verbatim, with the case name, communication or application number and paragraph number. The setup is described on the <a href="https://lszoszk.github.io/humanrights/ai.html">page for adding the tools to an AI assistant</a>.

## Sources

The decisions and documents of the Commission come from its library on Uwazi (<a href="https://achpr-library.uwazi.io">achpr-library.uwazi.io</a>), those of the Court from <a href="https://ajudata.african-court.org">AJUDATA</a> and those of the ACERWC from <a href="https://www.acerwc.africa">its website</a>. Scanned documents were read by OCR (Chandra OCR 2), and the sources are checked every month for new decisions.

## Citation

The software is released under the PolyForm Noncommercial License 1.0.0, and the dataset (the segmentation into paragraphs, the findings, the themes and the citation links) under CC BY-NC-SA 4.0, while the decisions themselves remain the work of the three bodies. African Charter Researcher is not affiliated with the African Union or its bodies and is not legal advice.
