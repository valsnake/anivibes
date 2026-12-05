function runtimeSummary(anime) {
  let minutes = 0;
  let partial = false;
  for (const part of anime.parts) {
    if (part.status !== 'released' && part.status !== 'ongoing') continue;
    const count = part.status === 'ongoing' ? part.episodesAired
      : part.episodes || part.episodesAired || (part.type === 'movie' ? 1 : 0);
    if (!count) {
      partial = true;
      continue;
    }
    if (part.totalMinutes != null && part.status === 'released') minutes += part.totalMinutes;
    else if (part.minutes > 0) minutes += part.minutes * count;
    else partial = true;
  }
  return { minutes, partial };
}

const sortOptions = {
  '': 'Исходный порядок',
  name: 'По названию',
  'year-desc': 'Сначала новые',
  'year-asc': 'Сначала старые',
  'duration-asc': 'Сначала короткие',
  'duration-desc': 'Сначала длинные'
};

function sortAnime(list, order = '') {
  const result = [...list];
  const byTitle = (a, b) => a.title.localeCompare(b.title, 'ru', { numeric: true });
  if (order === 'name') return result.sort(byTitle);
  if (order === 'year-asc' || order === 'year-desc') {
    const direction = order === 'year-desc' ? -1 : 1;
    return result.sort((a, b) => {
      if (!a.year || !b.year) return a.year ? -1 : b.year ? 1 : byTitle(a, b);
      return direction * (a.year - b.year) || byTitle(a, b);
    });
  }
  if (order === 'duration-asc' || order === 'duration-desc') {
    const direction = order === 'duration-desc' ? -1 : 1;
    return result.sort((a, b) => {
      const first = runtimeSummary(a);
      const second = runtimeSummary(b);
      const knownFirst = first.minutes > 0 && !first.partial;
      const knownSecond = second.minutes > 0 && !second.partial;
      if (knownFirst !== knownSecond) return knownFirst ? -1 : 1;
      return (knownFirst ? direction * (first.minutes - second.minutes) : 0) || byTitle(a, b);
    });
  }
  return result;
}

