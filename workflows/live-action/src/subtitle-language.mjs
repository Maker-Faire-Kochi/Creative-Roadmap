// Subtitle language: which words a story's cards set on screen.
//   "spoken" (default): `say`, the speaker's own words (Manglish or English as spoken).
//   "en": `en`, an English subtitle per card, translated to keep the card's timing (and any moment on its words).
// Every card must carry an `en` line in English mode; the spoken words stay in the spec (and in SUBTITLES.md) for
// reviewers. Returns the clips' subtitles with `say` set to the on-screen words and `spoken` kept beside it.
export const SUBTITLE_LANGUAGES = ["spoken", "en"];

export function onScreen(spec, clips) {
  const lang = spec.subtitleLanguage ?? "spoken";
  if (!SUBTITLE_LANGUAGES.includes(lang)) throw new Error(`subtitleLanguage: one of ${SUBTITLE_LANGUAGES.join(", ")}`);
  const missing = [];
  for (const [k, clip] of clips.entries()) {
    clip.subtitles = (clip.subtitles ?? []).map((c, i) => {
      if (lang === "spoken") return { ...c, spoken: c.say };
      if (!c.en?.trim()) missing.push(`clips[${k}].subtitles[${i}] (${c.say})`);
      return { ...c, spoken: c.say, say: c.en ?? "" };
    });
  }
  if (missing.length) throw new Error(`subtitleLanguage "en": no \`en\` line on\n  ${missing.join("\n  ")}`);
  return lang;
}
