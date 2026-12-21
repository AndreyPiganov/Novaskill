// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { Team } from '../src/Team'

it('пересчитывает смену и штат без изменения показателей подрядчика', () => {
  const ui = render(<Team />)
  const results = ui.getByRole('region', { name: 'Расчёт своего штата' })
  const provider = ui.getByRole('region', { name: 'Команда подрядчика' })
  const before = provider.textContent
  const metrics = () => Array.from(results.querySelectorAll('dd'), (item) => item.textContent)
  expect(metrics()).toEqual(['6,86 ч', '98%', '10', '12'])
  fireEvent.change(ui.getByRole('slider'), { target: { value: '6' } })
  expect(metrics()).toEqual(['8 ч', '114,3%', '9', '11'])
  expect(provider.textContent).toEqual(before)
})
