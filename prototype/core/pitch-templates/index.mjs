/* Шаблоны презентаций. Новый питч: один файл рядом и строка в этом списке, редактор и сборщик менять не нужно.

   Шаблон: { id, title, about, fileName, images: { ключ: файл из ui/pitch/ }, chartStyle, slides }.
   Размеры в пунктах, слайд 960×540. Место: [x, y, ширина, высота].
   Слайд: {
     id        общий для одинаковых по смыслу слайдов разных шаблонов: по нему переезжает график,
     title     имя в списке слайдов,
     image     фон-картинка или fill: цвет фона,
     decor     фигуры фона: { type: "rect" | "ellipse", box, fill?, line?, rotate? } или { text, box, style },
     heading   { text, box, style, anchor } — заголовок слайда,
     labels    такие же неизменные надписи поверх фона,
     fields    [{ key, label, hint, box, style, sizes, anchor?, gap?, heading?, private? }] — то, что правит автор,
               private: не сохранять в черновике браузера,
     chart     { box, wide, fields: { ключ: место } } — где стоит график и куда сдвигается текст рядом с ним;
               wide — место, когда текста на слайде нет. Без chart график на слайд не ставится
   }
   key общий для всех шаблонов: поле с тем же ключом при смене шаблона сохраняет текст. */
import { fiztechIdea } from "./fiztech-idea.mjs?v=20261225l";
import { hypotheses } from "./hypotheses.mjs?v=20261225l";

export const pitchTemplates = [fiztechIdea, hypotheses];
