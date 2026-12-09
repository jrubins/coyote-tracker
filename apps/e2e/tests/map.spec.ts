import { randomInt } from 'node:crypto';
import { expect, test, type Page } from './fixtures.ts';

// No account needed: the map is public.
test.use({ signedIn: false, permissions: ['geolocation'] });

// A blank tile: tests don't load real map tiles from OpenStreetMap.
const BLANK_TILE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e5e7eb"/></svg>';

async function stubTiles(page: Page) {
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: BLANK_TILE }),
  );
}

test('reports a sighting with one tap and shows it on the map', async ({ page, capture }) => {
  // A spot of our own, so this test's pin is the only one there.
  await page.context().setGeolocation({
    latitude: 30 + randomInt(1_000_000) / 100_000,
    longitude: -100 - randomInt(1_000_000) / 100_000,
  });
  await stubTiles(page);
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Coyote sightings' })).toBeAttached();
  const newPins = page.getByRole('button', { name: 'Coyote sighting, just now' });
  const before = await newPins.count();

  await page.getByRole('button', { name: 'I saw a coyote' }).click();

  await expect(page.getByText('Thanks! Your sighting is on the map.')).toBeVisible();
  await expect(newPins).toHaveCount(before + 1);
  await capture('map-after-report');
});

test('explains when location access is denied', async ({ page, context }) => {
  await context.clearPermissions();
  await stubTiles(page);
  await page.goto('/');

  await page.getByRole('button', { name: 'I saw a coyote' }).click();

  await expect(page.getByText('Allow location access to report a sighting')).toBeVisible();
});
