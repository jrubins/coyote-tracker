import { randomInt } from 'node:crypto';
import { expect, test, type Page } from './fixtures.ts';

// No account needed: the map is public.
test.use({ signedIn: false, permissions: ['geolocation'] });

// Tests run without a Google Maps key, so the map itself is a placeholder: pins (and their
// Delete button) can't be tapped here. The API tests and the SightingDetails stories cover those.

async function standSomewhereRandom(page: Page) {
  await page.context().setGeolocation({
    latitude: 30 + randomInt(1_000_000) / 100_000,
    longitude: -100 - randomInt(1_000_000) / 100_000,
  });
}

/** Clicks the confirm button and returns the report request's status (201 added, 200 moved). */
async function confirm(page: Page, name: string | RegExp): Promise<number> {
  const response = page.waitForResponse(
    (res) => res.url().endsWith('/sightings') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name }).click();
  return (await response).status();
}

test('reports a sighting once it is confirmed', async ({ page, capture }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await standSomewhereRandom(page);
  let reports = 0;
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().endsWith('/sightings')) reports += 1;
  });
  await page.goto('/');

  await page.getByRole('button', { name: /^I see a coyote/ }).click();

  // Nothing is reported until the reporter confirms.
  await expect(page.getByRole('button', { name: 'Report a coyote here' })).toBeVisible();
  expect(reports).toBe(0);
  await capture('map-confirm-report');

  expect(await confirm(page, 'Report a coyote here')).toBe(201);
  await expect(page.getByText('Thanks! Your sighting is on the map.')).toBeVisible();
  await capture('map-after-report');
});

test('a second report soon after moves the first instead of adding one', async ({
  page,
  capture,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await standSomewhereRandom(page);
  await page.goto('/');
  await page.getByRole('button', { name: /^I see a coyote/ }).click();
  expect(await confirm(page, 'Report a coyote here')).toBe(201);

  await standSomewhereRandom(page);
  await page.getByRole('button', { name: /^I see a coyote/ }).click();
  await expect(page.getByRole('button', { name: /^Move my sighting here/ })).toBeVisible();
  await capture('map-confirm-move');

  expect(await confirm(page, /^Move my sighting here/)).toBe(200);
  await expect(page.getByText('Thanks! Your sighting moved here.')).toBeVisible();
});

test('cancelling reports nothing', async ({ page }) => {
  await standSomewhereRandom(page);
  let reports = 0;
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().endsWith('/sightings')) reports += 1;
  });
  await page.goto('/');

  await page.getByRole('button', { name: /^I see a coyote/ }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();

  await expect(page.getByRole('button', { name: /^I see a coyote/ })).toBeVisible();
  expect(reports).toBe(0);
});

test('fits a phone screen', async ({ page, capture }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Coyote Tracker' })).toBeAttached();
  await expect(page.getByRole('img', { name: 'Map unavailable' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show my location' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^I see a coyote/ })).toBeInViewport();
  await capture('map-phone');
});

test('explains when location access is denied', async ({ page, context }) => {
  await context.clearPermissions();
  await page.goto('/');

  await page.getByRole('button', { name: /^I see a coyote/ }).click();

  await expect(page.getByText('Allow location access to report a sighting')).toBeVisible();
});
