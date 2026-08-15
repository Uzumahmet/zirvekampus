'use client';

/**
 * Helper to fetch image URL and convert to Uint8Array for docx ImageRun
 */
async function fetchImageAsUint8Array(url: string): Promise<Uint8Array | null> {
  if (!url) return null;
  try {
    // Handle data: URLs directly
    if (url.startsWith('data:')) {
      const base64Parts = url.split(',');
      if (base64Parts.length < 2) return null;
      const binary = atob(base64Parts[1]);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    }

    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const arrayBuffer = await response.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  } catch {
    // Fallback: Canvas base64 conversion
    try {
      const dataUrl = await new Promise<string>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 600;
          canvas.height = img.naturalHeight || 400;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            try {
              resolve(canvas.toDataURL('image/png'));
              return;
            } catch {}
          }
          resolve('');
        };
        img.onerror = () => resolve('');
        img.src = url;
      });

      if (dataUrl.startsWith('data:')) {
        const base64Parts = dataUrl.split(',');
        const binary = atob(base64Parts[1]);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
      }
    } catch {}
    return null;
  }
}

/**
 * Word (.docx) Export Utility for TipTap Editor Content
 * Converts TipTap HTML/DOM elements into a valid Microsoft Word .docx file.
 */
export async function exportToDocx(
  editorOrHtml: string | { getHTML?: () => string },
  filename: string = 'ideora-makale.docx'
): Promise<boolean> {
  try {
    const {
      Document,
      Packer,
      Paragraph,
      TextRun,
      HeadingLevel,
      AlignmentType,
      BorderStyle,
      Table,
      TableRow,
      TableCell,
      WidthType,
      ImageRun,
      ExternalHyperlink,
    } = await import('docx');

    // Accept either TipTap Editor instance or HTML string
    const htmlContent: string = typeof editorOrHtml === 'string'
      ? editorOrHtml
      : editorOrHtml?.getHTML?.() || '';

    if (!htmlContent.trim()) {
      console.warn('[Docx Export] Editor content is empty.');
      return false;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');
    const bodyElements = Array.from(doc.body.children);

    const docxElements: any[] = [];

    // Helper to parse inline runs (bold, italic, underline, strike, links, images)
    const parseInlineRuns = async (parentEl: Element): Promise<any[]> => {
      const runs: any[] = [];

      const walk = async (
        node: Node,
        currentStyle: { bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; color?: string } = {}
      ) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent || '';
          if (text) {
            runs.push(
              new TextRun({
                text,
                bold: currentStyle.bold,
                italics: currentStyle.italic,
                underline: currentStyle.underline ? {} : undefined,
                strike: currentStyle.strike,
                color: currentStyle.color ? currentStyle.color.replace('#', '') : undefined,
                font: 'Calibri',
                size: 24, // 12pt
              })
            );
          }
          return;
        }

        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element;
          const tag = el.tagName.toLowerCase();

          if (tag === 'img') {
            const src = el.getAttribute('src');
            if (src) {
              const imageBytes = await fetchImageAsUint8Array(src);
              if (imageBytes) {
                const htmlEl = el as HTMLElement;
                const widthAttr = el.getAttribute('width') || htmlEl.style?.width;
                const heightAttr = el.getAttribute('height') || htmlEl.style?.height;
                const parsedW = parseInt(widthAttr || '450', 10) || 450;
                const parsedH = parseInt(heightAttr || '300', 10) || 300;

                runs.push(
                  new ImageRun({
                    data: imageBytes,
                    transformation: {
                      width: Math.min(parsedW, 550),
                      height: Math.min(parsedH, 400),
                    },
                    type: 'png',
                  })
                );
              }
            }
            return;
          }

          if (tag === 'a') {
            const href = el.getAttribute('href') || '';
            const linkText = el.textContent || href;
            if (href && linkText) {
              runs.push(
                new ExternalHyperlink({
                  children: [
                    new TextRun({
                      text: linkText,
                      color: '2563EB',
                      underline: {},
                      font: 'Calibri',
                      size: 24,
                    }),
                  ],
                  link: href,
                })
              );
            }
            return;
          }

          const style = {
            bold: currentStyle.bold || tag === 'strong' || tag === 'b',
            italic: currentStyle.italic || tag === 'em' || tag === 'i',
            underline: currentStyle.underline || tag === 'u',
            strike: currentStyle.strike || tag === 's' || tag === 'strike' || tag === 'del',
            color: currentStyle.color || el.getAttribute('data-color') || undefined,
          };

          for (const child of Array.from(el.childNodes)) {
            await walk(child, style);
          }
        }
      };

      for (const child of Array.from(parentEl.childNodes)) {
        await walk(child);
      }

      return runs;
    };

    // Process top-level HTML elements
    for (const el of bodyElements) {
      const tagName = el.tagName.toLowerCase();

      // Standalone Figure / Custom Image Node
      if (tagName === 'figure' || tagName === 'img') {
        const imgEl = tagName === 'img' ? el : el.querySelector('img');
        const src = imgEl?.getAttribute('src');

        if (src) {
          const imageBytes = await fetchImageAsUint8Array(src);
          if (imageBytes) {
            const htmlEl = imgEl as HTMLElement;
            const widthAttr = imgEl?.getAttribute('width') || htmlEl?.style?.width;
            const heightAttr = imgEl?.getAttribute('height') || htmlEl?.style?.height;
            const parsedW = parseInt(widthAttr || '500', 10) || 500;
            const parsedH = parseInt(heightAttr || '320', 10) || 320;

            docxElements.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 180, after: 180 },
                children: [
                  new ImageRun({
                    data: imageBytes,
                    transformation: {
                      width: Math.min(parsedW, 550),
                      height: Math.min(parsedH, 400),
                    },
                    type: 'png',
                  }),
                ],
              })
            );

            const figcaption = el.querySelector('figcaption');
            if (figcaption && figcaption.textContent) {
              docxElements.push(
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 120 },
                  children: [
                    new TextRun({
                      text: figcaption.textContent,
                      italics: true,
                      color: '666666',
                      size: 20,
                    }),
                  ],
                })
              );
            }
            continue;
          }
        }
      }

      switch (tagName) {
        case 'h1':
          docxElements.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 240, after: 120 },
              children: await parseInlineRuns(el),
            })
          );
          break;

        case 'h2':
          docxElements.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 200, after: 100 },
              children: await parseInlineRuns(el),
            })
          );
          break;

        case 'h3':
          docxElements.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_3,
              spacing: { before: 160, after: 80 },
              children: await parseInlineRuns(el),
            })
          );
          break;

        case 'h4':
          docxElements.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_4,
              spacing: { before: 140, after: 70 },
              children: await parseInlineRuns(el),
            })
          );
          break;

        case 'p':
          const pRuns = await parseInlineRuns(el);
          if (pRuns.length > 0) {
            docxElements.push(
              new Paragraph({
                spacing: { after: 120 },
                children: pRuns,
              })
            );
          }
          break;

        case 'ul':
        case 'ol':
          const listItems = Array.from(el.querySelectorAll('li'));
          for (let idx = 0; idx < listItems.length; idx++) {
            const li = listItems[idx];
            const liRuns = await parseInlineRuns(li);
            docxElements.push(
              new Paragraph({
                bullet: tagName === 'ul' ? { level: 0 } : undefined,
                text: tagName === 'ol' ? `${idx + 1}. ` : undefined,
                children: tagName === 'ol' ? liRuns : undefined,
                indent: { left: 360 },
                spacing: { after: 60 },
              })
            );
          }
          break;

        case 'blockquote':
          docxElements.push(
            new Paragraph({
              indent: { left: 720 },
              spacing: { before: 120, after: 120 },
              children: await parseInlineRuns(el),
            })
          );
          break;

        case 'pre':
          docxElements.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: el.textContent || '',
                  font: 'Consolas',
                  size: 20,
                  color: '1E1E1E',
                }),
              ],
              shading: { fill: 'F4F4F5' },
              spacing: { before: 180, after: 180 },
            })
          );
          break;

        case 'table':
          const tableRowsData = Array.from(el.querySelectorAll('tr'));
          const docxRows = await Promise.all(
            tableRowsData.map(async (row) => {
              const cells = Array.from(row.querySelectorAll('th, td'));
              const isHeader = row.querySelector('th') !== null;

              const docxCells = await Promise.all(
                cells.map(async (cell) => {
                  const cellRuns = await parseInlineRuns(cell);
                  return new TableCell({
                    children: [
                      new Paragraph({
                        children: cellRuns,
                      }),
                    ],
                    shading: isHeader ? { fill: 'F3F4F6' } : undefined,
                    margins: { top: 100, bottom: 100, left: 100, right: 100 },
                  });
                })
              );

              return new TableRow({ children: docxCells });
            })
          );

          if (docxRows.length > 0) {
            docxElements.push(
              new Table({
                rows: docxRows,
                width: { size: 100, type: WidthType.PERCENTAGE },
              }),
              new Paragraph({ spacing: { before: 120, after: 120 } })
            );
          }
          break;

        case 'hr':
          docxElements.push(
            new Paragraph({
              border: { bottom: { color: 'CCCCCC', space: 1, style: BorderStyle.SINGLE, size: 6 } },
              spacing: { before: 200, after: 200 },
            })
          );
          break;

        default:
          const defaultRuns = await parseInlineRuns(el);
          if (defaultRuns.length > 0) {
            docxElements.push(
              new Paragraph({
                spacing: { after: 120 },
                children: defaultRuns,
              })
            );
          }
          break;
      }
    }

    if (docxElements.length === 0) {
      docxElements.push(
        new Paragraph({
          children: [new TextRun({ text: doc.body.textContent || '' })],
        })
      );
    }

    // Create Word Document Instance
    const docx = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 1440,
                bottom: 1440,
                left: 1440,
                right: 1440,
              },
            },
          },
          children: docxElements,
        },
      ],
    });

    const blob = await Packer.toBlob(docx);
    const safeName = filename.endsWith('.docx') ? filename : `${filename}.docx`;

    // Direct HTML5 Blob Download Link (no third-party file-saver dependency)
    const downloadUrl = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = downloadUrl;
    downloadAnchor.download = safeName;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

    console.log(`[Docx Export] Successfully saved ${safeName}`);
    return true;
  } catch (error) {
    console.error('[Docx Export Error]:', error);
    return false;
  }
}
