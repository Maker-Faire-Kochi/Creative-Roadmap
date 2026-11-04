// X: single posts with an image or a video, and threads (carousel slides; a CTA's link reply), scheduled from x.com's
// own composer. UNCALIBRATED until the first supervised run; selectors use X's data-testid attributes, and every step
// verifies itself. Calibrate with `node schedule.mjs inspect x`.
// Threads: x.com's web scheduler has historically offered Schedule only for a single post. If the schedule control
// disappears once a reply is added, the driver stops and says so (report live test #11/#13): schedule post 1 alone and
// reply by hand at its time, or use X Pro.
import { files, norm, parts, step, typeLines, verifyText } from './common.mjs';

const HANDLE = () => process.env.MFK_X_HANDLE || 'makerfairekochi';

export async function alreadyScheduled(page, job) {
  await page.goto('https://x.com/compose/post/unsent/scheduled');
  await page.waitForTimeout(5000);
  return norm(await page.locator('body').innerText()).includes(norm(job.caption.parts[0].split('\n')[0]).slice(0, 50));
}

export async function schedule(page, job, { REPO, submit, shot }) {
  const c = job.caption, t = parts(job.scheduled_at), id = job.id.replace(':', '-');
  const media = files(job, REPO, /\.(jpg|mp4)$/);
  // Which media goes with which part: a thread puts one slide on each part; a single post carries all of its media.
  const perPart = job.as === 'thread' ? c.parts.map((_, i) => [media[i]]) : [media, ...c.parts.slice(1).map(() => [])];

  await step('open the composer as the org account', async () => {
    await page.goto('https://x.com/compose/post');
    await page.locator('[data-testid="tweetTextarea_0"]').waitFor({ timeout: 20000 });
    const me = await page.locator('[data-testid="SideNav_AccountSwitcher_Button"]').innerText().catch(() => '');
    if (!me.toLowerCase().includes(HANDLE().toLowerCase())) throw new Error(`logged in as "${norm(me)}", not @${HANDLE()}`);
  });
  for (const [i, text] of c.parts.entries()) {
    await step(`part ${i + 1}`, async () => {
      if (i > 0) await page.locator('[data-testid="addButton"]').last().click();
      const box = page.locator(`[data-testid="tweetTextarea_${i}"]`);
      await typeLines(page, box, text, 'Enter');
      await verifyText(box, text, `part ${i + 1}`);
      if (perPart[i].length) {
        await page.locator('input[data-testid="fileInput"]').last().setInputFiles(perPart[i]);
        await page.locator('[data-testid="attachments"]').nth(i).waitFor({ timeout: 120000 });
      }
    });
  }
  await step('set the schedule', async () => {
    const opt = page.locator('[data-testid="scheduleOption"]');
    if (!(await opt.isVisible().catch(() => false)))
      throw new Error(c.parts.length > 1 ? 'no Schedule control with a thread on this account: schedule post 1 alone and reply by hand, or use X Pro' : 'no Schedule control (check the account\'s plan)');
    await opt.click();
    const sel = page.getByRole('dialog').locator('select');
    // Month, Day, Year, Hour, Minute, AM/PM, in the order x.com shows them.
    const values = [String(t.mo), String(t.d), String(t.y), String(t.h12), String(t.mi), t.ampm.toLowerCase()];
    for (let k = 0; k < 6; k++) await sel.nth(k).selectOption(values[k]);
    const shown = norm(await page.getByRole('dialog').innerText());
    if (!shown.includes(`${t.mon}`) || !shown.includes(`${t.d}`)) throw new Error(`schedule not set: ${shown.slice(0, 200)}`);
    await page.locator('[data-testid="scheduledConfirmationPrimaryAction"]').click();
  });
  const ready = await shot(page, `${id}-ready`);
  if (!submit) return { outcome: 'ready', message: 'READY, not submitted: check the screenshot, then rerun with --submit', shot: ready };
  await step('click Schedule', async () => {
    const btn = page.locator('[data-testid="tweetButton"]');
    if (!/schedule/i.test(await btn.innerText())) throw new Error(`the button reads "${await btn.innerText()}", not Schedule: stopping`);
    await btn.click();
    await page.waitForTimeout(4000);
  });
  const after = await shot(page, `${id}-after`);
  const listed = await alreadyScheduled(page, job);
  const list = await shot(page, `${id}-scheduled-list`);
  return listed
    ? { outcome: 'ok', message: `in x.com's scheduled list for ${job.scheduled_at}`, shots: [ready, after, list] }
    : { outcome: 'unconfirmed', message: 'not in the scheduled list: check x.com before retrying', shot: list };
}
