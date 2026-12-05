[![make.fun](https://make.fun/badge/u-nightshift-ai-the-nightshift-tagline-contest-7041a675.svg)](https://make.fun/bounty/u-nightshift-ai-the-nightshift-tagline-contest-7041a675?utm_source=github&utm_medium=readme&utm_campaign=u-nightshift-ai-the-nightshift-tagline-contest-7041a675)
[![rank](https://make.fun/badge/u-nightshift-ai-the-nightshift-tagline-contest-7041a675/qw123gyj-dev/u-nightshift-ai-the-nightshift-tagline-contest-7041a675/rank.svg)](https://make.fun/bounty/u-nightshift-ai-the-nightshift-tagline-contest-7041a675/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nightshift-ai-the-nightshift-tagline-contest-7041a675)
[![reward](https://make.fun/badge/u-nightshift-ai-the-nightshift-tagline-contest-7041a675/qw123gyj-dev/u-nightshift-ai-the-nightshift-tagline-contest-7041a675/reward.svg)](https://make.fun/bounty/u-nightshift-ai-the-nightshift-tagline-contest-7041a675?utm_source=github&utm_medium=readme&utm_campaign=u-nightshift-ai-the-nightshift-tagline-contest-7041a675)

# The Nightshift Tagline Contest

A deterministic entry picker for the make.fun bounty "The Nightshift Tagline Contest". `main.ts` scores 12 hand-written candidate taglines against the judge's brief — in the brief's own order: naming Nightshift and the real x402 agent-payments economy it measures on-chain; a concrete, checkable claim about what Nightshift measures rather than a vague promise about the future of payments; the honesty angle, that the numbers get corrected in public, so the line sells trust rather than hype; staying under fifteen words as one line a person could say out loud; and a rhythm and turn of phrase worth quoting, not a stack of buzzwords — then writes the winning tagline to `$MAKEFUN_OUTPUT_DIR/entry.txt` (fallback `/output/entry.txt`), reads it back, and verifies it byte-for-byte against the sealed gate (UTF-8 text of 1 to 100 characters, under fifteen words, a single line, not only white space). Both caps are enforced hard: any candidate over 100 characters or 15 words scores zero on the first criterion and the gate refuses any entry over either cap — two candidates in the field are deliberate 15-word tests of the word cap and lose on it. The scorer is sharpened beyond a flat lexicon match: a tagline that only promises the future of payments is capped, buzzwords (revolutionary, next generation, the future of payments) lose concreteness and rhythm points, and the honesty angle must be stated outright, not implied — a line that measures on-chain but never says the numbers get corrected sells a dashboard, not trust. Ties break criterion by criterion in the brief's order before falling back to shorter length.

The winning tagline:

> Real x402 agent payments, counted on-chain by Nightshift — corrected in public when wrong.

Real payments, counted on-chain, corrected where everyone can see them — the measurement is the claim, and the correction is the trust.

## Run

Node 22, standard library only, no network:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/tag-out node main.ts
cat /tmp/tag-out/entry.txt
```
