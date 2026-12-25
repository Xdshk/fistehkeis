/* Шаблоны презентаций. Новый питч: один файл рядом и строка в этом списке, редактор и сборщик менять не нужно.

   Шаблон: { id, title, about, fileName, official: состав слайдов задал организатор, images: { ключ: файл из ui/pitch/ }, chartStyle, cards: цвета карточек и таблиц, slides,
             blank: слайд, который добавляет автор }.
   Размеры в пунктах, слайд 960×540. Место: [x, y, ширина, высота].
   Слайд: {
     id        общий для одинаковых по смыслу слайдов разных шаблонов: по нему переезжают карточки, таблица и график,
     title     имя в списке слайдов,
     image     фон-картинка или fill: цвет фона,
     decor     фигуры фона: { type: "rect" | "ellipse", box, fill?, line?, rotate? } или { text, box, style },
     heading   { text, box, style, anchor } — заголовок, автор может его переписать,
     labels    [{ text, box, style, anchor, before? }] — подписи; before: ключ поля, перед которым подпись стоит в файле,
     fields    [{ key, label, hint, box, style, sizes, role?, anchor?, gap?, heading?, private? }] — тексты автора,
               role: "lead" тезис под заголовком, "note" источник внизу; private: не сохранять в черновике браузера,
     area      место под текст, карточки, таблицу, график или картинку. Без area блоки на слайд не ставятся,
     side      ширина текста рядом с графиком, lift и drop: сколько места освобождают пустые тезис и источник,
     start     заготовка пустого слайда: { cards: { accent, items: [{ label, value, text }] } }, value и text — подсказки,
               или { table: { accent, rows, hints } },
     startWithText  показывать заготовку и тогда, когда текст из фактов уже есть,
     noChart   график на этом слайде не предлагать: здесь люди или этапы, а не числа
   }
   key общий для всех шаблонов: поле с тем же ключом при смене шаблона сохраняет текст. */
import { fiztechIdea } from "./fiztech-idea.mjs?v=20261226b";
import { hypotheses } from "./hypotheses.mjs?v=20261226b";

export const pitchTemplates = [fiztechIdea, hypotheses];
