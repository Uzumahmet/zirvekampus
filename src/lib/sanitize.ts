/**
 * HTML Sanitizer — Güvenli İçerik Temizleyici
 * ─────────────────────────────────────────────
 * TipTap editöründen gelen zengin metin (HTML) içeriklerini
 * XSS saldırılarına karşı temizler.
 *
 * İzin verilen etiketler beyaz liste (whitelist) ile tanımlanır.
 * Beyaz listede olmayan her şey temizlenir.
 */

import DOMPurify from 'isomorphic-dompurify';

// İzin verilen HTML etiketleri (TipTap editörünün ürettiği güvenli etiketler)
const ALLOWED_TAGS = [
  // Yapısal
  'p', 'br', 'hr', 'div', 'span', 'blockquote', 'pre', 'code',
  // Başlıklar
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  // Metin biçimlendirme
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark', 'sub', 'sup',
  // Listeler
  'ul', 'ol', 'li',
  // Medya
  'img', 'figure', 'figcaption',
  // Bağlantılar
  'a',
  // Tablo
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
];

// İzin verilen nitelikler (attribute)
const ALLOWED_ATTRS: Record<string, Set<string>> = {
  '*': new Set(['class', 'id', 'style', 'title', 'dir', 'lang']),
  'a': new Set(['href', 'target', 'rel', 'title']),
  'img': new Set(['src', 'alt', 'width', 'height', 'loading', 'decoding']),
  'td': new Set(['colspan', 'rowspan']),
  'th': new Set(['colspan', 'rowspan', 'scope']),
  'ol': new Set(['start', 'type']),
  'blockquote': new Set(['cite']),
  'col': new Set(['span']),
};

// All allowed attributes flattened into a unique list for DOMPurify configuration
const ALLOWED_ATTR = Array.from(
  new Set(Object.values(ALLOWED_ATTRS).flatMap((set) => Array.from(set)))
);

export function sanitizeHtml(html: string): string {
  if (!html) return '';

  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
  });
}

/**
 * Düz metin çıkarıcı — HTML etiketlerini kaldırarak saf metin döner.
 * Özet (excerpt) oluşturmak için kullanılır.
 */
export function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, '')        // Tüm HTML etiketlerini kaldır
    .replace(/&nbsp;/g, ' ')        // &nbsp; → boşluk
    .replace(/&amp;/g, '&')         // &amp; → &
    .replace(/&lt;/g, '<')          // &lt; → <
    .replace(/&gt;/g, '>')          // &gt; → >
    .replace(/&quot;/g, '"')        // &quot; → "
    .replace(/&#39;/g, "'")         // &#39; → '
    .replace(/\s+/g, ' ')           // Çoklu boşlukları tek boşluğa düşür
    .trim();
}
