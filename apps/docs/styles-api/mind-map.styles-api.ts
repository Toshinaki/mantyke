import type { MindMapFactory } from '@mantyke/mind-map';
import type { StylesApiData } from '../components/styles-api.types';

export const MindMapStylesApi: StylesApiData<MindMapFactory> = {
  selectors: {
    root: 'Root element',
    viewport: 'Map viewport',
    controls: 'Zoom and fit controls',
    svg: 'Markmap SVG surface',
  },
  vars: {},
};
