import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { ReportButton } from './report-button';

const meta = {
  title: 'Sightings/ReportButton',
  component: ReportButton,
  args: { onReport: fn(async () => {}) },
} satisfies Meta<typeof ReportButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {};

/** One tap reports the sighting and thanks the reporter. */
export const Reported: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'I saw a coyote' }));
    await expect(args.onReport).toHaveBeenCalledOnce();
    await expect(
      await canvas.findByText('Thanks! Your sighting is on the map.'),
    ).toBeInTheDocument();
  },
};

/** Without location access, the reporter is told why nothing was reported. */
export const LocationDenied: Story = {
  args: {
    onReport: fn(() => Promise.reject(new Error('Allow location access to report a sighting'))),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'I saw a coyote' }));
    await expect(
      await canvas.findByText('Allow location access to report a sighting'),
    ).toBeInTheDocument();
  },
};
