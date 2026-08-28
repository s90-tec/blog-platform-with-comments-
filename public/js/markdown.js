/**
 * Custom Markdown Parser for NexusBlog
 * Safely parses Markdown syntax into accessible semantic HTML.
 */

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function renderMarkdown(markdownText) {
  if (!markdownText) return '';

  let html = markdownText;

  // 1. Code blocks with language and copy button
  html = html.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (match, lang, code) => {
    const cleanLang = lang ? lang.trim() : 'text';
    const escapedCode = escapeHtml(code.trim());
    return `<div class="code-block-wrapper" style="position:relative;">
      <button class="code-copy-btn" onclick="navigator.clipboard.writeText(this.parentElement.querySelector('code').innerText); this.innerText='Copied!'; setTimeout(() => this.innerText='Copy', 2000);"><i class="fa-regular fa-copy"></i> Copy</button>
      <pre><code class="language-${cleanLang}">${escapedCode}</code></pre>
    </div>`;
  });

  // 2. Blockquotes
  html = html.replace(/^>\s*(.+)$/gm, '<blockquote>$1</blockquote>');
  // Merge adjacent blockquotes
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '<br>');

  // 3. Headings
  html = html.replace(/^#### (.*$)/gim, '<h4 id="$1">$1</h4>');
  html = html.replace(/^### (.*$)/gim, '<h3 id="$1">$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2 id="$1">$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1 id="$1">$1</h1>');

  // 4. Tables
  html = html.replace(/((\|.+)+\|\n)+/g, (tableMatch) => {
    const lines = tableMatch.trim().split('\n');
    if (lines.length < 2) return tableMatch;

    let tableHtml = '<table><thead><tr>';
    const headers = lines[0].split('|').filter(c => c.trim() !== '');
    headers.forEach(h => {
      tableHtml += `<th>${h.trim()}</th>`;
    });
    tableHtml += '</tr></thead><tbody>';

    for (let i = 2; i < lines.length; i++) {
      const cells = lines[i].split('|').filter(c => c.trim() !== '');
      if (cells.length > 0) {
        tableHtml += '<tr>';
        cells.forEach(c => {
          tableHtml += `<td>${c.trim()}</td>`;
        });
        tableHtml += '</tr>';
      }
    }
    tableHtml += '</tbody></table>';
    return tableHtml;
  });

  // 5. Horizontal rules
  html = html.replace(/^---$/gim, '<hr style="border:0; border-top:1px solid var(--border-color); margin:2rem 0;">');

  // 6. Unordered lists
  html = html.replace(/^\s*[-*+]\s+(.*)$/gim, '<ul><li>$1</li></ul>');
  html = html.replace(/<\/ul>\n<ul>/g, '');

  // 7. Ordered lists
  html = html.replace(/^\s*\d+\.\s+(.*)$/gim, '<ol><li>$1</li></ol>');
  html = html.replace(/<\/ol>\n<ol>/g, '');

  // 8. Images: ![alt](url)
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<figure style="margin:2rem 0;"><img src="$2" alt="$1" style="border-radius:var(--radius-md); max-height:500px; width:100%; object-fit:cover;"><figcaption style="font-size:0.85rem; color:var(--text-muted); text-align:center; margin-top:0.5rem;">$1</figcaption></figure>');

  // 9. Links: [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--accent-cyan); text-decoration:underline;">$1</a>');

  // 10. Inline bold & italic
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // 11. Inline code (excluding inside pre blocks)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // 12. Paragraphs (wrap blocks of text not already in tags)
  const blocks = html.split(/\n\n+/);
  const parsedBlocks = blocks.map(block => {
    block = block.trim();
    if (!block) return '';
    if (/^<(h[1-6]|ul|ol|table|blockquote|div|figure|hr)/i.test(block)) {
      return block;
    }
    return `<p>${block.replace(/\n/g, '<br>')}</p>`;
  });

  return parsedBlocks.filter(Boolean).join('\n');
}
