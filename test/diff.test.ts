import { describe, expect, it } from "@jest/globals";
import { computeDiff, getDiffSummary } from "../src/utils/diff.js";
import { escapeHtml, highlightMarkdownLine } from "../src/utils/highlight.js";
import { aepExistsInEdition, getAEPContent } from "../src/utils/aep-content.js";
import { isVersionedPage } from "../src/utils/versions.js";

describe("computeDiff", () => {
  it("handles identical texts", () => {
    const diff = computeDiff("a\nb\nc", "a\nb\nc");
    expect(diff).toEqual([
      {
        type: "unchanged",
        oldLineNum: 1,
        newLineNum: 1,
        oldContent: "a",
        newContent: "a",
      },
      {
        type: "unchanged",
        oldLineNum: 2,
        newLineNum: 2,
        oldContent: "b",
        newContent: "b",
      },
      {
        type: "unchanged",
        oldLineNum: 3,
        newLineNum: 3,
        oldContent: "c",
        newContent: "c",
      },
    ]);
  });

  it("handles insertion at the top without marking remaining lines removed", () => {
    const diff = computeDiff("a\nb", "X\na\nb");
    expect(diff).toEqual([
      { type: "added", newLineNum: 1, newContent: "X" },
      {
        type: "unchanged",
        oldLineNum: 1,
        newLineNum: 2,
        oldContent: "a",
        newContent: "a",
      },
      {
        type: "unchanged",
        oldLineNum: 2,
        newLineNum: 3,
        oldContent: "b",
        newContent: "b",
      },
    ]);
  });

  it("handles insertion in the middle and at the end", () => {
    const diff = computeDiff("a\nc", "a\nb\nc\nd");
    expect(diff).toEqual([
      {
        type: "unchanged",
        oldLineNum: 1,
        newLineNum: 1,
        oldContent: "a",
        newContent: "a",
      },
      { type: "added", newLineNum: 2, newContent: "b" },
      {
        type: "unchanged",
        oldLineNum: 2,
        newLineNum: 3,
        oldContent: "c",
        newContent: "c",
      },
      { type: "added", newLineNum: 4, newContent: "d" },
    ]);
  });

  it("handles deletions at top, middle, and bottom", () => {
    const diff = computeDiff("X\na\nY\nb\nZ", "a\nb");
    expect(diff).toEqual([
      { type: "removed", oldLineNum: 1, oldContent: "X" },
      {
        type: "unchanged",
        oldLineNum: 2,
        newLineNum: 1,
        oldContent: "a",
        newContent: "a",
      },
      { type: "removed", oldLineNum: 3, oldContent: "Y" },
      {
        type: "unchanged",
        oldLineNum: 4,
        newLineNum: 2,
        oldContent: "b",
        newContent: "b",
      },
      { type: "removed", oldLineNum: 5, oldContent: "Z" },
    ]);
  });

  it("handles line replacements", () => {
    const diff = computeDiff("a\nold\nc", "a\nnew\nc");
    expect(diff).toEqual([
      {
        type: "unchanged",
        oldLineNum: 1,
        newLineNum: 1,
        oldContent: "a",
        newContent: "a",
      },
      { type: "removed", oldLineNum: 2, oldContent: "old" },
      { type: "added", newLineNum: 2, newContent: "new" },
      {
        type: "unchanged",
        oldLineNum: 3,
        newLineNum: 3,
        oldContent: "c",
        newContent: "c",
      },
    ]);
  });

  it("handles empty inputs", () => {
    expect(computeDiff("", "")).toEqual([]);
    expect(computeDiff("", "a\nb")).toEqual([
      { type: "added", newLineNum: 1, newContent: "a" },
      { type: "added", newLineNum: 2, newContent: "b" },
    ]);
    expect(computeDiff("a\nb", "")).toEqual([
      { type: "removed", oldLineNum: 1, oldContent: "a" },
      { type: "removed", oldLineNum: 2, oldContent: "b" },
    ]);
  });
});

describe("getDiffSummary", () => {
  it("counts additions, deletions, and unchanged lines", () => {
    const diff = computeDiff("a\nb\nc", "X\na\nc\nY");
    expect(getDiffSummary(diff)).toEqual({
      additions: 2,
      deletions: 1,
      unchanged: 2,
    });
  });
});

describe("highlightMarkdownLine", () => {
  it("escapes HTML to prevent XSS", () => {
    expect(escapeHtml(`<script>alert("x")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
    const highlighted = highlightMarkdownLine(`<script>alert("x")</script>`);
    expect(highlighted).not.toContain("<script>");
    expect(highlighted).toContain("&lt;script&gt;");
  });

  it("highlights headings, code fences, inline code, links, and bold", () => {
    expect(highlightMarkdownLine("## Guidance")).toContain(
      'class="hl-heading"',
    );
    expect(highlightMarkdownLine("```proto")).toContain('class="hl-fence"');
    expect(highlightMarkdownLine("Use `foo` here")).toContain(
      'class="hl-code"',
    );
    expect(highlightMarkdownLine("See [AEP-4](/4)")).toContain(
      'class="hl-link-text"',
    );
    expect(highlightMarkdownLine("This is **required**")).toContain(
      'class="hl-bold"',
    );
  });
});

describe("aep-content path validation", () => {
  const edition = { name: "aep-2028-preview", folder: "." };

  it("rejects non-numeric and path-traversal aepIds", async () => {
    expect(await getAEPContent("../package", edition)).toBeNull();
    expect(await getAEPContent("../../etc/passwd", edition)).toBeNull();
    expect(await getAEPContent("aep_list", edition)).toBeNull();
    expect(await getAEPContent("", edition)).toBeNull();

    expect(await aepExistsInEdition("../package", edition)).toBe(false);
    expect(await aepExistsInEdition("aep_list", edition)).toBe(false);
  });
});

describe("isVersionedPage", () => {
  it("excludes diff and tooling pages", () => {
    expect(isVersionedPage("/122")).toBe(true);
    expect(isVersionedPage("/aep-2026/122")).toBe(true);
    expect(isVersionedPage("/diff/122")).toBe(false);
    expect(isVersionedPage("/tooling/122")).toBe(false);
  });
});
