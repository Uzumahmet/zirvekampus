import mammoth from 'mammoth';

export interface ImportedDocument {
  title: string;
  html: string;
  wordCount: number;
}

interface PdfTextChunk {
  str: string;
  fontName: string;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
  x: number;
  y: number;
  height: number;
}

interface PdfLine {
  y: number;
  x: number;
  fontSize: number;
  text: string;
  isHeading: boolean;
}

/**
 * Safely escape HTML characters for plain text string insertion
 */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Imports a Word (.docx), PDF, Markdown, or Text file and converts it into TipTap-compatible HTML string,
 * preserving font-families, font-sizes, headings, text alignment, and formatting.
 */
export async function importDocumentFromFile(file: File): Promise<ImportedDocument> {
  const fileType = file.name.split('.').pop()?.toLowerCase() || '';
  const title = file.name.replace(/\.[^/.]+$/, '');

  if (fileType === 'docx') {
    const arrayBuffer = await file.arrayBuffer();

    // Style map to preserve Word headings, blockquotes, bold/italic/underline/strikethrough/tables
    // while explicitly ignoring Word headers, footers, and page numbers (=> !)
    const styleMap = [
      "p[style-name='Header'] => !",
      "p[style-name='Footer'] => !",
      "p[style-name='HeaderChar'] => !",
      "p[style-name='FooterChar'] => !",
      "p[style-name='Üst Bilgi'] => !",
      "p[style-name='Alt Bilgi'] => !",
      "p[style-name='Üstbilgi'] => !",
      "p[style-name='Altbilgi'] => !",
      "p[style-name='Header Left'] => !",
      "p[style-name='Header Right'] => !",
      "p[style-name='Footer Left'] => !",
      "p[style-name='Footer Right'] => !",
      "p[style-name='First Page Header'] => !",
      "p[style-name='First Page Footer'] => !",
      "r[style-name='Header'] => !",
      "r[style-name='Footer'] => !",
      "r[style-name='Üst Bilgi'] => !",
      "r[style-name='Alt Bilgi'] => !",
      "r[style-name='Page Number'] => !",
      "r[style-name='Sayfa Numarası'] => !",
      "p[style-name='Heading 1'] => h1:fresh",
      "p[style-name='Heading 2'] => h2:fresh",
      "p[style-name='Heading 3'] => h3:fresh",
      "p[style-name='Heading 4'] => h4:fresh",
      "p[style-name='Heading 5'] => h5:fresh",
      "p[style-name='Heading 6'] => h6:fresh",
      "p[style-name='Title'] => h1:fresh",
      "p[style-name='Subtitle'] => h2:fresh",
      "p[style-name='Quote'] => blockquote:fresh",
      "p[style-name='Intense Quote'] => blockquote:fresh",
      "r[style-name='Strong'] => strong",
      "r[style-name='Emphasis'] => em",
      "u => u",
      "strike => s",
      "table => table",
    ];

    const result = await mammoth.convertToHtml(
      { arrayBuffer },
      {
        styleMap,
        convertImage: mammoth.images.imgElement((image) => {
          return image.read('base64').then((imageBuffer) => ({
            src: `data:${image.contentType};base64,${imageBuffer}`,
          }));
        }),
      }
    );

    const html = sanitizeWordHtml(result.value, title);
    const wordCount = html.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
    return {
      title,
      html: html || `<p>${title}</p>`,
      wordCount,
    };
  }

  if (fileType === 'md' || fileType === 'markdown' || fileType === 'txt') {
    const text = await file.text();
    // Convert newlines to paragraphs for simple text/markdown
    const paragraphs = text
      .split(/\n\s*\n/)
      .map((p) => {
        const trimmed = p.trim();
        if (trimmed.startsWith('# ')) return `<h1>${escapeHtml(trimmed.replace(/^#\s+/, ''))}</h1>`;
        if (trimmed.startsWith('## ')) return `<h2>${escapeHtml(trimmed.replace(/^##\s+/, ''))}</h2>`;
        if (trimmed.startsWith('### ')) return `<h3>${escapeHtml(trimmed.replace(/^###\s+/, ''))}</h3>`;
        return `<p>${escapeHtml(trimmed).replace(/\n/g, '<br/>')}</p>`;
      })
      .join('');

    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
    return {
      title,
      html: paragraphs || `<p>${escapeHtml(text)}</p>`,
      wordCount,
    };
  }

  if (fileType === 'pdf') {
    try {
      const pdfjsLib = await import('pdfjs-dist');

      if (typeof window !== 'undefined') {
        const workerUrl = '/pdf.worker.min.mjs';
        const fallbackWorkerUrl = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl || fallbackWorkerUrl;
      }

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      const html = await extractPdfToStructuredHtml(pdf);
      const wordCount = html.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean).length;

      return {
        title,
        html,
        wordCount,
      };
    } catch (error: unknown) {
      console.error('PDF okunurken hata oluştu:', error);
      if (error && typeof error === 'object' && 'message' in error && typeof (error as { message?: string }).message === 'string') {
        throw error;
      }
      throw new Error('PDF okunamadı. Lütfen geçerli bir PDF dosyası yüklediğinizden emin olun.');
    }
  }

  throw new Error(`Desteklenmeyen dosya formatı: .${fileType}. Lütfen .docx, .md, .txt veya .pdf yükleyin.`);
}

/**
 * Extract PDF text with relative font size heading detection, bold/italic parsing,
 * and continuous paragraph line merging.
 */
// any gerekli: pdfjs-dist kütüphanesi PDFDocumentProxy ve TextItem karmaşık tipleri için
async function extractPdfToStructuredHtml(pdf: any): Promise<string> {
  const allItems: { pageNum: number; chunk: PdfTextChunk }[] = [];
  const fontSizeCounts: Record<number, number> = {};

  // Pass 1: Extract all text chunks from all pages & count font sizes
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    for (const item of content.items as any[]) {
      if (!('str' in item) || !item.str) continue;
      const str = item.str;
      if (!str.trim()) continue;

      const transform = item.transform || [1, 0, 0, 1, 0, 0];
      const scaleX = Math.abs(transform[0]) || 1;
      const scaleY = Math.abs(transform[3]) || 1;
      let fontSize = Math.round(Math.max(scaleX, scaleY, item.height || 0));
      if (fontSize < 6) fontSize = 12;

      fontSizeCounts[fontSize] = (fontSizeCounts[fontSize] || 0) + str.length;

      const fontName = (item.fontName || '').toLowerCase();
      const isBold = /bold|black|heavy|medium|b0|b1|w7|w8|w9|-b|_b/i.test(fontName);
      const isItalic = /italic|oblique|i0|i1|-i|_i/i.test(fontName);

      const x = Math.round(transform[4] || 0);
      const y = Math.round(transform[5] || 0);

      allItems.push({
        pageNum,
        chunk: {
          str,
          fontName,
          fontSize,
          isBold,
          isItalic,
          x,
          y,
          height: item.height || fontSize,
        },
      });
    }
  }

  if (allItems.length === 0) {
    throw new Error('PDF dosyasından okunabilir metin çıkarılamadı. Dosya taranmış (görsel) bir PDF veya şifreli olabilir.');
  }

  // Determine base body font size (mode of font sizes)
  let baseFontSize = 12;
  let maxCount = 0;
  for (const [sizeStr, count] of Object.entries(fontSizeCounts)) {
    if (count > maxCount) {
      maxCount = count;
      baseFontSize = Number(sizeStr);
    }
  }

  // Dynamic relative heading thresholds based on document's own base body font size
  const h1Threshold = baseFontSize * 1.35;
  const h2Threshold = baseFontSize * 1.18;
  const h3Threshold = baseFontSize * 1.08;

  // Pass 2: Group chunks into lines per page & detect repeated header/footer texts
  const pageMap: Record<number, PdfTextChunk[]> = {};
  for (const { pageNum, chunk } of allItems) {
    if (!pageMap[pageNum]) pageMap[pageNum] = [];
    pageMap[pageNum].push(chunk);
  }

  const marginTextCounts: Record<string, number> = {};
  const pageLinesMap: Record<number, PdfLine[]> = {};

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const pageHeight = viewport.height || 842;

    const chunks = pageMap[pageNum];
    if (!chunks || chunks.length === 0) continue;

    chunks.sort((a, b) => {
      if (Math.abs(a.y - b.y) > 3) {
        return b.y - a.y;
      }
      return a.x - b.x;
    });

    const lines: PdfLine[] = [];
    let currentLineChunks: PdfTextChunk[] = [];
    let currentY: number | null = null;

    for (const chunk of chunks) {
      if (currentY === null || Math.abs(chunk.y - currentY) <= 3) {
        currentLineChunks.push(chunk);
        if (currentY === null) currentY = chunk.y;
      } else {
        if (currentLineChunks.length > 0) {
          lines.push(buildPdfLine(currentLineChunks, currentY));
        }
        currentLineChunks = [chunk];
        currentY = chunk.y;
      }
    }
    if (currentLineChunks.length > 0 && currentY !== null) {
      lines.push(buildPdfLine(currentLineChunks, currentY));
    }

    pageLinesMap[pageNum] = lines;

    // Track text in header (top 90pt) and footer (bottom 80pt) zones to catch repeated book titles, running headers, author names
    for (const line of lines) {
      if (line.y < 80 || line.y > pageHeight - 90) {
        const clean = line.text.replace(/<[^>]*>/g, '').trim().toLowerCase();
        if (clean) {
          marginTextCounts[clean] = (marginTextCounts[clean] || 0) + 1;
        }
      }
    }
  }

  // Set of texts that repeat in top/bottom margins across pages
  const repeatedMarginTexts = new Set<string>();
  for (const [text, count] of Object.entries(marginTextCounts)) {
    if (count > 1) {
      repeatedMarginTexts.add(text);
    }
  }

  const htmlBlocks: string[] = [];

  // Pass 3: Convert page lines into HTML Blocks (filtering out headers, footers & page numbers)
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const pageHeight = viewport.height || 842;

    const lines = pageLinesMap[pageNum];
    if (!lines || lines.length === 0) continue;

    let currentBlockType: 'h1' | 'h2' | 'h3' | 'p' | null = null;
    let currentBlockLines: string[] = [];

    const flushBlock = () => {
      if (currentBlockLines.length === 0 || !currentBlockType) return;
      const generatedHtmls = processPdfBlockToHtml(currentBlockType, currentBlockLines);
      htmlBlocks.push(...generatedHtmls);
      currentBlockLines = [];
      currentBlockType = null;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.text.trim()) continue;

      // Filter out PDF headers, footers, page numbers & repeated margin text
      if (isHeaderOrFooterLine(line.text, line.y, pageHeight, repeatedMarginTexts)) {
        continue;
      }

      let lineType: 'h1' | 'h2' | 'h3' | 'p' = 'p';
      if (line.fontSize >= h1Threshold) {
        lineType = 'h1';
      } else if (line.fontSize >= h2Threshold) {
        lineType = 'h2';
      } else if (line.fontSize >= h3Threshold || (line.fontSize > baseFontSize && line.isHeading)) {
        lineType = 'h3';
      }

      // Headings are standalone blocks; paragraph lines are joined
      if (lineType.startsWith('h')) {
        flushBlock();
        currentBlockType = lineType;
        currentBlockLines.push(line.text);
        flushBlock();
      } else {
        if (currentBlockType !== 'p') {
          flushBlock();
          currentBlockType = 'p';
        }
        currentBlockLines.push(line.text);
      }
    }
    flushBlock();
  }

  return htmlBlocks.join('');
}

/**
 * Fix Turkish and Latin hyphenated words at PDF line breaks (e.g. "etkile- re" -> "etkilere")
 */
function fixPdfHyphenation(text: string): string {
  return text.replace(/([a-zA-ZçğıöşüÇĞİÖŞÜ])-\s+([a-zA-ZçğıöşüÇĞİÖŞÜ])/g, '$1$2');
}

/**
 * Convert block lines to structured HTML, detecting inline bullet list markers (•, ►, ▪, ●, ○, etc.)
 */
function processPdfBlockToHtml(blockType: 'h1' | 'h2' | 'h3' | 'p', rawLines: string[]): string[] {
  if (rawLines.length === 0) return [];
  const joinedText = rawLines.join(' ').trim();
  const cleanText = fixPdfHyphenation(joinedText);
  if (!cleanText) return [];

  if (blockType === 'h1') return [`<h1>${cleanText}</h1>`];
  if (blockType === 'h2') return [`<h2>${cleanText}</h2>`];
  if (blockType === 'h3') return [`<h3>${cleanText}</h3>`];

  // Bullet list markers: •, ►, ▪, ●, ○, ➢, ➤, –, —, *
  const bulletSymbolRegex = /[\u2022\u25BA\u25AA\u25CF\u25CB\u27A2\u27A4\u2013\u2014\*]/;
  if (bulletSymbolRegex.test(cleanText)) {
    const isStartsWithBullet = /^[\u2022\u25BA\u25AA\u25CF\u25CB\u27A2\u27A4\u2013\u2014\*]/.test(cleanText);
    const parts = cleanText
      .split(/\s*[\u2022\u25BA\u25AA\u25CF\u25CB\u27A2\u27A4\u2013\u2014\*]\s*/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (parts.length > 0) {
      const result: string[] = [];
      let listItems: string[] = [];

      if (!isStartsWithBullet) {
        const leadIn = parts.shift();
        if (leadIn) result.push(`<p>${leadIn}</p>`);
      }

      for (const item of parts) {
        if (item) {
          listItems.push(`<li>${item}</li>`);
        }
      }

      if (listItems.length > 0) {
        result.push(`<ul>${listItems.join('')}</ul>`);
      }

      if (result.length > 0) return result;
    }
  }

  return [`<p>${cleanText}</p>`];
}

/**
 * Detect standalone page numbers, headers (üst bilgi), footers (alt bilgi) and repeated margin texts
 */
function isHeaderOrFooterLine(
  rawText: string,
  y: number,
  pageHeight: number,
  repeatedMarginTexts: Set<string>
): boolean {
  const clean = rawText.replace(/<[^>]*>/g, '').trim().toLowerCase();
  if (!clean) return false;

  // 1. Repeated text across page margins (e.g. running author names, book titles)
  if (repeatedMarginTexts.has(clean)) {
    return true;
  }

  // 2. Header and footer margin zones (bottom 75pt or top 85pt)
  const isExtremeBottom = pageHeight > 0 && y < 75;
  const isExtremeTop = pageHeight > 0 && y > pageHeight - 85;

  // 3. Page number patterns
  const isPagePattern =
    /^(?:-\s*|\[\s*|\(\s*)?(?:sayfa|page)?\s*:?\s*\d+(?:\s*(?:[\/\-]|of)\s*\d+)?(?:\s*-\s*|\s*\]\s*|\s*\)\s*|\.?\s*sayfa|\.?\s*page)?$/i.test(
      clean
    );

  if (isPagePattern) {
    if (isExtremeBottom || isExtremeTop || clean.length < 25) {
      return true;
    }
  }

  // 4. Running headers, author names, book titles or URLs in top/bottom margin zones
  if (isExtremeBottom || isExtremeTop) {
    const isHeaderFooterKeyword =
      /https?:\/\/|www\.|©|copyright|tüm hakları|all rights|confidential|gizli|taslak|draft|doküman|sayfa|page/i.test(clean);

    if (isHeaderFooterKeyword || clean.length < 75) {
      return true;
    }
  }

  return false;
}

function buildPdfLine(chunks: PdfTextChunk[], y: number): PdfLine {
  chunks.sort((a, b) => a.x - b.x);

  let maxFontSize = 0;
  let hasBold = false;
  let lineHtml = '';

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (chunk.fontSize > maxFontSize) maxFontSize = chunk.fontSize;
    if (chunk.isBold) hasBold = true;

    let textChunk = escapeHtml(chunk.str);
    if (chunk.isBold) textChunk = `<strong>${textChunk}</strong>`;
    if (chunk.isItalic) textChunk = `<em>${textChunk}</em>`;

    // Map font family
    let fontFamily = '';
    if (/times/i.test(chunk.fontName)) fontFamily = 'Times New Roman, serif';
    else if (/georgia/i.test(chunk.fontName)) fontFamily = 'Georgia, serif';
    else if (/courier|mono|code/i.test(chunk.fontName)) fontFamily = 'Fira Code, monospace';
    else if (/arial/i.test(chunk.fontName)) fontFamily = 'Arial, sans-serif';
    else if (/calibri/i.test(chunk.fontName)) fontFamily = 'Calibri, sans-serif';
    else if (/roboto/i.test(chunk.fontName)) fontFamily = 'Roboto, sans-serif';

    if (fontFamily) {
      textChunk = `<span style="font-family: ${fontFamily}">${textChunk}</span>`;
    }

    if (i > 0 && chunk.x - (chunks[i - 1].x + chunks[i - 1].str.length * 5) > 3) {
      lineHtml += ' ';
    }
    lineHtml += textChunk;
  }

  const plainText = lineHtml.replace(/<[^>]*>/g, '').trim();
  const isHeading = hasBold && plainText.length < 80;

  return {
    y,
    x: chunks[0]?.x || 0,
    fontSize: maxFontSize,
    text: lineHtml,
    isHeading,
  };
}

/**
 * Clean up MS Word / external HTML tags while preserving standard inline CSS styles
 * (font-family, font-size, color, background-color, text-align, etc.)
 */
export function sanitizeWordHtml(html: string, docTitle?: string): string {
  if (!html) return '';

  if (typeof window !== 'undefined' && window.DOMParser) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove header/footer markers and classes
    const headersFooters = doc.querySelectorAll(
      '[style*="mso-element:header"], [style*="mso-element:footer"], [style*="mso-header"], [style*="mso-footer"], .Header, .Footer, .header, .footer, .HeaderChar, .FooterChar, .ust-bilgi, .alt-bilgi, header, footer, [class*="header"], [class*="footer"], [id*="header"], [id*="footer"]'
    );
    headersFooters.forEach((el) => el.remove());

    // Count occurrence of short standalone paragraphs to detect repeated Word running headers (e.g. author names, book titles)
    const paragraphTextCounts: Record<string, number> = {};
    const allParagraphs = Array.from(doc.querySelectorAll('p, div, span, td, th'));

    allParagraphs.forEach((el) => {
      const text = el.textContent?.replace(/\s+/g, ' ').trim().toLowerCase() || '';
      if (text && text.length < 120) {
        paragraphTextCounts[text] = (paragraphTextCounts[text] || 0) + 1;
      }
    });

    const cleanDocTitle = docTitle ? docTitle.trim().toLowerCase() : '';

    // Remove standalone page numbers, repeated running headers (author names, chapter titles), and file title header text
    paragraphsLoop:
    allParagraphs.forEach((el) => {
      const text = el.textContent?.replace(/\s+/g, ' ').trim().toLowerCase() || '';
      if (!text) return;

      const isPagePattern = /^(?:-\s*|\[\s*|\(\s*)?(?:sayfa|page)?\s*:?\s*\d+(?:\s*(?:[\/\-]|of)\s*\d+)?(?:\s*-\s*|\s*\]\s*|\s*\)\s*|\.?\s*sayfa|\.?\s*page)?$/i.test(text);
      const isNoticePattern = /^(?:tüm hakları saklıdır|all rights reserved|confidential|taslak|draft)$/i.test(text);

      // If text repeats 2+ times in document and is short (<120 chars), it is a running header or footer!
      const isRepeatedRunningHeader = text.length < 120 && (paragraphTextCounts[text] || 0) > 1;

      // If text matches document file title
      const isDocTitleRunningHeader = cleanDocTitle && cleanDocTitle.length > 5 && text === cleanDocTitle;

      if (isPagePattern || isNoticePattern || isRepeatedRunningHeader || isDocTitleRunningHeader) {
        el.remove();
      }
    });

    // Clean inline style attributes on elements, keeping font-family, font-size, color, text-align, etc.
    const styledElements = doc.querySelectorAll('[style]');
    styledElements.forEach((el) => {
      const rawStyle = el.getAttribute('style') || '';
      const cleanStyle = rawStyle
        .split(';')
        .map((s) => s.trim())
        .filter((s) => {
          if (!s) return false;
          if (s.toLowerCase().startsWith('mso-')) return false;
          return true;
        })
        .join('; ');

      if (cleanStyle) {
        el.setAttribute('style', cleanStyle);
      } else {
        el.removeAttribute('style');
      }
    });

    html = doc.body.innerHTML;
  }

  return html
    .replace(/<div[^>]*class="[^"]*(?:header|footer)[^"]*"[\s\S]*?<\/div>/gi, '')
    .replace(/<p[^>]*class="[^"]*(?:header|footer)[^"]*"[\s\S]*?<\/p>/gi, '')
    .replace(/<p[^>]*>\s*(?:sayfa|page)?\s*:?\s*\d+(?:\s*(?:[\/\-]|of)\s*\d+)?\s*<\/p>/gi, '')
    .replace(/<o:p>[\s\S]*?<\/o:p>/gi, '')
    .replace(/<v:[\s\S]*?<\/v:[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/class="[^"]*mso[^"]*"/gi, '')
    .replace(/<[^>]*>ideora MAKALE DOKÜMANI<\/[^>]*>/gi, '')
    .replace(/ideora MAKALE DOKÜMANI/gi, '')
    .trim();
}

