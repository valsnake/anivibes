function createCatalogCard(anime, filters) {
  const card = document.createElement('article');
  card.className = 'catalog-card glass';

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
  detailsLink.className = 'catalog-card__details button button--outline';
  detailsLink.href = createPageUrl('anime.html', filters, { id: anime.id, from: 'catalog' });
  detailsLink.textContent = 'Подробнее';
  detailsLink.setAttribute('aria-label', 'Подробнее об аниме «' + anime.title + '»');

  const genre = document.createElement('p');
  genre.className = 'catalog-card__genre';
  genre.textContent = anime.genre;

  const copy = document.createElement('div');
  copy.className = 'catalog-card__copy';
  copy.append(title, meta, description, genre, detailsLink);
  card.append(poster, copy);
  return card;
}

function renderCatalog(list, filters) {
  const grid = document.querySelector('#catalog-grid');
  grid.replaceChildren();

  for (const anime of list) {
    grid.append(createCatalogCard(anime, filters));
  }

  document.querySelector('#catalog-count').textContent = 'Найдено: ' + list.length + ' из ' + animeList.length;
  document.querySelector('#catalog-empty').hidden = list.length > 0;
}

const catalogFilters = document.querySelector('#catalog-filters');

if (catalogFilters) {
  const catalogSearch = document.querySelector('#site-search');
  catalogSearch.value = readFiltersFromUrl().q;
  createFilterFields(
    catalogFilters,
    animeList,
    catalogFilters.querySelector('.selection-tools')
  );
  restoreFilterValues(catalogFilters, readFiltersFromUrl());

  function readCatalogFilters() {
    return { ...getFilterValues(catalogFilters), q: catalogSearch.value.trim() };
  }

  function updateCatalog() {
    const filters = readCatalogFilters();
    const matches = filterAnime(animeList, filters);
    renderCatalog(matches, filters);
    history.replaceState(null, '', createPageUrl('catalog.html', filters));
  }

  catalogFilters.addEventListener('change', updateCatalog);
  catalogSearch.addEventListener('input', updateCatalog);

  document.querySelector('#reset-catalog').addEventListener('click', () => {
    resetFilterValues(catalogFilters);
    catalogSearch.value = '';
    updateCatalog();
  });

  updateCatalog();
}
