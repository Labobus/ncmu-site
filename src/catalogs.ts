export const catalogs = {
  technologies: 'technologies',
  research: 'research',
  projects: 'projects',
  publications: 'publications',
  patents: 'patents',
  team: 'team',
  equipment: 'infrastructure',
  partners: 'partners',
  news: 'news',
} as const;

export type Catalog = keyof typeof catalogs;
