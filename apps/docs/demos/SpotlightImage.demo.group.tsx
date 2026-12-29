import React, { useState } from 'react';
import { SpotlightImage } from '@mantyke/spotlight-image';
import { SpotlightImageGroup } from '@mantyke/spotlight-image/group';
import { Button, Group, Stack, Switch } from '@mantine/core';
import type { MantineDemo } from '@mantinex/demo';
import landscape from '../../../.storybook/public/fixtures/landscape-3000x2000.jpg';
import panorama from '../../../.storybook/public/fixtures/panorama-6000x1000.jpg';
import portrait from '../../../.storybook/public/fixtures/portrait-2000x3000.jpg';

const code = `import { useState } from 'react';
import { Button, Group, Stack, Switch } from '@mantine/core';
import { SpotlightImage } from '@mantyke/spotlight-image';
import { SpotlightImageGroup } from '@mantyke/spotlight-image/group';

const images = [
  { src: "/landscape.jpg", alt: 'Landscape grid' },
  { src: "/portrait.jpg", alt: 'Portrait grid' },
  { src: "/panorama.jpg", alt: 'Panorama grid' },
];

function Demo() {
  const [preload, setPreload] = useState(true);

  return (
    <Stack align="center">
      <Switch
        label="Preload adjacent images"
        checked={preload}
        onChange={(event) => setPreload(event.currentTarget.checked)}
      />
      <SpotlightImageGroup
        images={images}
        preloadAdjacent={preload}
        renderActions={({ index, src }) =>
          index === 0 ? (
            <Button component="a" href={src} download size="xs">
              Download
            </Button>
          ) : null
        }
      >
        {({ open }) => (
          <>
            <Group justify="center" gap="xs">
              {images.map((image, index) => (
                <SpotlightImage.Image
                  key={image.src}
                  {...image}
                  w={100}
                  h={80}
                  radius="md"
                  onClick={() => open(index)}
                />
              ))}
            </Group>
            <Button variant="light" onClick={() => open(1)}>
              Start at the second image
            </Button>
          </>
        )}
      </SpotlightImageGroup>
    </Stack>
  );
}`;

const images = [
  { src: landscape.src, alt: 'Landscape grid' },
  { src: portrait.src, alt: 'Portrait grid' },
  { src: panorama.src, alt: 'Panorama grid' },
];

function Demo() {
  const [preload, setPreload] = useState(true);

  return (
    <Stack align="center">
      <Switch
        label="Preload adjacent images"
        checked={preload}
        onChange={(event) => setPreload(event.currentTarget.checked)}
      />
      <SpotlightImageGroup
        images={images}
        preloadAdjacent={preload}
        renderActions={({ index, src }) =>
          index === 0 ? (
            <Button component="a" href={src} download size="xs">
              Download
            </Button>
          ) : null
        }
      >
        {({ open }) => (
          <>
            <Group justify="center" gap="xs">
              {images.map((image, index) => (
                <SpotlightImage.Image
                  key={image.src}
                  {...image}
                  w={100}
                  h={80}
                  radius="md"
                  onClick={() => open(index)}
                />
              ))}
            </Group>
            <Button variant="light" onClick={() => open(1)}>
              Start at the second image
            </Button>
          </>
        )}
      </SpotlightImageGroup>
    </Stack>
  );
}

export const group: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
};
