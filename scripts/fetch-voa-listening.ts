// One-off helper: download VOA Learning English "Let's Learn English" lesson
// transcripts (public domain, VOA original) into seed-data/listening/*.json
// for `npm run seed:content`. Usage: npx tsx scripts/fetch-voa-listening.ts
// (add --audio to download the mp3 files into public/audio/listening/).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

type Source = { slug: string; page: string; youtube: string; title: string; level: string };

// Lesson pages on learningenglish.voanews.com and the matching videos on the
// VOA Learning English YouTube channel.
export const LISTENING_SOURCES: Source[] = [
  { slug: "lle1-09", title: "Is It Cold?", level: "A1", page: "https://learningenglish.voanews.com/a/lets-learn-english-lesson-9-is-it-cold/3261789.html", youtube: "https://www.youtube.com/watch?v=ZfdNbSe7Prw" },
  { slug: "lle1-13", title: "Happy Birthday, William Shakespeare!", level: "A1", page: "https://learningenglish.voanews.com/a/lets-learn-english-lesson-13-happy-birthday-william-shakespeare/3312239.html", youtube: "https://www.youtube.com/watch?v=jkutq1P7AHU" },
  { slug: "lle1-34", title: "What Will I Do?", level: "A2", page: "https://learningenglish.voanews.com/a/lets-learn-english-lesson-34-what-will-i-do/3566043.html", youtube: "https://www.youtube.com/watch?v=qIiGG0pwzwk" },
  { slug: "lle1-51", title: "A Good Habit", level: "A2", page: "https://learningenglish.voanews.com/a/lets-learn-english-lesson-51/3773577.html", youtube: "https://www.youtube.com/watch?v=GvjBCQ3KOws" },
  { slug: "lle2-19", title: "Movie Night", level: "A2", page: "https://learningenglish.voanews.com/a/lets-learn-english-level-2-lesson-19/4242927.html", youtube: "https://www.youtube.com/watch?v=-e3XRPYy-ig" },
  { slug: "lle2-20", title: "The Test Drive", level: "B1", page: "https://learningenglish.voanews.com/a/lets-learn-english-level-2-lesson-20/4254704.html", youtube: "https://www.youtube.com/watch?v=gTKvZSeqFsg" },
  { slug: "lle2-25", title: "Only Human", level: "B1", page: "https://learningenglish.voanews.com/a/lets-learn-english-level-2-lesson-25/4322773.html", youtube: "https://www.youtube.com/watch?v=HTn-fhGncO0" },
  { slug: "lle2-24", title: "I Feel Super!", level: "B1", page: "https://learningenglish.voanews.com/a/lets-learn-english-level-2-lesson-24/4307612.html", youtube: "https://www.youtube.com/watch?v=yjFq34vMMJQ" },
  { slug: "lle2-26", title: "Look-alikes", level: "B1", page: "https://learningenglish.voanews.com/a/lets-learn-english-level-2-lesson-26/4350607.html", youtube: "https://www.youtube.com/watch?v=GX_YQGnTD0o" },
  { slug: "lle2-28", title: "For the Birds", level: "B1", page: "https://learningenglish.voanews.com/a/lets-learn-english-level-2-lesson-28/4396849.html", youtube: "https://www.youtube.com/watch?v=uUl6WkwKNxs" },
];

const decode = (s: string) =>
  s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&#x27;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&hellip;/g, "…")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/[ \t\r ]+/g, " ")
    .trim();

// "... together:" introduces a copyrighted song in Level 2 Lesson 23: not stored.
const STOP = /^(.+ together:$|by VOA - |Start Quiz|Share|Quiz -|Listening Quiz|See how well|Free Materials|Word Book|For Teachers|New Words|Learning Strategy|Speaking Practice|Pronunciation Practice|Writing|Test Yourself|Grammar Focus|Topics?:|Download)/i;

async function fetchLesson(src: Source) {
  const html = await (await fetch(src.page)).text();
  const audio = html.match(/https:\/\/voa-audio[^"' &]+?\.mp3/)?.[0];
  if (!audio) throw new Error(`${src.slug}: no mp3`);
  // Innermost <p>/<div> blocks: lessons use either for transcript lines.
  const paragraphs = [...html.matchAll(/<(p|div)(?:\s[^>]*)?>((?:(?!<\/?(?:div|p)\b)[\s\S])*?)<\/\1>/g)]
    .flatMap((m) => decode(m[2]).split("\n"))
    .map((l) => l.trim())
    .filter(Boolean);
  // The transcript follows the conversation audio player ("... kbps | MP3")
  // and ends at the quiz/materials section.
  const player = paragraphs.findIndex((p) => /kbps \| MP3/.test(p));
  const lines: string[] = [];
  for (const p of paragraphs.slice(player + 1)) {
    if (STOP.test(p)) break;
    if (/^\(.*\)$/.test(p) || /^[​\s]*$/.test(p) || /kbps \| MP3/.test(p)) continue; // stage directions are not spoken
    lines.push(p);
  }
  const head = await fetch(audio, { method: "HEAD" });
  const bytes = Number(head.headers.get("content-length") ?? 0);
  // "64 kbps | MP3": duration from size.
  const durationSec = bytes ? Math.round((bytes * 8) / 64_000) : 0;
  return { ...src, audio, durationSec, lines };
}

/**
 * Save each lesson's mp3 under public/audio/listening/<slug>.mp3 so the app
 * serves it itself (VOA's domains are blocked on some networks).
 */
async function downloadAudio(dir: string) {
  const out = path.resolve(__dirname, "../public/audio/listening");
  mkdirSync(out, { recursive: true });
  for (const src of LISTENING_SOURCES) {
    const { audio } = JSON.parse(readFileSync(path.join(dir, `${src.slug}.json`), "utf8")) as { audio: string };
    const res = await fetch(audio);
    if (!res.ok) throw new Error(`${src.slug}: HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    writeFileSync(path.join(out, `${src.slug}.mp3`), bytes);
    console.log(`${src.slug}.mp3: ${(bytes.length / 1e6).toFixed(1)} MB`);
  }
}

async function main() {
  const dir = path.resolve(__dirname, "../seed-data/listening");
  mkdirSync(dir, { recursive: true });
  if (process.argv.includes("--audio")) return downloadAudio(dir);
  for (const src of LISTENING_SOURCES) {
    const data = await fetchLesson(src);
    writeFileSync(path.join(dir, `${src.slug}.json`), JSON.stringify(data, null, 2) + "\n");
    console.log(`${src.slug}: ${data.lines.length} lines, ${data.durationSec}s, ${data.lines.join(" ").split(/\s+/).length} words`);
  }
}

if (require.main === module) void main();
