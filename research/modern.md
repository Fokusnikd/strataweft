# Современные постройки и комплексы / Modern buildings and sites

[Пространственные семейства / Family data](../skill/strataweft-2/assets/families/modern.json) · [Исходные наблюдения / Original observations](survey/modern/records.json)

## Что охватывает подборка

Все 120 наблюдений `modern.*` учтены по одному разу в 97 семействах. Семейство объединяет сходные отношения между местами. Участки одной постройки могут попасть в разные семейства, если один вопрос касается всего корпуса, а другой его открытого верха. Договор обмена, событие и тип собственности сами по себе не задают новую форму здания.

Указатель ниже разделяет свидетельства и выводы. 36 семейств опираются на публикации с планами или разрезами, в том числе ситуационными планами, планами кровли и сравнительными проектами. Ещё у 7 есть схемы или карты. У остальных 54 опору дают описания, фотографии или перечни функций. В JSON 166 привязок к 146 адресам, включая разные страницы одного документа. Без якорей страниц это 145 адресов. Повтор источника означает другой вопрос к той же публикации.

| Обозначение / Mark | Что можно проверить | Evidence scope |
|---|---|---|
| P | План здания, участка, части этажа или кровли | Published plan, including site or roof plans |
| S | Разрез, в том числе перспективный или аксонометрический | Published section, including perspective and axonometric sections |
| PS | В одной публикации есть оба вида | Both plan and section in the same publication |
| I | Схема, сравнительные диаграммы или карта | Diagram or map |
| F / R | Фотография либо текст с фотографией | Photograph or illustrated account |
| D | Описание устройства, занятий, режимов или связи площадок | Written evidence about form, use or relationships |

Обозначение относится к **конкретной ссылке**. В галереях с отдельными листами проверялись также названия, подписи и пояснения авторов. По одному названию листа нельзя установить расположение перегородок. Текст заметки рядом со ссылкой ограничивает вывод. Сведения о функции в одном месте допускают сравнение с планом другого места, когда прямо указано, что это аналогия. Доступность отдельного увеличенного изображения, сохранность всех ссылок в будущем и пригодность документов для обмера не гарантируются.

В JSON поля `requires` и `avoid` задают условия применимости. `plan`, `section` и `inference` — авторское пространственное прочтение. `span` даёт ширину и глубину фрагмента в H, `rise` — шаг одного яруса в H. У открытого места это масштаб ближайшей постройки или предмета. У линии — протяжённость выбранного фрагмента и его условный вертикальный размер. У многосветного зала общий просвет может занять несколько шагов. Для орбитальных модулей разрез зависит от выбранной проекции. Метрика проектная, прямого перевода в реальные габариты объекта нет.

Пять пар `rooms` обозначают подход, главное занятие, поддержку, выделенную часть и соседнее место. Роли могут совпадать в одной комнате, повторяться или находиться под открытым небом. На дне моря у необитаемого модуля это части сцены. Для распределённых площадок с пометкой о разрыве масштаба соседние условные пятна могут означать разные города. Из этого не следует физическое соединение. Схемы не указывают маршруты по действующим учреждениям, охрану, расстановку оборудования, параметры инженерных систем или расчётную вместимость.

## Как сопоставлять случаи

- **Площадка на разных отметках.** В [сингапурском доме с общим нижним этажом](https://www.roots.gov.sg/-/media/Roots/Images/resources/e-books/nhb_ebook_void_decks.pdf) встречи занимают свободное место под квартирными перекрытиями. В [жилой единице в Марселе](https://www.archdaily.com/85971/ad-classics-unite-d-habitation-le-corbusier) на верхней террасе есть детский сад. В [комплексе WOHA](https://www.archdaily.com/904646/kampung-admiralty-woha) общественная площадь и сад жильцов находятся на разных уровнях. При выборе схемы полезно сначала установить, кому предназначена площадка и когда к ней приходят.
- **Смена назначения.** [История грузовой эстакады](https://assets.thehighline.org/pdf/high_line_fact_sheet.pdf#page=1) связывает путь с верхними этажами предприятий. [Описание прогулочного парка](https://www.archdaily.com/141990/141990) добавляет подъём среди крон. [Разрезы музея в зернохранилище](https://cdn.ca.emap.com/wp-content/uploads/sites/12/2018/01/zeitzmocaabyheatherwickstudiodrawings_263163386.pdf) показывают другой приём, при котором из старого массива вырезан большой общий объём.
- **Срок жизни частей.** На [снимке переоборудованного зала](https://shigerubanarchitects.com/works/paper-tubes/%E9%81%BF%E9%9B%A3%E6%89%80%E7%94%A8%E7%B0%A1%E6%98%93%E9%96%93%E4%BB%95%E5%88%87%E3%82%B7%E3%82%B9%E3%83%86%E3%83%A0%EF%BC%94%EF%BC%88pps4%EF%BC%89%EF%BC%8D%E8%A5%BF%E6%97%A5%E6%9C%AC%E8%B1%AA/?print-posts=pdf#page=1) видны невысокие тканевые отсеки. У [передвижного музея](https://shigerubanarchitects.com/works/cultural/nomadic-museum/) боковые объёмы можно набрать из местных арендованных контейнеров. [Описание центра водных видов спорта](https://www.concretecentre.com/Case-Studies/Aquatics-Centre%2C-London.aspx) отделяет временные места от чаш под крышей. При смене режима стоит назвать, что уезжает, что разбирается и что сохраняет связь с участком.
- **Наличие связи.** [Городская самотечная сеть](https://www.pub.gov.sg/Professionals/Requirements/Used-Water/DTSS) имеет физические ветви. [Пример обмена объёмами воды](https://investor.tsmc.com/sites/ir/annual-report/2025/2025%20Annual%20Report.E.pdf#page=85) позволяет обойтись без нового дальнего водовода. [Научная сеть CERN](https://home.cern/science/computing/grid/) распределяет обязанности по отдельным площадкам. В последних двух случаях непосредственная близость на схеме была бы условной.
- **Неполное согласие источников.** В [статье о Национальном конгрессе](https://www.archdaily.com/773568/ad-classics-national-congress-oscar-niemeyer) и [описании Сената](https://www12.senado.leg.br/noticias/materias/2006/12/29/praca-dos-tres-poderes-representa-a-essencia-da-republica) расходятся числа этажей административных башен. Для семейства достаточно подтверждаемого обоими материалами различия залов и офисных объёмов.

## Reading the evidence

The 97 families cover all 120 original records exactly once. A family describes a spatial relationship. A public roof, the building that carries it and a network serving that building can require different scales. Each entry below pairs a short English design interpretation with a Russian explanation of what each source documents. The marks above distinguish published drawings, diagrams, photographs and written accounts. Of the 97 families, 36 have a source with a plan or section, 7 more use diagrams or maps and 54 rely on descriptions or photographs. A drawing may belong to a comparable project. Some gallery entries identify sheets by their published captions. No dimensions were traced from these sheets.

The five bilingual roles can coexist in one room, recur in several wings or describe parts of an outdoor site. The width, depth and single-level rise in H are design assumptions. A large void can span multiple levels. For distributed networks, a gap between sites may represent a change in geographical scale. A line in a diagram does not, on its own, establish a physical pipe, route or corridor. The examples omit operational layouts, security arrangements and engineering specifications.

Three comparisons are particularly useful. The [Concordia plan](https://www.esa.int/media/concordia-floor-plan) separates quiet and active uses between linked buildings. The [Halley design](https://hbarchitects.co.uk/projects/halley-vi-british-antarctic-research-station) groups relocatable units around a larger social space. A [ground-based analogue habitat](https://www.archdaily.com/966349/big-nasa-and-icon-reveal-3d-printed-research-habitats-for-mars) places communal living between private and working areas. The same question about sharing a confined environment leads to different sections and degrees of separation. Where an event changes a building, compare the [temporary seating account](https://www.concretecentre.com/Case-Studies/Aquatics-Centre%2C-London.aspx) with the [post-event section](https://www.archdaily.com/161116/london-aquatics-centre-for-2012-summer-olympics-zaha-hadid-architects/5015551128ba0d02f0000de2-london-aquatics-centre-for-2012-summer-olympics-zaha-hadid-architects-cross-section-legacy-mode) before changing permanent floor area.

## Указатель по семействам / Family evidence index

В заголовке указан ключ семейства, под ним перечислены исходные ключи. Английская фраза формулирует проектный вывод. Под ней приведены ссылки и область каждого свидетельства.

Each heading identifies a family. The code labels below it are original records. The English sentence states the proposed reading. Each source link is paired with a note about its scope.

### Жильё, общие места и забота / Housing, common spaces and care

#### `modern.stairflats` · Квартиры вокруг общей лестницы / Walk-up flats around a shared stair

`modern.tenement`

A stair landing serves several flats. Keep the room sequence inside each household independent.

- **D** Описание интерьера в разделе 7. На верхних этажах общий холл, лестница и группы квартир, у части квартир сохранилась исходная последовательность комнат. [National Park Service · Tenement Building at 97 Orchard Street, National Register nomination](https://npgallery.nps.gov/NRHP/GetAsset/NRHP/92000556_text#page=4)
- **P** Учебное приложение Apartment Floor Plan показывает место лестницы, вход в квартиру и различимые части жилой цепочки. Историю изменений даёт отдельная реестровая запись. [Tenement Museum · Historical Objects, Appendix, Apartment Floor Plan](https://www.tenement.org/wp-content/uploads/2019/01/Historical-Objects-Lesson-Plan-High-School.pdf)

#### `modern.estatecourt` · Жилой периметр с общими службами / Housing court with shared facilities

`modern.municipalestate`

Each garden court can serve a different group of entrances along one long street frontage.

- **D** Раздел об архитектуре описывает широкие арочные проезды и внутренние дворы с садами и дорожками. Прачечные отнесены к разным лестницам. [Wiener Wohnen · Karl-Marx-Hof](https://www.wienerwohnen.at/info/hof-informationen/220/Karl-Marx-Hof.html)
- **P** В разделе Wiener Typologien, 005, с. 76 показаны линейный ансамбль на ситуационном плане и варианты секций с лестницами. [Sabine Pollak · Wiener Experimente, Wiener Typologien 005, Karl-Marx-Hof](https://www.wohnbauforschung.at/index.php?id=5446&inc=download#page=40)

#### `modern.washroom` · Общая прачечная с местом ожидания / Shared laundry with waiting area

`modern.laundry`

Washing, waiting and folding can share one floor with different patterns of use.

- **PS** В публикации есть план и поперечный разрез. Авторы разделяют самообслуживание, работу персонала и ожидание. [stu.dere + Civiurban · Self Service Laundry, ArchDaily](https://www.archdaily.com/948755/self-service-laundry-stere-plus-civiurban?ad_medium=projects_tab&ad_source=search)
- **D** Раздел Waschküchen описывает общие прачечные при жилых секциях и резервирование времени. [Wiener Wohnen · Karl-Marx-Hof](https://www.wienerwohnen.at/info/hof-informationen/220/Karl-Marx-Hof.html)

#### `modern.consultation` · Амбулаторные кабинеты со световым двором / Outpatient suites around a light court

`modern.maternalcentre` · `modern.outpatient`

Daylight and a visible courtyard can orient people waiting for a consultation. A single suite can borrow an existing court.

- **D** Архитекторы объясняют, как двор помогает ориентироваться и даёт естественный свет кабинетам и местам ожидания. [Arquitecnica · Health Center of Ciudad Real, ArchDaily](https://www.archdaily.com/212809/health-center-of-ciudad-real-arquitecnica)

#### `modern.innerstreet` · Жилой дом с внутренней улицей / Housing slab with an internal street

`modern.verticalhousing`

Let homes span levels around an internal street, with collective uses on selected floors.

- **PS** План и разрез сопровождаются описанием проходящих через глубину дома квартир и коридоров через несколько этажей. [Architecture Classics: Unite d' Habitation / Le Corbusier | ArchDaily](https://www.archdaily.com/85971/ad-classics-unite-d-habitation-le-corbusier)
- **D** Фонд различает пути к квартирам и торговую улицу в двух уровнях. [Fondation Le Corbusier · Unité d’habitation de Marseille](https://www.fondationlecorbusier.fr/oeuvre-architecture/realisations-unite-dhabitation-marseille-france-1945-1952/)

#### `modern.roofplay` · Сад и площадка на жилой кровле / Rooftop kindergarten and play terrace

`modern.roofkindergarten`

Treat play space on the roof as a place with its own scale and schedule.

- **PS** В тексте к чертежам на верхней террасе перечислены детский сад, неглубокий бассейн и другие общие занятия. Детальная разбивка площадки условна. [Architecture Classics: Unite d' Habitation / Le Corbusier | ArchDaily](https://www.archdaily.com/85971/ad-classics-unite-d-habitation-le-corbusier)

#### `modern.districtnodes` · Жилой район с местными центрами / Housing district with neighbourhood centres

`modern.hdbtown` · `modern.gamesvillage`

Several housing groups can share local centres. Event occupancy can change before services catch up.

- **D** В главе о Сингапуре описано сочетание городского и соседских центров в новых жилых районах. [World Bank · The Hidden Wealth of Cities, chapter 15](https://isomer-user-content.by.gov.sg/50/97a0a9eb-3791-48b7-9de3-06d0d1547c97/bc-2020-02-the-hidden-wealth-of-cities-15.pdf)
- **D** В примечаниях HDB допускается завершение жилья до части услуг квартала. Это пример соседства и этапности. [HDB · Toa Payoh Ascent](https://assets.hdb.gov.sg/residential/buying-a-flat/finding-a-flat/sales-brochure/25JULBTO_pdf_selection/toa_payoh_ascent.pdf)
- **D** Раздел 1973 SEAP Games Village прослеживает смену временного размещения спортсменов продажей квартир. [National Heritage Board Singapore · Toa Payoh Heritage Trail](https://www.roots.gov.sg/~/media/Roots/Files/toa-payoh-heritage-trail/toapayohtrail11-brochure.pdf?la=en#page=32)
- **I** На районной схеме Tampines отмечены соседские центры и парки, отдельно показан масштаб группы домов. Это сравнительный пример другого района Сингапура. [Housing & Development Board · Tampines Town Design Guide, Town Scale](https://www.hdb.gov.sg/-/media/about-us/our-role/plan-and-design-towns/town-design-guides/Tampines-Town-Design-Guide.pdf#page=14)

#### `modern.repeatedflats` · Квартирная секция с общей площадкой / Repeated apartment stack with shared landing

`modern.ballotblock`

Keep the building section distinct from the administrative process used to allocate apartments.

- **P** У авторов есть генплан, описание пути к квартире через общую террасу или рядом с ней и варианты планировки для каждого размера жилья. Это более поздний пространственный аналог. [SkyVille / WOHA | ArchDaily](https://www.archdaily.com/800832/skyville-woha)

#### `modern.shadefloor` · Открытый общественный этаж / Open communal ground floor

`modern.voiddeck`

A sheltered gap under housing can accommodate temporary gatherings without permanent rooms.

- **D** Обзор описывает открытый низ жилых домов на опорах и сменяющиеся общественные занятия. [National Heritage Board Singapore · Community Heritage Series III, Void Decks](https://www.roots.gov.sg/-/media/Roots/Images/resources/e-books/nhb_ebook_void_decks.pdf)

#### `modern.fieldcinema` · Передвижной показ на открытой площадке / Travelling open-air cinema

`modern.mobilecinema`

An open field becomes a cinema for the duration of a screening.

- **D** Раздел о кино в Тоа-Пайо описывает выездные показы на полях и открытых участках в выходные дни. [National Heritage Board Singapore · Toa Payoh Heritage Trail](https://www.roots.gov.sg/~/media/Roots/Files/toa-payoh-heritage-trail/toapayohtrail11-brochure.pdf?la=en#page=35)

#### `modern.screenhall` · Кинозал с районным фойе / Neighbourhood cinema and foyer

`modern.districtcinema`

The stepped floor of an auditorium may shape a usable space beneath it.

- **PS** План нижнего уровня и разрез сопровождают описание ступенчатого потолка фойе под зрительскими рядами. [Gaumont-Pathé Alésia Cinemas / Manuelle Gautrand Architecture | ArchDaily](https://www.archdaily.com/803906/gaumont-pathe-alesia-cinemas-manuelle-gautrand-architecture)

#### `modern.growcourt` · Жильё с резервом для достройки / Expandable housing court

`modern.incremental`

Leave a specific bay for later expansion while protecting the intermediate common space.

- **D** Архитекторы объясняют выбор нижнего и верхнего уровней для будущего расширения и промежуточного общего пространства. [Quinta Monroy / ELEMENTAL | ArchDaily](https://www.archdaily.com/10775/quinta-monroy-elemental)
- **D** Издание перечисляет опубликованные ELEMENTAL планы и разрезы четырёх проектов. Здесь учтено описание принципа, чертежи не перенесены. [ELEMENTAL Releases Plans of 4 Housing Projects for Open-Source Use | ArchDaily](https://www.archdaily.com/785023/elemental-releases-plans-of-4-housing-projects-for-open-source-use)
- **P** Опубликован план одного верхнего уровня. Внутренняя нарезка и размеры с него не снимались. [ELEMENTAL · Quinta Monroy, Planta tercer nivel, ArchDaily](https://www.archdaily.com/10775/quinta-monroy-elemental/57098ac5e58ece29ac000149-quinta-monroy-elemental-planta-tercer-nivel)

#### `modern.researchatrium` · Исследовательские этажи вокруг атриума / Research floors around an atrium

`modern.innovation`

Shared landings facing an atrium can provide places for unplanned encounters.

- **P** Вместе с планом первого уровня проектировщики описывают видимый изнутри атриум, места общения в холлах и поднятые над землёй площади. [Innovation Center UC - Anacleto Angelini / Alejandro Aravena | ELEMENTAL | ArchDaily](https://www.archdaily.com/549152/innovation-center-uc-anacleto-angelini-alejandro-aravena-elemental?ad_medium=projects_tab&ad_source=search)

#### `modern.suspendedroom` · Подвесная жилая студия / Suspended residential studio

`modern.writersretreat`

One narrow suspended volume can distinguish activities by their position along its length.

- **R** Подпись Writer’s Cabin объясняет линейную форму между колоннами, цепочку занятий и подвеску под существующим навесом. [Pritzker Architecture Prize · Alejandro Aravena, Writer’s Cabin, image book](https://www.pritzkerprize.com/sites/default/files/file_fields/field_files_inline/2016-Pritzker-Prize-Image_Book_0.pdf#page=33)

#### `modern.careterrace` · Жильё старших над районными службами / Senior housing above neighbourhood services

`modern.seniorhousing`

Distribute a public plaza, care services and homes over different levels.

- **PS** План и разрез показывают многослойный комплекс. Авторы различают нижнюю площадь, средний медицинский центр и верхний парк с квартирами. [Kampung Admiralty / WOHA | ArchDaily](https://www.archdaily.com/904646/kampung-admiralty-woha)

#### `modern.stallcourt` · Ряды кухонь с общими столами / Food stalls with shared dining

`modern.hawker`

The same stalls and shared tables support several arrangements. The central layout is one option.

- **I** Рисунок 15.5 сопоставляет четыре варианта взаимного расположения торговых мест и обеденных столов. [World Bank · The Hidden Wealth of Cities, chapter 15, figure 15.5](https://isomer-user-content.by.gov.sg/50/97a0a9eb-3791-48b7-9de3-06d0d1547c97/bc-2020-02-the-hidden-wealth-of-cities-15.pdf)

#### `modern.cooktogether` · Кухня совместного приготовления / Shared cooking and dining space

`modern.mealkitchen`

Cooking together needs a place to work as well as a place to eat.

- **D** Авторы описывают открытую общую кухню и обеденную площадку под единой кровлей на склоне. Это пространственный аналог другой общины. [Dapur Naga Communal Kitchen and Dining Space / Bamboo U | ArchDaily](https://www.archdaily.com/1022886/dapur-naga-communal-kitchen-and-dining-space-bamboo-u)
- **P** Опубликованный план другой общественной кухни дополняет описание общей трапезы. Угол между рабочими поверхностями в модели выбран самостоятельно. [ateliermob + Colectivo Warehouse · Community Kitchen of Terras da Costa, Floor Plan, ArchDaily](https://www.archdaily.com/775891/community-kitchen-of-terras-da-costa-ateliermob-plus-projecto-warehouse/56298312e58ece22ae00006f-community-kitchen-of-terras-da-costa-ateliermob-plus-projecto-warehouse-floor-plan)

#### `modern.lightframe` · Открытый каркасный павильон / Open space-frame pavilion

`modern.printednode`

A temporary frame can itself be the exhibit.

- **D** Раздел AirMesh Pavilion описывает пространственный каркас из стержней и индивидуальных соединений на открытой возвышенности. [Urban Redevelopment Authority Singapore · President’s Design Award, AirMesh Pavilion](https://www.ura.gov.sg/-/media/Corporate/Media-Room/2021/Jun/pr21-22a.pdf#page=6)

### Школы, больницы, мастерские и офисы / Schools, hospitals, workshops and offices

#### `modern.shadedclass` · Классы с теневой площадкой / Classrooms with a shaded outdoor room

`modern.climateschool`

Consider a shaded teaching area outside the enclosed classrooms.

- **D** Архитектор описывает классы, отдельную заглублённую площадку в тени и подвесные сводчатые элементы под кровлей. [Kéré Architecture · Dano Secondary School](https://www.kerearchitecture.com/work/building/dano-secondary-school)
- **PS** План и разрез другой школы Кере показывают сравнимую задачу укрытия классов. В Гандо архитектор особо выделяет большой свес крыши. [Gando Primary School / Kéré Architecture | ArchDaily](https://www.archdaily.com/785955/primary-school-in-gando-kere-architecture?ad_medium=top100)

#### `modern.floatingclass` · Модули классов у общей галереи / Amphibious classrooms along a common walkway

`modern.amphibiousschool`

Seasonal flotation changes the relation to the bank while the teaching spaces remain connected.

- **D** Каталог описывает независимые соединённые модули, один общий проход, открытый помост и сезонную посадку на грунт. [Archnet > Site > Arcadia Education Project](https://www.archnet.org/sites/19009)
- **S** Лист Section AA (Classroom Module) показывает поднятый настил и отдельную кровлю над учебным пролётом. [JK AYA · Arcadia Project, Dhaka, Section AA, Classroom Module](https://aya.jkcement.com/wp-content/uploads/2025/03/April_2018.pdf#page=78)

#### `modern.wardcourts` · Больничные дворы с водным зеркалом / Hospital courtyards along a watercourse

`modern.coastalhospital`

The edge of a courtyard can retain a view of water between separate parts of a hospital.

- **P** С планом первого этажа опубликовано описание последовательности дворов, стационарного и амбулаторного приёма и водного канала. [Kashef Chowdhury – URBANA · Friendship Hospital Satkhira, ArchDaily](https://www.archdaily.com/926305/friendship-hospital-satkhira-kashef-chowdhury-urbana?ad_campaign=normal-tag)
- **S** Дополнительный источник формы объёмов — опубликованный перспективный разрез. Точные высоты не перенесены. [Kashef Chowdhury / URBANA · Friendship Hospital Satkhira, Perspective Section, ArchDaily](https://www.archdaily.com/926305/friendship-hospital-satkhira-kashef-chowdhury-urbana/5d9f2f5e284dd1ca50000055-friendship-hospital-satkhira-kashef-chowdhury-urbana-perspective-section)

#### `modern.riverclinic` · Клиника на судне / River clinic aboard a vessel

`modern.hospitalbarge`

A clinic can move between communities. The proposed deck layout is hypothetical.

- **D** Описано превращение речной баржи в плавучую больницу для меняющихся островов и берегов. [Friendship · Mobile Medics](https://friendship.ngo/mobile-medics/)

#### `modern.librarylayers` · Медиатека с ярусами разной активности / Library with activity levels

`modern.medialibrary`

Stack a lively civic floor, smaller workrooms and a quiet reading room.

- **S** Авторы описывают три разных по характеру уровня и публикуют разрез здания. [Oodi Helsinki Central Library / ALA Architects | ArchDaily](https://www.archdaily.com/907675/oodi-helsinki-central-library-ala-architects)
- **D** Библиотека перечисляет текущие занятия и помещения каждого этажа. [Floors - Oodi](https://oodihelsinki.fi/en/facilities/floors/)

#### `modern.soundrooms` · Студия с несколькими помещениями / Multi-room recording suite

`modern.publicstudio`

One bookable studio may comprise a group of smaller spaces within a library.

- **D** В перечне второго этажа названы студия с аппаратной и кабиной, отдельная запись речи и монтаж. [Floors - Oodi](https://oodihelsinki.fi/en/facilities/floors/)

#### `modern.fabrication` · Общая мастерская и проверка образцов / Shared fabrication and prototype studio

`modern.makerspace` · `modern.prototyping`

Prototype making and group review can occupy adjoining parts of a shared workshop.

- **P** Опубликованы ситуационный план и описание светлого объёма мастерской рядом с местом показа и разбора работ. [David T. Beals III Studio for Art + Technology / Gould Evans | ArchDaily](https://www.archdaily.com/895999/david-t-beals-iii-studio-for-art-plus-technology-gould-evans)
- **D** Библиотека указывает условия использования общей мастерской и резервирования оборудования. [Urban Workshop - Oodi](https://oodihelsinki.fi/en/services/urban-workshop/)

#### `modern.leasedfloor` · Арендуемый этаж с кабинетами у окон / Leased office floor with perimeter rooms

`modern.officeframe` · `modern.professionalblock`

A repeated office floor can support different tenants behind a stable facade.

- **D** Исторический обзор связывает каркас с возможностями высотного конторского дома. [Home Insurance Building | Chicago Architecture Center](https://www.architecture.org/online-resources/buildings-of-chicago/home-insurance-building)
- **D** Центр описывает кабинеты врачей и стоматологов и дневной свет через крупные окна. [Reliance Building | Chicago Architecture Center](https://www.architecture.org/online-resources/buildings-of-chicago/reliance-building/)

### Гражданские и культурные ансамбли / Civic and cultural ensembles

#### `modern.civicaxes` · Пересечение городских осей / Crossing of civic axes

`modern.plannedcapital`

Use the crossing of civic axes as a fragment of a much larger planned city.

- **D** ЮНЕСКО выделяет пересечение монументальной и транспортной осей как основу городского замысла. [Brasilia - UNESCO World Heritage Centre](https://whc.unesco.org/en/list/445/)

#### `modern.civicforecourt` · Площадь самостоятельных учреждений / Square between independent institutions

`modern.branches`

Independent institutions can share a square without sharing their interiors.

- **D** Сенат Бразилии описывает три резиденции, окружающие общую площадь, и церемониальную роль ансамбля. [Praça dos Três Poderes representa a essência da República — Senado Notícias](https://www12.senado.leg.br/noticias/materias/2006/12/29/praca-dos-tres-poderes-representa-a-essencia-da-republica)

#### `modern.pairedchambers` · Парные залы над общим основанием / Paired assembly chambers on a shared podium

`modern.parliament`

Contrast two large assembly spaces with repeating office floors. Reports on the number of storeys differ.

- **P** Публикация содержит план, описание двух залов и отделённых от них башен с кабинетами. [Architecture Classics: National Congress / Oscar Niemeyer | ArchDaily](https://www.archdaily.com/773568/ad-classics-national-congress-oscar-niemeyer)
- **D** Официальное описание также различает объёмы палат и административные башни. [Praça dos Três Poderes representa a essência da República — Senado Notícias](https://www12.senado.leg.br/noticias/materias/2006/12/29/praca-dos-tres-poderes-representa-a-essencia-da-republica)

#### `modern.justiceatrium` · Судебное учреждение с общим холлом / Court building with a public hall

`modern.supremecourt`

Use the public hall to clarify the relation of two wings in a generic courthouse.

- **P** Архитекторы сопровождают план описанием светлого атриума между старым и новым корпусами, с залами и местами ожидания. [US Courthouse / Thomas Phifer and Partners | ArchDaily](https://www.archdaily.com/81250/us-courthouse-thomas-phifer)

#### `modern.receptionfront` · Представительское здание с парадным фронтом / Ceremonial frontage and working offices

`modern.executivepalace`

A ceremonial frontage may belong to an everyday workplace. The proposed sequence is illustrative.

- **R** В путеводителе Бразилиа у дворца выделены основной объём, пристройки и связь архитектуры главного фасада с церемониалом. [Guia Roteiros Brasília · Palácio do Planalto](https://biblioteca.cl.df.gov.br/dspace/bitstream/123456789/633/1/Guia-Roteiros-Brasilia-Portugues_.pdf#page=44)
- **D** Указана представительская функция резиденции исполнительной власти в дни официальных церемоний. [Praça dos Três Poderes representa a essência da República — Senado Notícias](https://www12.senado.leg.br/noticias/materias/2006/12/29/praca-dos-tres-poderes-representa-a-essencia-da-republica)

#### `modern.stagepodium` · Зрелищные залы на общей террасе / Performance halls on a shared terrace

`modern.performingarts`

A platform can serve several independent performance volumes.

- **D** Описание ЮНЕСКО различает группы оболочек, два основных зала и ресторан на платформе с пешеходными террасами. [Sydney Opera House - UNESCO World Heritage Centre](https://whc.unesco.org/en/list/166/)
- **P** План одного уровня при обновлении концертного зала относится к отдельной части ансамбля. Устройство всей платформы описано ЮНЕСКО. [ARM Architecture · Sydney Opera House Concert Hall Renewal, Plan Level 2, ArchDaily](https://www.archdaily.com/1006331/sydney-opera-house-concert-hall-renewal-arm-architecture/64f22fedfc8104191703b4fc-sydney-opera-house-concert-hall-renewal-arm-architecture-plan-level-2)

#### `modern.carvedmuseum` · Музей с атриумом в прежнем хранилище / Museum with a carved industrial atrium

`modern.silogallery`

A void cut into a former store can connect new gallery floors.

- **D** Музей объясняет превращение зернохранилища и образ зерна как основу вырезанного атриума. [Architecture Tour - Zeitz MOCAA](https://zeitzmocaa.museum/audio-tour/afrisam-architecture-tour/)
- **PS** На планах нескольких этажей обозначен атриум. В разрезах AA и BB видно, как большой вырез соседствует с повторяющимися уровнями. [Heatherwick Studio · Zeitz MOCAA, plans and sections AA and BB](https://cdn.ca.emap.com/wp-content/uploads/sites/12/2018/01/zeitzmocaabyheatherwickstudiodrawings_263163386.pdf)

### Переустройство, временные здания и архив / Reuse, temporary buildings and archives

#### `modern.freightdeck` · Грузовая эстакада между предприятиями / Elevated freight link between workplaces

`modern.elevatedfreight`

Relate the old elevated freight deck to the upper levels of adjacent buildings.

- **D** Историческая справка прослеживает подъём железной дороги и доставку товаров к верхним этажам фабрик и складов. [Friends of the High Line · High Line Fact Sheet](https://assets.thehighline.org/pdf/high_line_fact_sheet.pdf#page=1)

#### `modern.viaductwalk` · Парк на линейной конструкции / Linear park on a former viaduct

`modern.viaductpark`

A new path can rise above the former rail deck, changing the view without replacing the old alignment.

- **D** Справка описывает посадки, сиденья и интеграцию возвращённых рельсов в цветники. [Friends of the High Line · High Line Fact Sheet](https://assets.thehighline.org/pdf/high_line_fact_sheet.pdf#page=1)
- **R** Описание второй очереди и подпись к снимку выделяют дополнительный подъём прогулочной дорожки между кронами. [Part Two of the High Line Opens / Field Operations + DS+R | ArchDaily](https://www.archdaily.com/141990/141990)

#### `modern.flatpack` · Разборная семейная хижина / Demountable family shelter

`modern.reliefhouse`

Five spatial roles may all fit inside one small temporary dwelling.

- **D** Автор описывает временное жильё с разборными стенами и лёгкой мембранной крышей, рассчитанное на последующий демонтаж. [Paper Log House - Kobe - Shigeru Ban](https://shigerubanarchitects.com/works/paper-tubes/paper-log-house-kobe/)

#### `modern.gatheringoval` · Разборный зал с внутренним обходом / Demountable gathering hall with an ambulatory

`modern.paperchurch`

An inner line of supports can define a gathering space and an outer passage.

- **D** Описаны внутренний овал опор, прямоугольная оболочка и проход между ними. [Paper Church Kobe - Architect Magazine](https://www.architectmagazine.com/project-gallery/paper-church-kobe/)
- **D** Архитектор подтверждает общинное и культовое использование, разборку и последующий перенос. [Paper Church - Kobe - Shigeru Ban](https://shigerubanarchitects.com/works/cultural/paper-church-kobe/)

#### `modern.screenedhall` · Семейные отсеки внутри общего зала / Family bays in a collective shelter

`modern.evacuation`

Temporary divisions stop short of the existing high roof.

- **F** Фотография переоборудованного спортивного зала показывает ряды прямоугольных тканевых отсеков под общим покрытием. [Shigeru Ban Architects · Paper Partition System 4, West Japan flooding](https://shigerubanarchitects.com/works/paper-tubes/%E9%81%BF%E9%9B%A3%E6%89%80%E7%94%A8%E7%B0%A1%E6%98%93%E9%96%93%E4%BB%95%E5%88%87%E3%82%B7%E3%82%B9%E3%83%86%E3%83%A0%EF%BC%94%EF%BC%88pps4%EF%BC%89%EF%BC%8D%E8%A5%BF%E6%97%A5%E6%9C%AC%E8%B1%AA/?print-posts=pdf#page=1)

#### `modern.classrow` · Сборный ряд временных классов / Temporary classroom row

`modern.reliefschool`

Temporary classes can share a common covered approach. The arrangement is hypothetical.

- **D** Проектировщики описывают временные учебные корпуса на период восстановления школы и участие добровольцев. [Paper Temporary School / Chengdu Hualin Elementary School - Shigeru Ban](https://shigerubanarchitects.com/works/cultural/paper-temporary-school-chengdu-hualin-elementary-school/)

#### `modern.exposhell` · Выставочная оболочка на срок события / Temporary exhibition shell

`modern.expopavilion`

A short exhibition can justify a large span even when the enclosure is temporary.

- **D** В биографии лауреата назван крупный выставочный павильон Японии с сетчатой оболочкой из бумажных труб. [Pritzker Architecture Prize · Shigeru Ban, biography](https://www.pritzkerprize.com/laureates/2014)
- **P** В § 4, рис. 3, опубликован план протяжённой решётчатой оболочки. Последующие расчётные варианты статьи не приписаны построенному павильону. [Journal of the International Association for Shell and Spatial Structures · Japan Pavilion case study, figure 3](https://purehost.bath.ac.uk/ws/files/200798961/AsPublished.pdf#page=9)

#### `modern.travellingaisle` · Передвижная выставочная галерея / Travelling exhibition aisle

`modern.travellingmuseum`

A touring exhibition can rent parts of its enclosure locally and change its footprint at each venue.

- **D** Автор указывает две полосы арендованных контейнеров по сторонам галереи и мембранное покрытие на опорах. [Nomadic Museum - New York - Shigeru Ban](https://shigerubanarchitects.com/works/cultural/nomadic-museum/)
- **PS** Ситуационный план и разрез относятся к остановке в Санта-Монике. Они дают пример изменения композиции при переносе, отдельный от Нью-Йорка. [AD Classics: Nomadic Museum / Shigeru Ban Architects | ArchDaily](https://www.archdaily.com/777307/ad-classics-nomadic-museum-shigeru-ban-architects)

#### `modern.hillsidearchive` · Медиаархив в склоне / Hillside media archive

`modern.mediaarchive`

A buried archive can keep daylight at the edge and repeat storage cells within the mass.

- **D** Библиотека Конгресса описывает заглублённый кампус, дерновые крыши и освещённые помещения у открытой к склону аркады. [Campus Features - The Packard Campus - A/V Conservation (Library of Congress)](https://wwws.loc.gov/avconservation/packard/features.html)
- **P** Публикация с ситуационным планом киноархива BFI описывает повторение отдельных ячеек хранения. [BFI Acetate & Nitrate Film Stores / Edward Cullinan Architects | ArchDaily](https://www.archdaily.com/166262/bfi-acetate-nitrate-film-stores-edward-cullinan-architects)

### Пересадки и логистика / Interchanges and logistics

#### `modern.railpodium` · Застройка над станцией и рядом с ней / Station podium development

`modern.railproperty`

A station and the development above or beside it operate at different scales.

- **D** Пример Гонконга различает застройку над станциями и депо и прилегающие земли. [World Bank PPP Resource Center · Hong Kong Mass Transit Railway case study](https://ppp.worldbank.org/maximizing-revenue-funding-infrastructure)
- **D** Оператор перечисляет жилые, гостиничные, торговые и деловые функции у одной станции. [MTR > Airport Express stations](https://www.mtr.com.hk/en/customer/services/aestations_kln.html)

#### `modern.transfergallery` · Торговая галерея пересадки / Interchange shopping arcade

`modern.stationmall`

A shopping arcade may widen for dining without making the full complex part of a passenger route.

- **D** Оператор подтверждает встроенную торговую галерею у станции. [MTR > Airport Express stations](https://www.mtr.com.hk/en/customer/services/aestations_kln.html)
- **D** В карточке ELEMENTS отдельно упомянуты магазины, зона питания у остекления и пешеходный мост. [MTR > Shopping Malls](https://www.mtr.com.hk/en/corporate/properties/mtrshopping_centres.html)

#### `modern.transitlink` · Участок пассажирской линии / Passenger link between interchange nodes

`modern.brt` · `modern.peoplemover`

Distinguish a link between nodes from any single boarding place.

- **I** Схема на рис. 25.2 отличает коридоры, регулярные остановки, места пересадки и подвозящие линии. [ITDP · The BRT Planning Guide, 25.2 Basic Concepts](https://brtguide.itdp.org/branch/master/guide/brt-stations/basic-concepts)
- **D** Аэропорт различает межтерминальный поезд, пешеходные связи и автобусные пересадки. [Transfer Between Terminals & Jewel | Changi Airport](https://www.changiairport.com/en/at-changi/transport-and-directions/transferring-between-terminals-jewel.html)

#### `modern.boardingstrip` · Посадочная платформа вдоль коридора / Boarding platform along a busway

`modern.brtstation`

People walking through a stop and those waiting for a ride need different parts of a platform.

- **I** Рисунок 25.1 и перечень элементов станции различают подход, платформу, ожидание, проход и место посадки. [ITDP · The BRT Planning Guide, 25.2 Basic Concepts](https://brtguide.itdp.org/branch/master/guide/brt-stations/basic-concepts)
- **D** Краткое описание системы подтверждает наличие станций вдоль обособленных автобусных полос. [TransMilenio Bus Rapid Transit (BRT) system | Public Private Partnership](https://ppp.worldbank.org/library/transmilenio-bus-rapid-transit-brt-system)

#### `modern.bicyclefloors` · Хранение велосипедов под площадью / Bicycle parking beneath a square

`modern.cycleparking`

A raised square can conceal several bicycle parking levels while retaining patches of daylight.

- **P** Опубликован ситуационный план. В тексте описаны многоуровневая стоянка под площадью и световые атриумы у лестниц. [Bicycle Parking / Ector Hoogstad Architecten | ArchDaily](https://www.archdaily.com/920287/bicycle-parking-ector-hoogstad-architecten?ad_campaign=normal-tag)

#### `modern.terminalgroup` · Группа пассажирских терминалов / Passenger terminal group

`modern.multiterminal`

Show a group of public halls and connections without reconstructing an actual airport.

- **D** Оператор описывает разные способы перемещения между терминальными корпусами. [Transfer Between Terminals & Jewel | Changi Airport](https://www.changiairport.com/en/at-changi/transport-and-directions/transferring-between-terminals-jewel.html)
- **D** Архитектурная публикация приводит другой пример распределения программы терминала между несколькими зданиями. [Estudio Lamela + Rogers Stirk Harbour and Partners · Madrid-Barajas Terminal 4, ArchDaily](https://www.archdaily.com/805964/MADRID-BARAJAS-AIRPORT-TERMINAL-4-ESTUDIO-LAMELA-PLUS-RICHARD-ROGERS-PARTNERSHIP)

#### `modern.gardenmall` · Торговые уровни вокруг крытого сада / Retail levels around a covered garden

`modern.airportcentre`

A multilevel shopping edge can frame a large indoor garden.

- **D** Архитекторы описывают общественный комплекс с многоуровневой торговлей вокруг сада под общим покрытием. [Jewel Changi Airport / Safdie Architects | ArchDaily](https://www.archdaily.com/915688/jewel-changi-airport-safdie-architects)

#### `modern.indoorhillside` · Сад на внутренних террасах / Terraced indoor garden

`modern.indoorforest`

The garden within a larger building has its own changes in walking level.

- **D** В описании Forest Valley названы ярусный сад, прогулочные пути и места отдыха под куполообразным покрытием. [Jewel Changi Airport / Safdie Architects | ArchDaily](https://www.archdaily.com/915688/jewel-changi-airport-safdie-architects)

#### `modern.shortstay` · Короткое пребывание в гостиничном блоке / Short-stay hotel wing

`modern.layoverhotel`

The duration of a booking can change capacity without changing the floor plan.

- **D** В справке о гостинице при общественном комплексе отдельно названы короткая остановка и возможность принять душ. [Jewel Changi Airport · Fact Sheet, April 2026](https://www.changiairport.com/content/dam/jca-project/media/Jewel%20Changi%20Airport%20Fact%20Sheet%20%28Apr%202026%29.pdf#page=1)
- **D** Оператор относит гостиницу в Jewel к общедоступной части комплекса. [Changi Airport Transit Hotels - Singapore Airport Stays](https://www.changiairport.com/en/at-changi/facilities-and-services-directory/transit-hotels.html)

#### `modern.parcelhall` · Зал сортировки отправлений / Parcel handling hall

`modern.airmail`

A distribution shed with offices provides a volume analogy for parcel sorting.

- **D** Оператор описывает сортировку товаров электронной торговли и экспресс-отправлений. [Express & e-commerce handling - SATS](https://www.sats.com.sg/services/air-cargo/cargo-specialised/cargo-express-ecom)
- **S** Разрез и текст архитекторов сопоставляют приёмно-распределительный зал выставочного комплекса с его административной пристройкой. [Cargocenter Frankfurt / Kölling Architekten | ArchDaily](https://www.archdaily.com/342923/cargocenter-frankfurt-kolling-architekten)

#### `modern.coldtransfer` · Холодильные камеры при перевалке / Cold rooms at a transfer hub

`modern.aircool` · `modern.foodcoldstore`

Receiving, holding and storage take different shares of a building according to the length of a stay.

- **D** Архитекторы описывают камеры для разных категорий продовольствия, погрузочный фронт и верхний этаж для персонала. [Fresh&Frozen Logistics Facility | IPA - Architecture and more](https://www.ip-arch.com/en/projects/logistics-and-warehouse-fresh-frozen)
- **D** Авиационный оператор подтверждает специальную обработку грузов с контролем температуры. Внутренний план этого объекта не используется. [dnata · Singapore, cargo services](https://www.dnata.com/en/english/global-network/singapore/)

#### `modern.quayyard` · Причал и поле перевалки грузов / Quay and cargo transfer yard

`modern.containerterminal` · `modern.bulkterminal`

A shared waterside operation can require a gridded yard or a continuous holding area.

- **D** Порт перечисляет терминалы разных грузов и связи с морскими, внутренними водными, железнодорожными и дорожными перевозками. [Terminals | Port of Rotterdam](https://www.portofrotterdam.com/en/logistics/storage-and-transhipment/terminals)
- **D** Для сухих грузов отдельно названы хранение, перегрузка между судами и связь с внутренними районами. [Dry bulk | Port of Rotterdam](https://www.portofrotterdam.com/en/logistics/cargo/dry-bulk)

#### `modern.emptyyard` · Двор порожних контейнеров с мастерской / Empty container yard with a workshop

`modern.containerdepot`

An empty-container depot may combine a large yard with a small repair workspace.

- **D** В перечне услуг депо порожней тары названы временное хранение, очистка, осмотр и ремонт. [Container depots | Port of Rotterdam](https://www.portofrotterdam.com/en/logistics/storage-and-transhipment/container-depots)

### Промышленность, вода и энергия / Industry, water and energy

#### `modern.partsbay` · Участок сборки узлов / Component assembly bay

`modern.componentline` · `modern.motorplant` · `modern.batterypack`

A repeated work bay may produce a component for a different site.

- **R** В подписи к музейному снимку рабочие вручную передают изделие дальше вдоль ряда. [The Henry Ford · Magneto Assembly at the Ford Highland Park Plant, 1913](https://www.thehenryford.org/collections/explore/artifact/31264)
- **D** В сообщении различены отдельные предприятия сборки приводов и тяговых батарей. [Ford F-150 Lightning Truck | Articles | Ford Motor Company](https://corporate.ford.com/articles/products/f-150-lightning/)

#### `modern.assemblyspan` · Перестраиваемый сборочный пролёт / Adaptable final assembly hall

`modern.finalassembly` · `modern.evfactory`

A high, flexible span can accommodate different sequences of assembly.

- **R** Описание снимка фиксирует последовательное объединение узлов в готовый автомобиль. [The Henry Ford · Ford Model T Assembly Line at the Highland Park Plant, 1915](https://www.thehenryford.org/collections/explore/artifact/156416)
- **S** Разрезы и текст о производственном корпусе поясняют повторяемые пролёты, боковые функции и верхний свет. [Production Hall Hettingen / Barkow Leibinger + Regine Leibinger | ArchDaily](https://www.archdaily.com/461530/production-hall-hettingen-barkow-leibinger-frank-barkow-regine-leibinger)
- **D** Ford указывает перенос изделий между рабочими местами без традиционной встроенной в пол линии. [Ford F-150 Lightning Truck | Articles | Ford Motor Company](https://corporate.ford.com/articles/products/f-150-lightning/)

#### `modern.worksgrounds` · Группа взаимосвязанных производств / Integrated industrial grounds

`modern.integratedworks`

An industrial group can incorporate many stages and still rely on outside suppliers.

- **D** Исторический обзор показывает постепенное добавление к комплексу отдельных отраслей и предприятий. [The Henry Ford · Ford Rouge Factory History and Timeline](https://www.thehenryford.org/collections/explore/popular-research-topics/ford-rouge-factory-tour-history-and-timeline)

#### `modern.materialspan` · Продольный корпус обработки материалов / Long industrial processing shed

`modern.automotiveglass` · `modern.steelrolling`

Use the long industrial volume as an analogy across materials. Its internal activity can change.

- **D** Музей описывает каркас, крупные окна и превращения стекольного корпуса в склад и затем место разработки образцов. [The Henry Ford · House of Glass](https://www.thehenryford.org/collections/explore/articles/detail/articles/2016/05/25/house-of-glass)
- **D** В хронологии предприятия отдельно отмечено включение металлургии и проката. [Ford Rouge Factory History and Timeline | The Henry Ford](https://www.thehenryford.org/collections/explore/popular-research-topics/ford-rouge-factory-tour-history-and-timeline)
- **P** Публикация с планами переустройства конкретизирует масштаб унаследованного длинного цеха металлоконструкций. Текущая нарезка относится к новой функции. [Werkspoor Factory / Zecc Architecten | ArchDaily](https://www.archdaily.com/948850/werkspoor-factory-zecc-architecten)

#### `modern.precisionfloor` · Производственный зал с выделенной рабочей средой / Specialised manufacturing floor

`modern.waferfab` · `modern.backendfab` · `modern.toolmaker`

Separate the footprint of the building from the fraction assigned to specialised work.

- **D** Отраслевое описание различает фабрику в целом и специально организованную среду для работы с пластинами. [ASML · How microchips are made](https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made)
- **D** Производитель описывает совмещение корпусирования и проверки в одной фабрике. [TSMC Announces the Opening of Advanced Backend Fab 6, Marking a Milestone in the Expansion of 3DFabric™ System Integration Technology](https://pr.tsmc.com/english/news/3033)
- **D** Поставщик сообщает об отдельных производственных площадках сборки и испытания оборудования в чистых помещениях. [Manufacturing – Teams | Careers at ASML](https://www.asml.com/en/careers/teams/manufacturing)

#### `modern.separatesites` · Площадки распределённого производства / Distributed manufacturing sites

`modern.fabnetwork`

Several sites may share a programme despite having no walkable connection between them.

- **D** Intel отдельно перечисляет места изготовления пластин, сборки и проверки. Число предприятий отличается от числа площадок. [How Many Manufacturing Fabs Does Intel Have?](https://www.intel.com/content/www/us/en/support/articles/000089875/programs/intel-corporation.html)

#### `modern.corporatecourts` · Корпоративный кампус с общим центром / Corporate research and production campus

`modern.researchfactory`

A common meeting place can link office buildings on a larger research campus.

- **D** Компания перечисляет исследования, производство, штаб-квартиру и поддержку на одном кампусе. [ASML Headquarters - Veldhoven, Netherlands | ASML](https://www.asml.com/en/company/about-asml/locations/veldhoven)
- **D** В описании группы офисов указана центральная площадь для встреч и совместной работы. [De ASML campus in Veldhoven | ASML](https://www.asml.com/en/asml-dichtbij/campus)

#### `modern.quotaexchange` · Обмен ресурсами между раздельными площадками / Resource exchange across separate sites

`modern.waterexchange`

Equivalent water allocations can connect distant users through accounts alone.

- **D** Раздел Water Resource Management описывает местное использование восстановленной воды и получение равной квоты водоснабжения в другом районе вместо длинного водовода. [TSMC · Annual Report 2025, Water Resource Management](https://investor.tsmc.com/sites/ir/annual-report/2025/2025%20Annual%20Report.E.pdf#page=85)

#### `modern.watervisitors` · Выставка и занятия о городской воде / Water education and visitor gallery

`modern.watereducation`

An exhibition can explain urban services independently of access to the working facility.

- **D** В сообщении о закрытии центра в 2024 году перечислены экскурсии, экспонаты и занятия рядом с заводом. [NEWater Visitor Centre to close on 31 July 2024 | PUB, Singapore's National Water Agency](https://www.pub.gov.sg/Resources/News-Room/PressReleases/2024/06/NEWater-Visitor-Centre-to-close-on-31-July-2024)
- **PS** План, разрез и пояснение архитекторов показывают возможность наблюдать работу через остекление из общественной части. [Solrødgård Water Treatment Plant / Henning Larsen | ArchDaily](https://www.archdaily.com/923853/solrodgard-water-treatment-plant-henning-larsen)

#### `modern.buriedline` · Подземная линия с боковыми ветвями / Buried collector with branches

`modern.deepcollector`

The section of a gravity-fed collector is conceptual. Its five roles describe a piece of terrain.

- **D** Оператор выделяет глубокую самотечную магистраль, подводящие коллекторы и самостоятельные площадки очистки. [Deep Tunnel Sewerage System | PUB, Singapore's National Water Agency](https://www.pub.gov.sg/Professionals/Requirements/Used-Water/DTSS)

#### `modern.watercover` · Крытое предприятие городской воды / Covered urban water facility

`modern.reclamation` · `modern.industrialwater` · `modern.desalination`

A landscaped surface above a plant is one possible way of combining uses on scarce land.

- **PS** На плане и разрезе показана ландшафтная кровля над очистными сооружениями и проход с видом на закрытые объёмы. [Solrødgård Water Treatment Plant / Henning Larsen | ArchDaily](https://www.archdaily.com/923853/solrodgard-water-treatment-plant-henning-larsen)
- **D** Сингапурский оператор приводит пример опреснения под отдельной озеленённой общественной поверхностью. [Keppel and PUB officially open Keppel Marina East Desalination Plant | PUB, Singapore's National Water Agency](https://www.pub.gov.sg/Resources/News-Room/PressReleases/2021/02/OfficialOpeningofKMEDP)
- **D** В сообщении различены завод повторного использования воды и площадка её первичной регенерации. [NEWater Visitor Centre to close on 31 July 2024 | PUB, Singapore's National Water Agency](https://www.pub.gov.sg/Resources/News-Room/PressReleases/2024/06/NEWater-Visitor-Centre-to-close-on-31-July-2024)

#### `modern.waterfrontpark` · Общественный край водохранилища / Reservoir edge and recreation grounds

`modern.citybarrage`

Only the public edge of a reservoir is represented as recreation space.

- **D** PUB описывает рекреационное значение водохранилища и озеленённую крышу для пикников и запуска воздушных змеев. [Marina Barrage | PUB, Singapore's National Water Agency](https://www.pub.gov.sg/Public/Places-of-Interest/Marina-Barrage/)

#### `modern.solarfield` · Открытое поле солнечных модулей / Open solar array

`modern.floatingsolar` · `modern.solarstorage`

Field repetition can be shared by floating and land-based examples while the supporting surface differs.

- **D** Сингапурское агентство описывает плавучее поле панелей на части водохранилища. [Sembcorp and PUB officially open the Sembcorp Tengeh Floating Solar Farm | PUB, Singapore's National Water Agency](https://www.pub.gov.sg/Resources/News-Room/PressReleases/2021/07/SEMBCORP-AND-PUB-OFFICIALLY-OPEN-THE-SEMBCORP-TENGEH-FLOATING-SOLAR-FARM)
- **R** Подпись к фото Министерства энергетики США подтверждает соседство опытного наземного поля и накопителя. [Success Story—Improving the Interconnection for Solar Energy and Battery Storage | Department of Energy](https://www.energy.gov/cmei/systems/articles/success-story-improving-interconnection-solar-energy-and-battery-storage)

#### `modern.gradedworks` · Промышленный корпус переменной высоты / Industrial hall with a graded roofline

`modern.wasteenergy`

Different working heights can fit under a single changing roofline.

- **I** В схемах PROGRAM и FACADE авторы описывают переход от больших высот к меньшим и различают рабочий зал и административные помещения. [CopenHill | Bjarke Ingels Group](https://big.dk/projects/copenhill-2391)
- **D** Оператор указывает городскую энергетическую функцию и дополнительное рекреационное использование. [About ARC - waste management in Copenhagen](https://a-r-c.dk/english/)

#### `modern.roofslope` · Искусственный склон на промышленном корпусе / Recreational slope on an industrial roof

`modern.recreationplant`

On the same footprint an industrial roof can carry a separate outdoor recreation programme.

- **I** Схемы ALPINE SKIING и THREE PISTS поясняют использование крыши как поверхности со спусками разного наклона. [CopenHill | Bjarke Ingels Group](https://big.dk/projects/copenhill-2391)

### Вычисления и распределённые службы / Computing and distributed services

#### `modern.computingfloor` · Вычислительный корпус и рабочие помещения / Computing building and staff spaces

`modern.owneddata` · `modern.cloud` · `modern.colocation` · `modern.physicsdata` · `modern.researchhpc`

Ownership and service arrangements may vary behind similar large envelopes.

- **D** Обзор различает владение площадкой, размещение чужого оборудования и предоставление облачной услуги. [What is a Data Center? - Cloud Data Center Explained - AWS](https://aws.amazon.com/what-is/data-center/)
- **S** С аксонометрическим разрезом опубликовано описание крыльев университетского центра. Взято только соотношение крупных объёмов. [Data Center ETH Zurich / Penzel Valier | ArchDaily](https://www.archdaily.com/1186404/data-center-eth-zurich-penzel-valier)
- **D** CERN различает новое место вычислений и существующее основное хранилище. [A new data centre at CERN – Home | CERN](https://home.cern/new-data-centre-cern/)
- **D** Национальная лаборатория называет местные способы использования тепла в офисах и во дворе. [High-Performance Computing Data Center Heat Capture and Reuse | Computational Science | NLR](https://www.nlr.gov/computational-science/waste-heat-energy-reuse)

#### `modern.campusaddition` · Расширяемый кампус вычислений / Expandable computing campus

`modern.datacampus` · `modern.colddata` · `modern.milldata`

A new archive, a campus extension and the reuse of industrial land represent different kinds of growth.

- **P** Публикация содержит план кровли и описание нового объёма как части растущего кампуса. Использован только масштаб корпуса. [ZUR3 Data Center / Gruner&Friends | ArchDaily](https://www.archdaily.com/1020733/zur3-data-center-gruner-and-friends)
- **D** Оператор сообщает о планируемом расширении площадки двумя зданиями. [Meta Announces New Expansion to Altoona Campus + New Hardhat in Hand Graduates - Meta Data Centers](https://datacenters.atmeta.com/2021/12/meta-announces-new-expansion-to-altoona-campus-new-hardhat-in-hand-graduates/)
- **D** Описано выделение долговременного хранения внутри уже существующих комплексов. [Under the hood: Facebook’s cold storage system - Engineering at Meta](https://engineering.fb.com/2015/05/04/core-infra/under-the-hood-facebook-s-cold-storage-system/)
- **D** Хронология отмечает покупку бумажного комбината и соседней территории. [Hamina, Finland – Google Data Center Location](https://datacenters.google/locations/hamina-finland/)

#### `modern.heatneighbour` · Соседство источника и получателей тепла / Heat reuse across neighbouring sites

`modern.heatexport`

Distinguish heat used on the same site from a relationship with customers elsewhere.

- **D** Оператор выделяет проект использования тепла за территорией вычислительной площадки. [Hamina, Finland – Google Data Center Location](https://datacenters.google/locations/hamina-finland/)
- **D** Для сравнения приведены способы использования тепла внутри научного комплекса. [High-Performance Computing Data Center Heat Capture and Reuse | Computational Science | NLR](https://www.nlr.gov/computational-science/waste-heat-energy-reuse)

#### `modern.hostedservice` · Встроенное место цифровой службы / Hosted digital service space

`modern.exchange` · `modern.edgecache`

A service may occupy part of another organisation’s building with no distinct external form.

- **D** В обзоре для Кении и Нигерии отдельно описаны точки обмена и размещение копий контента у местных пользователей сети. [Internet Society · Anchoring the African Internet Ecosystem, Executive Summary](https://www.internetsociety.org/wp-content/uploads/2020/06/Anchoring-the-African-Internet-Ecosystem-Lessons-from-Kenya-and-Nigeria.pdf)
- **D** Раздел о совместном размещении подтверждает аренду части общей площадки. [What is a Data Center? - Cloud Data Center Explained - AWS](https://aws.amazon.com/what-is/data-center/)

#### `modern.sciencepartners` · Объединение вычислительных площадок / Federated research computing sites

`modern.sciencegrid`

A research federation can be pictured as separate participant sites at different scales.

- **D** CERN описывает участие многих самостоятельных площадок в общей работе с данными экспериментов. [The Worldwide LHC Computing Grid (WLCG) – Home | CERN](https://home.cern/science/computing/grid/)

#### `modern.submergedunit` · Необитаемый погружаемый модуль / Unoccupied subsea module

`modern.subsea`

Only the external object and surrounding seabed are represented. There is no implied human entry.

- **D** Сообщение об испытании описывает размер порядка грузового контейнера, размещение на дне и последующий подъём. [Microsoft · Project Natick, Northern Isles trial](https://news.microsoft.com/source/features/sustainability/project-natick-underwater-datacenter/)

### Экспедиции и наблюдения / Expeditions and observatories

#### `modern.winterpair` · Два корпуса зимовки с переходом / Paired wintering buildings

`modern.winterstation`

An enclosed link can separate quiet and active uses during winter.

- **P** Публикация ESA с планом прямо называет две башни, крытую связь и разделение шумных и тихих занятий. [European Space Agency · Concordia floor plan](https://www.esa.int/media/concordia-floor-plan)

#### `modern.movingbase` · Перемещаемый ряд жилых и рабочих модулей / Relocatable station modules

`modern.mobilestation`

A wider social unit gives a movable line of modules a shared centre.

- **D** Архитекторы описывают линейное расположение сменных модулей на лыжах и отдельный увеличенный общественный объём. [Halley VI British Antarctic Research Station | Hugh Broughton Architects](https://hbarchitects.co.uk/projects/halley-vi-british-antarctic-research-station)

#### `modern.standalonefieldlab` · Вынесенная полевая обсерватория / Detached field observatory

`modern.airlab`

Unbuilt ground around a small observatory can matter to its scientific purpose.

- **P** Британская антарктическая служба объясняет удаление обсерватории влиянием базы на воздух. План дан без масштаба, внутреннее устройство здесь не перенесено. [Clean Air Sector Laboratory (CASLab) - British Antarctic Survey](https://www.bas.ac.uk/polar-operations/sites-and-facilities/facility/halley/clean-air-sector-laboratory-caslab/)

#### `modern.greenhousepair` · Двухмодульная теплица на платформе / Paired greenhouse units on a platform

`modern.polargreenhouse`

A platform can carry a pair of compact growing modules serving a larger station.

- **D** Раздел Design Overview описывает два стандартных контейнера на наружной платформе. [EDEN ISS · Design Overview](https://www.dlr.de/en/irs/research-transfer/missions-and-projects/eden-iss)

#### `modern.underwaterhabitat` · Обитаемая подводная лаборатория / Crewed underwater laboratory

`modern.aquanaut`

An occupied submerged habitat combines study and everyday living with outside support.

- **P** План и сопровождающее описание университета относят жильё и научную работу к одному корпусу на платформе. [Florida International University · Aquarius Reef Base, Facilities and Vessels](https://environment.fiu.edu/aquarius/working-with-aquarius/facilities-vessels/)
- **D** Участники миссии отдельно упоминают команду в подводном модуле и поддержку с поверхности. [NEEMO 18 Aquanauts Complete Underwater Mission - NASA](https://www.nasa.gov/missions/analog-field-testing/neemo-18-aquanauts-complete-underwater-mission/)

#### `modern.analoguehouse` · Имитатор длительной экспедиции / Long-duration expedition analogue

`modern.marshabitat`

Common space can mediate between private quarters and work during a ground-based simulation.

- **D** В описании проекта названы частные помещения и рабочие места на разных концах с общей серединой и переменными высотами. [BIG, NASA, and ICON Reveal 3D-Printed Research Habitats for Mars | ArchDaily](https://www.archdaily.com/966349/big-nasa-and-icon-reveal-3d-printed-research-habitats-for-mars)
- **D** NASA описывает завершённую длительную имитацию с участниками в наземном экспериментальном жилье. [Voyagers of Mars: The First CHAPEA Crew’s Yearlong Journey - NASA](https://www.nasa.gov/missions/voyagers-of-mars-the-first-chapea-crews-yearlong-journey/)

#### `modern.opticalgroup` · Группа оптических павильонов / Optical observatory group

`modern.opticalarray`

One scientific programme can occupy several distinct observatory buildings.

- **D** ESO различает крупные телескопы с отдельными зданиями и передвижные вспомогательные инструменты, допускающие совместную работу. [Very Large Telescope | ESO](https://www.eso.org/public/teles-instr/paranal-observatory/vlt/)

#### `modern.movingdome` · Обсерватория с подвижным верхом / Observatory with a moving enclosure

`modern.telescopebuilding`

A moving upper enclosure can make use of a tall unbroken internal volume.

- **D** ESO прямо описывает синхронное вращение компактных зданий с основными телескопами VLT. [Very Large Telescope | ESO](https://www.eso.org/public/teles-instr/paranal-observatory/vlt/)
- **D** Для ELT обсерватория отдельно описывает проект вращающейся верхней части купола. [Dome | ELT | ESO](https://elt.eso.org/telescope/dome/)

#### `modern.gardenlodge` · Гостиница смен с крытым садом / Shift workers’ lodge with an indoor garden

`modern.scientificlodge`

A sheltered garden offers a place for shift workers to meet within a partly buried residence.

- **D** В разделе Residencia обсерватория описывает заглублённое Г-образное здание и купол над внутренним садом. [Architecture at ESO | ESO](https://www.eso.org/public/about-eso/architecture/)
- **D** Описание условий проживания перечисляет спальни, питание и укрывающий от пустынного климата сад. [Oasis in the Desert | ESO](https://www.eso.org/public/images/potw2025a/)

#### `modern.dishfield` · Открытое поле радиоантенн / Open radio telescope array

`modern.radioarray`

Separate dishes can act as one scientific instrument while leaving open intervals on the ground.

- **D** Обсерватория объясняет совместную работу разнесённых антенн как единого научного инструмента. [How ALMA Works | ALMA Observatory](https://www.almaobservatory.org/en/about-alma/how-alma-works/)
- **D** Исторический обзор различает первоначальный и позднейший состав поля на высокогорном плато. [ALMA celebrates 10 years of science | ALMA Observatory](https://www.almaobservatory.org/en/announcements/alma-celebrates-10-years-of-science/)

#### `modern.domevisit` · Купольный зал и выставочный подъём / Planetarium dome and rising exhibition walk

`modern.planetarium`

Exhibitions and timed dome shows have different paths and rhythms.

- **D** ESO описывает зрительский зал с наклонным проекционным куполом. [ESO Supernova · Planetarium](https://supernova.eso.org/about/planetarium/?lang=en)
- **D** Раздел выставки описывает движение по спирали между уровнями и возвращение вниз. [Exhibition Area — ESO Supernova](https://supernova.eso.org/your-event/exhibition/?lang=en)

### Космические программы и вещание / Space programmes and broadcasting

#### `modern.verticalbay` · Пролёт для высокой вертикальной сборки / Tall vertical assembly bay

`modern.assemblyhall`

Avoid inserting continuous floors across a bay whose purpose requires vertical clearance.

- **D** NASA обозначает вертикальную сборку как назначение большого корпуса и выделяет высокие пролёты. [Vehicle Assembly Building - NASA](https://www.nasa.gov/kennedy/partnerships/vehicleassemblybuilding/)

#### `modern.missiongallery` · Командный зал с наблюдательской галереей / Operations room with a viewing gallery

`modern.flightcontrol`

A separate viewing space can survive a change from working room to museum.

- **D** Рассказ о реставрации в разделе Visitors Viewing Area описывает отделённое остеклением место для гостей и последующие музейные посещения. [Apollo Mission Control Center Restoration - NASA](https://www.nasa.gov/johnson/history/apollo-mcc-restoration/)

#### `modern.distantstations` · Разнесённые комплексы дальней связи / Geographically distributed communication sites

`modern.groundnetwork`

The spatial scale changes between an antenna group and a network of distant complexes.

- **D** NASA различает несколько самостоятельных комплексов и несколько крупных антенн на каждой площадке. [Where is the DSN Located? - NASA](https://www.nasa.gov/directorates/somd/space-communications-navigation-program/dsn-complexes/)
- **D** Учебный обзор объясняет географическое разделение комплексов дальней связи. [Chapter 18: Deep Space Network - NASA Science](https://science.nasa.gov/learn/basics-of-space-flight/chapter18-1/)

#### `modern.orbitgroup` · Станция из связанных обитаемых объёмов / Connected orbital habitat modules

`modern.orbitalstation`

Connecting volumes relate orbital modules without requiring a terrestrial floor orientation.

- **D** В обзоре NASA отдельно названы жилые, исследовательские и связывающие узловые модули. [What Is the International Space Station? - NASA](https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-the-international-space-station/)
- **D** Справка NASA сообщает о доставке крупных частей станции серией сборочных полётов. [International Space Station Facts and Figures - NASA](https://www.nasa.gov/international-space-station/space-station-facts-and-figures/)

#### `modern.orbitroom` · Научный модуль внутри орбитальной станции / Laboratory within an orbital station

`modern.orbitallab`

A laboratory can add workspaces to a larger habitat without duplicating all its living spaces.

- **D** ESA описывает цилиндрический объём с компактными местами для нескольких экспериментов. [Inside the Columbus laboratory](https://www.esa.int/articles/inside-the-columbus-laboratory)
- **D** NASA показывает лабораторию как присоединённую часть станции. [Columbus Laboratory Module - NASA](https://www.nasa.gov/international-space-station/columbus-laboratory-module/)

#### `modern.broadcastwork` · Редакция и студии в одном здании / Newsroom and broadcast studios

`modern.broadcast`

Studios can be adjacent to a newsroom while occupying their own smaller enclosed volumes.

- **D** Реестровая запись различает офисы, студии и историческую отделку здания BBC. [Broadcasting House, Non Civil Parish - 1265570 | Historic England](https://historicengland.org.uk/listing/the-list/list-entry/1265570)
- **I** Проект сопровождается диаграммой. Авторы описывают общий зал редакции и соседство небольших студий в обновлённом комплексе. [BBC New Broadcasting House / HOK & MacCormac Jamieson Prichard + Sheppard Robson | ArchDaily](https://www.archdaily.com/391150/bbc-new-broadcasting-house)

#### `modern.lookoutmast` · Башня с общественным обзорным ярусом / Broadcast tower with an observation level

`modern.broadcasttower`

The occupied viewing level accounts for only part of the height of a broadcasting tower.

- **D** История башни связывает её создание с радиовещанием и отдельно описывает верхний объём с обзорными площадками и рестораном. [History | CN Tower](https://www.cntower.ca/history)

### Спорт / Sports

#### `modern.venuepark` · Спортивный парк после крупных соревнований / Sports park after a major event

`modern.gamespark`

The routes of a sports park can outlast temporary event venues and seating.

- **D** Оператор перечисляет действующие после Игр постоянные арены и жильё на месте спортивной деревни. [Celebrating a Memorable ten years for the Park | Queen Elizabeth Olympic Park](https://www.queenelizabetholympicpark.co.uk/our-stories/celebrating-memorable-ten-years-park)
- **D** В описании переустройства части парка спортивный центр после соревнований выступает как один из входов в ансамбль. [Lee Valley Hockey and Tennis Centre / Stanton Williams | ArchDaily](https://www.archdaily.com/518441/lee-valley-hockey-and-tennis-centre-stanton-williams)

#### `modern.trackbowl` · Крытый трек с используемой серединой / Indoor cycling track with a usable infield

`modern.velodrome`

An indoor cycling loop can surround an infield used for other events.

- **D** Авторы лондонского велодрома изначально различали ежедневное и событийное использование здания и описывают общую кровлю. [London 2012 Velodrome – Sport – Hopkins Architects](https://www.hopkins.co.uk/projects/sport/london-2012-velodrome/)
- **D** Оператор указывает возможность проводить выставки и встречи, включая использование центра трека. [Lee Valley VeloPark | Queen Elizabeth Olympic Park](https://www.queenelizabetholympicpark.co.uk/venues/lee-valley-velopark)
- **P** В австралийском примере опубликован план покрытия и описана многоцелевая площадка в центре дорожки. [Anna Meares Velodrome / Cox Architecture | ArchDaily](https://www.archdaily.com/878979/anna-meares-velodrome-cox-architecture)

#### `modern.poolstands` · Бассейны с временным зрительским расширением / Aquatic hall with temporary seating wings

`modern.aquaticscentre`

Removing temporary stands can change the sides of a swimming hall while its pools remain in use.

- **D** В описании различены чаши, постоянный зал под волнообразной крышей и временные зрительские места по обеим сторонам. [The Concrete Centre · Aquatics Centre, London](https://www.concretecentre.com/Case-Studies/Aquatics-Centre%2C-London.aspx)
- **S** Опубликован поперечный разрез для последующего использования. Привязка к режиму после Игр следует из подписи к чертежу. [Zaha Hadid Architects · London Aquatics Centre, Cross Section (Legacy Mode), ArchDaily](https://www.archdaily.com/161116/london-aquatics-centre-for-2012-summer-olympics-zaha-hadid-architects/5015551128ba0d02f0000de2-london-aquatics-centre-for-2012-summer-olympics-zaha-hadid-architects-cross-section-legacy-mode)
