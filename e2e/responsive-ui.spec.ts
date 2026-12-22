import { expect, Page, test } from '@playwright/test';

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    overflow.scrollWidth,
    `${label}: horizontal overflow detected (${overflow.scrollWidth}px > ${overflow.clientWidth}px)`,
  ).toBeLessThanOrEqual(overflow.clientWidth + 1);
}

async function assertNavVisibleInViewport(page: Page) {
  const nav = page.locator('nav');
  await expect(nav).toBeVisible();
  const box = await nav.boundingBox();
  const viewport = page.viewportSize()!;
  expect(box).not.toBeNull();
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 2);
  expect(box!.width).toBeLessThanOrEqual(viewport.width + 1);
}

test.describe('CutePlants Responsive UI Suite (Mobile / Tablet / Desktop)', () => {
  test('renders all 5 tabs cleanly with zero horizontal overflow and responsive grids', async ({
    page,
  }, testInfo) => {
    await page.goto('/');
    await expect(page.getByText(/Welcome to CutePlants Nursery/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Welcome Home');
    await assertNavVisibleInViewport(page);

    // Load sample dataset
    await page.getByRole('button', { name: /Load Sample Nursery Data to Preview/i }).click();
    await expect(page.getByText(/Ready to Sell \(2\)/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Home with data');
    if (process.env.CAPTURE_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_DIR}/${testInfo.project.name}-home.png` });
    }

    // Plants tab
    await page.getByRole('button', { name: /^Plants$/i }).click();
    await expect(page.getByPlaceholder(/Search plant/i)).toBeVisible();
    await expect(page.getByText('Monstera Deliciosa Baby')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Plants tab');
    if (process.env.CAPTURE_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_DIR}/${testInfo.project.name}-plants.png` });
    }

    // Verify responsive grid on tablet/desktop vs mobile
    const firstCard = page.getByText('Monstera Deliciosa Baby').locator('..').locator('..').locator('..');
    const secondCard = page.getByText('Jade Lucky Succulent').locator('..').locator('..').locator('..');
    const box1 = await firstCard.boundingBox();
    const box2 = await secondCard.boundingBox();
    expect(box1).not.toBeNull();
    expect(box2).not.toBeNull();
    const isSingleColMobile =
      testInfo.project.name === 'mobile' ||
      testInfo.project.name === 'android-compact' ||
      testInfo.project.name === 'android-common' ||
      testInfo.project.name === 'android-large';
    if (isSingleColMobile) {
      // Single column stacked vertically on portrait phones (< 640px)
      expect(box2!.y).toBeGreaterThan(box1!.y + 50);
    } else {
      // Side-by-side grid on landscape phones (800px), tablets (768px), and desktops (1280px)
      expect(Math.abs(box1!.y - box2!.y)).toBeLessThan(20);
    }

    // Supplies tab
    await page.getByRole('button', { name: /^Supplies$/i }).click();
    await expect(page.getByText(/Total Supplies Investment/i)).toBeVisible();
    await expect(page.getByText(/Bulk Expenses/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Supplies tab');

    // Profits tab
    await page.getByRole('button', { name: /^Profits$/i }).click();
    await expect(page.getByText(/Team Earnings & Settlements/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Profits tab');
    if (process.env.CAPTURE_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_DIR}/${testInfo.project.name}-profits.png` });
    }

    // Settings tab
    await page.getByRole('button', { name: /^Settings$/i }).click();
    await expect(page.getByText(/Team & Helpers \(2\)/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Settings tab');
    if (process.env.CAPTURE_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_DIR}/${testInfo.project.name}-settings.png` });
    }
  });

  test('completes Capture Plant -> Multi-Helper Sale -> Helper Payout flow across viewports', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText(/Welcome to CutePlants Nursery/i)).toBeVisible();

    // Add a 3rd helper (Delivery) in Settings
    await page.getByRole('button', { name: /^Settings$/i }).click();
    await page.getByRole('button', { name: /^Add$/i }).click();
    await assertNoHorizontalOverflow(page, 'Add Helper Modal');
    await page.getByPlaceholder(/Kamala, Mala, Nimal/i).fill('Nimal');
    await page.getByRole('button', { name: /^Delivery$/i }).click();
    await page.getByRole('button', { name: /Add to Team/i }).click();
    await expect(page.getByText('Nimal', { exact: true })).toBeVisible();

    // Capture a new plant via center Camera FAB
    await page.getByRole('button', { name: /Capture new plant/i }).click();
    await expect(page.getByText(/Capture New Plant/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Capture Plant Modal');

    await page.getByPlaceholder(/Golden Snake Plant/i).fill('Lucky Bamboo Pot');
    await page.getByPlaceholder('1500').fill('2000');
    await page.getByRole('button', { name: /Add Plant to Nursery/i }).click();

    // Navigate to Plants and sell with Sales Helper + Delivery Helper
    await page.getByRole('button', { name: /^Plants$/i }).click();
    await expect(page.getByText('Lucky Bamboo Pot')).toBeVisible();
    await page.getByRole('button', { name: /^Sell$/i }).click();
    await expect(page.getByText(/Record Plant Sale/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Sell Plant Modal');

    await page.getByRole('button', { name: /Sales Helper/i }).click();
    await page.getByRole('button', { name: /Nimal/i }).click();
    await page.getByRole('button', { name: /Confirm Sale & Split Profit/i }).click();

    // Verify helper balances & record payout in Profits tab
    await page.getByRole('button', { name: /^Profits$/i }).click();
    await expect(page.getByText(/Sales Breakdown \(1\)/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Profits tab after sale');

    await page.getByRole('button', { name: /Pay Now/i }).first().click();
    await expect(page.getByText(/Record Helper Payout/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Payout Modal');
    await page.getByRole('button', { name: /Confirm Cash Payout/i }).click();

    await expect(page.getByText(/Payout History/i)).toBeVisible();
  });

  test('logs bulk compost supply and verifies Business Net Profit deduction', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /^Supplies$/i }).click();
    await page.getByRole('button', { name: /Buy Supply/i }).click();
    await assertNoHorizontalOverflow(page, 'Supply Modal');

    const dialog = page.getByRole('dialog', { name: /Supply Purchase/i });
    await dialog.getByRole('button', { name: /^Compost$/i }).click();
    await expect(dialog.getByText(/Bulk Nursery Expense/i)).toBeVisible();
    await dialog.getByPlaceholder(/Organic Compost 10kg Bag/i).fill('Bulk Leaf Compost');
    await dialog.getByPlaceholder('2500').fill('1500');
    await dialog.getByRole('button', { name: /Save Supply Purchase/i }).click();

    await expect(page.getByText('Bulk Leaf Compost')).toBeVisible();
    await expect(page.getByText('Bulk Expense', { exact: true })).toBeVisible();

    // Verify Home deducts Rs. 1,500 bulk cost
    await page.getByRole('button', { name: /^Home$/i }).click();
    await expect(page.getByText('-Rs. 1,500')).toBeVisible();
  });

  test('validates Pip mascot interaction, Nursery Growth Stage watering, and sale celebration', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText(/Cozy Seedling/i)).toBeVisible();

    // Tap Pip mascot in header
    await page.getByRole('button', { name: /Tap Pip the CutePlants mascot/i }).first().click();
    await expect(page.getByText(/Pip is cheering for your nursery/i)).toBeVisible();

    // Tap Water button on GrowthGardenCard
    await page.getByRole('button', { name: /Water Pip/i }).click();
    await expect(page.getByText(/WhatsApp Card/i)).toBeVisible();

    // Load sample data -> milestone upgrades from Cozy Seedling to Happy Sprout (2 plants sold)
    await page.getByRole('button', { name: /Load Sample Nursery Data to Preview/i }).click();
    await expect(page.getByText('Happy Sprout')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Home after interactive garden check');
  });
});
