const label = 'Save'
test('login', async () => {
  await page.getByRole('button', { name: label }).click()
})
