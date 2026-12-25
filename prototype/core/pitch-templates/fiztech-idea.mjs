// «Физтех.Идея 2026»: 13 слайдов, порядок, заголовки и места текста как в шаблоне акселератора.
const BLUE = "010F53";
const TITLE = { font: "Arial", color: BLUE, bold: true, size: 44 };
const BODY = { font: "Arial", color: BLUE };
const COVER = { font: "Times New Roman", color: "FFFFFF", bold: true };
const COVER_BODY = { font: "Arial", color: "FFFFFF" };

const inner = (key, heading, hint) => ({
  id: key,
  title: heading.charAt(0) + heading.slice(1).toLowerCase(),
  image: "slide",
  heading: { text: heading, box: [65.5, 76, 800, 56], style: TITLE, anchor: "b" },
  fields: [{ key, label: "Текст слайда", hint, box: [65.5, 138, 704, 304], style: BODY, sizes: [18, 16, 14, 12], gap: 0.55 }],
  chart: { box: [330, 134, 530, 308], wide: [65.5, 134, 790, 308], fields: { [key]: [65.5, 138, 256, 304] } }
});

export const fiztechIdea = {
  id: "fiztech-idea",
  title: "Физтех.Идея",
  about: "Шаблон акселератора Физтеха. Подробный рассказ о проекте по порядку.",
  fileName: "Физтех.Идея",
  images: { cover: "cover.jpg", slide: "slide.jpg" },
  chartStyle: { colors: ["0A4BD6", "2FA8F5", "6F7BA8"], ink: BLUE, grid: "D5DAE8", font: "Arial" },
  slides: [
    {
      id: "cover",
      title: "Титул",
      image: "cover",
      labels: [{ text: "ПРОЕКТ", box: [41, 318, 400, 40], style: { font: "Arial", color: "FFFFFF", size: 28 }, anchor: "b" }],
      fields: [
        { key: "name", label: "Название проекта", hint: "Как проект называется сейчас.", heading: true, box: [41, 350, 660, 88], style: COVER, sizes: [60, 54, 48, 40, 36, 32, 28, 24, 20], anchor: "ctr" },
        { key: "about", label: "Краткое описание", hint: "Понятное описание проекта в 1–2 строчки.", box: [41, 438, 620, 80], style: COVER_BODY, sizes: [18, 16, 14, 12] }
      ]
    },
    inner("problem", "ПРОБЛЕМА", "Конкретный пользователь, его боль и последствия: деньги, время, риски. Подтвердите статистикой или исследованием."),
    inner("solution", "РЕШЕНИЕ", "Что именно вы делаете, как это решает проблему и в чём выигрыш."),
    inner("product", "ОПИСАНИЕ ПРОДУКТА", "Что за продукт, технология или услуга. Фото, скриншоты и QR-коды добавьте в PowerPoint."),
    inner("technology", "Технология", "Как работает система, ключевые технологические элементы и что сложно повторить."),
    inner("market", "АНАЛИЗ РЫНКА", "На какой рынок ориентируетесь, его объём и темпы роста. Укажите источник цифр."),
    inner("business", "БИЗНЕС-МОДЕЛЬ", "Как планируете зарабатывать: кто платит, за что, через какие каналы."),
    inner("competitors", "АНАЛИЗ КОНКУРЕНТОВ", "Прямые и косвенные конкуренты, по каким показателям вы лучше."),
    inner("finance", "ФИНАНСОВЫЕ ПОКАЗАТЕЛИ", "Доходы и расходы, прибыль, точка безубыточности, юнит-экономика."),
    inner("roadmap", "Дорожная карта", "Цели, ближайшие шаги и контрольные точки, что уже достигнуто."),
    inner("team", "Команда проекта", "Кто сейчас в команде, роль и опыт каждого. Кого не хватает и как закроете потребность."),
    inner("progress", "Динамика за акселератор", "Результаты проверки гипотез, разработки и тестов: только то, что уже получено."),
    {
      id: "contacts",
      title: "Спасибо за внимание",
      image: "cover",
      heading: { text: "СПАСИБО ЗА\nВНИМАНИЕ", box: [41, 290, 640, 150], style: { ...COVER, size: 60 }, anchor: "ctr" },
      fields: [{ key: "contacts", private: true, label: "Контакты", hint: "Телеграм, почта или телефон. Попадут только в скачанный файл: в черновике браузера контакты не сохраняем.", box: [41, 438, 620, 80], style: COVER_BODY, sizes: [18, 16, 14, 12] }]
    }
  ]
};
