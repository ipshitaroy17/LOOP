import { normalizeVideoQuery } from '@/lib/youtube/discovery';
import { isVideoSearchPageToken, searchCrochetVideos } from '@/lib/youtube/search';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const raw = params.get('q') ?? '';
  const query = normalizeVideoQuery(raw);
  const page = params.get('page') ?? '';
  if (raw.length > 160 || query.length < 2 || !/[\p{L}\p{N}]/u.test(query) || (page && !isVideoSearchPageToken(page))) {
    return Response.json({ error: 'Enter a crochet topic with at least two characters.' }, { status: 400 });
  }
  return Response.json(await searchCrochetVideos(query, page), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
