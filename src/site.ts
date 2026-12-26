import { getCollection, type CollectionEntry } from 'astro:content';
import { catalogs, type Catalog } from './catalogs';

export type Material = CollectionEntry<Catalog>;
const visible = ({ data }: Material | CollectionEntry<'sections'>) =>
  import.meta.env.DEV || !data.draft;

export function slug({ id }: { id: string }) {
  return id.split('/')[1];
}

export function href(entry: Material) {
  return '/' + catalogs[entry.collection] + '/' + slug(entry) + '/';
}

export async function sections(locale = 'ru') {
  const entries = await getCollection('sections', entry =>
    entry.id.startsWith(locale + '/') && visible(entry));
  return entries.sort((a, b) => a.data.order - b.data.order)
    .map(entry => ({ entry, slug: slug(entry) }));
}

export async function materials<C extends Catalog>(name: C, locale = 'ru') {
  const entries = await getCollection(name, entry => entry.id.startsWith(locale + '/') && visible(entry));
  return entries.sort((a, b) => {
    const byDate = (b.data.date ?? '').localeCompare(a.data.date ?? '');
    const byOrder = a.data.order - b.data.order;
    return (['news', 'publications', 'patents'].includes(name) ? byDate || byOrder : byOrder)
      || a.id.localeCompare(b.id);
  });
}

// Строим обе стороны каждой связи один раз при генерации маршрутов.
export async function detailPages(locale = 'ru') {
  const names = Object.keys(catalogs) as Catalog[];
  const all = (await Promise.all(names.map(name => getCollection(name)))).flat();
  const index = new Map(all.map(entry => [entry.collection + ':' + entry.id, entry]));
  const related = new Map<Material, Set<Material>>();
  for (const entry of all) related.set(entry, new Set());
  for (const entry of all) {
    const { data } = entry;
    const refs = [
      ...('team' in data ? data.team : []),
      ...('technologies' in data ? data.technologies : []),
      ...('research' in data ? data.research : []),
      ...('projects' in data ? data.projects : []),
    ];
    for (const ref of refs) {
      const key = ref.collection + ':' + ref.id;
      const target = index.get(key);
      if (!target || target.id.split('/')[0] !== entry.id.split('/')[0])
        throw new Error(entry.filePath + ': неверная ссылка на ' + key);
      if (!data.draft && target.data.draft)
        throw new Error(entry.filePath + ': ссылка на черновик ' + key);
      if (visible(entry) && visible(target)) {
        related.get(entry)!.add(target);
        related.get(target)!.add(entry);
      }
    }
  }
  const parents = await sections(locale);
  return all.filter(entry => entry.id.startsWith(locale + '/') && visible(entry)).map(entry => {
    const section = catalogs[entry.collection];
    const parent = parents.find(item => item.slug === section);
    if (!parent) throw new Error('Нет доступного раздела /' + section + '/ для ' + entry.id);
    return {
      params: { slug: section, id: slug(entry) },
      props: { entry, parent: parent.entry.data.title, related: [...related.get(entry)!] },
    };
  });
}

export function filterData(entry: Material) {
  if (entry.collection !== 'projects' && entry.collection !== 'publications') return;
  const data = entry.data;
  return JSON.stringify({
    direction: data.research.map(ref => ref.id),
    type: 'type' in data ? [data.type] : data.categories,
    year: data.date ? [data.date.slice(0, 4)] : [],
  });
}
