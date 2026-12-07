# Assetrix Early Birds — error hunt log (7 Dec 2026)

Goal: find REAL errors in Assetrix documents/code for the Early Birds "mistake found"
task (25–50 pts each). Rule: an error must be verified against White Paper 2.6
(the source of truth — "where the two differ, the white paper governs"). Typos,
style, and already-known items do NOT count.

## RESULT: no genuine error found in this sweep

Every figure I checked reconciles. The documents are unusually tight. Filing a
bogus report would get declined and burn the lane's credibility, so nothing was
filed. This log records exactly what was checked, so the next sweep starts further
along instead of re-walking the same ground.

## Checks performed (all 7 Dec 2026, WIB evening)

### 1. White paper 2.6 — internal consistency (source of truth)
- Downloaded `Assetrix_DAO_White_Paper_2_6_EN.docx`; SHA-256 matches the published
  checksum `6b9197b6…e25678` exactly.
- TABLE 13 (Phase 1 stages): durations sum to 84.9 epochs ≈ 85 (as stated);
  completion years match cumulative days/365 at every stage (0.22/0.82/1.49/2.00/
  2.35/2.62/2.88/3.26/3.88/4.74); stage capital sums to $1,537.9M ≈ $1.54B;
  final stage 1,320.2/1,537.9 = 85.85% ≈ 85.8% (as stated); stages 1–7 =
  $22.207M = 1.44% < 1.5% (as stated); stages 1–3 = $887.1k ≈ $887k (as stated).
- TABLE 30 (redemption multiplier): 1/(1−drawdown) at 23.6/38.2/50/61.8% =
  1.309/1.618/2.000/2.618 — exact.
- TABLE 33 (dilution fee at k=5.6%): 0.56/2.8/5.0/5.5% for cost basis
  0.9/0.5/0.1/0.01 of backing — matches k·(1−p/B) to rounding.
- TABLE 39 (headroom fractions): 38.2/23.6/14.6% then 0.50% at the tenth closing,
  0.81% headroom left — matches 0.382·0.618^n.
- TABLE 40 (limiting injection X/(1−X)): 0.309/0.618/1.000/1.618 — exact.
- TABLE 53 + §10.3 (probe rises): (1+g)^(2 epochs) reproduces 0.61/2.38/5.49/
  11.29% to within 0.03pp (rounding); full-pass 1.38-fold and 0.89y check out
  against the probe sequence in TABLE 51 — this also CONFIRMS the Phase 2
  compounding convention is (1+g)^t, not e^(g·t) (continuous compounding would
  give 1.57-fold, contradicting the paper's own 1.38).
- TABLE 56 fee ladders: adjacent non-zero steps ≈1.618 (transfer 0.0236→0.0382→
  0.0618→0.1; redemption 0.56→0.9→1.45→2.36→3.82) to rounding.
- §3.3: first 70M tokens at $22.21M, average 32 cents — matches stages 1–7 sum.
- Epoch 29,296 min = 20.34 days; cycle ≈ 41 days — consistent with wiki glossary.

### 2. Cross-document figures (wiki / site pages vs WP 2.6)
- Wiki glossary: exactly 23 entries (counted `<dt>`), matches the "23 entries" claim.
- Wiki figures: protection 61.8% default → 50/38.2/23.6; multiplier
  1/(1−drawdown); dilution k=5.6%; headroom fraction 38.2%; redemption fee 0.9%;
  issuance fee withheld at minting; cycle ≈41 days — all match WP.
- FAQ: exactly 62 questions (numbered 01–62), matches the claim. Spot-checked
  answers Q17/Q21/Q33/Q36/Q39/Q47 — all consistent with WP (incl. "code not
  audited by others yet; own verification disclosed", "mint curve public §3.1",
  "source published after mainnet deployment").
- Articles: exactly 10 pieces, matches the claim.
- Presentation (Sep 2026, per WP 2.2): SHA-256 matches published checksum;
  stage table ($0.0084/$0.171/$0.447/$1.17/$23.7/$200; $20.1k/$719k/$3.56M/
  $10.07M/$165.0M/$1,320.2M), $1.5B total (rounding of $1.54B), "roughly $0.9M
  by end of stage 3", "10M tokens each stage", ladders — all match WP 2.6.
- Homepage stats: "$0.001 first mint price", "100% deposit returned",
  "0% promised yield", "61.8% drawdown limit" — read from raw HTML; the
  "promised yield" figure is 0%, not a yield promise. No error.
- Entry calculator (assetrix.org/entry-calculator/): curve code implements the
  WP envelope `ln p = ln(0.001)+ln(200000)·(x+0.8·sin(2πx)/(2π))` and the
  cycloid stage shape `(θ−sinθ)/π → (1−cosθ)/2` with the pre-50M mirroring;
  stage-boundary prices reproduce TABLE 13 ($0.0084 at 10M, $0.447 at 50M,
  $200 at 100M); Phase 2 uses (1+g)^t as §10.3 requires. Clean.

### 3. Links
- 45 internal page links (from 7 downloaded pages): all HTTP 200.
- Wiki anchors: 11 anchors, all targets exist.
- 5 external links (Bitcointalk thread 5594235.0, github.com/assetrixdao,
  t.me/assetrixdao, x.com/assetrixdao, youtube.com/@assetrixdao): all 200,
  thread exists with the Assetrix announcement.

### 4. Translations
- Overview EN vs ES (both .docx, checksums match published values): 61
  paragraphs each; every digit sequence identical paragraph-by-paragraph.
  No figure mismatch.

### 5. Testnet claims — verified live on Arbitrum Sepolia (chain 421614)
- All 19 contracts from the testnet page return Sourcify v2 `exact_match`
  (creation + runtime), incl. core 0xFA4dd86D…eB4C8b. The "nineteen verified in
  two independent places" claim holds.
- Live state at block 335,771,495: backing $0.006138, mintPrice $0.050388391,
  issuanceCount 20,294,081 (stage 3, just past the $0.050 stage-2 end price —
  consistent), circulatingSupply 16,598,615, backingHigh $0.006140.
  (Matches the participant test run quoted in search results: mint 0.05039,
  backing 0.00611.)
- Faucet claim ("taken in full every day and deposited, it carries the testnet
  through all of Phase 1 in about six weeks"): limitAt by stage
  $125k/$500k/$1.2M/$2.3M/$3.7M/$5.3M/$7.1M/$10.5M/$19M/$47M per day;
  stage capital ÷ daily limit sums to ≈45 days ≈ 6.4 weeks. Claim holds.

### 6. Not pursued (checked, explainable — NOT errors)
- Guide says "thirteen questions" on the Vote screen vs TABLE 46 listing 10
  subjects: subjects ≠ questions (ban/verification, spread, loss flag split
  into separate questions). No contradiction established.
- Presentation slide 12 says "a single ladder with a step of 1.618" while the
  growth ladder contains the 50% step (ratios 1.309/1.236): the WP itself
  explains the 50% exception; a marketing slide simplifying it is not a
  wrong figure. Not filed.
- Roles formal-treatment model claim ("position 3× supply at a fifth of
  backing takes B to 0.41 of its record over four cycles"): the full-close
  value is 0.40, so 0.41 is plausible; the model is not falsifiable from the
  published text alone. Not filed.

## Where a real error could still hide (next sweep)
- Periphery appendix P1.0 (router/reader) — not yet read in full.
- Changelog/history pages — date claims not yet cross-checked.
- The holder-account UI: status page claims "ten screens in three languages"
  — screen count not yet verified against the app.
- New journal entries: already-accepted errors are listed in the public
  journal — any candidate must be checked against it first (a repeat is
  declined as "already known").

## Files
- Raw evidence: /tmp/assetrix/ (white paper, wiki, pages, ABIs, RPC outputs).
  /tmp is wiped on reboot — re-download from assetrix.org/documents if needed.
