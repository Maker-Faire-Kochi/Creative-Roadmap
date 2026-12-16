// YouTube Studio: Shorts (upload, title, description, Tags field, not-for-kids, caption tracks, scheduled visibility)
// and Posts-tab posts (carousels and CTA images). UNCALIBRATED until the first supervised run; Studio's ids below are
// its long-standing element ids, and every step verifies itself. Calibrate with `node schedule.mjs inspect youtube`.
// By hand after scheduling (Studio has no stable controls for them): Related video, playlist, cover frame.
import { chooseFiles, files, norm, parts, step, typeLines, verifyText } from './common.mjs';

export async function alreadyScheduled(page, job) {
  if (job.as !== 'short') return false;
  await page.goto('https://studio.youtube.com/');
  await page.getByRole('link', { name: /^Content$/i }).first().click().catch(() => {});
  await page.waitForTimeout(5000);
  return norm(await page.locator('body').innerText()).includes(norm(job.caption.title));
}

async function shortJob(page, job, { REPO, submit, shot, log }) {
  const c = job.caption, t = parts(job.scheduled_at), id = job.id.replace(':', '-');
  const byHand = ['Related video (Studio > the Short > Related video)', 'add to the series playlist', 'check the cover frame'];
  await step('open the upload dialog', async () => {
    await page.goto('https://studio.youtube.com/');
    await page.locator('#create-icon, [aria-label="Create"]').first().click();
    await chooseFiles(page, () => page.getByRole('menuitem', { name: /Upload videos/i }).first().click()
      .then(() => page.locator('#select-files-button').click()), files(job, REPO, /\.mp4$/));
    await page.locator('ytcp-uploads-dialog').waitFor({ timeout: 30000 });
  });
  await step('title and description', async () => {
    const title = page.locator('#title-textarea #textbox');
    await title.waitFor({ timeout: 60000 });
    await title.click(); await page.keyboard.press('Meta+A'); await page.keyboard.insertText(c.title);
    await verifyText(title, c.title, 'title');
    const desc = page.locator('#description-textarea #textbox');
    await typeLines(page, desc, c.body, 'Enter');
    await verifyText(desc, c.body, 'description');
  });
  await step('not made for kids', async () => {
    await page.locator('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]').click();
  });
  if (c.tags_field?.length) await step('Tags field', async () => {
    await page.locator('#toggle-button').click();
    const tags = page.locator('#tags-container input, input[aria-label="Tags"]').first();
    await tags.fill(c.tags_field.join(', ') + ',');
  });
  const srt = files(job, REPO, /\.srt$/);
  if (srt.length) byHand.push(`caption tracks: upload ${srt.map((f) => f.split('/').pop()).join(', ')} (Studio > Subtitles > Upload file > With timing); set the video language (Malayalam for Manglish speech)`);
  await step('to Visibility', async () => {
    for (let i = 0; i < 3; i++) { await page.locator('#next-button').click(); await page.waitForTimeout(1200); }
  });
  await step('schedule', async () => {
    await page.locator('#second-container-expand-button').click();
    await page.locator('#datepicker-trigger').click();
    const date = page.locator('ytcp-date-picker input').first();
    await date.fill(`${t.mon} ${t.d}, ${t.y}`); await page.keyboard.press('Enter');
    const time = page.locator('#time-of-day-container input').first();
    await time.fill(`${t.h12}:${String(t.mi).padStart(2, '0')} ${t.ampm}`); await page.keyboard.press('Enter');
    const shown = norm(await page.locator('ytcp-uploads-dialog').innerText());
    if (!shown.includes(`${t.mon} ${t.d}, ${t.y}`)) throw new Error(`date not set: ${shown.slice(0, 200)}`);
  });
  await step('wait for processing checks', async () => {
    for (let i = 0; i < 180; i++) {
      if (await page.locator('#done-button[aria-disabled="false"], #done-button:not([disabled])').count()) return;
      await page.waitForTimeout(1000);
    }
    throw new Error('Schedule button still disabled after 3 minutes');
  });
  const ready = await shot(page, `${id}-ready`);
  if (!submit) return { outcome: 'ready', message: 'READY, not submitted: check the screenshot, then rerun with --submit', shot: ready, byHand };
  await step('click Schedule', async () => {
    await page.locator('#done-button').click();
    await page.getByText(/Video scheduled|scheduled/i).first().waitFor({ timeout: 60000 });
  });
  const after = await shot(page, `${id}-after`);
  await page.keyboard.press('Escape').catch(() => {});
  return { outcome: 'ok', message: `Studio: "Video scheduled" for ${job.scheduled_at}`, shots: [ready, after], byHand };
}

async function postJob(page, job, { REPO, submit, shot }) {
  const t = parts(job.scheduled_at), id = job.id.replace(':', '-');
  await step('open the Posts composer', async () => {
    await page.goto('https://www.youtube.com/');
    await page.goto((await page.locator('a[href*="/channel/"], a[href^="/@"]').first().getAttribute('href').then((h) => new URL(h, 'https://www.youtube.com').href)) + '/posts');
    await page.locator('#commentbox, ytd-backstage-post-dialog-renderer, [aria-label*="post" i]').first().click();
  });
  await step('images', async () => {
    await chooseFiles(page, () => page.getByRole('button', { name: /Image/i }).first().click(), files(job, REPO, /\.jpg$/));
    await page.waitForTimeout(4000);
  });
  await step('text', async () => {
    const box = page.locator('#contenteditable-root').first();
    await typeLines(page, box, job.caption.body, 'Enter');
    await verifyText(box, job.caption.body, 'post text');
  });
  await step('schedule', async () => {
    await page.getByRole('button', { name: /Schedule|more options/i }).first().click();
    await page.getByText(/Schedule post/i).first().click();
    const shown = `${t.mon} ${t.d}, ${t.y}`;
    await page.getByRole('textbox', { name: /date/i }).first().fill(shown); await page.keyboard.press('Enter');
    await page.getByRole('textbox', { name: /time/i }).first().fill(`${t.h12}:${String(t.mi).padStart(2, '0')} ${t.ampm}`); await page.keyboard.press('Enter');
  });
  const ready = await shot(page, `${id}-ready`);
  if (!submit) return { outcome: 'ready', message: 'READY, not submitted: check the screenshot, then rerun with --submit', shot: ready };
  await step('click Schedule', async () => { await page.getByRole('button', { name: /^Schedule$/i }).last().click(); await page.waitForTimeout(4000); });
  const after = await shot(page, `${id}-after`);
  return { outcome: 'unconfirmed', message: 'Posts-tab scheduling has no list to check yet: look at the channel\'s scheduled posts, then `record` it', shot: after };
}

export async function schedule(page, job, ctx) {
  return job.as === 'short' ? shortJob(page, job, ctx) : postJob(page, job, ctx);
}
