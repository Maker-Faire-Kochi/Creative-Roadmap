// Helpers shared by the platform drivers. Every step checks its own result and throws with the step's name, so a
// changed UI stops the run instead of scheduling something wrong.
import path from 'node:path';

export const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
export const files = (job, REPO, re) => job.files.map((f) => path.join(REPO, f.path)).filter((f) => re.test(f));

export function parts(iso) {
  const [, y, mo, d, h, mi] = iso.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/).map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return { y, mo, d, h, mi, h12: ((h + 11) % 12) + 1, ampm: h < 12 ? 'AM' : 'PM', month: months[mo - 1], mon: months[mo - 1].slice(0, 3) };
}

export async function step(name, fn) {
  try { return await fn(); } catch (e) { throw new Error(`step "${name}": ${e.message.split('\n')[0]}`); }
}

// Type multi-line text into a rich editor, one line at a time; `newline` is the key the editor uses for a line break.
export async function typeLines(page, box, text, newline = 'Shift+Enter') {
  await box.click();
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]) await page.keyboard.insertText(lines[i]);
    if (i < lines.length - 1) await page.keyboard.press(newline);
  }
}

// The editor must read back exactly what was approved (whitespace aside), as phone.py and meta.mjs check.
export async function verifyText(box, text, what) {
  const got = await box.innerText();
  if (norm(got) !== norm(text)) throw new Error(`${what} reads back differently:\n--- approved\n${text}\n--- in the editor\n${got}`);
}

export async function chooseFiles(page, trigger, list, timeout = 10000) {
  const chooser = page.waitForEvent('filechooser', { timeout });
  await trigger();
  await (await chooser).setFiles(list);
}
