import { test, expect } from '@playwright/test'

for (const width of [360, 390, 768, 1024, 1440, 1920]) {
  test('Отчёт на ширине ' + width + ' px', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const noOverflow = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(page.locator('.recharts-area-curve')).toHaveCount(2)
    await page.evaluate(() => document.fonts.ready)
    await noOverflow()
    const traffic = page.getByRole('region', { name: 'Динамика обращений' })
    for (const [month, warm, hot] of [
      ['Август', '176', '18'],
      ['Июнь', '92', '9'],
      ['Июль', '127', '14'],
    ]) {
      await button(month).click()
      await expect(button(month)).toHaveAttribute('aria-pressed', 'true')
      await expect(traffic.locator('strong')).toHaveText([warm, hot])
    }
    await button('Горячие').click()
    await expect(page.locator('#funnel li b')).toHaveText(['100%', '82%', '61%', '43%'])
    await button('Тёплые').click()
    await expect(page.locator('#funnel li b')).toHaveText(['100%', '64%', '18%', '7%'])
    const slider = page.getByRole('slider')
    await expect(slider).toHaveValue('7')
    await button('Убрать менеджера').click()
    await expect(page.getByText('Дефицит', { exact: true })).toBeVisible()
    await button('Добавить менеджера').click()
    await expect(page.getByText('Баланс', { exact: true })).toBeVisible()
    await slider.press('ArrowRight')
    await expect(page.getByText('Резерв', { exact: true })).toBeVisible()
    await expect(page.locator('#team')).toContainText('6 ч')
    await slider.press('End')
    await expect(button('Добавить менеджера')).toBeDisabled()
    await slider.press('Home')
    await expect(button('Убрать менеджера')).toBeDisabled()
    await page.getByText('Как устроен расчёт').click()
    await expect(page.getByText(/Допускаем 20%/)).toBeVisible()
    await button('Показать рекомендацию').click()
    await expect(page.locator('#decision p')).toBeInViewport()
    await expect(page.locator('#decision summary')).toBeFocused()
    await noOverflow()
    await page.locator('#decision summary').click()
    await expect(page.locator('#decision p')).toBeHidden()
    expect(errors).toEqual([])
  })
}
