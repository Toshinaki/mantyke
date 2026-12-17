# @mantyke/mind-map

Read-only interactive Mantine mind map component rendered from a Markdown outline or XMind sheet object with Markmap's SVG backend.

## Installation

```bash
pnpm add @mantyke/mind-map @markmap/parse @markmap/view
```

Requires Mantine 9 and React 19.2 or later.

## Markdown

```tsx
import { MindMap } from '@mantyke/mind-map';

import '@mantyke/mind-map/styles.css';

<MindMap markdown={'# Notes\n## Ideas\n### Research'} height={520} defaultTheme="cards" />;
```

`markdown` uses regular Markdown heading or list hierarchy. The default `cards` theme outlines each node; choose `classic` or `minimal` for other node appearances. `layout` accepts `tree`, `two-sided` and `org-chart`.

## XMind sheet data

Pass a parsed sheet or sheet array from XMind's `content.json`. An array displays its first sheet. Choose either `data` or `markdown`.

```tsx
const data = {
  rootTopic: {
    title: 'Notes',
    children: { attached: [{ title: 'Research' }, { title: 'Ideas' }] },
  },
};

<MindMap data={data} />;
```

Topic styles override the central, main and subtopic theme defaults. The adapter maps rectangles, rounded rectangles, ellipses and diamonds. Relationships and attachments are omitted.

## Appearance

The visual settings can be changed independently. In the `cards` theme, `nodeShape` accepts `rounded`, `rectangle`, `circle` `ellipse` or `diamond`; `nodeRadius` adjusts rounded corners. `nodeStyle` sets shared background, border, text, line and font styles. `wrapWidth` wraps long labels; circles and ellipses are sized around the wrapped text:

```tsx
<MindMap
  markdown={notes}
  defaultTheme="cards"
  layout="tree"
  defaultColorScheme="auto"
  branchColors={['#087f5b', '#4263eb', '#e8590c']}
  colorDepth={2}
  lineColor="#7c8b9a"
  levelGap={96}
  siblingGap={12}
/>
```

With `colorDepth={2}`, each main branch keeps its own color through lower levels. Pass one `branchColors` value to use a single branch color. `lineColor` overrides connector color. Node shape and color styles use SVG theme rendering and accept Mantine CSS variables. Selecting a theme overrides those styles until Original is selected. Hide either menu with `withThemeSwitcher={false}` or `withColorSchemeSwitcher={false}`, or hide the toolbar with `withControls={false}`. The map follows Mantine by default and also accepts `light` or `dark`. The component honors Markmap frontmatter options; explicitly supplied component props take precedence.

`labels` can localize the accessible names of controls. Ordinary wheel scrolling is left to the page; Ctrl/Meta plus wheel zooms, while Markmap handles pan, pinch zoom and node folding.

## Styles API

Selectors: `root`, `viewport`, `controls`, `svg`.
