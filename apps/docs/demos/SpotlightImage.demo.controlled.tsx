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
  const [original, setOriginal] = useState(false);
  const [status, setStatus] = useState('Loading');
  const open = () => {
    setOriginal(false);
    setStatus('Loading');
    setOpened(true);
  };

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
        src={original ? 'data:image/png;base64,AA==' : "/portrait.jpg"}
        alt="Portrait grid"
        opened={opened}
        onPreviewLoad={({ naturalWidth, naturalHeight }) =>
          setStatus([naturalWidth, naturalHeight].join(' × '))
        }
        onPreviewError={({ willFallback }) => {
          if (!willFallback) {
            setStatus('Image unavailable');
          }
        }}
        renderActions={() => (
          <Group gap="xs" justify="flex-end">
            <span role="status" style={{ color: 'white', background: '#222' }}>{status}</span>
            <Button size="xs" onClick={() => {
              setStatus('Loading');
              setOriginal(!original);
            }}>
              {original ? 'Back to preview' : 'Try missing original'}
            </Button>
          </Group>
        )}
        onClose={() => setOpened(false)}
      />
    </>
  );
}`;

function Demo() {
  const [opened, setOpened] = useState(false);
  const [original, setOriginal] = useState(false);
  const [status, setStatus] = useState('Loading');
  const open = () => {
    setOriginal(false);
    setStatus('Loading');
    setOpened(true);
  };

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
        src={original ? 'data:image/png;base64,AA==' : portrait.src}
        alt="Portrait grid"
        opened={opened}
        onPreviewLoad={({ naturalWidth, naturalHeight }) =>
          setStatus([naturalWidth, naturalHeight].join(' × '))
        }
        onPreviewError={({ willFallback }) => {
          if (!willFallback) {
            setStatus('Image unavailable');
          }
        }}
        renderActions={() => (
          <Group gap="xs" justify="flex-end">
            <span role="status" style={{ color: 'white', background: '#222' }}>
              {status}
            </span>
            <Button
              size="xs"
              onClick={() => {
                setStatus('Loading');
                setOriginal(!original);
              }}
            >
              {original ? 'Back to preview' : 'Try missing original'}
            </Button>
          </Group>
        )}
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
