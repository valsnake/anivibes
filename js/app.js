const page = document.currentScript.dataset.page;
const scriptBase = document.currentScript.src;
const pageScripts = {
  selection: ['search-model.js', 'anime-model.js', 'filters.js', 'navigation.js', 'storage.js', 'anime-card.js', 'script.js', 'search.js'],
  catalog: ['search-model.js', 'anime-model.js', 'filters.js', 'navigation.js', 'storage.js', 'anime-card.js', 'script.js', 'catalog.js', 'search.js'],
  anime: ['search-model.js', 'anime-model.js', 'filters.js', 'navigation.js', 'storage.js', 'script.js', 'anime-parts.js', 'anime.js', 'search.js']
};

function loadScript(name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(name, scriptBase).href;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load ' + name));
    document.head.append(script);
  });
}

function validateCatalog(data) {
  if (!Array.isArray(data) || data.length === 0) throw new Error('Empty catalog');
  const ids = new Set();
  const keys = ['genre', 'type', 'mood', 'duration', 'theme', 'production', 'era', 'composition', 'partState'];
  for (const anime of data) {
    if (!anime || typeof anime.id !== 'string' || ids.has(anime.id)
      || typeof anime.title !== 'string' || typeof anime.description !== 'string'
      || typeof anime.poster !== 'string' || typeof anime.type !== 'string'
      || typeof anime.genre !== 'string' || !Number.isInteger(anime.year)
      || !anime.filters || !Array.isArray(anime.parts) || anime.parts.length === 0) {
      throw new Error('Invalid anime record');
    }
    ids.add(anime.id);
    for (const key of keys) {
      if (!Array.isArray(anime.filters[key]) || !anime.filters[key].every((value) => typeof value === 'string')) {
        throw new Error('Invalid filters');
      }
    }
    for (const part of anime.parts) {
      if (!part || typeof part.id !== 'string' || typeof part.title !== 'string'
        || typeof part.sourceUrl !== 'string' || !['series', 'movie', 'ova', 'ona', 'special'].includes(part.type)
        || !['released', 'ongoing', 'anons'].includes(part.status)) throw new Error('Invalid release');
    }
  }
}

async function startApp() {
  const main = document.querySelector('main');
  main.hidden = true;
  const status = document.createElement('p');
  status.className = 'container data-status glass';
  status.setAttribute('role', 'status');
  status.textContent = 'Загружаем каталог…';
  main.before(status);
  try {
    const response = await fetch('data/anime.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Catalog HTTP ' + response.status);
    const data = await response.json();
    validateCatalog(data);
    window.animeList = data;
    for (const script of pageScripts[page]) await loadScript(script);
    main.hidden = false;
    status.remove();
    if (page === 'selection' && window.location.hash === '#selection-results') {
      document.querySelector('#selection-results').scrollIntoView();
    } else if (page === 'catalog' && window.location.hash === '#catalog-grid') {
      document.querySelector('#catalog-grid').scrollIntoView();
    }
  } catch (error) {
    console.error('Catalog loading failed:', error);
    status.textContent = 'Каталог не загрузился. Обнови страницу или попробуй позже.';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'button button--outline';
    retry.textContent = 'Повторить';
    retry.addEventListener('click', () => window.location.reload());
    status.append(retry);
  }
}

startApp();
