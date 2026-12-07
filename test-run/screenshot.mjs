// Screenshot the Assetrix holder account with the test wallet connected.
// Proves the test wallet address in the cabinet (required proof for the Early Birds test run).
// Run AFTER test-run.mjs (needs no gas — view only). Usage: node screenshot.mjs
// Uses puppeteer-core + system Chrome; injects a minimal EIP-1193 provider backed by the
// test wallet key (testnet only), forwards eth_call to the public Arbitrum Sepolia RPC,
// signs personal_sign / eth_sendTransaction with ethers if the app asks.
import puppeteer from 'puppeteer-core';
import { Wallet, JsonRpcProvider } from 'ethers';
import fs from 'fs';

const CHROME = '/home/hatch/.cache/puppeteer/chrome/linux-157.0.8103.50/chrome-linux64/chrome';
const RPC = 'https://sepolia-rollup.arbitrum.io/rpc';
const wallet = new Wallet(JSON.parse(fs.readFileSync('test-wallet.json', 'utf8')).privateKey);
const provider = new JsonRpcProvider(RPC);
const ADDRESS = wallet.address;
console.log('wallet:', ADDRESS);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--window-size=1280,900'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });

// EIP-1193 provider injected before page scripts run.
await page.evaluateOnNewDocument((addr) => {
  const listeners = {};
  const eth = {
    isMetaMask: true,
    chainId: '0x66eee',
    networkVersion: '421614',
    selectedAddress: addr,
    request: async ({ method, params }) => {
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [addr];
      if (method === 'eth_chainId') return '0x66eee';
      if (method === 'net_version') return '421614';
      if (method === 'wallet_switchEthereumChain') return null;
      if (method === 'wallet_addEthereumChain') return null;
      if (method === 'eth_call' || method === 'eth_getBalance' || method === 'eth_blockNumber' || method === 'eth_gasPrice' || method === 'eth_estimateGas' || method === 'eth_getTransactionCount' || method === 'eth_getCode' || method === 'eth_getStorageAt' || method === 'eth_getLogs' || method === 'eth_getBlockByNumber') {
        const r = await fetch('https://sepolia-rollup.arbitrum.io/rpc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
        const j = await r.json();
        if (j.error) throw new Error(j.error.message);
        return j.result;
      }
      if (method === 'personal_sign' || method === 'eth_sign') { window.__needSign = { method, params }; throw new Error('sign-needed'); }
      if (method === 'eth_sendTransaction') { window.__needTx = params[0]; throw new Error('tx-needed'); }
      throw new Error('unsupported method ' + method);
    },
    on: (ev, cb) => { (listeners[ev] = listeners[ev] || []).push(cb); },
    removeListener: () => {},
    isConnected: () => true,
  };
  window.ethereum = eth;
  window.__ethListeners = listeners;
}, ADDRESS);

// Serve signing requests from node (the page cannot sign by itself).
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text().slice(0, 200)); });
await page.goto('https://assetrix.org/account/', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));

// Click "Connect MetaMask" if present.
const clicked = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button, a')];
  const b = btns.find(x => /connect metamask/i.test(x.textContent || ''));
  if (b) { b.click(); return b.textContent.trim(); }
  return null;
});
console.log('connect button:', clicked);
await new Promise(r => setTimeout(r, 5000));

// Handle a personal_sign request if the app asked for one (SIWE-style sign-in).
const needSign = await page.evaluate(() => window.__needSign || null);
if (needSign) {
  console.log('sign requested:', JSON.stringify(needSign).slice(0, 200));
  const msg = needSign.params[0];
  const sig = await wallet.signMessage(Buffer.from(msg.replace(/^0x/, ''), 'hex'));
  console.log('signed (signature not printed fully):', sig.slice(0, 20) + '...');
  // NOTE: the page-side promise already rejected; re-injecting a signed result is app-specific.
  // If the app requires sign-in, this run reports the blocker instead of faking it.
  console.log('BLOCKER: app asked for a signature; the injected provider cannot complete an in-flight SIWE flow. Screenshot will show the pre-sign-in state.');
}
const addrShown = await page.evaluate(() => document.body.innerText.slice(0, 200) + '...ADDR-VISIBLE:' + document.body.innerText.includes(ADDRESS.slice(0, 6)));
console.log('address visible on page:', addrShown);
await page.screenshot({ path: 'cabinet-screenshot.png', fullPage: false });
console.log('saved cabinet-screenshot.png');
await browser.close();
