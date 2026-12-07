const wiki = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`

/** Example pages from each country's number 1 lists (the build reads one per year, or per decade for the UK). */
export const PAGE_LINKS = [
  { label: 'UK Singles Chart number ones (by decade)', href: wiki('List of UK Singles Chart number ones of the 2000s') },
  { label: 'Irish number-one singles (by year)', href: wiki('List of number-one singles of 2000 (Ireland)') },
  { label: 'Billboard Hot 100 number ones (by year)', href: wiki('List of Billboard Hot 100 number ones of 2000') },
  { label: 'Canadian number-one singles (by year)', href: wiki('List of Canadian Hot 100 number-one singles of 2010') },
  { label: 'Australian number-one singles (by year)', href: wiki('List of number-one singles of 2000 (Australia)') },
]
