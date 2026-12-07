// Assetrix Early Birds — test-run executor (Arbitrum Sepolia, chain 421614)
// PREREQUISITE: the test wallet needs Sepolia ETH for gas (~0.05 ETH is plenty).
// Get it from any Arbitrum Sepolia faucet in a browser (QuickNode / Alchemy / Chainlink).
// Test wallet: 0xe73B91C56A18B4406200688c6Df1A5E9844b20B1 (fresh, testnet only, key in test-wallet.json)
// Route (per White Paper + assetrix.org/testnet/guide/):
//   1. draw test stablecoins from the in-contract faucet (free, daily allowance)
//   2. approve tUSDC -> core, mint a position (1,000 tUSDC)
//   3. split the position in two (Positions.split)
//   4. redeemPosition on the first half (collateral back in full, no fee — WP §5.1)
//   5. close the second half (core.close; raises backing, no dilution fee, earns credits — WP §7.3/§7.4)
//   6. vote with the earned credits (byCredits=true) — WP §9.1
// Every step is verified against the documents; mismatches are reported as findings.
// Usage: node test-run.mjs   (expects test-wallet.json next to it; writes test-run-log.json)
import { JsonRpcProvider, Contract, Wallet, formatUnits, parseUnits } from 'ethers';
import fs from 'fs';

const RPC = 'https://sepolia-rollup.arbitrum.io/rpc';
const CORE = '0xFA4dd86D197573DFa64E06bBDA6d064dA5eB4C8b';
const POSITIONS = '0xCe29f398030300deba1bDc4d244Eba0D50B5DBC5';
const FAUCET = '0x28C9D41d9cd9329eC7818854fdb2855D030D0C5f';
const TUSDC = '0x86824192174b89333a4E39B3ee64631c744533cC';
const EXPLORER = 'https://sepolia.arbiscan.io/tx/';

const provider = new JsonRpcProvider(RPC);
const wallet = new Wallet(JSON.parse(fs.readFileSync('test-wallet.json', 'utf8')).privateKey, provider);
const coreAbi = JSON.parse(fs.readFileSync('/tmp/assetrix/core-abi.json', 'utf8')).abi;
const posAbi = JSON.parse(fs.readFileSync('/tmp/assetrix/positions-abi.json', 'utf8')).abi;
const faucetAbi = JSON.parse(fs.readFileSync('/tmp/assetrix/faucet-abi.json', 'utf8')).abi;
const erc20Abi = ['function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function approve(address,uint256) returns (bool)', 'function allowance(address,address) view returns (uint256)'];

const core = new Contract(CORE, coreAbi, wallet);
const positions = new Contract(POSITIONS, posAbi, wallet);
const faucet = new Contract(FAUCET, faucetAbi, wallet);
const tusdc = new Contract(TUSDC, erc20Abi, wallet);

const log = { wallet: wallet.address, chain: 421614, steps: [], startedAt: new Date().toISOString() };
function note(step, data) { log.steps.push({ step, ...data }); console.log(`[${step}]`, JSON.stringify(data)); }
async function send(label, fn) {
  const tx = await fn();
  note(label, { hash: tx.hash, url: EXPLORER + tx.hash });
  const rc = await tx.wait();
  note(label + '-receipt', { block: rc.blockNumber, status: rc.status, gasUsed: rc.gasUsed.toString() });
  if (rc.status !== 1) throw new Error(label + ' reverted');
  return rc;
}

const eth = await provider.getBalance(wallet.address);
note('eth-balance', { eth: formatUnits(eth, 18) });
if (eth === 0n) { console.log('BLOCKED: no Sepolia ETH for gas. Drip ~0.05 ETH to ' + wallet.address + ' from a browser faucet, then re-run.'); fs.writeFileSync('test-run-log.json', JSON.stringify(log, null, 2)); process.exit(2); }

const dec = await tusdc.decimals();
const mintBefore = await core.mintPrice();
const backingBefore = await core.backing();
const issuanceBefore = await core.issuanceCount();
note('chain-state-before', { mintPrice: formatUnits(mintBefore, 18), backing: formatUnits(backingBefore, 18), issuanceCount: formatUnits(issuanceBefore, 18), stage: (await core.stage()).toString(), cycle: (await core.cycle()).toString() });
note('faucet-state', { dailyLimit: formatUnits(await faucet.dailyLimit(), 18), remainingToday: formatUnits(await faucet.remainingToday(), 18) });

// 1. draw 10,000 tUSDC from the in-contract faucet (guide: one press = 10,000)
const drawAmt = parseUnits('10000', dec);
await send('faucet-draw-tusdc', () => faucet.draw(wallet.address, drawAmt));
note('tusdc-balance-after-draw', { tusdc: formatUnits(await tusdc.balanceOf(wallet.address), dec) });

// 2. approve + mint a 1,000 tUSDC position
const deposit = parseUnits('1000', dec);
await send('approve-tusdc', () => tusdc.approve(CORE, deposit));
const feeRate = await core.feeRate();
note('fee-rate', { feeRateBps: feeRate.toString() });
const nextIdBefore = await positions.nextId();
await send('mint-position', () => core.mint(TUSDC, deposit));
const positionId = nextIdBefore; // id assigned to the new position
note('position', { id: positionId.toString(), data: await positions.data(positionId).then(d => d.map(x => x.toString())) });
note('tusdc-balance-after-mint', { tusdc: formatUnits(await tusdc.balanceOf(wallet.address), dec) });

// 3. split into 2 equal parts (WP §2.1: parts keep currency + cost basis; TABLE 4)
await send('split-position', () => positions.split(positionId, 2, 0));
const id2 = positionId + 1n;
note('split-result', { part1: (await positions.data(positionId)).map(x => x.toString()), part2: (await positions.data(id2)).map(x => x.toString()) });

// 4. redeem the first half (WP §5.1: collateral back in full, no fee)
const balBeforeRedeem = await tusdc.balanceOf(wallet.address);
await send('redeem-position-half', () => core.redeemPosition(positionId));
const balAfterRedeem = await tusdc.balanceOf(wallet.address);
note('redeem-result', { tusdcBefore: formatUnits(balBeforeRedeem, dec), tusdcAfter: formatUnits(balAfterRedeem, dec), returned: formatUnits(balAfterRedeem - balBeforeRedeem, dec) });

// 5. close the second half (WP §7.3/§7.4: raises backing -> no fee + voting credits)
const astrxBefore = await core.balanceOf(wallet.address);
const creditsBefore = await core.credits(wallet.address);
await send('close-position-half', () => core.close(id2));
const astrxAfter = await core.balanceOf(wallet.address);
const creditsAfter = await core.credits(wallet.address);
note('close-result', { astrxBefore: formatUnits(astrxBefore, 18), astrxAfter: formatUnits(astrxAfter, 18), astrxReceived: formatUnits(astrxAfter - astrxBefore, 18), creditsBefore: formatUnits(creditsBefore, 18), creditsAfter: formatUnits(creditsAfter, 18), creditsEarned: formatUnits(creditsAfter - creditsBefore, 18) });

// 6. vote with credits (WP §9.1). Subject 0 = early transition to Phase 2 (TABLE 46 order);
//    vote AGAINST (support=false) so the test does not push any change. Static-call first.
const credits = creditsAfter - creditsBefore;
if (credits > 0n) {
  const w = credits > parseUnits('10', 18) ? parseUnits('10', 18) : credits;
  try {
    await core.vote.staticCall(0, '0x0000000000000000000000000000000000000000000000000000000000000000', false, w, true);
    note('vote-static-call', { ok: true });
    await send('vote-credits-against-early-phase2', () => core.vote(0, '0x0000000000000000000000000000000000000000000000000000000000000000', false, w, true));
    note('vote-result', { creditsAfterVote: formatUnits(await core.credits(wallet.address), 18), astrxAfterVote: formatUnits(await core.balanceOf(wallet.address), 18) });
  } catch (e) { note('vote-blocked', { reason: (e.reason || e.message || String(e)).slice(0, 300) }); }
} else { note('vote-skipped', { reason: 'no credits earned from closing' }); }

note('chain-state-after', { mintPrice: formatUnits(await core.mintPrice(), 18), backing: formatUnits(await core.backing(), 18), issuanceCount: formatUnits(await core.issuanceCount(), 18) });
log.finishedAt = new Date().toISOString();
fs.writeFileSync('test-run-log.json', JSON.stringify(log, null, 2));
console.log('DONE. Log: test-run-log.json');
