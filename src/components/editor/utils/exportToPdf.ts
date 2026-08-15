'use client';

/**
 * Helper to convert live or remote image to Base64 Data URL
 */
async function getImageBase64DataUrl(liveImg: HTMLImageElement | null, src: string): Promise<string> {
  // 1. Try extracting base64 directly from live DOM HTMLImageElement canvas
  if (liveImg && liveImg.naturalWidth > 0 && liveImg.naturalHeight > 0) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = liveImg.naturalWidth;
      canvas.height = liveImg.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(liveImg, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        if (dataUrl && dataUrl.startsWith('data:image')) {
          return dataUrl;
        }
      }
    } catch {
      // Ignore canvas CORS taint error and fall through to fetch
    }
  }

  if (!src || src.startsWith('data:')) return src;

  // 2. Fetch image blob and convert to data URL
  try {
    const res = await fetch(src, { mode: 'cors' });
    const blob = await res.blob();
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string) || src);
      reader.onerror = () => resolve(src);
      reader.readAsDataURL(blob);
    });
  } catch {
    // 3. Fallback: Image object with crossOrigin anonymous
    try {
      return await new Promise<string>((resolve) => {
        const tempImg = new Image();
        tempImg.crossOrigin = 'anonymous';
        tempImg.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = tempImg.naturalWidth || 800;
            canvas.height = tempImg.naturalHeight || 600;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(tempImg, 0, 0);
              const dataUrl = canvas.toDataURL('image/png');
              if (dataUrl && dataUrl.startsWith('data:image')) {
                resolve(dataUrl);
                return;
              }
            }
          } catch {}
          resolve(src);
        };
        tempImg.onerror = () => resolve(src);
        tempImg.src = src;
      });
    } catch {
      return src;
    }
  }
}

/**
 * PDF Export Utility for TipTap Editor and Article Content
 * Generates an A4 PDF document using html2pdf.js with full image support and clean code block breaks.
 */
export async function exportToPdf(
  elementIdOrEditor: string | { getHTML?: () => string } = 'editor-print-container',
  filename: string = 'ideora-makale.pdf'
): Promise<boolean> {
  const elementId: string = typeof elementIdOrEditor === 'string'
    ? elementIdOrEditor
    : 'editor-print-container';

  let targetNode: HTMLElement | null = document.getElementById(elementId);

  if (!targetNode) {
    targetNode = document.querySelector('.ProseMirror') || document.querySelector('.tiptap-editor');
  }

  if (!targetNode) {
    console.error(`[PDF Export] Target element '${elementId}' not found.`);
    window.print();
    return false;
  }

  try {
    const html2pdf = (await import('html2pdf.js')).default;

    // Clone element to avoid mutating live DOM during base64 conversion
    const clone = targetNode.cloneNode(true) as HTMLElement;

    // Remove editor UI controls like floating toolbars or handle dots from clone
    const removeSelectors = ['.resize-handle-touch', '[data-drag-handle]', '.table-floating-toolbar'];
    removeSelectors.forEach((sel) => {
      clone.querySelectorAll(sel).forEach((el) => el.remove());
    });

    // Match live DOM images with clone images to convert to Base64 Data URLs
    const liveImages = Array.from(targetNode.querySelectorAll('img'));
    const cloneImages = Array.from(clone.querySelectorAll('img'));

    await Promise.all(
      cloneImages.map(async (cloneImg, index) => {
        const liveImg = liveImages[index] || null;
        const base64Data = await getImageBase64DataUrl(liveImg, cloneImg.src);
        if (base64Data) {
          cloneImg.src = base64Data;
        }
        cloneImg.removeAttribute('loading');
      })
    );

    // Inject strict print CSS into clone to prevent code blocks, tables, and images from splitting across pages
    const printStyles = document.createElement('style');
    printStyles.innerHTML = `
      pre, code, figure, table, tr, blockquote, h1, h2, h3, h4, h5, h6, [data-type="custom-image"] {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      pre {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 8px !important;
        padding: 14px !important;
        background-color: #0f172a !important;
        color: #f8fafc !important;
        font-family: Consolas, Monaco, monospace !important;
        white-space: pre-wrap !important;
        word-break: break-word !important;
        margin-top: 12px !important;
        margin-bottom: 12px !important;
      }
      img {
        max-width: 100% !important;
        height: auto !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
    `;
    clone.prepend(printStyles);

    // Create a temporary hidden container in body for html2pdf to measure and render
    const wrapper = document.createElement('div');
    wrapper.style.position = 'absolute';
    wrapper.style.left = '-9999px';
    wrapper.style.top = '-9999px';
    wrapper.style.width = '800px';
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    const opt = {
      margin: [10, 10, 10, 10] as [number, number, number, number],
      filename: filename.endsWith('.pdf') ? filename : `${filename}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        windowWidth: 800,
      },
      jsPDF: {
        unit: 'mm' as const,
        format: 'a4' as const,
        orientation: 'portrait' as const,
      },
      pagebreak: {
        mode: ['css', 'legacy'],
        before: '.page-break-divider',
        avoid: ['pre', 'code', 'figure', 'table', 'tr', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', '[data-type="custom-image"]'],
      },
    };

    await html2pdf().set(opt).from(clone).save();
    document.body.removeChild(wrapper);

    console.log(`[PDF Export] Successfully exported ${filename}`);
    return true;
  } catch (error) {
    console.warn('[PDF Export] html2pdf failed, falling back to browser print:', error);
    window.print();
    return false;
  }
}
