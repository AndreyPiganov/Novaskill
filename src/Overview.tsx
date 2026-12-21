import { lazy, Suspense, useState } from 'react'
import { ArrowUpRight, Clock3 } from 'lucide-react'
import { clock, duration, evening, format, funnel, growth, launch, months, response } from './analytics'
import { Panel, Tabs } from './ui'
import s from './report.module.css'

const Trend = lazy(() => import('./Trend'))

export function Traffic() {
  const [month, select] = useState(2)
  const current = months[month],
    previous = months[month - 1]
  return (
    <Panel
      title="Динамика обращений"
      control={
        <Tabs label="Месяц" options={months.map((m) => m.name)} value={month} onChange={select} />
      }
    >
      <div className={s.metrics} aria-live="polite">
        {(['warm', 'hot'] as const).map((key) => (
          <div key={key}>
            <span className={s.legend}>{key === 'warm' ? 'Тёплые контакты' : 'Горячие заявки'}</span>
            <div className={s.figure}>
              <strong>{current[key]}</strong>
              {previous && (
                <span className={s.change}>
                  <ArrowUpRight />
                  {format(growth(current[key], previous[key]))}%
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className={s.basis}>
        В среднем за день{previous ? ' · рост к ' + previous.reference : ' · первый месяц наблюдения'}
      </div>
      <figure
        className={s.chart}
        aria-label={months
          .map((m) => m.name + ' — ' + m.warm + ' тёплых, ' + m.hot + ' горячих')
          .join('. ')}
      >
        <Suspense fallback={<p>Загрузка графика…</p>}>
          <Trend selected={month} />
        </Suspense>
      </figure>
      <p className={s.ratio}>
        Тёплых контактов на одну горячую заявку — <b>{format(current.warm / current.hot)}</b>
      </p>
    </Panel>
  )
}

export function Evening() {
  return (
    <Panel
      title="Вечерний пик"
      control={
        <span className={s.time}>
          <Clock3 />
          {clock(evening.start)}–{clock(evening.end)}
        </span>
      }
    >
      <div className={s.dial}>
        <svg viewBox="0 0 240 240" aria-hidden="true">
          {Array.from({ length: 96 }, (_, i) => {
            const active = i / 4 >= evening.start && i / 4 < evening.end
            return (
              <line
                key={i}
                x1={120}
                x2={120}
                y1={active ? 4 : 8}
                y2={active ? 32 : i % 4 === 0 ? 28 : 21}
                stroke={active ? '#2454d6' : i % 4 === 0 ? '#8895a9' : '#d4dae4'}
                strokeWidth={active ? 4 : 2.5}
                transform={'rotate(' + i * 3.75 + ' 120 120)'}
              />
            )
          })}
          {['00', '06', '12', '18'].map((t, i) => (
            <text
              key={t}
              textAnchor="middle"
              x={[120, 199, 120, 41][i]}
              y={[45, 124, 202, 124][i]}
              fill="#656f7f"
              fontSize="13"
            >
              {t}
            </text>
          ))}
        </svg>
        <div>
          <strong>{evening.share}%</strong>контактов
        </div>
      </div>
      <div className={s.launch}>
        <h3>Контакты в дни запуска</h3>
        <p>За день · пик длится около {launch.days} дней</p>
        <dl>
          {[
            [launch.average, 'в среднем'],
            [launch.peak, 'максимум'],
            [launch.hotPeak, 'пик заявок'],
          ].map(([n, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  )
}

export function Speed() {
  return (
    <Panel title="Скорость ответа">
      <strong className={s.median}>{duration(response.medianMinutes)}</strong>
      <p className={s.muted}>Медиана первого касания</p>
      <dl className={s.speed}>
        {[
          ['Ответ за 15 минут', response.quarterHour],
          ['За 3 рабочих часа', response.threeHours],
          ['Сначала отвечает автоматика', response.automatic],
        ].map(([label, n]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{n}%</dd>
            <dd aria-hidden="true" className={s.track}>
              <span style={{ width: n + '%' }} />
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

export function Funnel() {
  const [segment, select] = useState(0)
  const key = segment === 0 ? 'warm' : 'hot'
  return (
    <Panel
      id="funnel"
      title="Воронка продаж"
      control={
        <Tabs label="Тип обращений" options={['Тёплые', 'Горячие']} value={segment} onChange={select} />
      }
    >
      <p className={s.muted}>Из 100 {segment === 0 ? 'тёплых контактов' : 'горячих заявок'}</p>
      <ol className={s.funnel} aria-live="polite">
        {funnel.map(({ label, ...values }) => (
          <li key={label}>
            <span>{label}</span>
            <div className={s.track}>
              <span style={{ width: values[key] + '%' }} />
            </div>
            <b>{values[key]}%</b>
          </li>
        ))}
      </ol>
      <p className={s.ratio}>
        До полной оплаты доходят <b>{funnel[3][key]} из 100</b> за 14 дней
      </p>
    </Panel>
  )
}
