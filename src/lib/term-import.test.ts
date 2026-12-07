import { describe, expect, it } from "vitest";
import { isPhrase, normalizeTerm } from "@/lib/lemma";
import {
  defaultColumns,
  detectOptions,
  importableRows,
  MAX_IMPORT_ROWS,
  parseImport,
  splitRecords,
  stripHtml,
  summarize,
  type ImportOptions,
} from "@/lib/term-import";

const opts = (over: Partial<ImportOptions> = {}): ImportOptions => ({
  fieldSep: "\t",
  rowSep: "\n",
  hasHeader: false,
  columns: ["term", "meaningVi", "example"],
  ...over,
});

describe("normalizeTerm", () => {
  it("normalises single words like normalizeWord", () => {
    expect(normalizeTerm(" Apple, ")).toBe("apple");
    expect(normalizeTerm("well-known")).toBe("well-known");
  });
  it("accepts short phrases without lemmatising", () => {
    expect(normalizeTerm("  Give   UP ")).toBe("give up");
    expect(normalizeTerm("look forward to.")).toBe("look forward to");
    expect(normalizeTerm("don’t mind")).toBe("don't mind");
    expect(isPhrase("give up")).toBe(true);
  });
  it("rejects symbols, digits and long phrases", () => {
    expect(normalizeTerm("c++ code")).toBeNull();
    expect(normalizeTerm("route 66")).toBeNull();
    expect(normalizeTerm("one two three four five six")).toBeNull();
    expect(normalizeTerm("a".repeat(61))).toBeNull();
    expect(normalizeTerm("   ")).toBeNull();
  });
});

describe("splitRecords", () => {
  it("splits by tab, comma, semicolon, pipe and custom separators", () => {
    expect(splitRecords("a\tb\nc\td", "\t", "\n")).toEqual([["a", "b"], ["c", "d"]]);
    expect(splitRecords("a,b\r\nc,d", ",", "\n")).toEqual([["a", "b"], ["c", "d"]]);
    expect(splitRecords("a;b\nc;d", ";", "\n")).toEqual([["a", "b"], ["c", "d"]]);
    expect(splitRecords("a|b\nc|d", "|", "\n")).toEqual([["a", "b"], ["c", "d"]]);
    expect(splitRecords("a::b##c::d", "::", "##")).toEqual([["a", "b"], ["c", "d"]]);
  });
  it("handles quoted fields with separators, quotes and line breaks", () => {
    expect(splitRecords('give up,"bỏ cuộc, từ bỏ","He said ""no""\nthen left"\nrun,chạy', ",", "\n")).toEqual([
      ["give up", "bỏ cuộc, từ bỏ", 'He said "no"\nthen left'],
      ["run", "chạy"],
    ]);
  });
  it("keeps HTML entities intact with a semicolon separator", () => {
    expect(splitRecords("kind;tốt bụng &amp; hiền;it&#39;s", ";", "\n")).toEqual([["kind", "tốt bụng &amp; hiền", "it&#39;s"]]);
  });
  it("drops Anki header/comment lines and blank lines", () => {
    expect(splitRecords("#separator:tab\n#html:true\n\napple\tquả táo\n", "\t", "\n")).toEqual([["apple", "quả táo"]]);
  });
});

describe("detectOptions", () => {
  it("uses Anki's #separator header", () => {
    expect(detectOptions("#separator:semicolon\na;b").fieldSep).toBe(";");
    expect(detectOptions("#separator:Pipe\na|b").fieldSep).toBe("|");
  });
  it("guesses the most common separator", () => {
    expect(detectOptions("a,b\nc,d").fieldSep).toBe(",");
    expect(detectOptions("a\tb, x\nc\td").fieldSep).toBe("\t");
  });
});

describe("parseImport", () => {
  it("strips HTML and decodes entities", () => {
    expect(stripHtml("<b>apple</b><br>pie &amp; cake&nbsp;!")).toBe("apple pie & cake !");
    const [row] = parseImport("<i>Apple</i>\tquả <b>táo</b>", opts());
    expect(row).toMatchObject({ term: "apple", meaningVi: "quả táo" });
  });

  it("maps columns by role and skips the header row", () => {
    const rows = parseImport("Meaning,Word,Note\nbỏ cuộc,give up,x", opts({ fieldSep: ",", hasHeader: true, columns: ["meaningVi", "term", "skip"] }));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ term: "give up", meaningVi: "bỏ cuộc", errors: [] });
    expect(rows[0].example).toBeUndefined();
  });

  it("flags invalid rows and in-file duplicates", () => {
    const rows = parseImport(["apple\tquả táo", "\tkhông có từ", "c++\tlập trình", "Apple\tlặp lại", `pear\t${"x".repeat(201)}`].join("\n"), opts());
    expect(rows.map((r) => r.errors.length > 0)).toEqual([false, true, true, false, true]);
    expect(rows[3].duplicateInFile).toBe(true);
    const s = summarize(rows);
    expect(s).toMatchObject({ valid: 1, invalid: 3, duplicates: 1, total: 5, overLimit: false });
    expect(importableRows(rows).map((r) => r.term)).toEqual(["apple"]);
  });

  it("reports going over the 500-row limit", () => {
    const text = Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, i) => `word${"abcdefghij"[i % 10]}${"abcdefghijklmnopqrstuvwxyz"[Math.floor(i / 10) % 26]}${"abc"[Math.floor(i / 260)]}`).join("\n");
    const s = summarize(parseImport(text, opts({ columns: ["term"] })));
    expect(s.valid).toBe(MAX_IMPORT_ROWS + 1);
    expect(s.overLimit).toBe(true);
  });

  it("defaults columns to term, meaning, example", () => {
    expect(defaultColumns(4)).toEqual(["term", "meaningVi", "example", "pos"]);
  });
});
