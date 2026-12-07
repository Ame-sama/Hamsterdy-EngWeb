// One-off helper: download VOA Learning English articles written by VOA
// (public domain) into seed-data/reading/*.json for `npm run seed:content`.
// Articles credited to AP, Reuters or AFP are rejected: those are copyrighted.
// Usage: npx tsx scripts/fetch-voa-reading.ts
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

type Source = { slug: string; page: string; level: string };

export const READING_SOURCES: Source[] = [
  { slug: "christmas-history", level: "A2", page: "https://learningenglish.voanews.com/a/a-history-of-chrismas-in-america/4174019.html" },
  { slug: "independence-day", level: "A2", page: "https://learningenglish.voanews.com/a/independence-day-in-the-us/7680621.html" },
  { slug: "beach-coast-shore", level: "B1", page: "https://learningenglish.voanews.com/a/beach-coast-shore-/7989017.html" },
  { slug: "watching-grass-grow", level: "B1", page: "https://learningenglish.voanews.com/a/watching-the-grass-grow-is-not-fun/8003108.html" },
  { slug: "sew-and-knit", level: "B1", page: "https://learningenglish.voanews.com/a/sew-and-knit-/7995839.html" },
  { slug: "wright-brothers", level: "B1", page: "https://learningenglish.voanews.com/a/wilbur-and-orville-wright-the-first-airplane/7998765.html" },
  { slug: "golden-gate-bridge", level: "B1", page: "https://learningenglish.voanews.com/a/the-golden-gate-bridge-san-francisco-s-historic-suspension-bridge/7995847.html" },
  { slug: "philadelphia", level: "B2", page: "https://learningenglish.voanews.com/a/philadelphia-a-city-famous-for-its-history-/7983180.html" },
  { slug: "james-madison", level: "B2", page: "https://learningenglish.voanews.com/a/james-madison-father-of-america-s-constitution/7986616.html" },
  { slug: "statue-of-liberty", level: "B2", page: "https://learningenglish.voanews.com/a/a-century-later-statue-of-liberty-still-attracts-millions/7979834.html" },
];

const decode = (s: string) =>
  s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&#x27;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&hellip;/g, "…")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/\s+/g, " ")
    .trim();

const THIRD_PARTY = /\b(Associated Press|AP|Reuters|AFP|Agence France-Presse)\b/;

async function fetchArticle(src: Source) {
  const html = await (await fetch(src.page)).text();
  const title = decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? src.slug);
  const body = html.slice(html.indexOf('id="article-content"'));
  const all = [...body.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1])).filter(Boolean);
  // The story ends at the vocabulary list or the reporter's sign-off.
  const end = all.findIndex((p) => /^(Words in This Story|_{3,}|Quiz -)/i.test(p));
  const paragraphs = (end >= 0 ? all.slice(0, end) : all).filter((p) => !/^(I'm|I’m) [A-Z][\w .]+\.?$/.test(p));
  const credits = all.filter((p) => /reported|wrote this story|adapted|edited/i.test(p));
  if (credits.some((c) => THIRD_PARTY.test(c))) throw new Error(`${src.slug}: third-party content (${credits.join(" / ")})`);
  return { ...src, title, credits, paragraphs };
}

async function main() {
  const dir = path.resolve(__dirname, "../seed-data/reading");
  mkdirSync(dir, { recursive: true });
  for (const src of READING_SOURCES) {
    try {
      const data = await fetchArticle(src);
      writeFileSync(path.join(dir, `${src.slug}.json`), JSON.stringify(data, null, 2) + "\n");
      console.log(`${src.slug}: ${data.title} · ${data.paragraphs.join(" ").split(/\s+/).length} words · ${data.credits.join(" / ")}`);
    } catch (err) {
      console.error((err as Error).message);
    }
  }
}

if (require.main === module) void main();
