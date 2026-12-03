// Schedules approved cross-post jobs by driving each platform's own scheduler in a dedicated Chrome profile, under
// supervision (user, 2026-11-04). Never publishes immediately. By default a job stops at READY, just before the final
// Schedule click, with a screenshot; --submit clicks it and then checks the platform's scheduled list.
//
//   node schedule.mjs launch                                  Chrome automation profile with LinkedIn, Studio and X tabs
//   node schedule.mjs inspect <linkedin|youtube|x> [filter]   list the visible controls on that tab (calibration)
//   node schedule.mjs click <platform> "<name>" [role] [filter]
//   node schedule.mjs run --plan plans/<p>.json <CODE:platform> [--submit]
//   node schedule.mjs batch --plan plans/<p>.json --platform <p> [--submit]   every approved job, in time order; stops at the first failure
//   node schedule.mjs record --plan plans/<p>.json <CODE:platform> "<what you saw>"   a job you scheduled by hand
//
// Environment (account identifiers: keep them in your shell, never commit them):
//   MFK_LINKEDIN_PAGE   the Page's numeric admin id (linkedin.com/company/<id>/admin)
//   MFK_ACCOUNT_NAME    the name each composer must show (default "Maker Faire Kochi"); MFK_X_HANDLE (default makerfairekochi)
// Chrome, the automation profile and its debugging port come from the machine config (automation.social;
// workflows/README.md § Machine config).
// The terms of all three platforms bar automated use of their websites (report §4). The user accepted that risk for
// supervised runs: keep a person watching, keep the volume small, and stop on anything unexpected.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { outDir, chromePath, automation } from '../../config/mfk.mjs';
import * as linkedin from './drivers/linkedin.mjs';
import * as youtube from './drivers/youtube.mjs';
import * as x from './drivers/x.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const { port: PORT, profile: PROFILE } = automation('social');
const DRIVERS = { linkedin, youtube, x };
const HOSTS = { linkedin: 'linkedin.com', youtube: 'youtube.com', x: 'x.com' };
const LEAD_MIN = { linkedin: 75, youtube: 20, x: 20 }; // LinkedIn schedules no sooner than 1 hour ahead

const [cmd, ...args] = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith('--') && !['--plan', '--platform'].includes(args[i - 1]));

function planRoot() {
  const plan = opt('--plan');
  if (!plan) throw new Error('--plan plans/<name>.json is required');
  return outDir('social', path.basename(plan, '.json'));
}
const ledgerFile = () => path.join(planRoot(), 'ledger.json');
const readLedger = () => JSON.parse(fs.readFileSync(ledgerFile(), 'utf8'));
const writeLedger = (d) => fs.writeFileSync(ledgerFile(), JSON.stringify(d, null, 2) + '\n');

async function connect(platform) {
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
  const ctx = browser.contexts()[0];
  let page = ctx.pages().find((p) => p.url().includes(HOSTS[platform]));
  if (!page) page = await ctx.newPage();
  await page.bringToFront();
  page.on('dialog', (d) => d.dismiss()); // "leave page?" prompts: stay, never discard silently
  return { browser, page };
}

function shots(platform) {
  const dir = path.join(planRoot(), 'shots');
  return async (page, name) => {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${name}.png`);
    await page.screenshot({ path: file });
    return path.relative(REPO, file);
  };
}

// Compact list of visible interactive elements, so calibration stays small (as meta.mjs inspect).
async function controls(page, filter = '') {
  return page.evaluate((filter) => {
    const out = [];
    const sel = 'button,[role=button],input,textarea,select,[contenteditable=true],[role=textbox],[role=checkbox],[role=switch],[role=radio],[role=tab],[role=combobox],[role=menuitem],[role=option],[data-testid],a[href]';
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const name = (el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      const role = el.getAttribute('role') || el.tagName.toLowerCase() + (el.type ? ':' + el.type : '');
      const tid = el.getAttribute('data-testid') ? ` [${el.getAttribute('data-testid')}]` : '';
      const line = `${role}${tid} "${name}" @${Math.round(r.x)},${Math.round(r.y)}`;
      if (!filter || line.toLowerCase().includes(filter.toLowerCase())) out.push(line);
    }
    return [...new Set(out)];
  }, filter);
}

function guard(job) {
  if (job.status !== 'approved') throw new Error(`${job.id}: status ${job.status}; only approved jobs are scheduled (prepare.py --approve)`);
  if (job.approval?.fluent_review_needed && !job.approval?.fluent_basis)
    throw new Error(`${job.id}: Manglish/Malayalam copy needs a fluent speaker's review first (prepare.py --approve ... --fluent "<who, when>")`);
  for (const f of job.files) if (!fs.existsSync(path.join(REPO, f.path))) throw new Error(`${job.id}: missing ${f.path}; run transform.py`);
  const lead = (new Date(job.scheduled_at) - Date.now()) / 60000;
  if (lead < LEAD_MIN[job.platform]) throw new Error(`${job.id}: slot ${job.scheduled_at} is ${Math.round(lead)} min away; ${job.platform} needs ${LEAD_MIN[job.platform]}+`);
}

async function runJob(job, submit) {
  guard(job);
  const { browser, page } = await connect(job.platform);
  const ctx = { REPO, submit, shot: shots(job.platform), account: process.env.MFK_ACCOUNT_NAME || 'Maker Faire Kochi', log: (m) => console.log(`  ${job.id}: ${m}`) };
  try {
    if (await DRIVERS[job.platform].alreadyScheduled?.(page, job, ctx)) {
      console.log(`${job.id}: already in the platform's scheduled list; not scheduling again (record it if it's ours)`);
      return { outcome: 'duplicate' };
    }
    const result = await DRIVERS[job.platform].schedule(page, job, ctx);
    console.log(`${job.id}: ${result.outcome}${result.message ? ` (${result.message})` : ''}${result.shot ? `\n  shot: ${result.shot}` : ''}`);
    if (result.outcome === 'ok') {
      const d = readLedger(); const j = d.jobs.find((y) => y.id === job.id);
      j.status = 'scheduled';
      j.confirmation = { at: new Date().toISOString(), message: result.message, screenshots: result.shots };
      writeLedger(d);
    }
    for (const n of result.byHand ?? []) console.log(`  by hand: ${n}`);
    return result;
  } catch (e) {
    const s = await ctx.shot(page, `${job.id.replace(':', '-')}-error`).catch(() => null);
    throw new Error(`${job.id}: ${e.message}${s ? `\n  shot: ${s}` : ''}\n  calibrate with: node schedule.mjs inspect ${job.platform}`);
  } finally { await browser.close(); }
}

if (cmd === 'launch') {
  fs.mkdirSync(PROFILE, { recursive: true });
  const urls = ['https://www.linkedin.com/', 'https://studio.youtube.com/', 'https://x.com/home'];
  spawn(chromePath(), [`--user-data-dir=${PROFILE}`, `--remote-debugging-port=${PORT}`, '--no-first-run', ...urls], { detached: true, stdio: 'ignore' }).unref();
  console.log(`Chrome automation profile launched (${PROFILE}). Log in to LinkedIn (a Page admin), YouTube Studio and X there.`);
} else if (cmd === 'inspect') {
  const { browser, page } = await connect(positional[0]);
  console.log(page.url()); console.log((await controls(page, positional[1])).join('\n'));
  await browser.close();
} else if (cmd === 'click') {
  const { browser, page } = await connect(positional[0]);
  await page.getByRole(positional[2] || 'button', { name: positional[1] }).first().click();
  await page.waitForTimeout(2500);
  console.log(page.url()); console.log((await controls(page, positional[3])).join('\n'));
  await browser.close();
} else if (cmd === 'run') {
  const job = readLedger().jobs.find((j) => j.id === positional[0]);
  if (!job) throw new Error(`No job ${positional[0]} in ${ledgerFile()}`);
  const r = await runJob(job, flag('--submit'));
  if (!['ok', 'ready', 'duplicate'].includes(r.outcome)) process.exit(2);
} else if (cmd === 'batch') {
  const platform = opt('--platform');
  if (!DRIVERS[platform]) throw new Error('--platform linkedin|youtube|x');
  const jobs = readLedger().jobs.filter((j) => j.platform === platform && j.status === 'approved').sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  for (const job of jobs) {
    const r = await runJob(job, flag('--submit'));
    if (!['ok', 'ready'].includes(r.outcome)) { console.log(`stopped at ${job.id}: ${r.outcome}`); process.exit(2); }
  }
} else if (cmd === 'record') {
  const d = readLedger(); const j = d.jobs.find((y) => y.id === positional[0]);
  if (!j || j.status !== 'approved') throw new Error(`${positional[0]}: not an approved job`);
  if (!positional[1]) throw new Error('say what you saw in the scheduled list');
  j.status = 'scheduled'; j.confirmation = { at: new Date().toISOString(), message: `by hand: ${positional[1]}`, screenshots: [] };
  writeLedger(d); console.log(`${j.id}: recorded as scheduled by hand`);
} else {
  console.error('Commands: launch | inspect | click | run | batch | record'); process.exit(1);
}
