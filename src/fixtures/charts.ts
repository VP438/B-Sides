import type { ChartData } from '../data/charts'

/**
 * Hand-made chart subset for unit tests. Umbrella and Killing in the Name match the real UK chart;
 * the "Fixture" songs are made up to test country switching and ranking.
 */
export const chartsFixture: ChartData = {
  UK: [
    { weekStart: '2007-05-20', weeksAtNumber1: 1, title: 'Fixture May Song', artist: 'Fixture Act' },
    { weekStart: '2007-05-27', weeksAtNumber1: 10, title: 'Umbrella', artist: 'Rihanna featuring Jay-Z' },
    { weekStart: '2007-08-05', weeksAtNumber1: 2, title: 'Fixture August Song', artist: 'Fixture Act' },
    { weekStart: '2008-03-02', weeksAtNumber1: 4, title: 'Fixture 2008 Song', artist: 'Fixture Band' },
    { weekStart: '2009-12-13', weeksAtNumber1: 1, title: 'Fixture X Factor Song', artist: 'Fixture Winner' },
    { weekStart: '2009-12-20', weeksAtNumber1: 1, title: 'Killing in the Name', artist: 'Rage Against the Machine' },
    { weekStart: '2010-03-07', weeksAtNumber1: 6, title: 'Fixture UK-only 2010 Song', artist: 'Fixture Band' },
    { weekStart: '2011-01-02', weeksAtNumber1: 3, title: 'Fixture 2011 UK Song', artist: 'Fixture Band' },
    { weekStart: '2006-02-05', weeksAtNumber1: 2, title: 'Fixture 2006 Song', artist: 'Fixture Duo' },
    { weekStart: '2005-02-06', weeksAtNumber1: 2, title: 'Fixture 2005 Song', artist: 'Fixture Duo' },
    { weekStart: '2004-04-04', weeksAtNumber1: 3, title: 'Fixture 2004 Song', artist: 'Fixture Duo' },
  ],
  AU: [
    { weekStart: '2009-06-07', weeksAtNumber1: 5, title: 'Fixture AU-only 2009 Song', artist: 'Fixture Aussie' },
    { weekStart: '2010-07-04', weeksAtNumber1: 7, title: 'Fixture AU 2010 Song', artist: 'Fixture Aussie' },
    { weekStart: '2010-12-19', weeksAtNumber1: 2, title: 'Fixture AU Christmas Song', artist: 'Fixture Aussie' },
  ],
  US: [
    { weekStart: '2009-12-13', weeksAtNumber1: 3, title: 'Fixture US Christmas Song', artist: 'Fixture Star' },
  ],
}
