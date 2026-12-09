// 내 계산 기록·즐겨찾기: 이 브라우저(localStorage)에만 저장한다. 서버로 보내지 않는다.
import { parseWon } from './calc/util.ts';

const K_IN = 'jgs:in:';
const K_HIST = 'jgs:hist';
const K_FAV = 'jgs:fav';
const MAX_HIST = 20;
// 법정 기준값이 기본값인 칸은 저장하지 않는다(기준금리가 바뀌면 새 값이 보여야 하므로).
const NO_SAVE: Record<string, string[]> = { jeonse_conversion: ['ratePct'] };

export interface HistItem { tool: string; title: string; path: string; summary: string; q: string; at: number }

function get<T>(k: string, d: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
}
function set(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 불가(사생활 모드 등): 무시 */ }
}

export function serialize(form: HTMLFormElement, tool: string): Record<string, string> {
  const skip = NO_SAVE[tool] ?? [];
  const o: Record<string, string> = {};
  for (const el of Array.from(form.elements) as HTMLInputElement[]) {
    const n = el.name;
    if (!n || skip.includes(n)) continue;
    if (el.type === 'checkbox') o[n] = el.checked ? '1' : '0';
    else if (el.type === 'radio') { if (el.checked) o[n] = el.value; }
    else if (el.dataset?.money !== undefined) { const v = parseWon(el.value); o[n] = Number.isFinite(v) ? String(v) : el.value; }
    else if ('value' in el) o[n] = el.value;
  }
  return o;
}

export function apply(form: HTMLFormElement, vals: Record<string, string>) {
  for (const [n, v] of Object.entries(vals)) {
    const items = form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(`[name="${CSS.escape(n)}"]`);
    items.forEach((el) => {
      if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = v === '1' || v === 'true';
      else if (el instanceof HTMLInputElement && el.type === 'radio') el.checked = el.value === v;
      else if (el instanceof HTMLSelectElement) { if (Array.from(el.options).some((o) => o.value === v)) el.value = v; }
      else if (el instanceof HTMLInputElement) el.value = el.dataset.money !== undefined && /^\d+$/.test(v) ? Number(v).toLocaleString('ko-KR') : v;
    });
  }
}

export const saveInputs = (tool: string, form: HTMLFormElement) => set(K_IN + tool, serialize(form, tool));
export const loadInputs = (tool: string) => get<Record<string, string> | null>(K_IN + tool, null);
export const clearInputs = (tool: string) => { try { localStorage.removeItem(K_IN + tool); } catch { /* */ } };

export const readHistory = () => get<HistItem[]>(K_HIST, []);
export function addHistory(item: HistItem) {
  const list = readHistory().filter((h) => !(h.tool === item.tool && h.summary === item.summary));
  list.unshift(item);
  set(K_HIST, list.slice(0, MAX_HIST));
}
export const clearHistory = () => set(K_HIST, []);

export const readFavs = () => get<string[]>(K_FAV, []);
export function toggleFav(path: string): boolean {
  const f = readFavs();
  const on = !f.includes(path);
  set(K_FAV, on ? [path, ...f] : f.filter((p) => p !== path));
  return on;
}

/** 입력값을 다른 서식으로 넘길 때 쓰는 주소 꼬리(?a=1&b=2). 금액은 숫자만 남긴다. */
export function toQuery(vals: Record<string, string>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(vals)) if (v !== '') p.set(k, v.replace(/,/g, ''));
  const s = p.toString();
  return s ? `?${s}` : '';
}
