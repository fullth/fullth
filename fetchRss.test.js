import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchRss } from './fetchRss.js';

const url = 'https://example.org/rss';

test('시간 초과, 연결 끊김, 503 이후 새 요청으로 복구한다', async () => {
  const delays = [];
  const signals = new Set();
  let calls = 0;
  const xml = await fetchRss(url, async (_, { signal }) => {
    signals.add(signal);
    switch (++calls) {
      case 1: throw new DOMException('timeout', 'TimeoutError');
      case 2: throw new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } });
      case 3: return new Response(null, { status: 503 });
      default: return new Response('<rss/>');
    }
  }, ms => delays.push(ms));
  assert.equal(xml, '<rss/>');
  assert.equal(signals.size, 4);
  assert.deepEqual(delays, [1000, 2000, 4000]);
});

test('세 번 재시도한 뒤 마지막 오류를 전달한다', async () => {
  let calls = 0;
  await assert.rejects(fetchRss(url, async () => {
    calls++;
    return new Response(null, { status: 504 });
  }, () => {}), /HTTP 504/);
  assert.equal(calls, 4);
});

test('404는 재시도하지 않는다', async () => {
  await assert.rejects(fetchRss(url, async () =>
    new Response(null, { status: 404 }), assert.fail), /HTTP 404/);
});
