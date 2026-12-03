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
    const selected = lists[kind].includes(anime.id);
    let label = selected ? 'Снять отметку просмотра' : 'Отметить как просмотренное';
    if (kind === 'saved') label = selected ? 'Убрать из отложенного' : 'Добавить в отложенное';
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', label + ': ' + anime.title);
    button.title = label;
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

function createCatalogCard(anime, filters, from = 'catalog') {
  const card = document.createElement('article');
  card.className = 'catalog-card glass clickable-card';

  const poster = document.createElement('img');
  poster.className = 'catalog-card__poster';
  poster.src = anime.poster;
  poster.alt = 'Обложка аниме «' + anime.title + '»';
  poster.width = 300;
  poster.height = 400;

  const title = document.createElement(from === 'results' ? 'h3' : 'h2');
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
  detailsLink.href = createPageUrl('anime.html', filters, { id: anime.id, from });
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

