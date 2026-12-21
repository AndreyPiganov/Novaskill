export const months = [
  { name: 'Июнь', reference: 'июню', warm: 92, hot: 9 },
  { name: 'Июль', reference: 'июлю', warm: 127, hot: 14 },
  { name: 'Август', reference: 'августу', warm: 176, hot: 18 },
]
export const launch = { average: 420, peak: 690, hotPeak: 86, days: 2 }
export const evening = { start: 18.5, end: 22.5, share: 64 }
export const response = { medianMinutes: 520, quarterHour: 6, threeHours: 34, automatic: 65 }
export const contractor = {
  staff: 12,
  shift: 9.2,
  calls: 96,
  messages: 118,
  phoneMinutes: 128,
  activity: 6.2,
}
export const funnel = [
  { label: 'Входящий поток', warm: 100, hot: 100 },
  { label: 'Начали диалог', warm: 64, hot: 82 },
  { label: 'Оформили заказ или внесли деньги', warm: 18, hot: 61 },
  { label: 'Полностью оплатили за 14 дней', warm: 7, hot: 43 },
]
export const workload = { hours: 48, shiftHours: 7, days: 7, reserve: 0.2 }
export const required = Math.ceil(workload.hours / workload.shiftHours)

export function staffFor(shift: number, workdays: 5 | 6) {
  return Math.ceil((shift * workload.days) / workdays)
}

export function simulate(shift: number) {
  if (!Number.isInteger(shift) || shift < 1 || shift > 15)
    throw new RangeError('Размер смены от 1 до 15')
  const capacity = shift * workload.shiftHours
  const staff = staffFor(shift, 5)
  return {
    hours: workload.hours / shift,
    percent: (workload.hours / capacity) * 100,
    delta: capacity - workload.hours,
    capacity,
    staff,
    withReserve: Math.ceil(staff * (1 + workload.reserve)),
    status: shift < required ? 'Дефицит' : shift === required ? 'Баланс' : 'Резерв',
  }
}

export const baseline = simulate(required)
export const growth = (current: number, previous: number) => (current / previous - 1) * 100
export const format = (n: number, digits = 1) =>
  n.toLocaleString('ru-RU', { maximumFractionDigits: digits })
export const duration = (minutes: number) => Math.floor(minutes / 60) + ' ч ' + (minutes % 60) + ' мин'
export function clock(hours: number) {
  return (
    String(Math.floor(hours)).padStart(2, '0') +
    ':' +
    String(Math.round((hours % 1) * 60)).padStart(2, '0')
  )
}
export const recommendation =
  'NovaSkill стоит поэтапно переходить к собственному отделу продаж. С июня по август число тёплых контактов выросло на 91,3%, а горячих заявок стало вдвое больше. При медиане первого касания 8 часов 40 минут начните с усиления вечерних смен, когда приходит 64% контактов. Наберите 10 менеджеров на график 5/2, предусмотрите ещё двоих для подмены и сохраните поддержку подрядчика на время пилота и запусков.'
