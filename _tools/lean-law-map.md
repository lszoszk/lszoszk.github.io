---
layout: page
title: Lean Law Map
seo_title: "Lean Law Map | Formalizing Law in Lean 4"
seo_description: "Explore a global atlas of projects formalizing legislation and legal reasoning in Lean 4, including verified claims, source repositories and reported errors."
description: A world atlas of the projects that put law into Lean 4, a language in which a computer checks every step of a proof, with what each project proves and which errors it reports
img: assets/img/tools/lean-law-map.jpg
importance: 7
kicker: Research monitor
status: Live
tags:
  - Legal informatics
  - Formal methods
  - Updated twice a day
app: https://lszoszk.github.io/lean-law-map/
github: https://github.com/lszoszk/lean-law-map
giscus_comments: true
---

<p class="project-intro">Since 5 December 2026, teams in many countries have been putting their statutes into Lean, a language in which a computer checks every step of a proof. The Lean Law Map follows these projects and shows, for each of them, what Lean proves there and what was found by scripts or language models.</p>

<div class="project-actions">
  <a class="project-action primary" href="https://lszoszk.github.io/lean-law-map/">Open the map</a>
  <a class="project-action" href="https://github.com/lszoszk/lean-law-map">Data and log</a>
  <a class="project-action" href="https://x.com/lszoszk">Updates on X</a>
</div>

<div class="project-metrics">
  <div><strong>200+</strong><span>projects</span></div>
  <div><strong>60+</strong><span>countries</span></div>
  <div><strong>2×</strong><span>updates a day</span></div>
</div>

## What it does

- Lists the public projects that formalize law, legal rules or legal reasoning in Lean 4, with their sources, licence and build status.
- Separates what Lean proves in each project (e.g., that a reference points to an article that exists) from what a script or a language model found.
- Gives the counts of cross-references checked and faults reported, as each project states them, together with its own caveats.
- Groups the projects by approach: the structure of legislation, legal rules written as programs, and legal reasoning.

## What it does not do

The map does not re-run the projects' proofs. A fault proved in a project is a fault in its model of the law, which is not necessarily an error in the law itself (a reference to a repealed act may be covered, for instance, by a transitional provision). Corrections and missing projects are welcome as issues on GitHub.
