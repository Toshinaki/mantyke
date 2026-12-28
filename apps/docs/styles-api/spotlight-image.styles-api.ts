import type { SpotlightImageFactory } from '@mantyke/spotlight-image';
import type { StylesApiData } from '../components/styles-api.types';

export const SpotlightImageStylesApi: StylesApiData<SpotlightImageFactory> = {
  selectors: {
    root: 'Clickable thumbnail rendered by SpotlightImage or SpotlightImage.Image',
  },

  vars: {
    root: {},
  },
};
