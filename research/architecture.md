# Историческая архитектура · Historical architecture

[Семейства v2 / Family data](../skill/strataweft-2/assets/families/architecture.json) · [Исходные типы / Source types](survey/architecture/records.json) · [English summary](#english-summary)

**198 типов, 153 пространственных семейства, 13 схем.** Один исходный идентификатор входит ровно в одно семейство. У 44 семейств несколько исходных типов. Близость определяется устройством места и способом его использования. Например, общий путь между берегами позволяет сравнить [канатный мост Кесвачака](https://americanindian.si.edu/inkaroad/engineering/video/bridge-qeswachaka.html) и [чугунный мост через Северн](https://www.english-heritage.org.uk/visit/places/iron-bridge/history/). На разрезе разница принципиальна. У первого настил провисает, у второго под ним находятся арки.

## Как читать карточку

- `members` задаёт связь с историческим каталогом. Масштаб хранится там в `scope`. В выборке 92 здания, 29 отдельных сооружений, 54 комплекса, 5 функциональных объектов, 10 сетей и 8 поселений.
- `plan` фиксирует соседство, границы, пути или порядок частей. `section` описывает высотное отношение, когда его удаётся установить. Если профиль неизвестен, текст ограничивает допустимый вывод. `sources[].note` показывает, какую часть наблюдения подтверждает источник.
- `pattern`, `rooms`, `requires`, `avoid` и `inference` передают проектное обобщение. Среди пяти двуязычных ролей могут быть берег, площадка, устой или промежуток между корпусами. Роли можно совмещать или повторять. Из их количества не следует ни число комнат, ни число дверей.
- `span` задаёт ширину и глубину представительного фрагмента в пределах 8–32 H на каждой оси. `rise` задаёт условную высоту одного уровня в пределах 3–7 H. Эти значения выбраны для модели. Они не определяют габариты памятника, глубину шахты, высоту башни или длину сети.

| Схема | Семейств | Типов | Что передаёт схема / Spatial relation |
|---|---:|---:|---|
| `hall` | 16 | 21 | Основное пространство и края / Main space and edges |
| `cross` | 2 | 2 | Пересечение объёмов / Crossing volumes |
| `court` | 8 | 11 | Незамкнутый двор / Open-sided court |
| `ring` | 12 | 16 | Периметр вокруг двора / Enclosed courtyard |
| `tower` | 14 | 16 | Последовательность ярусов / Stacked levels |
| `vault` | 4 | 6 | Нижний объём и подход / Subsurface volume and approach |
| `workshop` | 8 | 11 | Примыкание рабочих зон / Adjoining work areas |
| `gallery` | 7 | 8 | Части вдоль оси / Axial sequence |
| `terrace` | 7 | 9 | Уступы по высоте / Stepped levels |
| `cluster` | 29 | 35 | Группа самостоятельных частей / Group of distinct parts |
| `nave` | 15 | 22 | Непрерывный продольный пролёт / Longitudinal span |
| `open` | 21 | 25 | Участок под открытым небом / Open ground |
| `linear` | 10 | 16 | Путь с узлами / Route with nodes |

Для всех сетей и поселений выбраны `linear`, `open` или `cluster` с ролями участков и путей. Для протяжённой системы фрагмент имеет продолжение за границей. В [Омбилине](https://whc.unesco.org/document/168589) наземные службы и подземные выработки, горная линия со станциями и портовый склад занимают разные территории. [Карта зон A–C](https://whc.unesco.org/document/168590) связывает их в одну систему. Деление на три семейства сохраняет разницу между рудником, путём и перевалкой.

## Что можно установить по источнику

| Пример | Свидетельство | Граница вывода |
|---|---|---|
| Наланда | [Лист LXXII, корпус № 10](https://ignca.gov.in/Asi_data/21780.pdf) даёт план двора с кельями и разрезы A–B и C–D с отметками полов и ступенями. [Атлас ISRO](https://www.isro.gov.in/media_isro/pdf/Publications/book/Atlasfinal28pril_2023spread.pdf) показывает положение корпусов среди храмов. | Разрез отдельной вихары не определяет профиль всего монастырского центра. |
| Хаусстедс | [План по периодам](https://www.english-heritage.org.uk/siteassets/home/visit/places-to-visit/housesteads-roman-fort/history/housesteads-roman-fort-phased-plans.pdf) помогает различить фазы построек. [Описание форта](https://www.english-heritage.org.uk/visit/places/housesteads-roman-fort-hadrians-wall/history/description) уточняет закрытие двух ворот и предположительное назначение лазарета. | Все следы на плане нельзя переносить в одно время. Внешне похожий двор сам по себе не доказывает лечебную функцию. |
| Потоси | [Обмерный лист монетного двора](https://www.casanacionaldemoneda.bo/pdf/rpc_final_fcbcb_2022.pdf) содержит план и уличные фасады. [Описание UNESP](https://acervodigital.unesp.br/handle/unesp/381347) различает входной и рабочие дворы, верхние галереи и глубокие залы. | По фасаду нельзя определить все высоты внутренних помещений. Для [районов трудовой повинности](https://cicopperu.com/wp-content/uploads/2021/09/memoria-congreso-patrimonio-iberoamericano-2021.pdf) используется совсем другой масштаб городских границ и переправ. |
| Пуэбла | [Вид собора сверху](https://centrohistorico.pueblacapital.gob.mx/media/com_dpattachments/attachments/com_content.article/Plan-de-Manejo-completo-2025-web-compressed.pdf) помогает различить неф, трансепт и купол. Для [бывшего архиепископского дворца](https://whc.unesco.org/en/list/416/) подтверждено существование здания. | План резиденции приходится оценивать по [другому дворцу в Мехико](https://www.apartados.hacienda.gob.mx/contabilidad/documentos/boletines/boletin17.pdf). Два яруса обхода на [виде его двора](https://www.sura.com/arteycultura/wp-content/uploads/2020/09/Los-Cien-Sitios-y-Monumentos-de-la-Ciudad-de-Mexico-1P.pdf) относятся к аналогу. |
| Скрантон | [Описание карты Steamtown](https://www.nps.gov/stea/planyourvisit/park-brochure.htm) разделяет открытый центр, лучи путей и ремонтные корпуса. [Свидетельство о поворотном круге](https://www.nps.gov/stea/planyourvisit/outdooractivities.htm) подтверждает связь со стойлами. | Схема `court` передаёт доступ через общий центр. Точные углы веера и исторический радиус круга теряются. Современный музей достроил часть контура. |
| Берлин | [Пять исторических музеев](https://whc.unesco.org/en/list/896/), [современные входы](https://www.smb.museum/fileadmin/website/Museen_und_Sammlungen/James-Simon-Galerie/Besuch_planen/Lageplan/floor-plan-James-Simon-Galerie.pdf) и [проект связи на нижнем уровне](https://www.smb.museum/en/museums-institutions/museumsinsel-berlin/about-us/museumsinsel-master-plan/) относятся к разным стадиям. | Проектируемая связь четырёх музеев не доказывает готовности всего маршрута. |

## Что меняется при сходной функции

**Жилище и путь к нему.** [Дома Чатал-Хююка](https://whc.unesco.org/en/list/1405/) примыкали друг к другу, обычный доступ шёл через кровлю. [Дома Скара-Брей](https://www.historicenvironment.scot/visit/all/skara-brae/history-and-stories/) соединялись крытыми переходами. Поэтому для первого случая в группе домов предлагается убрать просветы и поднять подход, для второго сохранить проход между самостоятельными жилыми объёмами. У [такиенты в Кутаммаку](https://togotourisme.tg/koutammakou-patrimoine-mondial-de-l-unesco/) терраса дополнительно связывает жильё и хозяйство над нижним уровнем. Её нельзя считать простым окончанием здания.

**Склад и направление движения.** [В Карлскруне](https://whc.unesco.org/uploads/nominations/871.pdf) склад сезонного снаряжения C 304 делят поперечные стены. Для дубового леса C 240 и 230 указаны параллельные навесы. Повторять можно и секции вдоль одного корпуса, и целые покрытия поперёк участка. У [склада 1830 года на Ливерпуль-роуд](https://historicengland.org.uk/images-books/publications/railway-goods-shed-and-warehouse-in-england/the-railway-goods-shed-and-warehouse/) уличный подъезд и железнодорожный ввод находятся друг над другом. Схема `tower` здесь выражает порядок уровней, хотя сам корпус вытянут.

**Промышленное предприятие и перестройки.** В [бывшем доме в Помпеях](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf) ванны сукновальни заняли атрий и сад, а сушку вынесли выше. [Кожевенное предприятие Субаков в Тршебиче](https://www.visittrebic.eu/data_1/soubory/73.pdf) выросло из нескольких мастерских. [Городская программа](https://www.trebic.cz/html/zm_programy/2015/zm07/attachments/Program-regenerace-MPZ-Trebic_aktualizace_2015.pdf) описывает последующее приспособление фабричных зданий под жильё и архив. Эти примеры требуют разной схемы роста. Во [Фрай-Бентосе](https://whc.unesco.org/archive/advisory_body_evaluation/1464.pdf) поздний холодильный корпус стал выделяться над пилообразными кровлями. Ранний комбинат и его последующее расширение различаются силуэтом и связями между цехами.

**Здание и техническая высота.** У [школы Нью-Ланарка](https://portal.historicenvironment.scot/apex/f?p=1505%3A300%3A%3A%3A%3A%3AVIEWTYPE%2CVIEWREF%3Adesignation%2CLB37050) на двух фасадах насчитывают разное число этажей. [Третья фабрика](https://portal.historicenvironment.scot/apex/f?p=1505%3A300%3A%3A%3A%3A%3AVIEWTYPE%2CVIEWREF%3Adesignation%2CLB37053) соединена с соседней более низким блоком. У [газгольдера с подвижными секциями](https://historicengland.org.uk/images-books/publications/iha-gasworks-gasholders/heag296-gasworks-gasholders/) меняется положение верха над одним основанием. Количество видимых ярусов, доступных этажей и самостоятельных корпусов приходится устанавливать отдельно.

## Достоверность и пределы использования

В JSON 255 ссылочных записей с 165 различными URL. При подсчёте повторные обращения к разным частям одной публикации объединены по адресу документа. Номера листов, названия разделов и предмет наблюдения приводятся в названии или пояснении к источнику. Отдельные страницы, включая обе карточки Нью-Ланарка, проверялись через доступное текстовое представление веб-индекса. Актуальное состояние памятников по этим извлечениям не проверялось.

Чертежи изучались по доступным текстовым представлениям листов, их подписям и сопровождающим описаниям. Не проводились независимые обмеры графики, сверка каждого условного знака или проверка конструкций. В ряде случаев источник даёт только словесное свидетельство или позднюю стадию. Так, [разрез башни семафора](https://www.landmarktrust.org.uk/globalassets/3.-images-and-documents-to-keep/history-albums/semaphore-tower-history-album) относится к реставрационному предложению 1988 года. Карточки содержат авторские выводы о пространственных отношениях без воспроизведения оригинальной графики.

Место в ансамбле не доказывает равного доступа. Для [Омбилина](https://whc.unesco.org/en/list/1610/), [верфи Антигуа](https://whc.unesco.org/en/list/1499/) и [Потоси](https://cicopperu.com/wp-content/uploads/2021/09/memoria-congreso-patrimonio-iberoamericano-2021.pdf) различаются условия найма, рабства и трудовой повинности. Связь между двумя участками не означает свободы передвижения всех людей и не даёт основания рассчитывать их численность по площади.

## English summary

The [family catalogue](../skill/strataweft-2/assets/families/architecture.json) assigns each of the 198 historical types to one of 153 families. The table above reports family counts and type counts for all 13 patterns. The original record retains the scale of the subject. For all 10 networks and 8 settlements the five bilingual roles describe routes, edges, sites or other parts of the landscape. A role may repeat or share space with another. The model’s footprint and level height in H are design assumptions. A route can continue past the modelled fragment.

Evidence varies by case. For [Nālandā, plate LXXII](https://ignca.gov.in/Asi_data/21780.pdf), the plan and sections concern monastery 10. The [ISRO site atlas](https://www.isro.gov.in/media_isro/pdf/Publications/book/Atlasfinal28pril_2023spread.pdf) locates the larger group. At [Housesteads](https://www.english-heritage.org.uk/siteassets/home/visit/places-to-visit/housesteads-roman-fort/history/housesteads-roman-fort-phased-plans.pdf) the combined drawing covers several periods, and the [hospital identification](https://www.english-heritage.org.uk/visit/places/housesteads-roman-fort-hadrians-wall/history/description) remains tentative. For the residence in Puebla, the [two courts described in Mexico City](https://www.apartados.hacienda.gob.mx/contabilidad/documentos/boletines/boletin17.pdf) provide a regional analogy only.

The choice of pattern preserves one relationship at a time. At [Manchester Liverpool Road](https://historicengland.org.uk/images-books/publications/railway-goods-shed-and-warehouse-in-england/the-railway-goods-shed-and-warehouse/), road and rail access occupy different levels of an elongated warehouse. The vertical pattern expresses their order. At [Steamtown](https://www.nps.gov/stea/planyourvisit/park-brochure.htm), an open court stands in for radial tracks around a turntable. The approximation loses exact angles. A single family may also include structures with different profiles, such as the [suspended span at Q’eswachaka](https://americanindian.si.edu/inkaroad/engineering/video/bridge-qeswachaka.html) and the [iron arch over the Severn](https://www.english-heritage.org.uk/visit/places/iron-bridge/history/).

The catalogue contains 255 source references to 165 distinct document URLs. Sources include text representations of drawings, captions, surveys, descriptive inventories and visitor maps. No independent measurements were taken from the graphics. A proposed link in the [Museum Island master plan](https://www.smb.museum/en/museums-institutions/museumsinsel-berlin/about-us/museumsinsel-master-plan/) is recorded as a proposal. The family descriptions distinguish observed relationships, missing evidence and design inferences. The roles describe spatial use without assuming equal access or voluntary labour.
