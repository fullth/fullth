import { setTimeout as sleep } from 'node:timers/promises';

const delays = [1000, 2000, 4000];
const transientCodes = new Set([
  'EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET',
]);

export async function fetchRss(url, request = fetch, wait = sleep) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await request(url, {
        headers: { Accept: 'application/rss+xml, application/xml, text/xml; q=0.1' },
        signal: AbortSignal.timeout(60_000),
      });
      if (response.ok) return await response.text();

      await response.body?.cancel();
      const error = new Error(`RSS HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    } catch (error) {
      const retryable = error.name === 'TimeoutError'
        || transientCodes.has(error.cause?.code ?? error.code)
        || [408, 429, 500, 502, 503, 504].includes(error.status);
      if (!retryable || attempt >= delays.length) throw error;

      const delay = delays[attempt];
      console.warn(`RSS 조회 실패 (${error.message}), ${delay / 1000}초 후 재시도 (${attempt + 1}/${delays.length})`);
      await wait(delay);
    }
  }
}
