import { useState, type Ref } from 'react'
import { ChevronDown, Minus, Plus } from 'lucide-react'
import {
  baseline,
  contractor,
  format,
  required,
  simulate,
  staffFor,
  workload,
  recommendation,
} from './analytics'
import { Panel } from './ui'
import s from './team.module.css'

const performance = [
  ['В штате', contractor.staff],
  ['В смене в среднем', format(contractor.shift)],
  ['Попыток звонка', contractor.calls],
  ['Сообщений', contractor.messages],
  ['Телефон с учётом гудков', contractor.phoneMinutes + ' мин'],
  ['Активность', format(contractor.activity) + ' ч'],
]

export function Team() {
  const [count, setCount] = useState(required)
  const model = simulate(count)
  return (
    <div id="team" className={s.team}>
      <Panel title="Команда подрядчика">
        <dl className={s.people}>
          {performance.slice(0, 2).map(([label, n]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
        <h3>На менеджера за день</h3>
        <dl className={s.stats}>
          {performance.slice(2).map(([label, n]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel
        title="Расчёт своего штата"
        control={
          <span role="status" className={s.status} data-state={model.status}>
            {model.status}
          </span>
        }
      >
        <div className={s.controls}>
          <label htmlFor="shift">Менеджеров в смене</label>
          <div>
            <button
              disabled={count === 1}
              onClick={() => setCount(count - 1)}
              aria-label="Убрать менеджера"
            >
              <Minus />
            </button>
            <output htmlFor="shift">{count}</output>
            <button
              disabled={count === 15}
              onClick={() => setCount(count + 1)}
              aria-label="Добавить менеджера"
            >
              <Plus />
            </button>
          </div>
        </div>
        <input
          id="shift"
          className={s.range}
          type="range"
          min="1"
          max="15"
          value={count}
          onChange={(e) => setCount(e.target.valueAsNumber)}
        />
        <dl className={s.results} aria-live="polite">
          <div>
            <dt>На человека</dt>
            <dd>{format(model.hours, 2)} ч</dd>
          </div>
          <div>
            <dt>Загрузка</dt>
            <dd>{format(model.percent)}%</dd>
          </div>
          <div>
            <dt>Штат 5/2</dt>
            <dd>{model.staff}</dd>
          </div>
          <div>
            <dt>С резервом</dt>
            <dd>{model.withReserve}</dd>
          </div>
        </dl>
        <p className={s.explain}>
          Команде доступно {model.capacity} ч в день, нужно {workload.hours} ч.{' '}
          {model.delta < 0 ? 'Не хватает' : 'Свободно'} {Math.abs(model.delta)} ч.
        </p>
        <details className={s.info}>
          <summary>
            Как устроен расчёт <ChevronDown />
          </summary>
          <p>
            На текущий поток нужно 48 полезных часов в день. Делим на 7 часов одного менеджера и получаем
            6,86. Округляем вверх до {required}. Меньше — дефицит, больше — резерв.
          </p>
          <p>
            Отдел работает 7 дней в неделю. При 6 сменах на человека нужно минимум{' '}
            {staffFor(required, 6)} сотрудников, при 5/2 — {baseline.staff}. Для выбранного сценария
            умножаем размер смены на 7 и делим на 5 с округлением вверх.
          </p>
          <p>
            Допускаем 20% сверх базового штата на отпуска, болезни и пики. Сколько дополнительных часов
            потребуется в дни запусков, пока неизвестно.
          </p>
        </details>
      </Panel>
    </div>
  )
}

export function Decision({ ref }: { ref: Ref<HTMLDetailsElement> }) {
  return (
    <details ref={ref} id="decision" className={s.decision}>
      <summary>
        <span>Рекомендация</span> <ChevronDown />
      </summary>
      <p>{recommendation}</p>
      <ol>
        <li>
          <h3>Перехватить вечерний поток</h3>Провести пилот с 18:30 до 22:30. В первую очередь передавать
          менеджерам горячие заявки.
        </li>
        <li>
          <h3>Сравнить результаты</h3>Сопоставить медиану первого касания, долю ответов за 15 минут и
          полные оплаты за 14 дней по каждому сегменту с показателями подрядчика.
        </li>
        <li>
          <h3>Расширить команду</h3>Переносить оставшийся поток, если ответы ускорились, а конверсия не
          снизилась. Отдельно измерить нагрузку в дни запуска.
        </li>
      </ol>
    </details>
  )
}
