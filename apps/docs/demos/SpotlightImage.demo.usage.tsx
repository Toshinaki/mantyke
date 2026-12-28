import React from 'react';
import { SpotlightImage } from '@mantyke/spotlight-image';
import type { MantineDemo } from '@mantinex/demo';
import landscape from '../../../.storybook/public/fixtures/landscape-3000x2000.jpg';
import small from '../../../.storybook/public/fixtures/small-400x300.jpg';

const code = `import { SpotlightImage } from '@mantyke/spotlight-image';

function Demo() {
  return (
    <SpotlightImage
      src={"/small.jpg"}
      previewSrc={"/landscape.jpg"}
      alt="Landscape grid"
      w={240}
      radius="md"
    />
  );
}`;

function Demo() {
  return (
    <SpotlightImage
      src={small.src}
      previewSrc={landscape.src}
      alt="Landscape grid"
      w={240}
      radius="md"
    />
  );
}

export const usage: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
};
