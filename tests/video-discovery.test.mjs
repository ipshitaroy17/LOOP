import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    if (specifier.startsWith('./') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const { GET } = await import('../src/app/api/videos/search/route.ts');
const { parseCreatorChapters } = await import('../src/lib/youtube/discovery.ts');
const { buildEmbedUrl, buildWatchUrl } = await import('../src/lib/youtube/parseVideoId.ts');
const get = (query) => GET(new Request(`https://knots.test/api/videos/search?${query}`));

const savedKey = process.env.YOUTUBE_DATA_API_KEY;
test.after(() => {
  if (savedKey === undefined) delete process.env.YOUTUBE_DATA_API_KEY;
  else process.env.YOUTUBE_DATA_API_KEY = savedKey;
});

test('a missing key still allows lily browsing, and invalid inputs are rejected', async () => {
  delete process.env.YOUTUBE_DATA_API_KEY;
  const response = await get('q=%20LiLY%20');
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.reason, 'disabled');
  assert.equal(result.videos.length, 2);
  assert.equal(result.videos[0].chapters[0].seconds, 37);
  assert.equal((await get('q=lily&page=invalid%2F')).status, 400);
  assert.equal((await get('q=x')).status, 400);
});

test('live search requests embeddable videos, deduplicates, pages and caches', async (t) => {
  process.env.YOUTUBE_DATA_API_KEY = 'test-server-key';
  const fake = t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    assert.equal(url.host, 'www.googleapis.com');
    assert.equal(url.searchParams.get('q'), 'tulip crochet tutorial');
    assert.equal(url.searchParams.get('videoEmbeddable'), 'true');
    assert.equal(url.searchParams.get('videoSyndicated'), 'true');
    assert.equal(options.headers['x-goog-api-key'], 'test-server-key');
    assert.equal(url.searchParams.get('key'), null);
    const paged = url.searchParams.get('pageToken');
    assert.equal(paged, fake.mock.callCount() === 0 ? null : 'NEXT_1');
    const videoId = paged ? 'LLiAJg0CyJE' : 'h1iXqDpZNo4';
    const entry = { id: { videoId }, snippet: { title: 'Crochet &amp; Flowers', channelTitle: 'Creator', description: '0:00 Intro\n2:05 Petals' } };
    return Response.json({ items: [entry, entry, { id: { videoId: '<invalid>' } }], nextPageToken: paged ? undefined : 'NEXT_1' });
  });
  const page = await (await get('q=tulip')).json();
  assert.equal(page.source, 'youtube');
  assert.equal(page.videos.length, 1);
  assert.equal(page.videos[0].title, 'Crochet & Flowers');
  assert.deepEqual(page.videos[0].chapters, [{ label: 'Intro', seconds: 0 }, { label: 'Petals', seconds: 125 }]);
  assert.equal(page.nextPageToken, 'NEXT_1');
  const more = await (await get('q=tulip&page=NEXT_1')).json();
  assert.equal(more.videos[0].id, 'LLiAJg0CyJE');
  assert.equal(more.nextPageToken, null);
  assert.deepEqual(await (await get('q=TULIP')).json(), page);
  assert.equal(fake.mock.callCount(), 2);
});

test('provider errors fall back without exposing a key or error body', async (t) => {
  process.env.YOUTUBE_DATA_API_KEY = 'test-secret';
  t.mock.method(globalThis, 'fetch', async () => new Response('do not expose test-secret', { status: 403 }));
  const response = await get('q=lily');
  const body = await response.text();
  assert.equal(JSON.parse(body).reason, 'unavailable');
  assert.ok(!body.includes('test-secret'));
});

test('explicit chapter offsets build safe YouTube URLs without autoplay', () => {
  const id = 'h1iXqDpZNo4';
  const url = new URL(buildEmbedUrl(id, 'https://knots.test', 37));
  assert.equal(url.host, 'www.youtube-nocookie.com');
  assert.equal(url.searchParams.get('start'), '37');
  assert.equal(url.searchParams.get('autoplay'), '0');
  assert.equal(new URL(buildEmbedUrl(id, undefined, -1)).searchParams.get('start'), null);
  assert.equal(new URL(buildWatchUrl(id, 37)).searchParams.get('t'), '37');
  assert.deepEqual(parseCreatorChapters('intro only\n2:13 Single mention'), []);
});
