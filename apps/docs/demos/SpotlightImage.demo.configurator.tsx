import React from 'react';
import { SpotlightImage } from '@mantyke/spotlight-image';
import type { MantineDemo } from '@mantinex/demo';
import landscape from '../../../.storybook/public/fixtures/landscape-3000x2000.jpg';

const code = `
import { SpotlightImage } from '@mantyke/spotlight-image';

function Demo() {
  return <SpotlightImage src="/landscape.jpg" alt="Landscape grid"{{props}} />;
}
`;

function Wrapper(props: React.ComponentProps<typeof SpotlightImage>) {
  return <SpotlightImage src={landscape.src} alt="Landscape grid" {...props} />;
}

export const configurator: MantineDemo = {
  type: 'configurator',
  component: Wrapper,
  code,
  centered: true,
  controls: [
    {
      type: 'select',
      prop: 'fit',
      initialValue: 'cover',
      libraryValue: 'cover',
      data: [
        { value: 'contain', label: 'contain' },
        { value: 'cover', label: 'cover' },
        { value: 'fill', label: 'fill' },
        { value: 'scale-down', label: 'scale-down' },
        { value: 'none', label: 'none' },
      ],
    },
    { type: 'number', prop: 'w', initialValue: 300, libraryValue: null, min: 200, max: 600 },
    { type: 'number', prop: 'h', initialValue: 200, libraryValue: null, min: 150, max: 400 },
    { type: 'size', prop: 'radius', initialValue: 'md', libraryValue: null },
    {
      type: 'number',
      prop: 'zoomSpeed',
      initialValue: 1.2,
      libraryValue: 1.2,
      min: 1.1,
      max: 2,
      step: 0.1,
    },
    { type: 'number', prop: 'maxZoom', initialValue: 5, libraryValue: 5, min: 2, max: 10 },
    { type: 'boolean', prop: 'keepImageInView', initialValue: false, libraryValue: false },
  ],
};
