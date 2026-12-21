import { Header } from './ui'
import { Traffic, Evening, Funnel, Speed } from './Overview'
import s from './report.module.css'

export function App() {
  return (
    <div id="overview">
      <Header />
      <main className="container">
        <div className={s.intro}>
          <div>
            <h1>Собственный отдел продаж</h1>
            <p>Рекомендуем поэтапный переход. Начните с 7 менеджеров в смене и усильте вечерние часы.</p>
          </div>
        </div>
        <div className={s.grid}>
          <Traffic />
          <Evening />
        </div>
        <div className={s.reverse}>
          <Speed />
          <Funnel />
        </div>
      </main>
      <footer className={'container ' + s.footer}>
        NovaSkill · Июнь — август 2026 · Условные данные CRM, телефонии и платформы курса
      </footer>
    </div>
  )
}
