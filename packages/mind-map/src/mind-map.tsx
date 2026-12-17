import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parse } from '@markmap/parse';
import { Markmap, resolveViewOptions } from '@markmap/view';
import { IconArrowsMaximize, IconMinus, IconPlus, IconZoomReset } from '@tabler/icons-react';
import {
  ActionIcon,
  Box,
  factory,
  Group,
  useComputedColorScheme,
  useProps,
  useStyles,
  type BoxProps,
  type ElementProps,
  type Factory,
  type StylesApiProps,
} from '@mantine/core';
import { useUncontrolled } from '@mantine/hooks';
import {
  appearance,
  AppearanceMenu,
  presets,
  type MindMapScheme,
  type MindMapSelection,
  type MindMapTheme,
} from './appearance';
import classes from './mind-map.module.css';

export type MindMapStylesNames = 'root' | 'viewport' | 'controls' | 'svg';
export type MindMapCssVariables = {};

export type MindMapLayout = 'tree' | 'two-sided' | 'org-chart';
export type MindMapNodeShape = 'rounded' | 'rectangle' | 'circle' | 'ellipse' | 'diamond';

export interface MindMapNodeStyle {
  shape?: MindMapNodeShape;
  radius?: number;
  background?: string;
  borderColor?: string;
  borderWidth?: number;
  textColor?: string;
  lineColor?: string;
  lineWidth?: number;
  fontWeight?: number;
}

/** XMind topic node fields used by the `content.json` workbook format. */
export interface MindMapXMindTopic {
  id?: string;
  class?: string;
  title: string;
  style?: {
    id?: string;
    properties?: Record<string, string | number>;
  };
  children?: Record<string, MindMapXMindTopic[]>;
}

/** One XMind sheet. A `content.json` file can be passed as an array of sheets. */
export interface MindMapXMindSheet {
  id?: string;
  class?: 'sheet' | string;
  title?: string;
  rootTopic: MindMapXMindTopic;
  theme?: Record<string, unknown>;
  [key: string]: unknown;
}

/** XMind workbook content or a single XMind sheet object. */
export type MindMapData = MindMapXMindSheet | MindMapXMindSheet[];

export interface MindMapLabels extends Record<MindMapSelection | MindMapScheme, string> {
  theme: string;
  scheme: string;
  controls: string;
  map: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  reset: string;
}

export type MindMapProps = MindMapOptions &
  ({ markdown: string; data?: undefined } | { data: MindMapData; markdown?: undefined });
interface MindMapOptions
  extends
    Omit<BoxProps, 'color'>,
    StylesApiProps<MindMapFactory>,
    Omit<ElementProps<'div'>, 'color'> {
  /** Localized accessible names for the controls */
  labels?: Partial<MindMapLabels>;
  /** Height of the map viewport, 480px by default */
  height?: React.CSSProperties['height'];
  /** Fallback theme for the original view. */
  defaultTheme?: MindMapTheme;
  /** Controlled theme. Original restores the styles from the data. */
  theme?: MindMapSelection;
  onThemeChange?: (value: MindMapSelection) => void;
  themes?: readonly MindMapTheme[];
  /** Show the toolbar. */
  withControls?: boolean;
  /** Show the theme menu. */
  withThemeSwitcher?: boolean;
  /** Show the color scheme menu. */
  withColorSchemeSwitcher?: boolean;
  defaultColorScheme?: MindMapScheme;
  onColorSchemeChange?: (value: MindMapScheme) => void;
  /** Node arrangement */
  layout?: MindMapLayout;
  /** Controlled local appearance. Auto follows the Mantine provider. */
  colorScheme?: 'light' | 'dark' | 'auto';
  /** Branch colors. One color creates a monochrome map; a list creates a palette. */
  branchColors?: string | string[];
  /** Keep descendants at and below this level in the ancestor branch color; 0 disables. */
  colorDepth?: number;
  /** Optional unified connector color, independent of branch colors. */
  lineColor?: string;
  /** Horizontal spacing between levels, in pixels. */
  levelGap?: number;
  /** Vertical spacing between sibling nodes, in pixels. */
  siblingGap?: number;
  /** Maximum text line width in a node, 240px by default. */
  wrapWidth?: number;
  /** Shape used by the cards theme. Defaults to `rounded`. */
  nodeShape?: MindMapNodeShape;
  /** Corner radius for rounded nodes, in pixels. */
  nodeRadius?: number;
  /** Shared SVG node colors, weight and border width. Mantine CSS variables are supported. */
  nodeStyle?: Omit<MindMapNodeStyle, 'shape' | 'radius'>;
}

export type MindMapFactory = Factory<{
  props: MindMapProps;
  ref: HTMLDivElement;
  stylesNames: MindMapStylesNames;
  vars: MindMapCssVariables;
}>;

const defaults: Partial<MindMapProps> = {
  height: 480,
  defaultTheme: 'cards',
  themes: presets,
  withControls: true,
  withThemeSwitcher: true,
  withColorSchemeSwitcher: true,
  layout: 'tree',
  defaultColorScheme: 'auto',
  colorDepth: 2,
  nodeShape: 'rounded',
  wrapWidth: 240,
};
const defaultLabels: MindMapLabels = {
  controls: 'Mind map controls',
  map: 'Mind map',
  theme: 'Map theme',
  scheme: 'Color scheme',
  auto: 'Follow page',
  light: 'Light',
  dark: 'Dark',
  original: 'Original',
  cards: 'Cards',
  classic: 'Classic',
  minimal: 'Minimal',
  monochrome: 'Monochrome',
  pastel: 'Pastel',
  outline: 'Outline',
  colorful: 'Colorful',
  organic: 'Organic',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  reset: 'Reset view',
};

function getXMindNodeStyle(
  properties: Record<string, string | number> | undefined
): MindMapNodeStyle | undefined {
  if (!properties) {
    return undefined;
  }
  const get = (key: string) => properties[key];
  const number = (value: string | number | undefined) => {
    if (value === undefined) {
      return undefined;
    }
    const parsed = typeof value === 'number' ? value : Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  const shapeClass = get('shape-class');
  const shape =
    shapeClass === 'org.xmind.topicShape.roundedRect'
      ? 'rounded'
      : shapeClass === 'org.xmind.topicShape.rect'
        ? 'rectangle'
        : shapeClass === 'org.xmind.topicShape.ellipse'
          ? 'ellipse'
          : shapeClass === 'org.xmind.topicShape.diamond'
            ? 'diamond'
            : undefined;
  const fontWeight = get('fo:font-weight');
  const mapped: MindMapNodeStyle = {
    ...(shape ? { shape } : {}),
    ...(get('svg:fill') !== undefined ? { background: String(get('svg:fill')) } : {}),
    ...(get('border-line-color') !== undefined
      ? { borderColor: String(get('border-line-color')) }
      : {}),
    ...(number(get('border-line-width')) !== undefined
      ? { borderWidth: number(get('border-line-width')) }
      : {}),
    ...(get('fo:color') !== undefined ? { textColor: String(get('fo:color')) } : {}),
    ...(get('line-color') !== undefined ? { lineColor: String(get('line-color')) } : {}),
    ...(number(get('line-width')) !== undefined ? { lineWidth: number(get('line-width')) } : {}),
    ...(fontWeight !== undefined
      ? {
          fontWeight: fontWeight === 'bold' ? 700 : (number(fontWeight) ?? undefined),
        }
      : {}),
  };
  return Object.keys(mapped).length ? mapped : undefined;
}

function createMarkmapTree(data: MindMapData): ReturnType<typeof parse>['root'] {
  const sheet = Array.isArray(data) ? data[0] : data;
  if (!sheet?.rootTopic) {
    throw new Error('XMind data must contain a sheet with `rootTopic`');
  }
  const ids = new Set<string>();
  const theme = sheet.theme as Record<
    string,
    { properties?: Record<string, string | number> } | undefined
  >;
  const visit = (
    topic: MindMapXMindTopic,
    path: number[],
    depth: number
  ): ReturnType<typeof parse>['root'] => {
    if (typeof topic?.title !== 'string') {
      throw new Error('Each XMind topic must have a string title');
    }
    if (
      topic.children !== undefined &&
      (!topic.children ||
        typeof topic.children !== 'object' ||
        Array.isArray(topic.children) ||
        !Object.values(topic.children).every(Array.isArray))
    ) {
      throw new Error('XMind children must be grouped into arrays');
    }
    const id = topic.id ?? `node-${path.join('-')}`;
    if (ids.has(id)) {
      throw new Error(`XMind topic ids must be unique: ${id}`);
    }
    ids.add(id);
    const children = Object.values(topic.children ?? {}).flat();
    const role = depth === 0 ? 'centralTopic' : depth === 1 ? 'mainTopic' : 'subTopic';
    const themeProperties = theme?.[role]?.properties;
    const style = getXMindNodeStyle({ ...themeProperties, ...topic.style?.properties });
    return {
      id,
      type: 'heading',
      content: [{ type: 'text', value: topic.title }],
      notes: [],
      data: style ? { mantykeStyle: style } : {},
      children: children.map((child, index) => visit(child, [...path, index], depth + 1)),
    };
  };
  return visit(sheet.rootTopic, [0], 0);
}

function createStyledTheme(
  theme: NonNullable<ReturnType<typeof resolveViewOptions>['options']['theme']>,
  nodeShape: MindMapNodeShape,
  nodeRadius: number,
  nodeStyle: MindMapProps['nodeStyle'],
  lineColor: string | undefined,
  preset: MindMapTheme,
  original: boolean,
  centerLabels = false
) {
  const supportsNodeShape = theme.name === 'cards';
  const getNodeStyle = (node: Parameters<typeof theme.node.render>[0]): MindMapNodeStyle => ({
    ...nodeStyle,
    ...(original ? (node.data.mantykeStyle as MindMapNodeStyle | undefined) : {}),
  });
  const hasBody = (style: MindMapNodeStyle) =>
    supportsNodeShape ||
    !!style.shape ||
    style.background !== undefined ||
    style.borderColor !== undefined ||
    style.borderWidth !== undefined;
  const getNodeShape = (node: Parameters<typeof theme.node.render>[0]) =>
    getNodeStyle(node).shape ?? nodeShape;
  const originalMeasure = theme.node.measure;
  const originalRender = theme.node.render;
  const originalTextAlign = theme.node.textAlign;
  const originalEdgeRender = theme.edge.render;

  return {
    ...theme,
    node: {
      ...theme.node,
      textAlign: (context: Parameters<typeof theme.node.render>[2]) =>
        (supportsNodeShape || centerLabels) &&
        (centerLabels ||
          nodeShape === 'circle' ||
          nodeShape === 'ellipse' ||
          nodeShape === 'diamond')
          ? 'center'
          : originalTextAlign?.(context),
      measure: (...args: Parameters<NonNullable<typeof theme.node.measure>>) => {
        const [text, node, context] = args;
        const [top, right, bottom, left] = theme.node.padding;
        const size = originalMeasure
          ? originalMeasure(text, node, context)
          : {
              width: text.width + left + right,
              height: Math.max(text.height + top + bottom, theme.node.minHeight ?? 0),
            };
        if (!hasBody(getNodeStyle(node))) {
          return size;
        }
        if (!supportsNodeShape) {
          size.width += 16;
          size.height += 12;
        }
        const shape = getNodeShape(node);
        if (shape === 'diamond') {
          return { width: 2 * size.width, height: 2 * size.height };
        }
        if (shape === 'circle') {
          const diameter = Math.ceil(Math.hypot(size.width, size.height));
          return { width: diameter, height: diameter };
        }
        if (shape === 'ellipse') {
          return {
            width: Math.ceil(size.width * Math.SQRT2),
            height: Math.ceil(size.height * Math.SQRT2),
          };
        }
        return size;
      },
      render: (...args: Parameters<typeof theme.node.render>) => {
        const [, box] = args;
        const primitives = originalRender(...args);
        const style = getNodeStyle(args[0]);
        if (!hasBody(style)) {
          return primitives;
        }
        const shape = style.shape ?? nodeShape;
        const body =
          supportsNodeShape && primitives[0]?.kind === 'rect'
            ? primitives[0]
            : {
                kind: 'rect' as const,
                x: 0,
                y: 0,
                w: box.width,
                h: box.height,
                r: 0,
                fill: 'var(--mm-bg)',
                stroke: 'var(--mm-text)',
                strokeWidth: 1,
              };
        const color = body.stroke ?? 'currentColor';
        const tint = preset === 'pastel' ? 22 : preset === 'organic' ? 13 : 0;
        const fill =
          style.background ??
          (preset === 'colorful'
            ? color
            : preset === 'outline'
              ? 'none'
              : tint
                ? `color-mix(in srgb, ${color} ${tint}%, var(--mm-card-bg))`
                : body.fill);
        const stroke = style.borderColor ?? body.stroke;
        const strokeWidth =
          style.borderWidth ??
          (preset === 'pastel' ? 0 : preset === 'outline' ? 2 : body.strokeWidth);
        let styledBody:
          | typeof body
          | { kind: 'path'; d: string; fill?: string; stroke?: string; strokeWidth?: number };

        if (shape === 'rectangle' || shape === 'rounded') {
          styledBody = {
            ...body,
            r:
              shape === 'rounded'
                ? Math.max(
                    0,
                    Math.min(style.radius ?? nodeRadius, Math.min(box.width, box.height) / 2)
                  )
                : 0,
            fill,
            stroke,
            strokeWidth,
          };
        } else {
          const width = box.width;
          const height = box.height;
          const path =
            shape === 'diamond'
              ? `M ${width / 2} 0 L ${width} ${height / 2} L ${width / 2} ${height} L 0 ${height / 2} Z`
              : `M ${width / 2} 0 A ${width / 2} ${height / 2} 0 1 1 ${width / 2} ${height} A ${width / 2} ${height / 2} 0 1 1 ${width / 2} 0 Z`;
          styledBody = { kind: 'path', d: path, fill, stroke, strokeWidth };
        }
        return [styledBody, ...primitives.slice(theme.name === 'minimal' ? 0 : 1)];
      },
    },
    edge: {
      ...theme.edge,
      render: (...args: Parameters<typeof theme.edge.render>) => {
        const [, , context] = args;
        const style = getNodeStyle(context.target);
        const stroke = style.lineColor ?? lineColor ?? style.borderColor;
        return originalEdgeRender(...args).map((primitive) =>
          primitive.kind === 'path'
            ? {
                ...primitive,
                ...(stroke ? { stroke } : {}),
                strokeWidth: style.lineWidth ?? (preset === 'organic' ? 3 : primitive.strokeWidth),
              }
            : primitive
        );
      },
    },
  } as typeof theme;
}

export const MindMap = factory<MindMapFactory>((_props) => {
  const props = useProps('MindMap', defaults, _props);
  const {
    markdown,
    data,
    labels: labelsProp,
    height,
    theme,
    defaultTheme,
    themes,
    onThemeChange,
    withControls,
    withThemeSwitcher,
    withColorSchemeSwitcher,
    defaultColorScheme,
    onColorSchemeChange,
    layout,
    colorScheme,
    branchColors,
    colorDepth,
    lineColor,
    levelGap,
    siblingGap,
    wrapWidth,
    nodeShape,
    nodeRadius,
    nodeStyle,
    className,
    classNames,
    styles,
    unstyled,
    attributes,
    vars,
    style,
    ref,
    ...others
  } = props;
  const labels = { ...defaultLabels, ...labelsProp };
  const getStyles = useStyles<MindMapFactory>({
    name: 'MindMap',
    classes,
    props,
    className,
    classNames,
    styles,
    unstyled,
    attributes,
    vars,
    style,
  });
  const textDefaults = useRef(new WeakMap<SVGElement, { fill: string; weight: string }>());
  const svgRef = useRef<SVGSVGElement>(null);
  const mapRef = useRef<Markmap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selection, select] = useUncontrolled<MindMapSelection>({
    value: theme,
    finalValue: 'original',
    onChange: onThemeChange,
  });
  const [scheme, changeScheme] = useUncontrolled<MindMapScheme>({
    value: colorScheme,
    defaultValue: defaultColorScheme,
    finalValue: 'auto',
    onChange: onColorSchemeChange,
  });
  const page = useComputedColorScheme('light');
  const resolved = scheme === 'auto' ? page : scheme;
  const original = selection === 'original';
  const preset = selection === 'original' ? defaultTheme : selection;
  const visual = useMemo(() => appearance(preset, resolved === 'dark'), [preset, resolved]);
  const colors = original && branchColors ? branchColors : visual.colors;
  const previous = useRef<{ markdown?: string; data?: MindMapData } | null>(null);
  const viewOptions = useMemo(
    () => ({
      theme: visual.base,
      layout,
      colorScheme: resolved,
      levelGap,
      siblingGap,
      wrapWidth,
      color: Array.isArray(colors) ? colors : [colors],
      ...(colorDepth !== undefined ? { colorDepth } : {}),
    }),
    [visual, layout, resolved, colors, colorDepth, levelGap, siblingGap, wrapWidth]
  );

  const fit = useCallback(() => mapRef.current?.fit(), []);
  const onWheelCapture = (event: React.WheelEvent<SVGSVGElement>) => {
    // Markmap's default wheel gesture zooms; let ordinary wheel events bubble to the page instead.
    if (!event.ctrlKey && !event.metaKey) {
      event.stopPropagation();
    }
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    let active = true;
    let stopCenteringLabels: (() => void) | undefined;
    try {
      setError(null);
      if ((markdown === undefined) === (data === undefined)) {
        throw new Error('Provide exactly one of `markdown` or `data`');
      }
      const { root, frontmatter } =
        data === undefined
          ? parse(markdown!)
          : { root: createMarkmapTree(data), frontmatter: undefined };
      const markdownOptions = frontmatter?.markmap;
      const inputOptions = {
        ...(typeof markdownOptions === 'object' && markdownOptions ? markdownOptions : {}),
        ...viewOptions,
      };
      const { options } = resolveViewOptions({}, inputOptions);
      const custom = original ? nodeStyle : undefined;
      const shapeDefault = original ? nodeShape : 'rounded';
      const styledOptions = {
        ...options,
        theme: createStyledTheme(
          options.theme!,
          shapeDefault,
          original ? (nodeRadius ?? visual.radius) : visual.radius,
          custom,
          original ? lineColor : undefined,
          preset,
          original,
          data !== undefined
        ),
      };
      const changed =
        !mapRef.current ||
        previous.current?.markdown !== markdown ||
        previous.current?.data !== data;
      if (mapRef.current && !changed) {
        mapRef.current.setOptions(styledOptions);
      } else if (mapRef.current) {
        mapRef.current.setTree(root, styledOptions);
      } else {
        mapRef.current = Markmap.create(svg, root, styledOptions);
      }
      previous.current = { markdown, data };
      const map = mapRef.current;
      stopCenteringLabels = map?.on('render', (result) => {
        const top = map.options.theme?.node.padding[0] ?? 0;
        const left = map.options.theme?.node.padding[3] ?? 0;
        // Markmap's SVG backend keys each node group as `node:<id>`; offset its label inside tall shapes.
        const groups = new Map(
          Array.from(svg.querySelectorAll<SVGGElement>(`[data-key^="node:"]`), (el) => [
            el.dataset.key,
            el,
          ])
        );
        for (const item of result.state.nodes) {
          const style = {
            ...(preset === 'colorful'
              ? { textColor: resolved === 'dark' ? '#101113' : '#fff' }
              : {}),
            ...custom,
            ...(original ? (item.node.data.mantykeStyle as MindMapNodeStyle | undefined) : {}),
          };
          const shape = style.shape ?? shapeDefault;
          const centerLabel =
            data !== undefined ||
            (options.theme?.name === 'cards' &&
              (shape === 'circle' || shape === 'ellipse' || shape === 'diamond'));

          const group = groups.get(`node:${item.node.id}`);
          const label = group?.lastElementChild;
          if (label) {
            if (centerLabel) {
              const x = (item.rect.width - item.text.width) / 2;
              const y = (item.rect.height - item.text.height) / 2;
              label.setAttribute('transform', `translate(${x} ${y})`);
            } else if (label.getAttribute('transform')?.startsWith('translate(')) {
              label.setAttribute('transform', `translate(${left} ${top})`);
            }
            label.querySelectorAll<SVGElement>('text, tspan').forEach((text) => {
              const initial = textDefaults.current.get(text) ?? {
                fill: text.style.fill,
                weight: text.style.fontWeight,
              };
              textDefaults.current.set(text, initial);
              text.style.fill = style.textColor ?? initial.fill;
              text.style.fontWeight =
                style.fontWeight === undefined ? initial.weight : String(style.fontWeight);
            });
          }
        }
      });
      map?.render({ animate: false });
      if (changed) {
        requestAnimationFrame(() => {
          if (active) {
            mapRef.current?.fit();
          }
        });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to parse mind map input');
      mapRef.current?.destroy();
      mapRef.current = null;
    }
    return () => {
      active = false;
      stopCenteringLabels?.();
    };
  }, [
    markdown,
    data,
    viewOptions,
    nodeShape,
    nodeRadius,
    nodeStyle,
    lineColor,
    original,
    preset,
    resolved,
    visual,
  ]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === 'undefined') {
      return;
    }
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => mapRef.current?.fit());
    });
    observer.observe(svg.parentElement ?? svg);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(
    () => () => {
      mapRef.current?.destroy();
      mapRef.current = null;
    },
    []
  );

  const viewportStyles = getStyles('viewport');
  const viewportStyle = {
    ...(viewportStyles.style as React.CSSProperties),
    height,
  };

  return (
    <Box {...getStyles('root')} {...others} ref={ref}>
      <div
        {...viewportStyles}
        data-mantine-color-scheme={resolved}
        data-theme={selection}
        style={viewportStyle}
      >
        <svg
          {...getStyles('svg')}
          ref={svgRef}
          aria-label={labels.map}
          onWheelCapture={onWheelCapture}
        />
        {error && (
          <div role="alert" className={classes.error}>
            {error}
          </div>
        )}
        {withControls && (
          <Group {...getStyles('controls')} gap={4} role="group" aria-label={labels.controls}>
            <AppearanceMenu
              selection={selection}
              scheme={scheme}
              resolved={resolved}
              labels={labels}
              themes={themes}
              select={withThemeSwitcher ? select : undefined}
              changeScheme={withColorSchemeSwitcher ? changeScheme : undefined}
            />
            <ActionIcon
              variant="default"
              aria-label={labels.zoomIn}
              onClick={() => mapRef.current?.zoomIn()}
            >
              <IconPlus size={16} />
            </ActionIcon>
            <ActionIcon
              variant="default"
              aria-label={labels.zoomOut}
              onClick={() => mapRef.current?.zoomOut()}
            >
              <IconMinus size={16} />
            </ActionIcon>
            <ActionIcon variant="default" aria-label={labels.fit} onClick={fit}>
              <IconArrowsMaximize size={16} />
            </ActionIcon>
            <ActionIcon
              variant="default"
              aria-label={labels.reset}
              onClick={() => {
                mapRef.current?.expandAll();
                mapRef.current?.fit();
              }}
            >
              <IconZoomReset size={16} />
            </ActionIcon>
          </Group>
        )}
      </div>
    </Box>
  );
});
