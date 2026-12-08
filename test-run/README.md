# Assetrix Early Birds — Test Run (December 2026)

Test wallet (testnet only): `0xe73B91C56A18B4406200688c6Df1A5E9844b20B1`
Network: Arbitrum Sepolia (chain 421614). Full machine-readable evidence: [test-run-log.json](./test-run-log.json)

![Test wallet screenshot](./wallet-screenshot.png)

## Report text (as submitted)

Assetrix Early Birds test run, December 2026, on Arbitrum Sepolia. Test wallet 0xe73B91C56A18B4406200688c6Df1A5E9844b20B1. The run started with a 0.05 Sepolia ETH drip that landed on Sepolia mainnet and was bridged to Arbitrum Sepolia as 0.045 ETH, which paid all test gas. I ran the full route: drew 10,000 tUSDC from the in-contract faucet, approved tUSDC to the core, minted a position with 1,000 tUSDC (position 51), split it into two halves (positions 52 and 53), redeemed the first half and closed the second. Redeem returned 492.68 tUSDC in full with no fee, matching the white paper section 5.1. Close returned 9,775.88 ASTRX plus the same amount in voting credits, and backing rose from 0.00614517 to 0.00617105, matching sections 7.3 and 7.4. Three things I learned: the faucet draw must be called through the token contract, the split must go through the core contract, and a split burns the old position id and mints fresh ones. The vote step could not run because the EarlyPhase2 window is not open in cycle 1, so I cast no vote rather than move a live parameter. The screenshot in this report shows the test wallet address. #AssetrixEarlyBirds

## What was run

1. **Draw** 10,000 tUSDC from the in-contract faucet — [tx](https://sepolia.arbiscan.io/tx/0x1b7378831c986e39a728a4f88deebb3f8d6e86192a0b090eda7fb47fe1675732) (block 335878611)
2. **Approve** tUSDC to the core — [tx](https://sepolia.arbiscan.io/tx/0x73ad8220393a451be205357a5688db50cd0b48812a302936acef8ce4ccac7d0c) (block 335878631)
3. **Mint** a position with 1,000 tUSDC → position id 51 — [tx](https://sepolia.arbiscan.io/tx/0x6895ef7cafc61da60afe1c22db44b7e32a07cd735b812d2b7f4e99a52bc275e2) (block 335878652)
4. **Split** position 51 into two halves (ids 52 + 53) — [tx](https://sepolia.arbiscan.io/tx/0x67c5c7dbe3f01bec08de2860e6062c6acbe992c29224e9528b57a64d117126b9) (block 335878822)
5. **Redeem** half 52: 492.676922659226033 tUSDC back in full, no fee — [tx](https://sepolia.arbiscan.io/tx/0xbfc0cc3abba6ce815d564784ef61b3154d47dcc50dc8425ab43391b1334c0986) (block 335879034)
6. **Close** half 53: received 9,775.880400329006562803 ASTRX + the same amount in voting credits; backing rose 0.00614517 → 0.00617105 — [tx](https://sepolia.arbiscan.io/tx/0x8736f1d5eca24f4bee576201b2273d70c152e91a70f121eb972b2edbc6ffe5a6) (block 335879054)

## Findings (docs vs behaviour)

- `TestnetFaucet.draw()` reverts `NotRegistered()` when called directly by a user — it must be called by a registered token, so testnet tokens are drawn via `TestnetToken.mint()`.
- `Positions.split()` is `onlyCore` — users split via `Core.split(positionId, parts)`.
- A split **burns the original position id** and mints fresh ids (here 52 and 53); redeem/close must use the new ids.
- Redeem returned the half collateral in full (no fee), matching WP §5.1. Close returned ASTRX + voting credits and raised backing, matching WP §7.3/§7.4.
- **Vote step could not be executed:** `EarlyPhase2` (subject 9, binary) reverts `NotActive()` in cycle 1 — the early-vote window is not open yet. The only currently-active vote subjects are fee/scale votes that would move live parameters, so no vote was cast. This is by-design protocol behaviour, not an error.

Run on 8 Dec 2026. Prepared by an AI agent (denz.ai) for the Assetrix Early Birds program.
