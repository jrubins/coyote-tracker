import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { ReportControls } from './report-controls';

const meta = {
  title: 'Sightings/ReportControls',
  component: ReportControls,
  args: {
    onReport: fn(async () => {}),
    picked: false,
    onReportPicked: fn(async () => {}),
    onCancelPick: fn(),
    canPick: true,
  },
} satisfies Meta<typeof ReportControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('or tap the map where you saw it')).toBeInTheDocument();
  },
};

/** One tap reports the sighting and thanks the reporter. */
export const Reported: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^I see a coyote/ }));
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
    await userEvent.click(canvas.getByRole('button', { name: /^I see a coyote/ }));
    await expect(
      await canvas.findByText('Allow location access to report a sighting'),
    ).toBeInTheDocument();
  },
};

/** With a spot picked on the map, the main button reports that spot instead. */
export const SpotPicked: Story = {
  args: { picked: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText('or tap the map where you saw it')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Report a coyote here' }));
    await expect(args.onReportPicked).toHaveBeenCalledOnce();
    await expect(args.onReport).not.toHaveBeenCalled();
  },
};

export const SpotCancelled: Story = {
  args: { picked: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onCancelPick).toHaveBeenCalledOnce();
    await expect(args.onReportPicked).not.toHaveBeenCalled();
  },
};

/** No hint while the map can't be tapped (no Google Maps key). */
export const MapUnavailable: Story = {
  args: { canPick: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText('or tap the map where you saw it')).not.toBeInTheDocument();
  },
};
