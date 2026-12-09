// 청약홈(한국부동산원) APT 분양정보 공개 목록을 빌드 때 읽는다. 인증키가 필요 없는 공개 화면이다.
// 실패하거나 형식이 바뀌면 빈 배열을 돌려주고, 화면은 이 구역을 그리지 않는다. 숫자를 만들어 넣지 않는다.
export const APPLYHOME_URL = 'https://www.applyhome.co.kr/ai/aia/selectAPTLttotPblancListView.do';

export interface SubRow { id: string; region: string; kind: string; supply: string; name: string; notice: string; start: string; end: string; winner: string }
export interface SubSchedule { rows: SubRow[]; fetchedAt: string; today: string }

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const clean = (t: string) => t.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export function parseList(html: string): SubRow[] {
  const out: SubRow[] = [];
  for (const m of html.matchAll(/<tr data-pbno="(\d+)"[^>]*>([\s\S]*?)<\/tr>/g)) {
    const tds = [...m[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => clean(x[1]));
    if (tds.length < 9) continue;
    const [region, kind, supply, name, , , notice, period, winner] = tds;
    const pm = period.match(/^(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})$/);
    if (!pm || !DATE.test(notice) || !DATE.test(winner) || !name || name.length > 80) continue;
    out.push({ id: m[1], region, kind, supply, name, notice, start: pm[1], end: pm[2], winner });
  }
  return out;
}

const kstDate = (d: Date) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);

let cached: Promise<SubSchedule | null> | null = null;

export function getSchedule(): Promise<SubSchedule | null> {
  if (!cached) cached = load().catch(() => null);
  return cached;
}

async function load(): Promise<SubSchedule | null> {
  if (process.env.SKIP_APPLYHOME === '1') return null;
  const now = new Date();
  const today = kstDate(now);
  const seen = new Map<string, SubRow>();
  for (const page of [1, 2, 3]) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 12_000);
    try {
      const res = await fetch(`${APPLYHOME_URL}?pageIndex=${page}`, { signal: ac.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; korearealestatenews-build)' } });
      if (!res.ok) break;
      const rows = parseList(await res.text());
      if (!rows.length) break;
      for (const r of rows) if (!seen.has(r.id)) seen.set(r.id, r);
      if (rows.every((r) => r.end < today)) break;
    } catch {
      break;
    } finally {
      clearTimeout(t);
    }
  }
  const rows = [...seen.values()].filter((r) => r.end >= today).sort((a, b) => (a.start === b.start ? a.name.localeCompare(b.name, 'ko') : a.start < b.start ? -1 : 1)).slice(0, 12);
  if (!rows.length) return null;
  return { rows, fetchedAt: new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' '), today };
}
