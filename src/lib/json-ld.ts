/**
 * Güvenli JSON-LD Serileştirici (JSON-LD Script Injection / Stored XSS Koruması)
 * JSON.stringify tek başına '</script>' dizilerini kaçışlamaz.
 * Bu fonksiyon '<' ve '>' karakterlerini unicode escape (\u003c, \u003e) formatına dönüştürerek
 * JSON-LD script etiketlerinin erken kapatılmasını ve XSS enjeksiyonunu kesin olarak engeller.
 */
export function safeJsonLd(data: unknown): string {
  try {
    return JSON.stringify(data)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026');
  } catch (error) {
    console.error('[safeJsonLd Error]:', error);
    return '{}';
  }
}
