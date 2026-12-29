'use strict';
(()=>{
  const $=key=>document.getElementById(key);
  const all=selector=>[...document.querySelectorAll(selector)];
  const translated=all('[data-ru]').map(e=>[e,e.textContent,e.dataset.ru]);
  const url=new URL(location.href);
  const preferred=url.searchParams.get('lang')||navigator.language||'en';
  let ru=preferred.toLowerCase().startsWith('ru'),selected=0,version='ferry',app='codex';
  const rows=[
    ['cups','The Road of Two Bowls','Дорога двух чаш'],
    ['ford','The Salt Bend Archive','Архив Соляной излучины'],
    ['bell','The Bell That Still Rings','Колокол всё ещё звонит']
  ];
  const t=(a,b)=>ru?b:a;
  const play=name=>'play/'+name+'.html?lang='+t('en','ru');
  const toggle=(attr,value)=>all('[data-'+attr+']').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset[attr]===value)));
  function slide(){
    const [key,en,russian]=rows[selected],title=t(en,russian);
    $('slide').textContent=String(1+selected).padStart(2,'0');
    $('worldLabel').textContent=title;
    $('worldPicture').alt=title;
    $('worldPicture').src='img/'+key+'.png';
    for(const id of ['art','open','worldLabel'])$(id).href=play(key);
    $('open').setAttribute('aria-label',t('Explore in 3D','Открыть мир в 3D')+' · '+title);
  }
  function change(){
    toggle('case',version);
    const lang=t('en','ru'),[base,more,bank,ferry]=window.examples[lang];
    const river=version==='ferry';
    $('plain').textContent=base;
    $('extra').textContent=more;$('extra').hidden=!river;
    $('pair').alt=river?ferry:bank;
    $('pair').src='img/'+version+'.png';
    $('places').textContent=river?t('2 places · crossing','2 места · переправа'):t('1 place · riverbank','1 место · берег');
    $('consequence').textContent=river?
      t('The archive stays in use. Carrying books adds a crossing, a landing and a walkable path to the water.',
        'Архив сохраняет своё назначение. Для перевозки книг появляются переправа, настил и доступный спуск к воде.'):
      t('The river shapes the bank. Copying books calls for desks and shelves. There is no reason to build a crossing.',
        'Река задаёт рельеф берега. Для работы с рукописями нужны столы и полки. Повода строить переправу пока нет.');
    $('caseLink').href=$('pairLink').href=play(version+'-'+lang);
    $('prose').href='examples/'+version+'-'+lang+'.txt';
    $('evidence').href='examples/'+version+'-'+lang+'.json';
  }
  function instructions(){
    toggle('app',app);
    const local=app==='local',client=app==='codex'?'Codex':'Claude Code';
    $('install').textContent=local?'node skill/strataweft-2/scripts/world.js demo --out tour.html':'python install.py '+app;
    $('requirements').textContent=local?
      t('Run in the extracted folder with Node.js 18 or later. No npm packages are needed.',
        'В каталоге распакованного комплекта выполните команду с Node.js 18 или новее. Зависимостей npm нет.'):
      t('For a first install, run this in the extracted folder. Use Python 3.10+ for setup and Node.js 18+ to generate worlds.',
        'Для первой установки выполните команду в распакованной папке. Установщику нужен Python 3.10+, генератору — Node.js 18+.');
    $('use').textContent=local?
      t('Open tour.html in a browser. Use a fresh file name for the next run.',
        'Откройте tour.html в браузере. При повторном запуске укажите новое имя файла.'):
      t('In a new '+client+' session, try “Use strataweft-2. I want to create a game world. The last machine is revered as a god. Start with the story.”',
        'В новом сеансе '+client+' напишите «Используй strataweft-2. Я хочу создать мир для игры. Последнюю машину почитают как бога. Начни с истории».');
    $('manual').href='https://github.com/Fokusnikd/strataweft/blob/v2.2.0/docs/guide'+t('','.ru')+'.md';
    $('feedback').textContent='';
  }
  function language(){
    document.documentElement.lang=t('en','ru');
    document.title=t('Strataweft · From a story to a 3D world','Strataweft · От истории к миру в 3D');
    toggle('lang',document.documentElement.lang);
    translated.forEach(([item,en,russian])=>item.textContent=t(en,russian));
    all('[data-play]').forEach(a=>a.href=play(a.dataset.play));
    $('prev').setAttribute('aria-label',t('Previous world','Предыдущий мир'));
    $('next').setAttribute('aria-label',t('Next world','Следующий мир'));
    $('copyCode').setAttribute('aria-label',t('Copy command','Копировать команду'));
    slide();change();instructions();
  }
  $('next').onclick=()=>{selected=(selected+1)%rows.length;slide()};
  $('prev').onclick=()=>{selected=(selected+rows.length-1)%rows.length;slide()};
  all('[data-lang]').forEach(el=>el.onclick=()=>{
    ru=el.dataset.lang==='ru';
    language();
    if(['http:','https:'].includes(location.protocol)){
      const updated=new URL(location.href);
      updated.searchParams.set('lang',el.dataset.lang);
      history.replaceState(null,'',updated);
    }
  });
  all('[data-case]').forEach(el=>el.onclick=()=>{version=el.dataset.case;change()});
  all('[data-app]').forEach(el=>el.onclick=()=>{app=el.dataset.app;instructions()});
  $('copyCode').onclick=async()=>{
    try{
      await navigator.clipboard.writeText($('install').textContent);
      $('feedback').textContent=t('Copied','Скопировано');
    }catch{
      const range=document.createRange();range.selectNodeContents($('install'));
      const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
      $('feedback').textContent=t('Selected · Ctrl+C / ⌘C','Выделено · Ctrl+C / ⌘C');
    }
  };
  language();
})();
