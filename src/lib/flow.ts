// "다음 계산" 흐름: 한 서식의 결과를 본 뒤 이어서 볼 서식과, 넘겨 줄 입력값.
// carry: { 다음 서식의 입력 이름: 이 서식의 입력 이름 | '=고정값' }
export interface NextStep { path: string; label: string; why: string; carry: Record<string, string> }

export const TOOL_TITLES: Record<string, string> = {
  acquisition_tax: '취득세',
  brokerage_fee: '중개보수',
  jeonse_conversion: '전월세 전환',
  loan_limit: '대출 한도',
  mortgage_repayment: '상환액',
  property_tax: '재산세',
  quick_acquisition_tax: '빠른 취득세',
};

export const NEXT: Record<string, NextStep[]> = {
  acquisition_tax: [
    { path: '/calc/brokerage-fee/', label: '같은 집값으로 중개보수 상한 보기', why: '잔금 때 취득세와 함께 나가는 돈', carry: { price: 'price', deal: '=sale' } },
    { path: '/calc/loan-limit/', label: '이 집값으로 대출 한도(DSR·LTV) 보기', why: '얼마를 빌릴 수 있는지', carry: { value: 'price' } },
  ],
  brokerage_fee: [
    { path: '/calc/loan-limit/', label: '대출 한도(DSR·LTV) 계산하기', why: '매매라면 다음은 자금 계획', carry: { value: 'price' } },
    { path: '/calc/jeonse-conversion/', label: '전세↔월세 전환 상한 계산하기', why: '임대차라면 월세 상한 확인', carry: { oldDeposit: 'price' } },
  ],
  jeonse_conversion: [
    { path: '/calc/brokerage-fee/', label: '바뀐 조건으로 중개보수 보기', why: '월세 계약 복비 상한', carry: { deal: '=monthly', price: 'newDeposit', monthly: 'proposedMonthly' } },
    { path: '/calc/loan-limit/', label: '차라리 사면? 대출 한도 보기', why: '매수와 비교할 때', carry: {} },
  ],
  loan_limit: [
    { path: '/calc/mortgage-repayment/', label: '이 대출의 월 상환액·총이자 보기', why: '한도 다음은 매달 낼 돈', carry: { principal: 'amount', ratePct: 'ratePct', years: 'years' } },
    { path: '/calc/acquisition-tax/', label: '이 집값의 취득세 보기', why: '대출 외에 현금으로 낼 세금', carry: { price: 'value' } },
  ],
  mortgage_repayment: [
    { path: '/calc/property-tax/', label: '산 뒤 매년 내는 재산세 보기', why: '보유 비용', carry: {} },
    { path: '/calc/loan-limit/', label: '이 대출이 한도 안인지 확인하기', why: 'DSR 40% 기준', carry: { amount: 'principal', ratePct: 'ratePct', years: 'years' } },
  ],
  property_tax: [
    { path: '/calc/acquisition-tax/', label: '살 때 한 번 내는 취득세 보기', why: '보유세와 취득세 함께 보기', carry: {} },
    { path: '/calc/mortgage-repayment/', label: '월 상환액과 합쳐 보기', why: '매달 나가는 돈 전체', carry: {} },
  ],
};
