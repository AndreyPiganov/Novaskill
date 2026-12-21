import { headers, reportTitle, inboxTitle, listSheets, textRow, type Sheets } from '../src/sheets.ts'

const recommendation =
  'NovaSkill стоит поэтапно переходить к собственному отделу продаж. За лето поток тёплых контактов вырос на 91,3%, а число горячих заявок удвоилось. При медиане первого касания 8 ч 40 мин начните с вечерних смен, когда приходит 64% контактов. Для графика 5/2 нужны 10 менеджеров и ещё двое для подмены, на время пилота и запусков сохраните поддержку подрядчика.'

type Values = { values?: string[][] }
export function summary(url: string, bot: string, time: string) {
  return [
    ['NovaSkill', 'Собственный отдел продаж'],
    ['Интерактивный отчёт', url],
    ['Исходный код', 'https://github.com/AndreyPiganov/Novaskill'],
    ['Рекомендация', recommendation],
    ['Время работы', time],
    ['Инструменты', 'OpenAI Codex, навык unslop (Damir Sokolovsky)'],
    ['Telegram-бот', 'https://t.me/' + bot],
  ]
}

const read = (api: Sheets, title: string, range = '') =>
  api<Values>(
    '/values/' +
      encodeURIComponent("'" + title.replaceAll("'", "''") + "'" + range) +
      '?valueRenderOption=FORMULA',
  )

function layout(sheetId: number, wide: boolean) {
  const range = { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 2 }
  return [
    {
      updateSheetProperties: {
        properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
        fields: 'gridProperties.frozenRowCount',
      },
    },
    ...[212, wide ? 620 : 360].map((pixelSize, index) => ({
      updateDimensionProperties: {
        range: { sheetId, dimension: 'COLUMNS', startIndex: index, endIndex: index + 1 },
        properties: { pixelSize },
        fields: 'pixelSize',
      },
    })),
    {
      repeatCell: {
        range: { ...range, endRowIndex: wide ? 7 : 1 },
        cell: { userEnteredFormat: { wrapStrategy: 'WRAP', verticalAlignment: 'MIDDLE' } },
        fields: 'userEnteredFormat(wrapStrategy,verticalAlignment)',
      },
    },
    {
      repeatCell: {
        range,
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.14, green: 0.33, blue: 0.84 },
            textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat)',
      },
    },
    {
      autoResizeDimensions: {
        dimensions: { sheetId, dimension: 'ROWS', startIndex: 0, endIndex: wide ? 7 : 1 },
      },
    },
  ]
}

export async function initialize(api: Sheets, report: string[][]) {
  let sheets = await listSheets(api)
  const changes: unknown[] = []
  for (const [index, title] of [reportTitle, inboxTitle].entries()) {
    const existing = sheets.find((s) => s.title === title)
    if (existing) {
      if (index === 0 && existing.index !== 0)
        changes.push({
          updateSheetProperties: {
            properties: { sheetId: existing.sheetId, index: 0 },
            fields: 'index',
          },
        })
    } else if (
      index === 0 &&
      sheets.length === 1 &&
      sheets[0].title !== inboxTitle &&
      !(await read(api, sheets[0].title)).values?.length
    ) {
      changes.push({
        updateSheetProperties: { properties: { sheetId: sheets[0].sheetId, title }, fields: 'title' },
      })
    } else {
      changes.push({ addSheet: { properties: { title, index } } })
    }
  }
  if (changes.length) {
    await api(':batchUpdate', { requests: changes })
    sheets = await listSheets(api)
  }
  const requests: unknown[] = []
  for (const [title, rows] of [
    [reportTitle, report],
    [inboxTitle, [headers]],
  ] as const) {
    const sheet = sheets.find((s) => s.title === title)
    if (!sheet) throw new Error('Проверьте названия листов')
    const current = (await read(api, title, '!A1:B' + rows.length)).values
    if (current?.length) {
      if (title === inboxTitle && headers.some((label, i) => current[0]?.[i] !== label))
        throw new Error('На листе «Задача 2» уже есть данные с другими заголовками. Проверьте таблицу.')
      if (title === reportTitle)
        console.log('Лист «Задание №1» уже заполнен. Проверьте ссылки и время вручную.')
      continue
    }
    requests.push(
      {
        updateCells: {
          start: { sheetId: sheet.sheetId, rowIndex: 0, columnIndex: 0 },
          rows: rows.map((row) => ({
            values: textRow(row).values.map((cell) => {
              const uri = cell.userEnteredValue.stringValue
              return uri.startsWith('https://')
                ? { ...cell, userEnteredFormat: { textFormat: { link: { uri } } } }
                : cell
            }),
          })),
          fields: 'userEnteredValue,userEnteredFormat.textFormat.link',
        },
      },
      ...layout(sheet.sheetId, title === reportTitle),
    )
  }
  if (requests.length) await api(':batchUpdate', { requests })
}
