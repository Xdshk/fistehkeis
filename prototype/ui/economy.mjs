export function calculate(x) {
  const {visits, leads, buyers, orders, price, cost, ads, fixed, repeats, regime, business, manual} = x;
  const revenue = orders * price;
  const annual = revenue * 12;
  const expenses = orders * cost + ads + fixed;
  const margin = (price - cost) * repeats;
  const cac = buyers ? ads / buyers : null;
  let tax = 0, insurance = 0, warning = "";
  if (regime === "npd") {
    if (annual > 2400000) warning = "При таком темпе годовая выручка выше лимита НПД в 2,4 млн ₽. Выберите другой режим.";
    tax = revenue * (0.04 + 0.02 * business / 100);
  } else if (regime === "ip") {
    if (annual > 20000000) warning = "При такой выручке нужен отдельный расчёт НДС. Введите полную сумму налогов вручную.";
    insurance = (57390 + Math.min(321818, Math.max(0, annual - 300000) * 0.01)) / 12;
    tax = Math.max(0, revenue * 0.06 - insurance);
  } else tax = manual;
  return {revenue, expenses, margin, cac, tax, insurance, warning,
    conversion: visits ? buyers / visits : null,
    leadRate: visits ? leads / visits : null,
    paidRate: leads ? buyers / leads : null,
    profit: warning ? null : revenue - expenses - tax - insurance};
}
