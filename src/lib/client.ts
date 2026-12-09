// Tiny DOM helpers shared by the calculator islands (vanilla TS, no framework).
import { fmtKorean, parseWon } from './calc/util.ts';
import { apply, loadInputs, saveInputs, addHistory, serialize, toQuery } from './memory.ts';

export function $(root: ParentNode, sel: string): HTMLElement | null {
  return root.querySelector(sel);
}

export function money(form: HTMLFormElement, name: string): number {
  const el = form.elements.namedItem(name) as HTMLInputElement | null;
  return el ? parseWon(el.value) : NaN;
}

export function num(form: HTMLFormElement, name: string): number {
  const el = form.elements.namedItem(name) as HTMLInputElement | null;
  if (!el || el.value.trim() === '') return NaN;
  return Number(el.value.replace(/,/g, ''));
}

export function checked(form: HTMLFormElement, name: string): boolean {
  const el = form.elements.namedItem(name) as HTMLInputElement | null;
  return !!el?.checked;
}

export function radio(form: HTMLFormElement, name: string): string {
  const el = form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);
  return el?.value ?? '';
}

export function out(root: ParentNode, key: string, text: string) {
  root.querySelectorAll<HTMLElement>(`[data-out="${key}"]`).forEach((n) => (n.textContent = text));
}

export function show(root: ParentNode, key: string, visible: boolean) {
  root.querySelectorAll<HTMLElement>(`[data-show="${key}"]`).forEach((n) => (n.hidden = !visible));
}

export function clearErrors(form: HTMLFormElement) {
  form.querySelectorAll('[aria-invalid="true"]').forEach((n) => n.removeAttribute('aria-invalid'));
  form.querySelectorAll<HTMLElement>('.err').forEach((n) => (n.textContent = ''));
}

export function fieldError(form: HTMLFormElement, field: string, message: string) {
  const el = form.elements.namedItem(field) as HTMLInputElement | null;
  if (el) {
    el.setAttribute('aria-invalid', 'true');
    const e = document.getElementById(`${el.id}-err`);
    if (e) e.textContent = message;
  }
}

/** Live "= 5억원" reading under each money input. */
export function moneyEcho(form: HTMLFormElement) {
  form.querySelectorAll<HTMLInputElement>('input[data-money]').forEach((el) => {
    const echo = document.getElementById(`${el.id}-echo`);
    const upd = () => {
      if (!echo) return;
      const v = parseWon(el.value);
      echo.textContent = Number.isFinite(v) && v > 0 ? `= ${fmtKorean(v)}` : '예: 5억, 3억 2천만, 450000000';
    };
    el.addEventListener('input', upd);
    upd();
  });
}

/** 결과 한 줄 요약(내 계산 기록용): 첫 금액 입력 + 합계 줄. */
function summarize(form: HTMLFormElement, desk: HTMLElement): string {
  const custom = desk.querySelector<HTMLElement>('[data-summary]');
  if (custom?.textContent?.trim()) return custom.textContent.trim();
  const inp = form.querySelector<HTMLInputElement>('input[data-money]');
  const lab = inp ? form.querySelector<HTMLLabelElement>(`label[for="${inp.id}"]`)?.childNodes[0]?.textContent?.trim() : '';
  const left = inp && lab ? `${lab} ${fmtKorean(parseWon(inp.value))}` : '';
  const th = desk.querySelector('tfoot th')?.childNodes[0]?.textContent?.trim() ?? '';
  const td = desk.querySelector('tfoot td [data-out], tfoot td[data-out]')?.textContent?.trim() ?? '';
  return [left, th && td ? `${th} ${td}` : ''].filter(Boolean).join(' → ');
}

/** 주소 꼬리(?price=…)로 넘어온 값을 입력란에 넣는다. 없으면 이 브라우저에 저장된 마지막 입력값을 넣는다. */
function restore(form: HTMLFormElement, tool: string): void {
  const saved = loadInputs(tool);
  if (saved) apply(form, saved);
  const params = new URLSearchParams(location.search);
  const fromUrl: Record<string, string> = {};
  params.forEach((v, k) => { if (form.elements.namedItem(k)) fromUrl[k] = v.slice(0, 40); });
  if (Object.keys(fromUrl).length) apply(form, fromUrl);
}

/** Wire a form: recompute on every input; mark state for styling; report tool use once;
 *  remember the last inputs and add a line to 내 계산 기록 (localStorage only). */
export function wire(form: HTMLFormElement, tool: string, compute: () => void) {
  try { restore(form, tool); } catch { /* 복원 실패 시 기본값으로 계산 */ }
  moneyEcho(form);
  const desk = (form.closest('[data-calc]') as HTMLElement) ?? form;
  let touched = false;
  let timer = 0;
  const remember = () => {
    if (desk.dataset.state !== 'ok') return;
    saveInputs(tool, form);
    if (tool.startsWith('quick_')) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const summary = summarize(form, desk);
      if (!summary) return;
      const title = document.querySelector('.form-no')?.textContent?.replace(/^\[[^\]]*\]\s*/, '').trim() || document.title;
      addHistory({ tool, title, path: location.pathname, summary, q: toQuery(serialize(form, tool)), at: Date.now() });
    }, 1500);
  };
  const run = () => {
    compute();
    if (touched) {
      (window as any).trackTool?.(tool);
      try { remember(); } catch { /* 저장 불가 */ }
    }
  };
  form.addEventListener('input', () => {
    touched = true;
    run();
  });
  form.addEventListener('change', () => {
    touched = true;
    run();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    touched = true;
    run();
  });
  run();
}
