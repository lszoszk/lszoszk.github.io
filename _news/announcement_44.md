---
layout: post
date: 2026-12-10 23:30:00+0100
inline: true
related_posts: false
---

⚖️ I have put the International Covenant on Civil and Political Rights into Lean, the programming language in which a computer checks every step of a proof. The first version of <a href="https://github.com/lszoszk/iccpr-lean"><strong>iccpr-lean</strong></a> covers the structure of the Covenant (Lean proves that all 41 internal cross-references point to existing provisions and that the list of non-derogable rights matches article 4 (2)), a concordance of the five authentic texts, the limitation clauses in English and French and a register of 1,612 derogation notices (974 entries of the UN Treaty Collection since 1976 and 638 notifications of 2015–2026), with 92 theorems checked in GitHub Actions. Interestingly, two notifications from the COVID-19 pandemic, of Ethiopia and Togo, name freedom of religion (article 18) inside a derogation, although article 18 is on the list of article 4 (2). These are flags for reading rather than findings, since article 18 (3) also allows ordinary limitations for public health. The register can be browsed in <a href="https://lszoszk.github.io/iccpr-lean/">the explorer</a>, and the code is open under Apache 2.0.
