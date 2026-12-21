import type { ReactNode } from 'react'
import { CalendarDays } from 'lucide-react'
import s from './ui.module.css'

export function Header() {
  return (
    <header className={s.header}>
      <div className={'container ' + s.bar}>
        <a className={s.brand} href="#overview">
          <img src="/nova.svg" width="32" height="28" alt="" />
          NovaSkill
        </a>
        <nav aria-label="Разделы отчёта">
          <a href="#overview">Обзор</a>
          <a href="#funnel">Воронка</a>
          <a href="#team">Команда</a>
        </nav>
        <span className={s.date}>
          <CalendarDays />
          Июнь — август 2026
        </span>
      </div>
    </header>
  )
}

export function Tabs({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: string[]
  value: number
  onChange: (index: number) => void
}) {
  return (
    <div role="group" aria-label={label} className={s.tabs}>
      {options.map((name, i) => (
        <button type="button" key={name} onClick={() => onChange(i)} aria-pressed={i === value}>
          {name}
        </button>
      ))}
    </div>
  )
}

export function Panel({
  title,
  control,
  children,
  id,
}: {
  title: string
  control?: ReactNode
  children: ReactNode
  id?: string
}) {
  return (
    <section id={id} aria-label={title} className={s.panel}>
      <div className={s.top}>
        <h2>{title}</h2>
        {control}
      </div>
      {children}
    </section>
  )
}
