import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { drag, sleep, wheel } from '../../../.storybook/test-utils';
import { MindMap } from './mind-map';

const meta: Meta<typeof MindMap> = {
  title: 'UI Tests/MindMap',
  component: MindMap,
  args: { markdown: '# Notes\n## Ideas\n### Research', height: 400 },
};
export default meta;
type Story = StoryObj<typeof MindMap>;

export const MM08LocalizedLabels: Story = {
  args: { labels: { zoomIn: '放大', zoomOut: '缩小', fit: '适配视图', reset: '重置视图' } },
  play: async () => {
    await expect(screen.getByRole('button', { name: '放大' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: '适配视图' }));
  },
};

export const MM09Appearance: Story = {
  args: {
    markdown: undefined,
    data: {
      rootTopic: {
        id: 'root',
        title: 'Notes',
        style: { properties: { 'svg:fill': '#123456' } },
        children: { attached: [{ title: 'Child' }] },
      },
    },
  },
  render: (args) => (
    <>
      <MindMap {...args} />
      <MindMap markdown="# Second" withControls={false} defaultColorScheme="light" />
    </>
  ),
  play: async ({ canvasElement }) => {
    const node = () => canvasElement.querySelector('[data-key="node:root"] rect');
    await expect(node()).toHaveStyle({ fill: 'rgb(18, 52, 86)' });
    const choose = async (button: string, name: string) => {
      await userEvent.click(screen.getByRole('button', { name: button }));
      await userEvent.click(await screen.findByText(name));
    };
    await choose('Map theme', 'Pastel');
    await expect(node()).not.toHaveStyle({ fill: 'rgb(18, 52, 86)' });
    await choose('Color scheme', 'Dark');
    await expect(canvasElement.querySelector('[data-theme="pastel"]')).toHaveAttribute(
      'data-mantine-color-scheme',
      'dark'
    );
    await expect(canvasElement.querySelectorAll('[data-theme]')[1]).toHaveAttribute(
      'data-mantine-color-scheme',
      'light'
    );
    await expect(canvasElement.querySelectorAll('[data-theme]')[1]).toHaveAttribute(
      'data-theme',
      'original'
    );
    await choose('Map theme', 'Original');
    await expect(node()).toHaveStyle({ fill: 'rgb(18, 52, 86)' });
  },
};

function view(canvas: HTMLElement) {
  const svg = canvas.querySelector<SVGSVGElement>('svg[aria-label]')!;
  const transform = () => svg.querySelector('g')!.getAttribute('transform');
  const scale = () => Number(transform()?.match(/scale\(([^)]+)\)/)?.[1]);
  return { svg, transform, scale };
}

export const MM01Outline: Story = {
  args: { markdown: '# Notes\n## Ideas\n- Research\n  - Interviews' },
  play: async ({ canvasElement }) => {
    const { svg } = view(canvasElement);
    await expect(svg.querySelectorAll('[data-key^="node:"]')).toHaveLength(4);
    await expect(svg).toHaveTextContent('Interviews');
  },
};

export const MM02Navigation: Story = {
  play: async ({ canvasElement }) => {
    const { svg, scale } = view(canvasElement);
    const canvas = within(canvasElement);
    await sleep(600);
    const initial = scale();
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }));
    await waitFor(() => expect(scale()).toBeGreaterThan(initial));
    await userEvent.click(canvas.getByRole('button', { name: 'Fit to view' }));
    await waitFor(() => expect(scale()).toBeCloseTo(initial));
    await sleep(500);
    const toggle = svg.querySelector('[data-key^="node:"] > rect:nth-child(2)')!;
    const rect = toggle.getBoundingClientRect();
    toggle.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      })
    );
    await waitFor(() => expect(svg.querySelectorAll('[data-key^="node:"]')).toHaveLength(1));
    await userEvent.click(canvas.getByRole('button', { name: 'Reset view' }));
    await waitFor(() => expect(svg.querySelectorAll('[data-key^="node:"]')).toHaveLength(3));
  },
};

export const MM03Wheel: Story = {
  play: async ({ canvasElement }) => {
    const { svg, scale } = view(canvasElement);
    await sleep(600);
    const initial = scale();
    const event = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
    svg.dispatchEvent(event);
    await expect(event.defaultPrevented).toBe(false);
    await expect(scale()).toBe(initial);
    const { left, top } = svg.getBoundingClientRect();
    await wheel({ x: left + 50, y: top + 50 }, -10, 1, ['Control']);
    await waitFor(() => expect(scale()).toBeGreaterThan(initial));
  },
};

export const MM04Pan: Story = {
  play: async ({ canvasElement }) => {
    const { svg, transform } = view(canvasElement);
    await sleep(600);
    const before = transform();
    const { left, top } = svg.getBoundingClientRect();
    await drag({ x: left + 50, y: top + 50 }, { x: 60, y: 40 });
    await waitFor(() => expect(transform()).not.toBe(before));
  },
};

export const MM05Wrapping: Story = {
  args: {
    markdown: '# 阅读\n## 长中文节点需要在有限空间中保持清晰易读并避免文字溢出形状',
    nodeShape: 'diamond',
    wrapWidth: 110,
  },
  render: (args) => (
    <div style={{ width: 360, maxWidth: '100%' }}>
      <MindMap {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { svg } = view(canvasElement);
    await sleep(600);
    const bounds = svg.getBoundingClientRect();
    await expect(bounds.width).toBeLessThanOrEqual(360);
    const texts = svg.querySelectorAll('tspan');
    await expect(texts.length).toBeGreaterThan(2);
    for (const text of texts) {
      const rect = text.getBoundingClientRect();
      await expect(rect.left).toBeGreaterThanOrEqual(bounds.left);
      await expect(rect.right).toBeLessThanOrEqual(bounds.right);
    }
  },
};

export const MM06Recovery: Story = {
  render: () => <Recovery />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Invalid'));
    await expect(canvas.getByRole('alert')).toHaveTextContent('rootTopic');
    await userEvent.click(canvas.getByText('Recover'));
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expect(view(canvasElement).svg).toHaveTextContent('Updated');
  },
};
function Recovery() {
  const [invalid, setInvalid] = React.useState(false);
  return (
    <>
      <button type="button" onClick={() => setInvalid(!invalid)}>
        {invalid ? 'Recover' : 'Invalid'}
      </button>
      <MindMap {...(invalid ? { data: [] } : { markdown: '# Updated' })} />
    </>
  );
}

export const MM07Resize: Story = {
  args: { markdown: '# Notes\n## Ideas\n### Research\n#### Interviews\n##### Questions' },
  render: (args) => (
    <div style={{ width: 700 }}>
      <MindMap {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const { scale } = view(canvasElement);
    await sleep(600);
    const before = scale();
    canvasElement.querySelector('div')!.style.width = '260px';
    await waitFor(() => expect(scale()).toBeLessThan(before), { timeout: 3000 });
  },
};
