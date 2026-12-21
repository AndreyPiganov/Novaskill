import { Header } from './ui'
import { ArrowDown } from 'lucide-react'
import { useRef } from 'react'
import { Team, Decision } from './Team'
import { Traffic, Evening, Funnel, Speed } from './Overview'
import s from './report.module.css'

export function App() {
  const decision = useRef<HTMLDetailsElement>(null)
  function showDecision() {
    if (!decision.current) return
    decision.current.open = true
    decision.current.querySelector('summary')?.focus({ preventScroll: true })
    decision.current.scrollIntoView({ block: 'start' })
  }
  return (
    <div id="overview">
      <Header />
      <main className="container">
        <div className={s.intro}>
          <div>
            <h1>Собственный отдел продаж</h1>
            <p>Рекомендуем поэтапный переход. Начните с 7 менеджеров в смене и усильте вечерние часы.</p>
          </div>
          <button className="primary" onClick={showDecision} aria-controls="decision">
            Показать рекомендацию <ArrowDown />
          </button>
        </div>
        <div className={s.grid}>
          <Traffic />
          <Evening />
        </div>
        <div className={s.reverse}>
          <Speed />
          <Funnel />
        </div>
        <Team />
        <Decision ref={decision} />
      </main>
      <footer className={'container ' + s.footer}>
        NovaSkill · Июнь — август 2026 · Условные данные CRM, телефонии и платформы курса
      </footer>
    </div>
  )
}
