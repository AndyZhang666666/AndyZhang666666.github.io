# Three experiments with downloadable results

[中文](README.md) · [Portfolio](../README.en.md)

## One dish, three spellings

[Compare search rules](https://andyzhang666666.github.io/studio/menu/?lang=en&example=compare) · [Ranking logic](menu/search.mjs) · [UI](menu/)

Search for `shawerma chicken wrap`. The target goes from missing to first to second. The three rankings describe one query. In the batch comparison, change the candidate from aliases to category expansion. Export **JSON** to inspect the menu, both rules, the targets and both rankings for all 18 original test queries. You can also edit dishes and aliases.

## Revise a scene

[Move the reveal to scene five](https://andyzhang666666.github.io/studio/script/?lang=en) · [Story rules](script/story.mjs) · [UI](script/)

Which line gives away the sender before the character knows? Change it to a guess, remove it or introduce a clue earlier. Download **Markdown** with the revised script, unresolved lines and edit log. The tool tracks lines marked by the author.

### Writer control

In scene 3, Ahe says “Lin Lan sent this letter.” Move the reveal to scene 5 and that line gives the story away. Is Ahe guessing, or did she see a clue? Those choices tell different stories.

I left that call to the writer. The editor checks the lines the writer marked, so an unmarked hint can slip through. Marking up a short edit can also take longer than rewriting it.

| Five-scene sample | Open flags |
| --- | ---: |
| Sender revealed in scene 3 | 0 |
| Move the reveal to scene 5 | 2 |
| Turn the first line into a question | 1 |
| Cut the second line | 0 |

[Reproduce the sequence](../scripts/test-studio.mjs). The count tracks unresolved markings in this fictional script. A clear list says nothing about the quality of the rewrite or time saved in production.

## Production credits

[Retry the second shot](https://andyzhang666666.github.io/studio/credits/?lang=en) · [Ledger rules](credits/ledger.mjs) · [UI](credits/)

The independent retry example settles 36 CR and expires 6 CR. To download your own **JSON** ledger, return to the quote, reserve credits and process individual shots. Reconcile holds, charges, returns and expired credits by shot and owner. CR is a fictional unit.

Run all three in the browser without a key. Downloads start only when requested.

## Local development

From the repository root, run `node scripts/preview.mjs` for a local server and `node scripts/test-studio.mjs` for the rule, ledger and catalog checks. The optional `scripts/review-studio-browser.mjs` exercises Chrome with Playwright. Set `STUDIO_CAPTURE` for screenshots and `PLAYWRIGHT_MODULE` for a local installation. [Original local comparison notes](README.md#本地开发)
