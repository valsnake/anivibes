function normalizeSearch(value = '') {
  return String(value).toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
}

function matchesSearch(anime, query) {
  const value = normalizeSearch(query);
  const titles = [anime.title, anime.originalTitle, ...(anime.aliases || [])];
  return !value || titles.some((title) => normalizeSearch(title || '').includes(value));
}

function searchSuggestions(list, query) {
  const value = normalizeSearch(query);
  if (!value) return [];
  const rank = (anime) => {
    const title = normalizeSearch(anime.title);
    if (title === value) return 0;
    if (title.startsWith(value)) return 1;
    return 2;
  };
  return list.filter((anime) => matchesSearch(anime, value))
    .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title, 'ru'))
    .slice(0, 5);
}
