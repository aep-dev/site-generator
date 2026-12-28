/**
 * Lightweight, XSS-safe Markdown/MDX line syntax highlighter for diff views.
 */

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Highlights a single line of Markdown/MDX into safe HTML spans.
 */
export function highlightMarkdownLine(line: string): string {
  if (!line) return "";

  const escaped = escapeHtml(line);

  // Code fences (```lang)
  if (/^\s*```/.test(line)) {
    return `<span class="hl-fence">${escaped}</span>`;
  }

  // Headings (# Title)
  if (/^\s*#{1,6}\s/.test(line)) {
    return `<span class="hl-heading">${escaped}</span>`;
  }

  // Blockquotes (> quote)
  if (/^\s*&gt;/.test(escaped)) {
    return `<span class="hl-blockquote">${escaped}</span>`;
  }

  // Import/export statements in MDX
  if (/^\s*(import|export)\s+/.test(line)) {
    return `<span class="hl-keyword">${escaped}</span>`;
  }

  // Inline highlighting: protect inline code spans first using placeholders
  const placeholders: string[] = [];
  let result = escaped.replace(/`([^`]+)`/g, (_match, code: string) => {
    const idx = placeholders.length;
    placeholders.push(`<span class="hl-code">\`${code}\`</span>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // Leading list markers (-, *, +, 1.)
  result = result.replace(
    /^(\s*(?:[-*+]|\d+\.)\s)/,
    '<span class="hl-list">$1</span>',
  );

  // Markdown links [text](url)
  result = result.replace(
    /(\[[^\]]+\])(\([^)]+\))/g,
    '<span class="hl-link-text">$1</span><span class="hl-link-url">$2</span>',
  );

  // Bold (**text**)
  result = result.replace(
    /(\*\*[^*]+\*\*)/g,
    '<span class="hl-bold">$1</span>',
  );

  // MDX/HTML tags (&lt;Tag ...&gt; or &lt;/Tag&gt;)
  result = result.replace(
    /(&lt;\/?[A-Za-z][A-Za-z0-9-]*(?:\s[^&]*?)?\/?&gt;)/g,
    '<span class="hl-tag">$1</span>',
  );

  // Restore inline code placeholders
  result = result.replace(
    /\u0000CODE(\d+)\u0000/g,
    (_match, idx: string) => placeholders[Number(idx)],
  );

  return result;
}
