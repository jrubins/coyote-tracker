import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { SightingsMap } from './sightings-map';

const now = new Date('2026-12-09T18:00:00Z');
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

// A blank tile, so stories don't depend on (or load) a real map server.
const blankTile =
  'data:image/svg+xml,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>');

const meta = {
  title: 'Sightings/SightingsMap',
  component: SightingsMap,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ height: 480 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    now,
    tileUrl: blankTile,
    viewer: { latitude: 34.1, longitude: -118.3 },
    sightings: [
      { id: 1, latitude: 34.103, longitude: -118.305, createdAt: hoursAgo(0.2) },
      { id: 2, latitude: 34.095, longitude: -118.29, createdAt: hoursAgo(5) },
      { id: 3, latitude: 34.11, longitude: -118.31, createdAt: hoursAgo(50) },
    ],
  },
} satisfies Meta<typeof SightingsMap>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each sighting is a pin labelled with how long ago it was seen. */
export const RecentSightings: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Coyote sighting, 12 min ago' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Coyote sighting, 5 hr ago' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Coyote sighting, 2 days ago' })).toBeVisible();
  },
};

export const NoSightings: Story = { args: { sightings: [], viewer: null } };
