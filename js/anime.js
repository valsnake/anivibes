const params = new URLSearchParams(window.location.search);
const animeId = params.get('id');
let anime = animeList.find((item) => item.id === animeId);
const filters = readFiltersFromUrl();
const fromCatalog = params.get('from') === 'catalog';
const fromResults = params.get('from') === 'results';
const backLink = document.querySelector('#back-link');
const saveButton = document.querySelector('#detail-save-anime');
const watchButton = document.querySelector('#detail-watch-anime');
const status = document.querySelector('#detail-selection-status');
const shown = new Set(anime ? [anime.id] : []);

function formatRuntime(anime) {
  const runtime = runtimeSummary(anime);
  if (!runtime.minutes) return 'Длительность уточняется';
  const hours = Math.floor(runtime.minutes / 60);
  const minutes = runtime.minutes % 60;
  const duration = hours > 0
    ? hours + ' ч' + (minutes > 0 ? ' ' + minutes + ' мин' : '')
    : minutes + ' мин';
  return (runtime.partial ? 'Не менее ' : '≈ ') + duration;
}

function formatPartsCount(count) {
  const lastTwo = count % 100;
  const last = count % 10;
  let word = 'выпусков';
  if (lastTwo < 11 || lastTwo > 14) {
    if (last === 1) word = 'выпуск';
    else if (last >= 2 && last <= 4) word = 'выпуска';
  }
  return count + ' ' + word;
}

function updateDetailButtons() {
  const saved = lists.saved.includes(anime.id);
  const watched = lists.watched.includes(anime.id);
  saveButton.setAttribute('aria-pressed', String(saved));
  watchButton.setAttribute('aria-pressed', String(watched));
  saveButton.title = saved ? 'Убрать из отложенного' : 'Добавить в отложенное';
  watchButton.title = watched ? 'Снять отметку просмотра' : 'Отметить как просмотренное';
  saveButton.setAttribute('aria-label', saveButton.title + ': ' + anime.title);
  watchButton.setAttribute('aria-label', watchButton.title + ': ' + anime.title);
  document.querySelector('#anime-library').setAttribute('aria-label', 'Мои списки: ' + anime.title);
}

function renderAnimeDetails() {
  backLink.href = fromCatalog
    ? createPageUrl('catalog.html', filters, { limit: readSelectionLimit() }) + '#catalog-grid'
    : createPageUrl('index.html', filters, { id: anime ? anime.id : '', ...(fromResults ? { limit: readSelectionLimit() } : {}) })
      + (fromResults ? '#selection-results' : '');
  document.querySelector('#back-label').textContent = fromCatalog ? 'К каталогу' : fromResults ? 'К результатам подбора' : 'К подбору';
  document.querySelector('#anime-details').hidden = !anime;
  document.querySelector('#anime-not-found').hidden = Boolean(anime);
  document.querySelector('#parts-section').hidden = !anime;
  document.querySelector('#anime-sources-section').hidden = !anime;
  if (!anime) {
    document.title = 'Аниме не найдено — ANIVIBES';
    return;
  }

  const poster = document.querySelector('#anime-poster');
  poster.src = anime.poster;
  poster.alt = 'Обложка аниме «' + anime.title + '»';
  document.querySelector('#anime-title').textContent = anime.title;
  document.querySelector('#anime-meta').textContent = anime.type + ' · ' + anime.year
    + (anime.parts.length > 1 ? ' · ' + formatPartsCount(anime.parts.length) : '');
  const tags = document.querySelector('#anime-genre');
  tags.replaceChildren();
  for (const key of ['genre', 'mood']) {
    for (const value of anime.filters[key]) {
      const tag = document.createElement('li');
      tag.className = key === 'mood' ? 'tag tag--mood' : 'tag';
      tag.textContent = value;
      tags.append(tag);
    }
  }
  document.querySelector('#anime-description').textContent = anime.description;
  const themes = document.querySelector('#anime-themes');
  themes.textContent = 'Тематика: ' + anime.filters.theme.join(' · ');
  themes.hidden = anime.filters.theme.length === 0;
  const reasons = filterKeys.map((key) => filters[key]).filter(Boolean);
  document.querySelector('#why-section').hidden = reasons.length === 0
    || filterAnime([anime], filters).length === 0;
  document.querySelector('#why-text').textContent = reasons.join(' · ');
  document.querySelector('#anime-runtime').textContent = formatRuntime(anime);
  document.querySelector('#anime-production').textContent = anime.filters.production.join(' · ');
  document.title = anime.title + ' — ANIVIBES';
  document.querySelector('meta[name="description"]').content = anime.description;
  updateDetailButtons();
  renderParts(anime);
}

document.querySelector('#detail-another').addEventListener('click', () => {
  if (!anime) return;
  const candidates = filterLibrary(filterAnime(animeList, filters), filters.list)
    .filter((item) => item.id !== anime.id && !lists.watched.includes(item.id));
  if (candidates.length === 0) {
    status.textContent = 'Других непросмотренных вариантов по этим условиям пока нет.';
    return;
  }
  let nextAnime = getRandomAnime(candidates, shown);
  if (nextAnime === null) {
    shown.clear();
    shown.add(anime.id);
    nextAnime = getRandomAnime(candidates, shown);
  }
  anime = nextAnime;
  shown.add(anime.id);
  history.replaceState(null, '', createPageUrl('anime.html', filters, {
    id: anime.id,
    from: fromCatalog ? 'catalog' : fromResults ? 'results' : 'selection',
    ...((fromCatalog || fromResults) ? { limit: readSelectionLimit() } : {})
  }));
  renderAnimeDetails();
  status.textContent = storageMessage || 'Новый вариант: ' + anime.title;
});

saveButton.addEventListener('click', () => {
  if (!anime) return;
  toggleSaved(anime.id);
  updateDetailButtons();
  status.textContent = storageMessage || (lists.saved.includes(anime.id)
    ? 'Добавлено в отложенное: ' : 'Убрано из отложенного: ') + anime.title;
});

watchButton.addEventListener('click', () => {
  if (!anime) return;
  toggleWatched(anime.id);
  updateDetailButtons();
  status.textContent = storageMessage || (lists.watched.includes(anime.id)
    ? 'Отмечено как просмотренное: ' : 'Снята отметка просмотра: ') + anime.title;
});

renderAnimeDetails();
status.textContent = storageMessage;
