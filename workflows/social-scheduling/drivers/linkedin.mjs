// LinkedIn company Page: document (PDF carousel), video (with SRT when the editor offers it) and image posts,
// scheduled from the Page admin's own composer. UNCALIBRATED until the first supervised run: selectors follow the
// 2026 Page composer as documented, and every step verifies itself. Calibrate with `node schedule.mjs inspect linkedin`.
import { chooseFiles, files, norm, parts, step, typeLines, verifyText } from './common.mjs';

const pageId = () => {
  const id = process.env.MFK_LINKEDIN_PAGE;
  if (!id) throw new Error('set MFK_LINKEDIN_PAGE to the Page admin id (linkedin.com/company/<id>/admin); never commit it');
  return id;
};
const admin = (tail) => `https://www.linkedin.com/company/${pageId()}/admin/${tail}`;

async function scheduledList(page) {
  await page.goto(admin('page-posts/scheduled/'));
  await page.waitForTimeout(5000);
  return norm(await page.locator('main').innerText().catch(() => ''));
}

export async function alreadyScheduled(page, job) {
  const first = norm(job.caption.body.split('\n')[0]).slice(0, 60);
  return (await scheduledList(page)).includes(first);
}

export async function schedule(page, job, { REPO, submit, shot, account, log }) {
  const c = job.caption, t = parts(job.scheduled_at), id = job.id.replace(':', '-');
  const byHand = [];
  await step('open the Page composer', async () => {
    await page.goto(admin('page-posts/published/'));
    await page.getByRole('button', { name: /^(Create|Start a post)/i }).first().click();
    await page.getByRole('dialog').first().waitFor({ timeout: 20000 });
    const who = await page.getByRole('dialog').first().innerText();
    if (!who.includes(account)) throw new Error(`the composer isn't posting as "${account}"`);
  });
  const dlg = page.getByRole('dialog').first();

  if (job.as === 'document') {
    await step('attach the PDF document', async () => {
      await dlg.getByRole('button', { name: /More/i }).first().click();
      await chooseFiles(page, () => page.getByRole('button', { name: /Add a document/i }).first().click()
        .then(() => page.getByRole('button', { name: /Choose file/i }).first().click()), files(job, REPO, /\.pdf$/));
      const title = page.getByRole('textbox', { name: /Document title|title/i }).first();
      await title.waitFor({ timeout: 60000 });
      await title.fill(c.title);
      if ((await title.inputValue()) !== c.title) throw new Error('document title did not take');
      await page.getByRole('button', { name: /^Done$/i }).first().click();
    });
  } else {
    const media = files(job, REPO, /\.(jpg|mp4)$/);
    await step(`attach the ${job.as}`, async () => {
      await chooseFiles(page, () => dlg.getByRole('button', { name: /Add (media|a photo|a video)/i }).first().click(), media);
      await page.waitForTimeout(3000);
      const srt = files(job, REPO, /\.srt$/);
      if (job.as === 'video' && srt.length) {
        // The video editor's caption upload, when this account has it; otherwise it is a by-hand step.
        const cap = page.getByRole('button', { name: /caption/i }).first();
        if (await cap.isVisible().catch(() => false)) {
          await chooseFiles(page, () => cap.click(), srt);
          log('SRT attached');
        } else byHand.push(`attach ${srt.map((f) => f.split('/').pop()).join(', ')} in the post's video settings (Edit > Captions)`);
      }
      for (let i = 0; i < 120; i++) {
        const next = page.getByRole('button', { name: /^(Next|Done)$/i }).first();
        if (await next.isEnabled().catch(() => false)) { await next.click(); break; }
        await page.waitForTimeout(1000);
      }
    });
  }

  await step('type the approved text', async () => {
    const box = dlg.getByRole('textbox').first();
    await typeLines(page, box, c.body, 'Enter');
    await verifyText(box, c.body, 'LinkedIn text');
  });

  await step('set the schedule', async () => {
    await dlg.getByRole('button', { name: /Schedule/i }).first().click();
    const date = page.getByRole('textbox', { name: /date/i }).first();
    await date.fill(`${String(t.mo).padStart(2, '0')}/${String(t.d).padStart(2, '0')}/${t.y}`);
    await page.keyboard.press('Enter');
    const time = page.getByRole('combobox', { name: /time/i }).first();
    await time.fill(`${t.h12}:${String(t.mi).padStart(2, '0')} ${t.ampm}`);
    await page.keyboard.press('Enter');
    const shown = norm(await page.getByRole('dialog').first().innerText());
    if (!shown.includes(`${t.h12}:${String(t.mi).padStart(2, '0')} ${t.ampm}`)) throw new Error(`time not set: ${shown.slice(0, 200)}`);
    await page.getByRole('button', { name: /^Next$/i }).first().click();
  });

  const ready = await shot(page, `${id}-ready`);
  if (!submit) return { outcome: 'ready', message: 'READY, not submitted: check the screenshot, then rerun with --submit', shot: ready, byHand };

  await step('click Schedule', async () => {
    await page.getByRole('dialog').first().getByRole('button', { name: /^Schedule$/i }).last().click();
    await page.getByRole('dialog').first().waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
  });
  const after = await shot(page, `${id}-after`);
  const first = norm(c.body.split('\n')[0]).slice(0, 60);
  const listed = (await scheduledList(page)).includes(first);
  const list = await shot(page, `${id}-scheduled-list`);
  return listed
    ? { outcome: 'ok', message: `in the Page's scheduled list for ${job.scheduled_at}`, shots: [ready, after, list], byHand }
    : { outcome: 'unconfirmed', message: 'not found in the scheduled list: check the Page before retrying', shot: list, byHand };
}
