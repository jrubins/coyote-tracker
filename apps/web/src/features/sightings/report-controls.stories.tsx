import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { useState, type ComponentProps } from 'react';
import { ReportControls } from './report-controls';

/** Like the map page: confirming a report clears the picked spot. */
function ClearsOnReport(props: ComponentProps<typeof ReportControls>) {
  const [picked, setPicked] = useState(props.picked);
  return (
    <ReportControls
      {...props}
      picked={picked}
      onReportPicked={async () => {
        await props.onReportPicked();
        setPicked(false);
      }}
    />
  );
}

const meta = {
  title: 'Sightings/ReportControls',
  component: ReportControls,
  args: {
    onLocate: fn(async () => {}),
    picked: false,
    moving: false,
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

/** "I see a coyote" only finds the reporter's location: nothing is reported until they confirm. */
export const Located: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^I see a coyote/ }));
    await expect(args.onLocate).toHaveBeenCalledOnce();
    await expect(args.onReportPicked).not.toHaveBeenCalled();
    await expect(canvas.queryByText(/^Thanks!/)).not.toBeInTheDocument();
  },
};

/** Confirming a picked spot reports it and thanks the reporter. */
export const Reported: Story = {
  args: { picked: true },
  render: (args) => <ClearsOnReport {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Report a coyote here' }));
    await expect(args.onReportPicked).toHaveBeenCalledOnce();
    await expect(
      await canvas.findByText('Thanks! Your sighting is on the map.'),
    ).toBeInTheDocument();
  },
};

/** Soon after a report, confirming moves that sighting instead of adding another. */
export const Moving: Story = {
  args: { picked: true, moving: true },
  render: (args) => <ClearsOnReport {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Move my sighting here/ }));
    await expect(args.onReportPicked).toHaveBeenCalledOnce();
    await expect(await canvas.findByText('Thanks! Your sighting moved here.')).toBeInTheDocument();
  },
};

/** Without location access, the reporter is told why nothing was reported. */
export const LocationDenied: Story = {
  args: {
    onLocate: fn(() => Promise.reject(new Error('Allow location access to report a sighting'))),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^I see a coyote/ }));
    await expect(
      await canvas.findByText('Allow location access to report a sighting'),
    ).toBeInTheDocument();
  },
};

/** With a spot picked, the main button confirms it instead of finding the reporter. */
export const SpotPicked: Story = {
  args: { picked: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText('or tap the map where you saw it')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Report a coyote here' }));
    await expect(args.onReportPicked).toHaveBeenCalledOnce();
    await expect(args.onLocate).not.toHaveBeenCalled();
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
