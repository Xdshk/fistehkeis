// Демобаза кабинета МФТИ. Все команды, люди, компании и цифры вымышлены и не описывают настоящие результаты МФТИ.
// Ничего случайного: строки ниже разворачиваются в ленты обновлений одинаково при каждом открытии.
import { metrics, needLabels, noConsent, shareGroups } from "./profile.mjs?v=20261226a";
import { domainLabels } from "./opportunities.mjs?v=20261226a";
import { demoProfile, demoDocuments } from "./forms.mjs?v=20261226a";
import { DEMO_DAY } from "./dates.mjs?v=20261226a";
import { addDays } from "./office-model.mjs?v=20261226a";

export const cohorts = [
  { id: "demo-autumn-26", program: "Физтех.Идея+", title: "Физтех.Идея+, осень 2026 (демо)", year: 2026, applied: 412, applyFrom: "2026-08-20", selectedAt: "2026-09-16", startedAt: "2026-09-21", demoDayAt: "2026-12-12", finishedAt: "2026-12-14", months: ["2026-09", "2026-10", "2026-11", "2026-12"] },
  { id: "demo-spring-26", program: "Физтех.Идея", title: "Физтех.Идея, весна 2026 (демо)", year: 2026, applied: 238, applyFrom: "2026-01-15", selectedAt: "2026-02-12", startedAt: "2026-02-16", demoDayAt: "2026-05-23", finishedAt: "2026-05-25", months: ["2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"] },
  { id: "demo-autumn-25", program: "Физтех.Идея", title: "Физтех.Идея, осень 2025 (демо)", year: 2025, applied: 195, applyFrom: "2025-08-25", selectedAt: "2025-09-15", startedAt: "2025-09-22", demoDayAt: "2025-12-06", finishedAt: "2025-12-08", months: ["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"] }
];

// Название | отрасли | что делает | потребность | путь по месяцам | цена в месяц, тыс. ₽ | метки
// Путь: i идея, r прототип, m MVP, p пилот, s продажи, g рост, z пауза, x закрыт, - нет обновления.
// Метки: G грант, V инвестиции, D демо-день, N не завершил программу, P согласие на показ партнёрам, M ещё и выручку.
const autumn26 = `Контур|hardware,b2b|Датчик вибрации, который предупреждает о поломке насоса до остановки цеха|clients|rmps|25|DPMG
Лексема|ai,edtech|Проверяет рукописные решения по математике и показывает преподавателю типичные ошибки|tests|imm-|3|P
Полка|ecom,ai|Прогноз остатков для небольших продавцов на маркетплейсах|clients|mpss|6|DPM
Криостат|hardware|Компактный криостат для университетских лабораторий|money|iirr|180|G
Диалект|ai,b2b|Расшифровка совещаний с техническими терминами и список решений|contacts|mmps|12|DP
Сота|hardware,b2b|Лёгкие сотовые панели для корпусов дронов|clients|rrmp|90|DPG
Маршрутка|b2b,ai|Планирует маршруты доставки для пекарен и кофеен|clients|mppp|9|P
Пульс-3|medtech,hardware|Нагрудный датчик ритма для наблюдения дома|contacts|irrr|7|
Глоссарий|edtech,ai|Учебные карточки из лекций по конспекту студента|team|imm-|1|
Верстак|hardware,b2b|Учёт инструмента в цехе по меткам|clients|rmpp|15|P
Эхолокатор|hardware,ai|Акустический поиск утечек сжатого воздуха на производстве|clients|rmps|35|DPG
Сценарий|games,ai|Инструмент для диалогов персонажей в играх|team|immm|4|P
Рельеф|ai,hardware|Карта высот поля по снимкам с дрона|money|irm-|20|
Смена|b2b|Расписание смен для лабораторий с общим оборудованием|clients|mmpp|5|P
Реагент|b2b,student|Учёт реактивов и сроков годности для учебных лабораторий|tests|irmm|4|P
Арена 64|games|Шахматные задачи с разбором типичных ошибок игрока|clients|mmss|1|DPM
Оптика-М|hardware,ai|Проверяет сварной шов по фото с обычной камеры|clients|rmpp|45|DPG
Кампус-карта|student|Навигация по корпусам и свободные аудитории|team|iimz|1|
Фаза|hardware|Контроллер солнечных панелей для метеостанций|money|iirr|30|
Черновик|edtech,student|Готовит студента к защите курсовой вопросами по его тексту|tests|imm-|2|
Склад 24|ecom,b2b|Проверяет упаковку заказа по фотографии|clients|mpps|11|DPM
Биомаркер|medtech,ai|Ищет ошибки в таблицах лабораторных анализов|contacts|iirm|25|G
Тембр|ai,games|Озвучка персонажей с управлением эмоцией|clients|mmmp|8|P
Гермес|b2b,ecom|Сверяет накладные поставщика с заказом|clients|mpss|14|DPM
Кубит-класс|edtech|Лабораторные работы по квантовым вычислениям для вузов|clients|rmmp|40|P
Термокарта|hardware,b2b|Показывает потери тепла в здании по серии снимков|contacts|irmm|22|
Репетитор Ноль|edtech,ai|Объясняет тему через ошибки в прошлых контрольных|money|iixx|1|N
Вектор-груз|hardware,ai|Подсказывает крановщику безопасную траекторию|contacts|irrr|120|
Лига дворов|games,student|Организация турниров по дворовому футболу|team|iiz-|1|N
Акцепт|b2b,ai|Находит рискованные условия в договорах поставки|contacts|mmpp|18|DP
Стебель|hardware,ai|Следит за рассадой в теплице и предупреждает о болезнях|clients|rmmp|28|PG
Субтитры+|ai,edtech|Субтитры с формулами для научных лекций|clients|mmms|5|P
Нейрошов|medtech,hardware|Тренажёр для отработки хирургического шва|money|iirr|60|G
Квота|b2b|Распределяет машинное время между научными группами|clients|immp|16|P
Плагин-физика|games|Разрушаемые объекты для инди-игр|clients|mmss|2|P
Точка сбора|student,ecom|Совместные заказы для общежитий|team|iixx|1|N
Матрица цен|ecom,ai|Предупреждает продавца, когда цена уходит в минус|clients|mpss|5|DPM
Аэростенд|hardware,edtech|Настольная аэродинамическая труба для кружков|clients|rrmp|70|P
Второй пилот|b2b,ai|Помощник диспетчера сервисной службы|contacts|imm-|21|
Скрининг Рост|medtech|Опросник осанки для школьных врачей|tests|iii-|3|
Мастер поля|games,edtech|Настольная игра о научных открытиях|clients|rmms|1|P
Кристалл-лог|hardware,b2b|Журнал выращивания кристаллов с датчиками|tests|rrmm|33|
Рубрика|ai,ecom|Описания товаров по техническим характеристикам|clients|mmm-|4|P
Соседний цех|b2b|Обмен свободными мощностями между малыми производствами|contacts|iiii|10|`;
const spring26 = `Нониус|hardware,b2b|Калибровка измерительного инструмента по видео|clients|rmmpppsssgg|30|DPMG
Партитура|ai,edtech|Разбирает нотный текст и подсказывает аппликатуру|clients|imm-m--z---|2|
Дозатор|medtech,hardware|Точный дозатор для ветеринарных клиник|contacts|irrmmpp-pps|24|DPG
Форпост|b2b,ai|Следит за сроками поверки оборудования|clients|mmppsssssss|13|DPM
Ладья|games|Командные шахматы для корпоративных турниров|clients|mmmss-ss--s|3|DP
Листопад|ecom|Подбор упаковки под габариты товара|money|immx|2|N
Ион|hardware|Стенд для проверки аккумуляторов электросамокатов|clients|rrmpppp-psp|38|DPG
Анамнез-лайт|medtech,ai|Готовит историю жалоб перед приёмом врача|contacts|imm-m-m---m|9|
Базис|edtech|Входное тестирование по физике для первых курсов|clients|mmpps-ssss-|11|DPM
Курьерский круг|b2b|Обмен заказами между местными курьерами|team|iizz--z----|3|N
Лаб-тандем|student,b2b|Находит соавтора и оборудование внутри вуза|team|imm--------|2|
Градиент|ai,b2b|Прогноз брака на линии литья пластика|clients|rmmpppssssg|55|DPMV
Акварель кода|edtech,games|Учит программировать через рисунок|clients|mmmsss--sss|2|DP
Сейсмо-мини|hardware|Датчик колебаний для строительных площадок|contacts|irrrm-m-mpp|42|G
Тариф|ecom,ai|Сравнивает условия складов для продавца|clients|mmpx|4|
Хронос|b2b|Учёт времени на приборах общего пользования|clients|mmpppps-sss|8|DPM
Вивариум|medtech,b2b|Журнал содержания лабораторных животных|clients|immm-pp-p-p|17|P
Слог|ai|Упрощает сложные инструкции до понятного текста|money|imm-------x|3|
Полигон-света|hardware|Настройка света для теплиц и выставок|clients|rrmmpp-ss-s|26|DP
Мост|student|Наставничество старших курсов для младших|team|iimm-------|1|`;
const autumn25 = `Штрих|ai,b2b|Читает чертежи и собирает ведомость деталей|contacts|mmmppsssssgggggg|45|DPMV
Осмос|hardware|Датчик качества воды для малых ферм|clients|irrmmm-pp-ppsss-|19|DPG
Реплика|ai,edtech|Разговорная практика технического английского|clients|mmmss-sss--ss-s-|3|DP
Амперика|hardware,b2b|Мониторинг заряда складской техники|clients|rmmppp-sssssssgg|31|DPMV
Тихий зал|student|Бронирование мест в читальных залах|team|iimmm-----------|1|
Клевер|ecom|Возвраты без переписки с продавцом|clients|mmmppx|5|
Вокселайн|games|Генератор уровней для мобильных игр|clients|mmms-ss-zz------|4|DP
Кардио-лист|medtech|Дневник давления для кабинета врача|contacts|imm-mm-pp--p--p-|6|G
Ферма узлов|b2b|Конструктор тестовых стендов для электроники|clients|rrmmppp-ssss-sss|52|DPM
Точка росы|hardware,ai|Предсказывает конденсат в архивах и музеях|contacts|irrmm-pp-pp--p--|21|DP
Литера|edtech|Диктанты с разбором правил для взрослых|money|immx|1|N
Обходчик|ai,hardware|Распознаёт показания стрелочных приборов|clients|mmppp-ssssssss-g|27|DPMG
Пантограф|hardware|Навесной манипулятор для настольных станков|money|irrr--m---------|65|
Кворум|student,b2b|Голосования для студенческих советов|clients|mmm-m-m-m---m---|1|
Спрос-радар|ecom,ai|Показывает падение спроса на категории товаров|clients|mmpps-sss-sszz--|7|DPM
Полиглот-лаб|ai,b2b|Переводит инструкции к лабораторным приборам|clients|mmmpp-ssss-ssss-|10|DP
Опора|medtech|Подбор упражнений после травмы колена|contacts|iimm-m---x|8|
Гид-реактор|edtech|Виртуальная экскурсия по лабораториям|clients|immmpp--p-ss--s-|14|DP
Ритм города|student,games|Городские квесты о науке|team|iimm-zz---------|1|
Эталон-софт|b2b|Электронный паспорт прибора|clients|mmppsss-sssssgg-|23|DPMG`;

// Внешние проекты: пришли сами, в программах МФТИ пока не участвовали.
const outside = { id: "demo-external", program: "", startedAt: "2026-09-01", applyFrom: "2026-10-01", months: ["2026-10", "2026-11", "2026-12"] };
const external = `Агроскоп|hardware,ai|Определяет влажность зерна в хранилище без вскрытия мешков|contacts|mpp|40|PG
Речевик|medtech,ai|Домашние занятия для восстановления речи после инсульта|contacts|rmm|6|
Ткань-тест|hardware,b2b|Быстрая проверка состава ткани на складе|clients|-mp|22|P
Сводка смены|b2b|Собирает записи мастеров участка в один журнал|clients|-ms|9|PM
Лот-поиск|ecom,b2b|Находит закупки по описанию товара поставщика|money|--m|7|
Гербарий|edtech|Определитель растений для школьных экспедиций|team|--i|1|`;
const vuzy = ["Северный университет (вымышлен)", "Приборостроительный институт (вымышлен)", "Южный университет (вымышлен)"];
const ways = ["friends", "channel", "event", "", "university"];

const stageOf = { i: "idea", r: "prototype", m: "mvp", p: "pilot", s: "sales", g: "growth" };
const people = ["Алина К.", "Тимур С.", "Вера Л.", "Глеб Н.", "Дарья М.", "Илья Ф.", "Ксения Р.", "Марк Т.", "Нина Б.", "Павел Г.", "Роман Ж.", "София Е.", "Фёдор А.", "Юлия В.", "Ян П."];
const trackers = ["demo-tr-1", "demo-tr-2", "demo-tr-3", "demo-tr-4"];
export const experts = [
  { id: "demo-tr-1", name: "Ирина Лаврова", role: "tracker", about: "Трекер, помогает с первыми продажами", skills: ["Продажи", "Маркетинг"], industries: ["B2B и автоматизация", "E-commerce и маркетплейсы"], experience: "Вела 14 команд в двух демо-потоках", isAvailable: true },
  { id: "demo-tr-2", name: "Степан Орлов", role: "tracker", about: "Трекер инженерных проектов", skills: ["Производство", "Продажи"], industries: ["Инженерия и приборы"], experience: "Запускал мелкую серию датчиков", isAvailable: true },
  { id: "demo-tr-3", name: "Мария Вельт", role: "tracker", about: "Трекер проектов с ИИ", skills: ["Искусственный интеллект", "Разработка"], industries: ["ИИ и аналитика данных", "Образование"], experience: "Руководила командой разработки", isAvailable: true },
  { id: "demo-tr-4", name: "Кирилл Ясный", role: "tracker", about: "Трекер на первых интервью и проверке спроса", skills: ["Маркетинг"], industries: ["Игры и интерактив", "Студенческий проект"], experience: "Провёл более 200 интервью", isAvailable: false },
  { id: "demo-ex-1", name: "Олег Тарский", role: "expert", about: "Финансовая модель и переговоры с инвестором", skills: ["Финансовое моделирование", "Инвестиции"], industries: ["B2B и автоматизация"], experience: "Готовил компании к первому раунду", isAvailable: true },
  { id: "demo-ex-2", name: "Анна Зимина", role: "expert", about: "Патенты и права на код", skills: ["Интеллектуальная собственность"], industries: ["Инженерия и приборы", "Медицина и биотех"], experience: "Помогала вузовским командам с патентами", isAvailable: true },
  { id: "demo-ex-3", name: "Денис Ковальский", role: "expert", about: "Пилоты на заводах", skills: ["Производство", "Продажи"], industries: ["Инженерия и приборы", "B2B и автоматизация"], experience: "Принимал пилоты со стороны завода", isAvailable: true },
  { id: "demo-ex-4", name: "Лидия Соболь", role: "expert", about: "Медицинские изделия: испытания и документы", skills: ["Интеллектуальная собственность", "Производство"], industries: ["Медицина и биотех"], experience: "Вывела на рынок два прибора", isAvailable: false },
  { id: "demo-ex-5", name: "Артём Гай", role: "expert", about: "Питч и упаковка", skills: ["Маркетинг", "Инвестиции"], industries: ["Игры и интерактив", "E-commerce и маркетплейсы"], experience: "Готовит команды к демо-дням", isAvailable: true },
  { id: "demo-ex-6", name: "Вадим Рощин", role: "expert", about: "Архитектура сервисов", skills: ["Разработка", "Искусственный интеллект"], industries: ["ИИ и аналитика данных"], experience: "Проектирует нагруженные системы", isAvailable: true }
].map(expert => ({ ...expert, consultations: [] }));

function unfold(cohort, text, offset) {
  return text.split("\n").map((line, index) => {
    const [name, industries, description, need, path, price, marks] = line.split("|");
    const n = index + offset;
    const id = "demo-" + cohort.id.slice(5) + "-" + String(index + 1).padStart(2, "0");
    const hidesMoney = n % 9 === 4;
    const sections = Object.keys(shareGroups).filter(key => !(key === "money" && hidesMoney) && !(key === "contacts" && n % 3) && !["details", "documents"].includes(key));
    const consent = { office: true, experts: n % 2 === 0, partners: marks.includes("P"), partnerMoney: marks.includes("M") };
    let stage = null, sold = 0, users = n % 4 === 0 ? null : 8 + (n * 7) % 30, hadPilot = false;
    const updates = [...path].flatMap((mark, step) => {
      if (mark === "-") return [];
      stage = stageOf[mark] ?? stage;
      const isStopped = mark === "x" || mark === "z";
      if (mark === "s" || mark === "g") sold += 1;
      const customers = isStopped ? 0 : sold ? Math.round((1 + (sold - 1) * (1 + n % 2) * .8) * (mark === "g" ? 1.5 : 1)) : 0;
      const pilots = isStopped ? 0 : mark === "p" ? 1 + n % 2 : mark === "s" ? (hadPilot ? n % 2 : 0) : mark === "g" ? 1 + n % 3 : 0;
      if (mark === "p") hadPilot = true;
      const isBuilt = ["mvp", "pilot", "sales", "growth"].includes(stage);
      const day = cohort.months[step] === "2026-12" ? 3 + (n * 5) % 19 : cohort.months[step] === cohort.startedAt.slice(0, 7) ? 24 + n % 5 : 4 + (n * 7) % 22;
      const update = {
        schemaVersion: 1, projectId: id, name, description, industry: industries.split(",").map(key => domainLabels[key]), stage, status: mark === "x" ? "closed" : mark === "z" ? "paused" : "active",
        teamSize: 2 + n % 4, monthlyRevenue: customers * Number(price) * 1000, activeUsers: isBuilt && users !== null ? Math.round(users * 1.18 ** step) : null, payingCustomers: customers, pilots,
        investments: marks.includes("V") ? (step >= path.length * .6 ? 2500000 + (n % 3) * 750000 : 0) : n % 7 === 3 ? null : 0,
        grants: marks.includes("G") ? (step >= Math.min(path.length - 1, 2 + n % 3) ? (n % 2 ? 1000000 : 500000) : 0) : 0,
        needs: isStopped ? [] : [needLabels[need]], programs: cohort.program ? [cohort.program] : [], details: { problem: "", solution: "", audience: "", business: "", team: "" }, contacts: sections.includes("contacts") ? "demo" + (n + 1) + "@example.com" : "", sheet: "", applications: [],
        sections, updatedAt: cohort.months[step] + "-" + String(day).padStart(2, "0") + "T09:00:00.000Z", consent
      };
      if (hidesMoney) for (const key of shareGroups.money.keys) update[key] = null;
      return [update];
    });
    const isDropped = marks.includes("N");
    return { id, origin: "demo", name, founder: people[n % people.length], university: n % 6 === 5 ? vuzy[Math.floor(n / 6) % 3] : "МФТИ", source: n % 6 === 5 ? ways[Math.floor(n / 6) % 5] : "", cohortId: cohort.id, createdAt: cohort.applyFrom,
      part: { appliedAt: addDays(cohort.applyFrom, n % 18), started: true, finished: !isDropped, demoDay: marks.includes("D") && !isDropped }, updates };
  });
}

// «Сфера» та же, что в демопроекте основателя: после его обновления меняется эта карточка.
const sphereText = Object.fromEntries(demoDocuments[1].pages.flatMap(page => [...page.matchAll(/(Проблема|Решение|Целевая аудитория|Бизнес-модель|Команда|Краткое описание)\n([^]*?)(?=\n\n|$)/gu)]).map(([, title, text]) => [title, text]));
const sphere = {
  id: demoProfile.projectId, origin: "demo", name: "Сфера", founder: "Алексей В.", university: "МФТИ", cohortId: "demo-autumn-26", createdAt: "2026-08-20",
  part: { appliedAt: "2026-08-27", started: true, finished: true, demoDay: true },
  updates: demoProfile.history.slice(1, 3).map((record, index) => ({ details: { problem: sphereText["Проблема"], solution: sphereText["Решение"], audience: "", business: sphereText["Бизнес-модель"] ?? "", team: sphereText["Команда"] ?? "" }, contacts: "", sheet: "", applications: [], ...demoProfile.lastSent, sections: ["about", "growth", "details"], name: "Сфера", description: sphereText["Краткое описание"], stage: record.stage, ...Object.fromEntries(metrics.map(({ key }) => [key, shareGroups.growth.keys.includes(key) ? record[key] : null])), updatedAt: index ? demoProfile.lastSent.updatedAt : "2026-10-31T10:00:00.000Z" }))
};
export const projects = [sphere, ...unfold(cohorts[0], autumn26, 0), ...unfold(cohorts[1], spring26, 50), ...unfold(cohorts[2], autumn25, 80),
  ...unfold(outside, external, 100).map((project, index) => ({ ...project, cohortId: null, createdAt: project.updates[0].updatedAt.slice(0, 10), university: [vuzy[0], "", vuzy[1], vuzy[1], "", vuzy[2]][index], notStudent: [1, 4].includes(index), source: ways[index % 5],
    // Двое уже подали заявку, но поток ещё не собран.
    part: { 0: { appliedAt: "2026-12-21", started: false, finished: false, demoDay: false }, 3: { appliedAt: "2026-12-15", started: false, finished: false, demoDay: false } }[index] ?? null }))];
const idOf = name => projects.find(project => project.name === name).id;

export const care = projects.map((project, index) => ({ id: project.id, trackerId: project.name === "Сфера" || index % 11 === 6 ? null : trackers[index % 4], archived: false, nextContact: index % 8 === 2 && project.updates.at(-1).status !== "closed" ? "2026-12-" + (26 + index % 5) : null, stageMarks: [] }));
export const tasks = [
  { id: "demo-task-1", projectId: idOf("Диалект"), title: "Познакомить с заказчиком расшифровки", due: "2026-12-23", done: false },
  { id: "demo-task-2", projectId: idOf("Партитура"), title: "Узнать, почему команда на паузе", due: "2026-12-28", done: false },
  { id: "demo-task-3", projectId: idOf("Контур"), title: "Проверить условия пилота на втором заводе", due: "2026-12-30", done: false },
  { id: "demo-task-4", projectId: idOf("Градиент"), title: "Запросить отзыв завода после пилота", due: "2026-12-10", done: true }
];
export const notes = [
  { id: "demo-note-1", projectId: idOf("Диалект"), at: "2026-12-17", author: "Сотрудник ОСП", text: "Сильная команда, но нет человека на продажи. Обсудить с трекером." },
  { id: "demo-note-2", projectId: idOf("Контур"), at: "2026-12-15", author: "Сотрудник ОСП", text: "После демо-дня попросили помочь со вторым заводом." }
];
export const touches = [
  { id: "demo-touch-1", projectId: idOf("Партитура"), at: "2026-10-12", kind: "reminder", text: "Отправили напоминание обновить данные" },
  { id: "demo-touch-2", projectId: idOf("Анамнез-лайт"), at: "2026-12-02", kind: "answer", text: "Команда ответила: продолжают разработку, обновят данные до конца месяца" }
];
export const requests = [
  ["Диалект", "clients", "Нужны 2–3 компании, которые готовы дать записи совещаний для пилота", "2026-12-19"], ["Криостат", "grant", "Помогите выбрать грант на изготовление первого образца", "2026-12-21"],
  ["Биомаркер", "legal", "Кому принадлежат права на код, написанный в лаборатории?", "2026-12-16"], ["Оптика-М", "pilot", "Ищем завод, где есть камеры на посту сварки", "2026-12-22"],
  ["Речевик", "expert", "Нужен врач-реабилитолог: проверить набор упражнений", "2026-12-23"], ["Агроскоп", "pilot", "Ищем элеватор для зимнего испытания", "2026-11-19"], ["Глоссарий", "team", "Ищем разработчика мобильного приложения", "2026-12-08"], ["Штрих", "investments", "Готовим раунд, нужен взгляд на финансовую модель", "2026-12-11"], ["Гермес", "pitch", "Хотим отрепетировать питч для партнёра", "2026-12-04"]
].map(([name, category, text, day], index) => ({ id: "demo-req-" + (index + 1), projectId: idOf(name), projectName: name, category, text, createdAt: day + "T10:00:00.000Z" }));
export const answers = [
  { id: "demo-req-6", status: "solved", solvedAt: "2026-12-22", assigneeId: "demo-ex-3", reply: "Познакомили с элеватором, испытание в январе.", programId: "", expertId: "demo-ex-3" },
  { id: "demo-req-3", status: "work", assigneeId: "demo-ex-2", reply: "", programId: "", expertId: "demo-ex-2" },
  { id: "demo-req-7", status: "clarify", assigneeId: "demo-tr-3", reply: "Напишите, на чём сделан сервис сейчас и сколько часов в неделю нужно.", programId: "", expertId: "" },
  { id: "demo-req-8", status: "work", assigneeId: "demo-ex-1", reply: "", programId: "", expertId: "demo-ex-1" },
  { id: "demo-req-9", status: "solved", solvedAt: "2026-12-08", assigneeId: "demo-ex-5", reply: "Провели репетицию, запись отправили команде.", programId: "", expertId: "demo-ex-5" }
];
export const partners = [
  { id: "demo-co-1", company: "Завод «Вектор» (вымышлен)", industry: "hardware", task: "Находить проблемы на испытательных стендах и насосах до остановки", technology: "датчики, вибрация, проверка логов, предупреждение о сбоях", stages: ["pilot", "sales", "growth"], pilot: "Работа без выхода данных в интернет", budget: null, due: "2027-02-15", ownerId: "demo-tr-2", status: "select", picked: [], results: [], createdAt: "2026-12-18" },
  { id: "demo-co-2", company: "Сеть «Полка рядом» (вымышлена)", industry: "ecom", task: "Меньше ошибок в остатках и ценах у продавцов", technology: "прогноз остатков, контроль цены", stages: ["mvp", "pilot", "sales"], pilot: "", budget: 300000, due: "2027-01-31", ownerId: "demo-tr-1", status: "new", picked: [], results: [], createdAt: "2026-12-22" },
  { id: "demo-co-3", company: "Лабсервис (вымышлен)", industry: "b2b", task: "Учёт приборов и сроков поверки", technology: "учёт оборудования, паспорт прибора", stages: ["sales", "growth"], pilot: "Подключение за одну неделю", budget: 500000, due: "2026-12-20", ownerId: "demo-ex-3", status: "pilot", picked: [idOf("Форпост"), idOf("Эталон-софт")], results: [{ at: "2026-12-14", text: "Познакомили с «Форпостом», договорились о пилоте на 20 приборах" }], createdAt: "2026-11-10" }
];
export const polygon = [
  { id: "demo-pol-1", company: "Завод «Вектор» (вымышлен)", task: "Сократить простои насосной станции", representative: "Руководитель эксплуатации", team: "Контур", projectId: idOf("Контур"), trackerId: "demo-tr-2", criterion: "Предупреждение за сутки до трёх из четырёх остановок", decisionAt: "2026-12-29", hypothesis: "testing", results: "Две остановки из двух замечены заранее, наблюдаем дальше", decision: "wait", future: "" },
  { id: "demo-pol-2", company: "Лабсервис (вымышлен)", task: "Убрать бумажный журнал поверки", representative: "Начальник метрологической службы", team: "Форпост", projectId: idOf("Форпост"), trackerId: "demo-tr-1", criterion: "Все приборы одного отдела внесены за неделю", decisionAt: "2026-11-28", hypothesis: "confirmed", results: "20 приборов внесены за четыре дня", decision: "pilot", future: "Начался пилот на 20 приборах" }
];
for (const [expertId, name, at, text] of [["demo-ex-2", "Биомаркер", "2026-12-17", "Права на код: какие документы собрать"], ["demo-ex-1", "Штрих", "2026-12-14", "Разобрали допущения финансовой модели"], ["demo-ex-3", "Контур", "2026-12-09", "Условия пилота на заводе"], ["demo-ex-5", "Гермес", "2026-12-07", "Репетиция питча"]]) experts.find(({ id }) => id === expertId).consultations.push({ projectId: idOf(name), at, text });

export const demoSeed = { cohorts, projects, care, tasks, notes, touches, requests, answers, partners, polygon, experts, programs: [], collections: [], queue: [] };
export { noConsent, DEMO_DAY };
