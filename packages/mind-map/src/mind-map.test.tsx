import * as React from 'react';
import { Markmap } from '@markmap/view';
import { render, screen } from '@mantine-tests/core';
import { MindMap } from './mind-map';

jest.mock(
  '@markmap/parse',
  () => ({
    parse: (markdown: string) => {
      if (markdown === 'bad') {
        throw new Error('Invalid Markdown');
      }
      return { root: { content: markdown, children: [] } };
    },
  }),
  { virtual: true }
);
jest.mock(
  '@markmap/view',
  () => ({
    resolveViewOptions: (base: unknown, input: unknown) => ({
      options: {
        ...(base as object),
        ...(input as object),
        theme: {
          name: 'cards',
          node: {
            padding: [6, 12, 6, 12],
            minHeight: 32,
            measure: () => ({ width: 80, height: 32 }),
            render: () => [{ kind: 'rect', x: 0, y: 0, w: 80, h: 32, r: 8 }],
            textAlign: () => 'start',
          },
          edge: { render: () => [{ kind: 'path', d: 'M0,0H10' }] },
        },
      },
    }),
    Markmap: {
      create: jest.fn(() => ({
        fit: jest.fn(),
        setTree: jest.fn(),
        setOptions: jest.fn(),
        on: jest.fn(() => jest.fn()),
        render: jest.fn(),
        options: { theme: { node: { padding: [6, 12, 6, 12] } } },
        zoomIn: jest.fn(),
        zoomOut: jest.fn(),
        destroy: jest.fn(),
      })),
    },
  }),
  { virtual: true }
);

describe('MindMap', () => {
  it('renders localized controls', () => {
    render(<MindMap markdown="# Notes" labels={{ zoomIn: '放大' }} />);
    expect(screen.getByRole('button', { name: '放大' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeInTheDocument();
  });

  it('maps XMind topic styles from JSON data to Markmap', () => {
    render(
      <MindMap
        data={[
          {
            id: 'sheet',
            class: 'sheet',
            theme: {
              mainTopic: {
                properties: {
                  'shape-class': 'org.xmind.topicShape.rect',
                  'svg:fill': '#fff0f6',
                  'fo:color': '#c2255c',
                },
              },
            },
            rootTopic: {
              id: 'root',
              title: 'Notes',
              children: {
                attached: [
                  {
                    id: 'concept',
                    title: 'Concept',
                    style: {
                      id: 'concept-style',
                      properties: {
                        'shape-class': 'org.xmind.topicShape.ellipse',
                        'svg:fill': '#e7f5ff',
                        'border-line-color': '#228be6',
                        'line-color': '#228be6',
                        'line-width': '2pt',
                        'fo:color': '#1864ab',
                      },
                    },
                  },
                  { id: 'role-style', title: 'Theme role style' },
                ],
              },
            },
          },
        ]}
      />
    );
    const create = Markmap.create as jest.Mock;
    const tree = create.mock.calls[create.mock.calls.length - 1][1];
    expect(tree.children[0].data.mantykeStyle).toEqual({
      shape: 'ellipse',
      background: '#e7f5ff',
      borderColor: '#228be6',
      textColor: '#1864ab',
      lineColor: '#228be6',
      lineWidth: 2,
    });
    expect(tree.children[1].data.mantykeStyle).toEqual({
      shape: 'rectangle',
      background: '#fff0f6',
      textColor: '#c2255c',
    });
  });

  it('rejects malformed XMind topics and recovers when the input changes', () => {
    const { rerender, unmount } = render(<MindMap data={[]} />);
    expect(screen.getByRole('alert')).toHaveTextContent('rootTopic');
    rerender(<MindMap data={{ rootTopic: { title: 42 as unknown as string } }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('string title');
    rerender(<MindMap data={{ rootTopic: { title: 'ok', children: { attached: null } } }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('grouped into arrays');
    rerender(<MindMap markdown="# Recovered" />);
    expect(screen.queryByRole('alert')).toBeNull();
    const map = (Markmap.create as jest.Mock).mock.results.at(-1).value;
    rerender(<MindMap markdown="# Updated" />);
    expect(map.setTree).toHaveBeenCalledWith(
      expect.objectContaining({ content: '# Updated' }),
      expect.anything()
    );
    unmount();
    expect(map.destroy).toHaveBeenCalledTimes(1);
    expect(map.on.mock.results[0].value).toHaveBeenCalledTimes(1);
  });

  it('hides the whole toolbar or just the selectors', () => {
    const { rerender } = render(<MindMap markdown="# Notes" withControls={false} />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(
      <MindMap markdown="# Notes" withThemeSwitcher={false} withColorSchemeSwitcher={false} />
    );
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('reports parse errors accessibly', () => {
    render(<MindMap markdown="bad" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid Markdown');
  });
});
