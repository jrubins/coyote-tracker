import { randomInt } from 'node:crypto';
import { expect, test } from './fixtures.ts';

// No account needed: the map is public.
test.use({ signedIn: false, permissions: ['geolocation'] });

// Tests run without a Google Maps key, so the map itself is a placeholder; the sighting
// count in the header shows what the map holds.
const sightingCount = /(\d+) sightings? in the last 7 days|No sightings in the last 7 days/;

function countSightings(text: string | null): number {
  const match = text?.match(/(\d+) sightings?/);
  return match ? Number(match[1]) : 0;
}

test('reports a sighting with one tap', async ({ page, capture }) => {
  await page.context().setGeolocation({
    latitude: 30 + randomInt(1_000_000) / 100_000,
    longitude: -100 - randomInt(1_000_000) / 100_000,
  });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Coyote Tracker' })).toBeVisible();
  const count = page.getByText(sightingCount);
  const before = countSightings(await count.textContent());

  await page.getByRole('button', { name: /^I see a coyote/ }).click();

  await expect(page.getByText('Thanks! Your sighting is on the map.')).toBeVisible();
  // Other tests may report at the same time, so the count only has to have grown.
  await expect.poll(async () => countSightings(await count.textContent())).toBeGreaterThan(before);
  await capture('map-after-report');
});

test('fits a phone screen', async ({ page, capture }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Coyote Tracker' })).toBeVisible();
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
