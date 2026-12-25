export function calculate(x) {
  const {visits, leads, buyers, orders, price, cost, ads, fixed, repeats, interval, regime, business, manual} = x;
  const revenue = orders * price;
  const annual = revenue * 12;
  const expenses = orders * cost + ads + fixed;
  const margin = (price - cost) * repeats;
  const cac = buyers ? ads / buyers : null;
  const perOrder = price - cost;
  const gross = orders * perOrder;
  // Сколько покупок клиента возвращают расходы на его привлечение. При нулевой или отрицательной марже не вернут никогда.
  const paybackOrders = cac !== null && perOrder > 0 ? cac / perOrder : null;
  let tax = 0, insurance = 0, warning = "";
  if (regime === "npd") {
    if (annual > 2400000) warning = "При таком темпе годовая выручка выше лимита НПД в 2,4 млн ₽. Выберите другой режим.";
    tax = revenue * (0.04 + 0.02 * business / 100);
  } else if (regime === "ip") {
    if (annual > 20000000) warning = "При такой выручке нужен отдельный расчёт НДС. Введите полную сумму налогов вручную.";
    insurance = (57390 + Math.min(321818, Math.max(0, annual - 300000) * 0.01)) / 12;
    tax = Math.max(0, revenue * 0.06 - insurance);
  } else tax = manual;
  return {revenue, expenses, margin, cac, tax, insurance, warning, gross,
    grossShare: revenue ? gross / revenue : null,
    ratio: cac > 0 ? margin / cac : null,
    breakEven: perOrder > 0 ? (fixed + ads) / perOrder : null,
    paybackOrders, paybackMonths: paybackOrders !== null && interval > 0 ? paybackOrders * interval : null,
    conversion: visits ? buyers / visits : null,
    leadRate: visits ? leads / visits : null,
    paidRate: leads ? buyers / leads : null,
    profit: warning ? null : revenue - expenses - tax - insurance};
}

export const scenarioTitles = { low: "Пессимистичный", base: "Базовый", high: "Оптимистичный" };

/** Тот же расчёт с изменениями в процентах, которые задал автор: { low: { orders, price, costs }, high: … }. Пустое изменение считается нулём. */
export function calculateScenarios(x, changes) {
  const grow = percent => 1 + (percent || 0) / 100;
  return Object.entries(scenarioTitles).map(([key, title]) => {
    const { orders, price, costs } = changes[key] ?? {};
    const { revenue, profit, warning } = calculate({ ...x, orders: x.orders * grow(orders), buyers: x.buyers * grow(orders), price: x.price * grow(price), cost: x.cost * grow(costs), fixed: x.fixed * grow(costs) });
    return { key, title, revenue, profit, warning };
  });
}
