import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { SightingDetails } from './sighting-details';

const meta = {
  title: 'Sightings/SightingDetails',
  component: SightingDetails,
  args: { age: '5 minutes ago', onClose: fn() },
} satisfies Meta<typeof SightingDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Someone else's sighting: just when it was seen. */
export const Others: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Coyote seen 5 minutes ago')).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** The reporter's own sighting can be deleted. */
export const Mine: Story = {
  args: { onDelete: fn(async () => {}) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('You reported this')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
};

/** A failed delete says why and lets the reporter try again. */
export const DeleteFailed: Story = {
  args: { onDelete: fn(() => Promise.reject(new Error("Couldn't reach the server"))) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent("Couldn't reach the server");
    await expect(canvas.getByRole('button', { name: 'Delete' })).toBeEnabled();
  },
};
