import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('employee, manager and admin complete a pilot cycle', async ({ page }) => {
  const cycle = 'Browser ' + randomUUID().slice(0, 8);
  const template = 'Browser KPI ' + cycle.slice(-8);
  page.on('dialog', dialog => dialog.accept());
  const login = async (name: string, role: string) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Login as ' + name, exact: false }).click();
    await expect(page.getByRole('heading', { name: role + ' Dashboard' })).toBeVisible();
  };
  const logout = async () => {
    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page.getByRole('heading', { name: 'AtomQuest Goal Portal' })).toBeVisible();
  };

  await login('Diana', 'Admin');
  await page.getByText('Performance cycles, templates, and amendments', { exact: true }).click();
  await page.getByLabel('Cycle name').fill(cycle);
  await page.getByRole('button', { name: 'Save performance cycle' }).click();
  await expect(page.getByText('Performance cycle saved.')).toBeVisible();
  await page.getByLabel('Title', { exact: true }).fill(template);
  await page.getByLabel('Target', { exact: true }).fill('100');
  await page.getByLabel('Weightage', { exact: true }).fill('100');
  await page.getByLabel('Shared KPI').check();
  await page.getByRole('button', { name: 'Add goal template' }).click();
  await expect(page.getByText('Goal template added.')).toBeVisible();
  await logout();

  await login('Alice', 'Employee');
  await page.getByLabel('Performance cycle').selectOption(cycle);
  await page.getByLabel('Add a goal template').selectOption({ label: template });
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  await expect(page.getByText('Your goals are pending manager approval.')).toBeVisible();
  await logout();

  await login('Charlie', 'Manager');
  const review = page.getByRole('listitem').filter({ hasText: cycle }).getByRole('button', { name: 'Review', exact: true });
  await review.click();
  await page.getByPlaceholder('Manager Feedback (Required if returning)').fill('Confirm the KPI with the team.');
  await page.getByRole('button', { name: 'Return for Rework' }).click();
  await expect(page.getByText('Confirm the KPI with the team.')).toBeVisible();
  await logout();

  await login('Alice', 'Employee');
  await page.getByLabel('Performance cycle').selectOption(cycle);
  await expect(page.getByText('Confirm the KPI with the team.')).toBeVisible();
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  await expect(page.getByText('Your goals are pending manager approval.')).toBeVisible();
  await logout();

  await login('Charlie', 'Manager');
  await review.click();
  await page.getByRole('button', { name: 'Approve & Lock' }).click();
  const reviewed = page.getByRole('row').filter({ hasText: cycle });
  await expect(reviewed.getByText('APPROVED', { exact: true })).toBeVisible();
  await logout();

  await login('Alice', 'Employee');
  await page.getByLabel('Performance cycle').selectOption(cycle);
  await page.getByLabel('Actual achievement for ' + template).fill('83');
  await page.getByLabel('Progress status for ' + template).selectOption('ON_TRACK');
  await page.getByRole('button', { name: 'Submit Q1 Check-in' }).click();
  await expect(page.getByRole('button', { name: 'Submit Q1 Check-in' })).toBeEnabled();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Employee Dashboard' })).toBeVisible();
  await page.getByLabel('Performance cycle').selectOption(cycle);
  await expect(page.getByLabel('Actual achievement for ' + template)).toHaveValue('83');
  await logout();

  await login('Charlie', 'Manager');
  await reviewed.getByRole('button', { name: 'Quarterly Check-in' }).click();
  await page.getByPlaceholder('e.g. 100').fill('90');
  await page.getByPlaceholder('Reason for override...').fill('Confirmed milestone.');
  await page.getByPlaceholder('Structured Check-in Comment...').fill('Approved the result.');
  await page.getByRole('button', { name: 'Save Check-in Feedback' }).click();
  await expect(page.getByRole('heading', { name: 'Manager Dashboard' })).toBeVisible();
  await logout();

  await login('Diana', 'Admin');
  await page.getByRole('combobox', { name: 'Cycle', exact: true }).selectOption(cycle);
  await page.getByRole('combobox', { name: 'Quarter', exact: true }).selectOption('Q1');
  await expect(page.getByText(template, { exact: true })).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: 'Export CSV', exact: true }).click(),
  ]);
  const path = await download.path();
  const csv = await readFile(path, 'utf8');
  expect(csv).toContain(template);
  expect(csv).toContain('90.0%');
  expect(csv).not.toContain('"Q2"');

  const [excel] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: 'Export Excel', exact: true }).click(),
  ]);
  const excelContents = await readFile(await excel.path(), 'utf8');
  expect(excelContents).toContain(template);
  expect(excelContents).toContain('90.0%');
  expect(excelContents).not.toContain('<td>Q2</td>');

  await page.evaluate(() => {
    const open = window.open.bind(window);
    window.open = (...args) => {
      const child = open(...args);
      if (child) child.print = () => {};
      return child;
    };
  });
  const [printPreview] = await Promise.all([
    page.waitForEvent('popup'), page.getByRole('button', { name: 'Export PDF', exact: true }).click(),
  ]);
  await expect(printPreview.getByRole('heading', { name: 'Detailed Goal and Check-in Report' })).toBeVisible();
  await expect(printPreview.getByText(template, { exact: true })).toBeVisible();
  await expect(printPreview.getByText('90.0%', { exact: true }).first()).toBeVisible();
  await printPreview.close();

  const [audit] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: 'Audit CSV', exact: true }).click(),
  ]);
  expect(await readFile(await audit.path(), 'utf8')).toContain('"CHECK_IN_REVIEW"');

  await page.getByText('Performance cycles, templates, and amendments', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Goal sheet', exact: true }).selectOption({ label: 'Alice (Employee) · ' + cycle + ' · APPROVED' });
  await page.getByLabel('Reason for amendment').fill('The team changed its target.');
  await page.getByRole('button', { name: 'Archive and reopen' }).click();
  await expect(page.getByText('Approved baseline archived.', { exact: false })).toBeVisible();
  await page.getByText('Amendment history', { exact: true }).click();
  await page.getByText('The team changed its target.', { exact: false }).click();
  await expect(page.getByText('Actual 83 · Score 90%', { exact: false })).toBeVisible();
});
