---
layout: page
title: African Charter Researcher
seo_title: "African Charter Researcher | African Human Rights Case Law"
seo_description: "Search African Commission, African Court and ACERWC decisions and other documents by paragraph, with findings of violation, citation networks and source links."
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
doi: https://doi.org/10.5281/zenodo.24841548
giscus_comments: true
---

<p class="project-intro">An independent search engine for the African human rights system at the level of the paragraph. It covers the decisions of the African Commission on Human and Peoples' Rights, the judgments, rulings, orders and advisory opinions of the African Court on Human and Peoples' Rights and the decisions of the African Committee of Experts on the Rights and Welfare of the Child (ACERWC), as well as the general comments of both bodies and the guidelines, concluding observations and resolutions of the Commission. The PDF published by each body remains the authoritative source and is linked from every paragraph. Until December 2026 the tool was called Banjul Researcher.</p>

<div class="project-actions">
  <a class="project-action primary" href="https://lszoszk.github.io/african-charter-researcher/">Open African Charter Researcher</a>
  <a class="project-action" href="https://lszoszk.github.io/african-charter-researcher/#check">Check citations</a>
  <a class="project-action" href="https://github.com/lszoszk/mcp-banjul">MCP server</a>
  <a class="project-action" href="https://huggingface.co/datasets/lszoszk/african-charter-researcher">Dataset (Hugging Face)</a>
  <a class="project-action" href="https://doi.org/10.5281/zenodo.24841548">Zenodo DOI</a>
</div>

<div class="project-metrics">
  <div><strong>1,106</strong><span>decisions and separate opinions</span></div>
  <div><strong>653</strong><span>general comments, guidelines, concluding observations and resolutions</span></div>
  <div><strong>1988–2026</strong><span>checked monthly for new decisions</span></div>
</div>

{% include figure.html path="assets/img/tools/african-charter-researcher.jpg" title="African Charter Researcher: paragraphs of the Court's judgments for the search “free legal assistance” with a violation of Article 7." class="img-fluid rounded z-depth-1 tool-detail-image" %}

## Film

<figure>
  <video controls preload="metadata" playsinline style="width:100%;height:auto" class="rounded z-depth-1" poster="{{ '/assets/img/tools/african-charter-researcher-film-poster.jpg' | relative_url }}">
    <source src="{{ '/assets/video/african-charter-researcher-film.mp4' | relative_url }}" type="video/mp4">
    Your browser cannot play embedded video; <a href="{{ '/assets/video/african-charter-researcher-film.mp4' | relative_url }}">download the film (mp4, 11 MB)</a>.
  </video>
  <figcaption class="caption">African Charter Researcher in 100 seconds (English subtitles). The film shows the counts of the day it was recorded; the current counts are given above.</figcaption>
</figure>

<details>
  <summary>Transcript</summary>
<p>The case law of the African human rights system is spread over three bodies, several websites and more than a thousand PDF files, some of them scanned and some only in French. African Charter Researcher, an independent tool built on the bodies' own documents, brings it into one place.</p>
<p>Every decision, judgment and separate opinion of the African Commission, the African Court and the African Committee of Experts on the Rights and Welfare of the Child is split into paragraphs, with its findings of violation and its themes. Search takes words, phrases and operators, such as violation of Article 7, and a side panel shows each paragraph in its context, with a citation ready to copy. Each result shows how many other documents cite it, and the Workspace keeps the paragraphs you save, with your notes.</p>
<p>The general comments, guidelines, concluding observations and resolutions of the Commission are searched together with the case law, and documents published only in French or Portuguese come with an unofficial English translation. Ask lets you put a question in your own words and finds the paragraphs that answer it, case law first. Statistics show the caseload, the findings and the citations, and every number opens the decisions behind it.</p>
<p>Check compares every citation and quotation in your text with the decision itself. Through the MCP connector, your AI assistant quotes the decisions verbatim, with the case, the number and the paragraph. The documents of the Commission, the Court and the Committee remain the authoritative source, one click away from every paragraph.</p>
</details>

<script type="application/ld+json">{"@context": "https://schema.org", "@type": "VideoObject", "name": "African Charter Researcher in 100 seconds", "description": "A 100-second film on African Charter Researcher, an independent tool built on the documents of the African Commission on Human and Peoples' Rights, the African Court on Human and Peoples' Rights and the ACERWC: the decisions split into their paragraphs with findings and themes, Search, the side panel and its citation, Influence, the Workspace, the general comments, concluding observations and resolutions, unofficial translations, Ask, Statistics, Check and the MCP connector. English subtitles.", "thumbnailUrl": "https://lszoszk.github.io/assets/img/tools/african-charter-researcher-film-poster.jpg", "uploadDate": "2026-12-04T13:49:20Z", "duration": "PT1M41S", "contentUrl": "https://lszoszk.github.io/assets/video/african-charter-researcher-film.mp4", "encodingFormat": "video/mp4", "inLanguage": "en", "author": {"@type": "Person", "name": "Łukasz Szoszkiewicz", "url": "https://lszoszk.github.io/"}}</script>

## What it does

- Searches 88,984 paragraphs with keywords, phrases and Boolean operators, as in HUDOC, and filters them by body, respondent State, article and finding, theme, kind of document and year. A side drawer shows each paragraph in its context, with a ready citation.
- Gives the findings of violation of each decision. For the Court they are read from the operative part, while for the Commission and the ACERWC a language model reads the whole decision and ties every finding to a paragraph and a verbatim quotation, which a script checks against the text.
- Tags every decision with themes from a list of 39 (for instance death penalty, land and natural resources or exhaustion of local remedies), each resting on a quotation from the decision.
- Shows what each decision cites and the later decisions that cite it (2,647 citing pairs), including the general comments and guidelines, for instance the Robben Island Guidelines or the Luanda Guidelines.
- Keeps the documents published only in French or Portuguese in their own language, and all 60 of them (59 in French, one in Portuguese) can also be read in an unofficial English machine translation, clearly labelled.
- Check compares the citations and quotations in a pasted text with the decisions.

## Use with Claude and other AI assistants

- <a href="https://github.com/lszoszk/mcp-banjul">mcp-banjul</a>: the same search as an MCP server (hosted, so a connector can be added without installing anything), which lets Claude or another assistant quote the decisions verbatim, with the case name, communication or application number and paragraph number. The setup is described on the <a href="https://lszoszk.github.io/humanrights/ai.html">page for adding the tools to an AI assistant</a>.

## Sources

The decisions and documents of the Commission come from its library on Uwazi (<a href="https://achpr-library.uwazi.io">achpr-library.uwazi.io</a>), those of the Court from <a href="https://ajudata.african-court.org">AJUDATA</a> and those of the ACERWC from <a href="https://www.acerwc.africa">its website</a>. Scanned documents were read by OCR (Chandra OCR 2), and the sources are checked every month for new decisions.

## Citation

The corpus is also published as a dataset on Hugging Face, in four tables (documents, paragraphs, citations and themes): <a href="https://huggingface.co/datasets/lszoszk/african-charter-researcher">huggingface.co/datasets/lszoszk/african-charter-researcher</a>. The software is released under the PolyForm Noncommercial License 1.0.0, and the dataset (the segmentation into paragraphs, the findings, the themes and the citation links) under CC BY-NC-SA 4.0, while the decisions themselves remain the work of the three bodies. African Charter Researcher is not affiliated with the African Union or its bodies and is not legal advice. Cite it as: Szoszkiewicz, Ł. (2026). African Charter Researcher [Computer software and dataset]. Zenodo. <a href="https://doi.org/10.5281/zenodo.24841548">https://doi.org/10.5281/zenodo.24841548</a>.
