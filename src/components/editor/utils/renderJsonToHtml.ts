import type { JSONContent } from '@tiptap/core';

interface ArticleNodeMark {
  type: string;
  attrs?: Record<string, string>;
}

interface ArticleNode extends JSONContent {
  marks?: ArticleNodeMark[];
}

/**
 * Renders TipTap JSON content or raw HTML string safely to HTML.
 * Guarantees backward compatibility for existing articles stored as JSON or HTML in Supabase.
 */

export function renderArticleContent(content: string): string {
  if (!content) return '';
  const trimmed = content.trim();
  if (!trimmed.startsWith('{') || !trimmed.includes('"type"')) {
    // If it's already HTML (contains tags), return as-is. Otherwise wrap plain text lines in <p> tags.
    if (/<[a-z][\s\S]*>/i.test(trimmed)) {
      return trimmed;
    }
    return trimmed
      .split(/\n\s*\n/)
      .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br/>')}</p>`)
      .join('');
  }

  try {
    const json = JSON.parse(trimmed);
    const htmlResult = convertNodeToHtml(json);
    if (htmlResult && htmlResult.trim()) {
      return htmlResult;
    }
    return extractTextFromCorruptedJson(trimmed) || content;
  } catch (e) {
    console.error('Failed to parse article JSON content:', e);
    const recoveredText = extractTextFromCorruptedJson(trimmed);
    if (recoveredText) return recoveredText;
    // Fallback if JSON parsing fails and no JSON text nodes found: format plain text cleanly
    return trimmed
      .split(/\n+/)
      .map((line) => `<p>${escapeHtml(line)}</p>`)
      .join('');
  }
}

function extractTextFromCorruptedJson(jsonStr: string): string {
  // 1. Try repairing common HTML entity corruptions
  const unescaped = jsonStr
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'");

  try {
    const repairedJson = JSON.parse(unescaped);
    const html = convertNodeToHtml(repairedJson);
    if (html && html.trim()) return html;
  } catch {}

  // 2. Extract all "text" values via regex
  const textMatches: string[] = [];
  const regex = /"text"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
  let match;
  while ((match = regex.exec(jsonStr)) !== null) {
    if (match[1]) {
      try {
        const textVal = JSON.parse(`"${match[1]}"`);
        if (textVal.trim()) textMatches.push(textVal);
      } catch {
        if (match[1].trim()) textMatches.push(match[1]);
      }
    }
  }

  if (textMatches.length > 0) {
    return textMatches
      .map((txt) => `<p>${escapeHtml(txt)}</p>`)
      .join('');
  }

  return '';
}

function convertNodeToHtml(node: ArticleNode | ArticleNode[] | null | undefined): string {
  if (!node) return '';
  if (Array.isArray(node)) {
    return node.map(convertNodeToHtml).join('');
  }

  if (node.type === 'text') {
    let text = escapeHtml(node.text || '');
    if (node.marks && Array.isArray(node.marks)) {
      node.marks.forEach((mark: ArticleNodeMark) => {
        if (mark.type === 'bold') text = `<strong>${text}</strong>`;
        else if (mark.type === 'italic') text = `<em>${text}</em>`;
        else if (mark.type === 'underline') text = `<u>${text}</u>`;
        else if (mark.type === 'strike') text = `<s>${text}</s>`;
        else if (mark.type === 'link') text = `<a href="${escapeHtml(mark.attrs?.href || '#')}" target="_blank" rel="noopener noreferrer">${text}</a>`;
        else if (mark.type === 'textStyle') {
          const styles: string[] = [];
          if (mark.attrs?.fontFamily) styles.push(`font-family: ${mark.attrs.fontFamily}`);
          if (mark.attrs?.color) styles.push(`color: ${mark.attrs.color}`);
          if (mark.attrs?.fontSize) styles.push(`font-size: ${mark.attrs.fontSize}`);
          if (styles.length > 0) text = `<span style="${styles.join('; ')}">${text}</span>`;
        }
      });
    }
    return text;
  }

  const innerHtml = node.content ? node.content.map(convertNodeToHtml).join('') : '';

  switch (node.type) {
    case 'doc':
      return innerHtml;
    case 'paragraph': {
      const align = node.attrs?.textAlign;
      return `<p${align ? ` style="text-align: ${align}"` : ''}>${innerHtml || '<br/>'}</p>`;
    }
    case 'heading':
    case 'collapsibleHeading': {
      const level = node.attrs?.level || 1;
      const isCollapsed = !!node.attrs?.collapsed;
      return `<h${level}${isCollapsed ? ' data-collapsed="true" class="is-collapsed-heading"' : ''}>${innerHtml}</h${level}>`;
    }
    case 'hardBreak':
      return '<br/>';
    case 'codeBlock': {
      const lang = node.attrs?.language || '';
      return `<pre class="code-block-wrapper"><code class="language-${lang}">${innerHtml}</code></pre>`;
    }
    case 'image': {
      const src = node.attrs?.src || '';
      const alt = node.attrs?.alt || '';
      const title = node.attrs?.title || '';
      return `<figure class="custom-image margin-auto"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" title="${escapeHtml(title)}" class="rounded-2xl max-w-full my-6 border border-border shadow-md mx-auto block" /></figure>`;
    }
    case 'customImage': {
      const src = node.attrs?.src || '';
      const alt = node.attrs?.alt || '';
      const caption = node.attrs?.caption;
      const widthVal = node.attrs?.width;
      const width = typeof widthVal === 'number' ? `${widthVal}px` : (widthVal || '100%');
      const alignment = node.attrs?.alignment || 'center';
      const borderStyle = node.attrs?.borderStyle || 'rounded';
      
      let floatStyle = '';
      if (alignment === 'float-left') floatStyle = 'float: left; margin: 0.5rem 1.5rem 1rem 0;';
      else if (alignment === 'float-right') floatStyle = 'float: right; margin: 0.5rem 0 1rem 1.5rem;';
      else if (alignment === 'left') floatStyle = 'margin: 1.5rem auto 1.5rem 0;';
      else if (alignment === 'right') floatStyle = 'margin: 1.5rem 0 1.5rem auto;';
      else if (alignment === 'full-bleed') floatStyle = 'width: 100% !important; margin: 2rem 0;';
      else floatStyle = 'margin: 1.5rem auto;';

      const filters: string[] = [];
      if (node.attrs?.brightness && node.attrs.brightness !== 100) filters.push(`brightness(${node.attrs.brightness}%)`);
      if (node.attrs?.contrast && node.attrs.contrast !== 100) filters.push(`contrast(${node.attrs.contrast}%)`);
      if (node.attrs?.saturation && node.attrs.saturation !== 100) filters.push(`saturate(${node.attrs.saturation}%)`);
      if (node.attrs?.blur && node.attrs.blur > 0) filters.push(`blur(${node.attrs.blur}px)`);
      if (node.attrs?.sepia && node.attrs.sepia > 0) filters.push(`sepia(${node.attrs.sepia}%)`);
      if (node.attrs?.grayscale && node.attrs.grayscale > 0) filters.push(`grayscale(${node.attrs.grayscale}%)`);
      
      const filterCss = filters.length > 0 ? ` filter: ${filters.join(' ')};` : '';
      const transformCss = (node.attrs?.rotation || node.attrs?.flipH || node.attrs?.flipV)
        ? ` transform: rotate(${node.attrs.rotation || 0}deg) scaleX(${node.attrs.flipH ? -1 : 1}) scaleY(${node.attrs.flipV ? -1 : 1});`
        : '';

      return `<figure class="custom-image image-frame-${borderStyle}" data-alignment="${alignment}" style="width: ${width}; max-width: 100%; ${floatStyle}"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" style="${filterCss}${transformCss}" />${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}</figure>`;
    }
    case 'mermaidDiagram': {
      const code = node.attrs?.code || '';
      return `<div data-type="mermaid-diagram" class="mermaid">${escapeHtml(code)}</div>`;
    }
    case 'table': {
      const classes = ['editor-table'];
      if (node.attrs?.noBorders) classes.push('no-borders');
      if (node.attrs?.striped) classes.push('striped-table');
      if (node.attrs?.alignment) classes.push(`table-align-${node.attrs.alignment}`);
      const widthStyle = node.attrs?.tableWidth ? ` style="width: ${node.attrs.tableWidth}"` : '';
      return `<div class="table-responsive-wrapper"><table class="${classes.join(' ')}"${widthStyle}>${innerHtml}</table></div>`;
    }
    case 'tableRow':
      return `<tr>${innerHtml}</tr>`;
    case 'tableHeader': {
      const style = node.attrs?.backgroundColor ? ` style="background-color: ${node.attrs.backgroundColor}"` : '';
      const col = node.attrs?.colspan && node.attrs.colspan > 1 ? ` colspan="${node.attrs.colspan}"` : '';
      const row = node.attrs?.rowspan && node.attrs.rowspan > 1 ? ` rowspan="${node.attrs.rowspan}"` : '';
      return `<th${style}${col}${row}>${innerHtml}</th>`;
    }
    case 'tableCell': {
      const style = node.attrs?.backgroundColor ? ` style="background-color: ${node.attrs.backgroundColor}"` : '';
      const col = node.attrs?.colspan && node.attrs.colspan > 1 ? ` colspan="${node.attrs.colspan}"` : '';
      const row = node.attrs?.rowspan && node.attrs.rowspan > 1 ? ` rowspan="${node.attrs.rowspan}"` : '';
      return `<td${style}${col}${row}>${innerHtml}</td>`;
    }
    case 'bulletList':
      return `<ul>${innerHtml}</ul>`;
    case 'orderedList':
      return `<ol>${innerHtml}</ol>`;
    case 'listItem':
      return `<li>${innerHtml}</li>`;
    case 'taskList':
      return `<ul class="task-list">${innerHtml}</ul>`;
    case 'taskItem': {
      const checked = node.attrs?.checked ? 'checked' : '';
      return `<li class="task-item flex items-center gap-2"><input type="checkbox" ${checked} disabled /> <span>${innerHtml}</span></li>`;
    }
    case 'blockquote':
      return `<blockquote>${innerHtml}</blockquote>`;
    case 'horizontalRule':
    case 'pageBreak':
      return `<hr />`;
    default:
      return innerHtml;
  }
}

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
