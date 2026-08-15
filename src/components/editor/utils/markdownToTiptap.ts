import { Markdown } from 'tiptap-markdown'

export const MarkdownExtension = Markdown.configure({
  html: true,
  transformCopiedText: true,
  transformPastedText: true,
})

export function parseMarkdownToHtml(markdown: string): string {
  if (!markdown) return ''

  let html = markdown

  // Convert ```lang...``` to <pre><code class="language-lang">...</code></pre>
  html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (_match, lang, code) => {
    return `<pre><code class="language-${lang || 'none'}">${code}</code></pre>`
  })

  // Convert # headings to <h1>, ## to <h2>, ### to <h3>
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>')
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>')
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>')

  // Convert **bold** to <strong>, *italic* to <em>
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>')

  // Convert - list items to <ul><li>
  html = html.replace(/^- (.*$)/gim, '<li>$1</li>')
  
  // Wrap sequential <li> tags with <ul>
  html = html.replace(/(<li>.*<\/li>(?:\n<li>.*<\/li>)*)/g, '<ul>\n$1\n</ul>')

  // Convert | table | rows | to <table> HTML
  html = html.replace(/^\|(.+)\|$/gim, (match) => {
    const cells = match.split('|').filter(Boolean).map(c => `<td>${c.trim()}</td>`).join('')
    return `<tr>${cells}</tr>`
  })
  
  // Wrap sequential <tr> tags with <table>
  html = html.replace(/(<tr>.*<\/tr>(?:\n<tr>.*<\/tr>)*)/g, '<table>\n$1\n</table>')

  return html
}
