import { describe, expect, it } from 'vitest'
import { wikitextToHtml } from './wikitext'
import { parseChartPage } from './parseChart'

const US = `{| class="wikitable"
! width=31|{{abbr|No.|Hot 100 consecutive No.1}}
!align="center"|Issue date
!align="center"|Song
!align="center"|Artist(s)
!align="center"|{{abbr|Ref.|References}}
|-
| bgcolor=#EDEAE0 align=center rowspan=2|710
|align="center"|January 6
|align="center" rowspan="2"|"[[Another Day in Paradise]]"
|align="center" rowspan="2"|[[Phil Collins]]
|align="center"|<ref>{{cite web|url=https://example.org|title=January 6, 1990}}</ref>
|-
|align="center"|January 13
|align="center"|<ref>{{cite web|url=https://example.org|title=x}}</ref>
|-
| rowspan=1|711
|January 20 || "[[How Am I Supposed to Live Without You|How Am I Supposed to Live Without You]]" || [[Michael Bolton]] ||
|}`

describe('wikitextToHtml', () => {
  it('turns a Billboard-style table into rows the chart parser understands', () => {
    expect(parseChartPage(wikitextToHtml(US), 1990)).toEqual([
      { weekStart: '1989-12-31', weeksAtNumber1: 2, title: 'Another Day in Paradise', artist: 'Phil Collins' },
      { weekStart: '1990-01-14', weeksAtNumber1: 1, title: 'How Am I Supposed to Live Without You', artist: 'Michael Bolton' },
    ])
  })

  it('reads UK-style rows: row header number, dts dates, weeks column', () => {
    const uk = `{|class="wikitable plainrowheaders sortable"
|-
!scope=col|{{Abbr|No.|Number}}
!scope=col|Artist{{#tag:ref|Given by the OCC.<ref name="x">{{cite web|title=t}}</ref>|group=nb}}
!scope=col|Single<ref group="nb" name="all"/>
!scope=col|Record label
!scope=col|Week ending date<ref group="nb" name="all"/>
!scope=col|Weeks at<br/>number one
|-class="unsortable"
!scope=row style="text-align:center;" colspan=6 bgcolor=#F2F2F2|{{anchor|2000}}{{sort|843.1|2000}}
|-
!scope=row style="text-align:center;"|844
| [[Westlife]]||"[[I Have a Dream (song)#Westlife version|I Have a Dream]]"
|[[RCA Records|RCA]]||{{dts|format=dmy|1999|12|25}}||align="center"|4
|}`
    expect(parseChartPage(wikitextToHtml(uk))).toEqual([
      { weekStart: '1999-12-19', weeksAtNumber1: 4, title: 'I Have a Dream', artist: 'Westlife' },
    ])
  })

  it('handles double A-side slashes, apostrophe templates and rows starting with ||', () => {
    const html = wikitextToHtml(`{| class="wikitable"
! Week ending !! Artist !! Single
|-
| 30 January 1982 || [[Kraftwerk]]|| "[[Das Model|The Model]]"{{\\}}"[[Computer Love (song)|Computer Love]]"
|-
| 6 November 1999 || [[Five (band)|Five]]||"[[Keep on Movin' (5ive song)|Keep on Movin{{'-}}]]"
|-
| 15 November 2003
|| [[Busted (band)|Busted]]||"[[Crashed the Wedding]]"
|}`)
    expect(parseChartPage(html).map((r) => `${r.title} | ${r.artist}`)).toEqual([
      'The Model / Computer Love | Kraftwerk',
      "Keep on Movin' | Five",
      'Crashed the Wedding | Busted',
    ])
  })

  it('reads decade pages: year from the heading, one row per week under a spanned weeks cell', () => {
    const html = wikitextToHtml(`==1990==
{| class="wikitable"
!Date
!Artist
!Single
!Weeks at number one
|-
|6 January
|rowspan="2"|[[The B-52's]]
|rowspan="2"|"[[Love Shack]]"
|rowspan="2"|2
|-
|13 January
|-
|20 January
|[[Phil Collins]]
|"[[Another Day in Paradise]]"
|1
|}`)
    expect(parseChartPage(html)).toEqual([
      { weekStart: '1989-12-31', weeksAtNumber1: 2, title: 'Love Shack', artist: "The B-52's" },
      { weekStart: '1990-01-14', weeksAtNumber1: 1, title: 'Another Day in Paradise', artist: 'Phil Collins' },
    ])
  })

  it('keeps headers, drops references and nested templates', () => {
    const html = wikitextToHtml(`{| class="wikitable"\n! Week ending !! Single !! Artist\n|-\n| {{dts|5 January}} || "Song{{efn|note {{small|x}}}}" || [[A (band)|A]]\n|}`)
    expect(html).toContain('<th>Week ending</th><th>Single</th><th>Artist</th>')
    expect(html).toContain('<td>5 January</td><td>&quot;Song&quot;</td><td>A</td>'.replace(/&quot;/g, '"'))
  })
})
