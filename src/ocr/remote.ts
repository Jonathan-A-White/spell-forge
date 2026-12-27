// src/ocr/remote.ts — Remote server fallback OCR provider

import type { OcrProvider, OcrResult } from '../contracts/types.ts';
import { cleanImportedList } from './import-clean.ts';
import { normalizeWhitespace } from './utils.ts';
import { correctOcrWords } from './spell-check.ts';

/** How long a request may take, over the answer AND its body: fetch has no limit of its own. */
const REQUEST_LIMIT_MS = 30_000;

export class RemoteOcrProvider implements OcrProvider {
  private endpoint: string | null;

  constructor(endpoint?: string) {
    this.endpoint = endpoint ?? null;
  }

  setEndpoint(url: string): void {
    this.endpoint = url;
  }

  getEndpoint(): string | null {
    return this.endpoint;
  }

  isAvailable(): boolean {
    return this.endpoint !== null && this.endpoint.length > 0;
  }

  async extractWords(image: Blob): Promise<OcrResult> {
    if (!this.endpoint) {
      throw new Error('Remote OCR endpoint is not configured');
    }

    const formData = new FormData();
    formData.append('image', image);

    const data = await this.send(this.endpoint, formData);
    const rawText = normalizeWhitespace(data.text);
    const cleaned = cleanImportedList(data.text, { ocr: true });
    const words = correctOcrWords(cleaned.words);

    return {
      rawText,
      words,
      ...(cleaned.name ? { name: cleaned.name } : {}),
      confidence: data.confidence,
      source: 'remote',
    };
  }

  /** Posts the picture and reads the reply; at REQUEST_LIMIT_MS the request is aborted and this rejects. */
  private async send(endpoint: string, body: FormData): Promise<{ text: string; confidence: number }> {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        // Rejected before the abort, so this error wins over the fetch's own AbortError.
        reject(new Error(`Remote OCR server did not answer in ${REQUEST_LIMIT_MS / 1000} s`));
        abort.abort();
      }, REQUEST_LIMIT_MS);
    });

    const reply = async () => {
      const response = await fetch(endpoint, { method: 'POST', body, signal: abort.signal });
      if (!response.ok) {
        throw new Error(`Remote OCR request failed: ${response.status} ${response.statusText}`);
      }
      return (await response.json()) as { text: string; confidence: number };
    };

    try {
      return await Promise.race([reply(), limit]);
    } finally {
      clearTimeout(timer);
    }
  }
}
