function createCatalogActions(anime) {
  const group = document.createElement('div');
  group.className = 'catalog-library-actions';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Мои списки: ' + anime.title);
  for (const kind of ['saved', 'watched']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-library-button';
    button.dataset.catalogAction = kind;
    button.dataset.animeId = anime.id;
    const icon = document.createElement('img');
    icon.src = 'assets/icons/' + (kind === 'saved' ? 'bookmark' : 'check') + '.svg';
    icon.alt = '';
    icon.width = 20;
    icon.height = 20;
    button.append(icon);
    group.append(button);
  }
  return group;
}

function createCatalogCard(anime, filters) {
  const card = document.createElement('article');
  card.className = 'catalog-card glass clickable-card';

  const poster = document.createElement('img');
  poster.className = 'catalog-card__poster';
  poster.src = anime.poster;
  poster.alt = 'Обложка аниме «' + anime.title + '»';
  poster.width = 300;
  poster.height = 400;

  const title = document.createElement('h2');
  title.className = 'catalog-card__title';
  title.textContent = anime.title;

  const meta = document.createElement('p');
  meta.className = 'catalog-card__meta';
  meta.textContent = anime.type + ' · ' + anime.year;

  const description = document.createElement('p');
  description.className = 'catalog-card__description';
  description.textContent = anime.shortDescription || anime.description;

  const detailsLink = document.createElement('a');
  detailsLink.className = 'catalog-card__details button button--outline card-details-link';
  detailsLink.href = createPageUrl('anime.html', filters, { id: anime.id, from: 'catalog' });
  detailsLink.textContent = 'Подробнее';
  detailsLink.setAttribute('aria-label', 'Подробнее об аниме «' + anime.title + '»');
  const arrow = document.createElement('img');
  arrow.src = 'assets/icons/chevron-right.svg';
  arrow.alt = '';
  arrow.width = 18;
  arrow.height = 18;
  detailsLink.append(arrow);

  const genre = document.createElement('p');
  genre.className = 'catalog-card__genre';
  genre.textContent = anime.genre;

  const copy = document.createElement('div');
  copy.className = 'catalog-card__copy';
  const footer = document.createElement('div');
  footer.className = 'catalog-card__footer';
  footer.append(detailsLink, createCatalogActions(anime));
  copy.append(title, meta, description, genre, footer);
  card.append(poster, copy);
  return card;
}

function renderCatalog(list, filters, total) {
  const grid = document.querySelector('#catalog-grid');
  grid.replaceChildren();

  for (const anime of list) {
    grid.append(createCatalogCard(anime, filters));
  }

  document.querySelector('#catalog-count').textContent = 'Найдено: ' + list.length + ' из ' + total;
  document.querySelector('#catalog-empty').hidden = list.length > 0;
}

function updateCatalogLibrary() {
  for (const button of document.querySelectorAll('[data-catalog-action]')) {
    const kind = button.dataset.catalogAction;
    const anime = animeList.find((item) => item.id === button.dataset.animeId);
    const selected = lists[kind].includes(anime.id);
    let label = selected ? 'Снять отметку просмотра' : 'Отметить как просмотренное';
    if (kind === 'saved') label = selected ? 'Убрать из отложенного' : 'Добавить в отложенное';
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', label + ': ' + anime.title);
    button.title = label;
  }
  document.querySelector('[data-library-count="all"]').textContent = animeList.length;
  for (const kind of ['saved', 'watched']) {
    document.querySelector('[data-library-count="' + kind + '"]').textContent = lists[kind].length;
  }
  const notice = document.querySelector('#catalog-storage-status');
  notice.textContent = storageMessage;
  notice.hidden = storageMessage === '';
}

const catalogFilters = document.querySelector('#catalog-filters');

if (catalogFilters) {
  const catalogSearch = document.querySelector('#site-search');
  let catalogView = readFiltersFromUrl().list;
  catalogSearch.value = readFiltersFromUrl().q;
  createFilterFields(
    catalogFilters,
    animeList,
    catalogFilters.querySelector('.selection-tools')
  );
  restoreFilterValues(catalogFilters, readFiltersFromUrl());

  function readCatalogFilters() {
    return { ...getFilterValues(catalogFilters), q: catalogSearch.value.trim(), list: catalogView };
  }

  function updateCatalog() {
    const filters = readCatalogFilters();
    const library = filterLibrary(animeList, catalogView);
    const matches = filterAnime(library, filters);
    renderCatalog(matches, filters, library.length);
    for (const button of document.querySelectorAll('[data-library-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.libraryView === catalogView));
    }
    const emptyLibrary = catalogView !== '' && library.length === 0;
    let emptyTitle = 'Ничего не нашлось';
    if (emptyLibrary) {
      emptyTitle = catalogView === 'saved' ? 'В отложенном пока пусто' : 'Просмотренных аниме пока нет';
    }
    document.querySelector('#catalog-empty-title').textContent = emptyTitle;
    document.querySelector('#catalog-empty-text').textContent = emptyLibrary
      ? 'Добавляйте аниме в этот список с помощью кнопок на карточках.'
      : 'Попробуйте изменить запрос или убрать некоторые фильтры.';
    document.querySelector('#reset-catalog-empty').textContent = emptyLibrary ? 'Показать весь каталог' : 'Сбросить условия';
    updateCatalogLibrary();
    history.replaceState(null, '', createPageUrl('catalog.html', filters));
  }

  catalogFilters.addEventListener('change', updateCatalog);
  catalogSearch.addEventListener('input', updateCatalog);

  function resetCatalog(clearList = false) {
    resetFilterValues(catalogFilters);
    catalogSearch.value = '';
    if (clearList) catalogView = '';
    updateCatalog();
  }

  document.querySelector('#reset-catalog').addEventListener('click', () => resetCatalog());
  document.querySelector('#reset-catalog-empty').addEventListener('click', () => {
    resetCatalog(catalogView !== '' && filterLibrary(animeList, catalogView).length === 0);
  });
  for (const button of document.querySelectorAll('[data-library-view]')) {
    button.addEventListener('click', () => {
      catalogView = button.dataset.libraryView;
      document.querySelector('#catalog-library-status').textContent = '';
      updateCatalog();
    });
  }
  const grid = document.querySelector('#catalog-grid');
  grid.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-catalog-action]');
    if (!button) return;
    const kind = button.dataset.catalogAction;
    const anime = animeList.find((item) => item.id === button.dataset.animeId);
    if (kind === 'saved') toggleSaved(anime.id);
    else toggleWatched(anime.id);
    updateCatalog();
    const selected = lists[kind].includes(anime.id);
    let message = selected ? 'Отмечено как просмотренное' : 'Отметка просмотра снята';
    if (kind === 'saved') message = selected ? 'Добавлено в отложенное' : 'Убрано из отложенного';
    document.querySelector('#catalog-library-status').textContent = message + ': ' + anime.title;
    const nextButton = [...grid.querySelectorAll('[data-catalog-action]')]
      .find((item) => item.dataset.animeId === anime.id && item.dataset.catalogAction === kind);
    (nextButton || document.querySelector('[data-library-view][aria-pressed="true"]')).focus();
  });

  function refreshCatalogLists() {
    const latest = readLists();
    lists.saved = latest.saved;
    lists.watched = latest.watched;
    updateCatalog();
  }
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refreshCatalogLists();
  });
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) refreshCatalogLists();
  });

  updateCatalog();
}
