# Andy Zhang · Product experiments

[Live portfolio](https://andyzhang666666.github.io/?lang=en) · [中文](README.md) · [GitHub profile](https://github.com/AndyZhang666666) · [Project index](https://github.com/AndyZhang666666/AndyZhang666666/blob/main/PROJECTS.en.md)

[Featured work](https://andyzhang666666.github.io/?lang=en#selected) · TasteRoom · Eval Lab · The Next Six · Bundle Lab

**Pick a task**　[Recover a ticket](https://andyzhang666666.github.io/agent-bench/?lang=en) · [Check a policy by date](https://andyzhang666666.github.io/rag-lab/?lang=en) · [Choose a feed blind](https://andyzhang666666.github.io/next-screen/?lang=en) · [Compare a diary’s three reviews](https://andyzhang666666.github.io/llm-output-eval/runs/?lang=en)

**Should one camping video change half your feed?**

[Adjust the next six](https://andyzhang666666.github.io/next-screen/?lang=en) · [Try a ranking rule](https://andyzhang666666.github.io/next-screen/?lang=en#policy) · [Methods and examples](next-screen/)

Remove one watch from two fictional histories. One viewer keeps a single camping post, the other keeps three. Set a cap and see which posts make room for discovery.

**The ticket update timed out. Should the agent submit it again?**\
[Replay the missing receipt](https://andyzhang666666.github.io/agent-bench/?lang=en) · [Python & SQLite](agent-bench/backend/) · [Grader](agent-bench/backend/grading.py) · [Recovery tests](agent-bench/tests/test_recovery_grading.py)

Both runs added one note. Only one looked up the original operation ID. The public replay keeps the recorded grades. The offline tests change the receipt or its timing to see which runs still pass.

**Can I borrow the same monitor for 14 days or 30?**\
[Change the date and rerun](https://andyzhang666666.github.io/rag-lab/?lang=en) · [RAG Lab](rag-lab/README.en.md) · [Retrieval and version checks](rag-lab/engine.mjs) · [Test records](rag-lab/evidence/)

Select “06 / 30”, then “07 / 01”. One day changes the monitor loan limit from 30 days to 14. Compare the effective dates on the two citations. The fictional policies are searched in your browser without a key.

**All 18 searches find the right dish. Would you ship this ranking?**\
[Compare three search rules](https://andyzhang666666.github.io/studio/menu/?lang=en&example=compare) · [Search logic and labels](studio/menu/search.mjs)

Try `shawerma chicken wrap`. Spelling aliases put chicken first. Widen the match to other wraps and sort by popularity, and falafel takes its place. Choose **All wraps, popular first** in the batch comparison. On 18 hand-labeled test queries the target appears **18 times** and ranks first **14 times**. The menu is fictional.

**Would you take ¥24,000 less a year for a chance to lead a new product?**\
[Try Decision Studio (in Chinese)](https://andyzhang666666.github.io/decision-lab/) · [Design notes and 36-second walkthrough](https://andyzhang666666.github.io/decision-lab/method.html?lang=en) · [Source code](https://github.com/AndyZhang666666/AndyZhang666666.github.io/tree/main/_decision-studio)

Pick an offer, then ask your future manager who gets to set product direction in the first three months. Which reply would change your mind? You can also weigh a job change or a move to another city. All three scenarios are original fiction. The public demo runs in your browser without calling a live AI model.

## More tools in this repository

- [Before You Boost](https://andyzhang666666.github.io/first-flight/?lang=en) · Compare the ad with checkout and inspect a control group before deciding on more spend. [Source](first-flight/)
- [Revise a scene](https://andyzhang666666.github.io/studio/script/?lang=en) · Move a reveal and fix the lines that give it away. [Design choice](studio/README.en.md#writer-control) · [Source](studio/script/)
- [Production credits](https://andyzhang666666.github.io/studio/credits/?lang=en) · Reconcile a failed shot with the balance after a retry. [Source](studio/credits/)
- [TasteRoom](https://andyzhang666666.github.io/tasteroom/?lang=en) · Compare layouts before deciding which preferences to keep. [Source](tasteroom/)
- [Suibianju](https://andyzhang666666.github.io/suibianju/?lang=en) · Try changing a budget without committing the group. [Source](suibianju/)

[Studio downloads](studio/README.en.md) · [25 works in the catalog](https://andyzhang666666.github.io/works/?lang=en#catalog)

[Three role-specific résumés (Chinese PDFs)](https://andyzhang666666.github.io/?lang=en#resumes) · [Find work by task](https://andyzhang666666.github.io/?lang=en#jd)

## Standalone repositories

[Eval Lab](https://github.com/AndyZhang666666/llm-output-eval), [Filing Eval](https://github.com/AndyZhang666666/filing-eval), [Bundle Lab](https://github.com/AndyZhang666666/bundle-lab), [Growth](https://github.com/AndyZhang666666/growth-experiment-lab), [Pricing](https://github.com/AndyZhang666666/pricing-model-sim) and other tools have independent source repositories. This site hosts their experience links and deployment files. Change their logic in the source repository rather than creating a second implementation here.

## Local development

[Agent setup](agent-bench/README.en.md) · [RAG setup](rag-lab/README.en.md) · [TasteRoom](tasteroom/README.en.md) · [Suibianju](suibianju/README.en.md)

The portfolio is a static HTML / CSS / JavaScript site, published from `main` using GitHub Pages.

```sh
node scripts/preview.mjs
```

Content and project cards are organised in `data.json` and `content/`. The existing content-generation script is `scripts/update-content.mjs`; check its extension-preservation logic before regenerating so that parallel additions remain intact.

Agent Bench and RAG Lab provide optional local APIs. Their own READMEs explain startup, scope, model configuration and checks. GitHub Pages serves their public frontends, not those backends, and does not automatically call paid models.

## Design and records

The portfolio retains theme switching, animated backgrounds, section navigation and research illustrations. Cards distinguish runnable tools, written cases and external destinations. Actual product screenshots can be enlarged, and full tools have direct links.

[CHANGELOG](CHANGELOG.md) records actual changes. [Showcase design, Chinese](docs/DEMO-SHOWCASE-20261028.md) explains presentation decisions. Modules include product scope, implementation and validation material. Interface checks, historical outputs and new model evaluations are recorded separately.

Existing module licences and font notices apply. See the [Chinese README](README.md) for earlier release notes.

<details>
<summary>Earlier releases and review notes (status at the time)</summary>

The local review adds three independent tools for scene revision, multilingual menu search and production credits. Three guided presentations sit alongside the four selected demos. [Open the review guide](studio/README.md)

**Four-demo craft update published (2026-11-13):** workspace, interaction and artwork refinements for TasteRoom, Eval, Bundle and Trustworthy RAG are live. All three repositories retain ordinary merge commits, successful Pages deployments and actual HTTPS task checks. Local review remains available. [Release and GitHub history](docs/RELEASE-20261113.md) · [Changes and verification scope](docs/FOUR-DEMO-CRAFT-20261112.md).

2026-11-11 development branch: four tools add citation checks, revision review, targeting assumptions and read-only scene comparisons. Existing calculations, rubrics, source permissions and persistence contracts remain intact. These changes are not merged or deployed. [Scope, evidence and local review](docs/DEMO-TASK-LOOPS-20261111.md). Dated entries below retain their historical release status.

2026-11-09 interface follow-up: RAG keeps dates and source snapshots within the desktop viewport, separates boundary presets from complete tasks, and translates file failures into actionable messages. Eval improves mobile navigation and short-manuscript spacing; Bundle brings the sensitivity matrix forward and consolidates break-even figures. Calculations and state contracts are unchanged. Independent tools remain in their own repositories. [Scope and verification](docs/DEMO-LAYOUT-POLISH-20261109.md).

2026-11-09 approved release: the four featured products are **Eval Lab → TasteRoom → Bundle Lab → Trustworthy RAG**. Bring your own manuscript, poster content/image, order baseline or text sources; leave with a review, artwork, validation plan or evidence-backed draft. Commute and all 18 works remain available. The approved V2 hero, mobile directory, palettes and motion are preserved. The user approved publication. Merge, deployment and live verification are tracked separately in the [release record](docs/RELEASE-FOUR-PRODUCTS-20261109.md). [Joint PRD](docs/DEMO-PRODUCT-DEPTH-PRD-20261109.md) · [Delivery and verification](docs/FOUR-PRODUCT-REVIEW-20261109.md) · [Local review](LOCAL-REVIEW.md).

2026-11-09 local candidate: **Eval → TasteRoom → Bundle → Trustworthy RAG**, with Commute retained in the18-work library. Short tasks, actual UI captures, links and owned case studies are updated while the original visual shell and motion remain. [Scope, generation and checks](docs/SELECTED-DEPTH-20261109.md). Not merged or published; dated entries below retain their historical status.

2026-11-07: Added Squid Lab with finite/infinite rule comparisons, event replay, paired simulations and twelve spot challenges. The original 17 projects remain; the poker group now has four entries. See [integration notes](docs/SQUID-LAB-20261107.md).

2026-11-03: Integrates the reviewed reversible presentation view, four case-anchor fixes and TasteRoom's task help, explicit consent states and draft recovery. Original development history is retained; the PR and Pages run record the final publication status. [Release scope](docs/RELEASE-20261103.md).

2026-11-01: Featured work now covers Eval Lab, TasteRoom, Bundle Lab and Commute Compare. Bring personal material, export a usable result, and keep original evidence separate from simulated or conditional outcomes. [Release scope](docs/RELEASE-20261101.md).

This repository hosts my personal site and four independent products. Professional experience, product decisions, research and runnable demos are presented separately. Each project explains its data and run mode.

The current local selection is **Eval Lab, TasteRoom, Bundle Lab and Trustworthy RAG**. Direction controls change order; all four remain available. Commute Compare and Agent Execution Bench remain in the complete18-work library. [Previous integrated release](docs/RELEASE-20261103.md).

</details>
