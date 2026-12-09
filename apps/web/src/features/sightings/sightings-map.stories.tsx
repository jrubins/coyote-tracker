import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { SightingsMap } from './sightings-map';

// Stories don't load Google Maps (it needs a key and the network), so they show the
// placeholder the map falls back to without one.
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
  args: { sightings: [], viewer: null, apiKey: undefined, mapId: undefined },
} satisfies Meta<typeof SightingsMap>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Without a Google Maps key, the map says so instead of failing. */
export const WithoutKey: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('img', { name: 'Map unavailable' })).toBeVisible();
  },
};
