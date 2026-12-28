import React, { useState } from 'react';
import { SpotlightImage } from '@mantyke/spotlight-image';
import { Button, Group } from '@mantine/core';
import type { MantineDemo } from '@mantinex/demo';
import portrait from '../../../.storybook/public/fixtures/portrait-2000x3000.jpg';

const code = `import { useState } from 'react';
import { Button, Group } from '@mantine/core';
import { SpotlightImage } from '@mantyke/spotlight-image';

function Demo() {
  const [opened, setOpened] = useState(false);
  const open = () => setOpened(true);

  return (
    <>
      <Group justify="center">
        <SpotlightImage.Image
          src={"/portrait.jpg"}
          alt="Portrait grid"
          w={100}
          radius="md"
          onClick={open}
        />
        <Button onClick={open}>Open portrait</Button>
      </Group>
      <SpotlightImage.Modal
        src={"/portrait.jpg"}
        alt="Portrait grid"
        opened={opened}
        onClose={() => setOpened(false)}
      />
    </>
  );
}`;

function Demo() {
  const [opened, setOpened] = useState(false);
  const open = () => setOpened(true);

  return (
    <>
      <Group justify="center">
        <SpotlightImage.Image
          src={portrait.src}
          alt="Portrait grid"
          w={100}
          radius="md"
          onClick={open}
        />
        <Button onClick={open}>Open portrait</Button>
      </Group>
      <SpotlightImage.Modal
        src={portrait.src}
        alt="Portrait grid"
        opened={opened}
        onClose={() => setOpened(false)}
      />
    </>
  );
}

export const controlled: MantineDemo = {
  type: 'code',
  component: Demo,
  code,
  centered: true,
};
