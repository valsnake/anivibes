function renderCatalog(list, filters, total, limit) {
  const grid = document.querySelector('#catalog-grid');
  grid.replaceChildren();

  for (const anime of list.slice(0, limit)) {
    grid.append(createCatalogCard(anime, { ...filters, limit }));
  }

  document.querySelector('#catalog-count').textContent = 'Найдено: ' + list.length + ' из ' + total;
  document.querySelector('#catalog-empty').hidden = list.length > 0;
  document.querySelector('#shown-count').textContent = 'Показано: ' + Math.min(limit, list.length) + ' из ' + list.length;
  document.querySelector('#catalog-pagination').hidden = list.length === 0;
  document.querySelector('#load-more').hidden = limit >= list.length;
}

function updateCatalogLibrary() {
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
  const catalogSort = document.querySelector('[name="sort"]');
  const loadMore = document.querySelector('#load-more');
  let catalogView = readFiltersFromUrl().list;
  let catalogLimit = readSelectionLimit();
  for (const [value, label] of Object.entries(sortOptions)) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    catalogSort.append(option);
  }
  catalogSort.value = readFiltersFromUrl().sort;
  catalogSearch.value = readFiltersFromUrl().q;
  createFilterFields(
    catalogFilters,
    animeList,
    catalogFilters.querySelector('.selection-tools')
  );
  restoreFilterValues(catalogFilters, readFiltersFromUrl());

  function readCatalogFilters() {
    return { ...getFilterValues(catalogFilters), q: catalogSearch.value.trim(), list: catalogView, sort: catalogSort.value };
  }

  function updateCatalog(resetLimit = false) {
    if (resetLimit) catalogLimit = 8;
    const filters = readCatalogFilters();
    const library = filterLibrary(animeList, catalogView);
    const matches = sortAnime(filterAnime(library, filters), filters.sort);
    renderCatalog(matches, filters, library.length, catalogLimit);
    document.querySelector('#catalog-sort-note').hidden = !filters.sort.startsWith('duration-');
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
    history.replaceState(null, '', createPageUrl('catalog.html', filters, { limit: catalogLimit }) + window.location.hash);
  }

  catalogFilters.addEventListener('change', () => updateCatalog(true));
  catalogSearch.addEventListener('input', () => updateCatalog(true));
  catalogSort.addEventListener('change', () => updateCatalog(true));

  loadMore.addEventListener('click', () => {
    const previousCount = grid.children.length;
    catalogLimit = Math.min(catalogLimit + 8, animeList.length);
    updateCatalog();
    const nextCard = grid.children[previousCount];
    if (nextCard) {
      nextCard.querySelector('.card-details-link').focus({ preventScroll: true });
      nextCard.scrollIntoView({ block: 'nearest' });
    }
  });

  function resetCatalog(clearList = false) {
    resetFilterValues(catalogFilters);
    catalogSearch.value = '';
    catalogSort.value = '';
    if (clearList) catalogView = '';
    updateCatalog(true);
  }

  document.querySelector('#reset-catalog').addEventListener('click', () => resetCatalog());
  document.querySelector('#reset-catalog-empty').addEventListener('click', () => {
    resetCatalog(catalogView !== '' && filterLibrary(animeList, catalogView).length === 0);
  });
  for (const button of document.querySelectorAll('[data-library-view]')) {
    button.addEventListener('click', () => {
      catalogView = button.dataset.libraryView;
      document.querySelector('#catalog-library-status').textContent = '';
      updateCatalog(true);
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
