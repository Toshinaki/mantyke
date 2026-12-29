import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button, SimpleGrid } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { fixtureSrc, SPOTLIGHT_FIXTURES } from '../../../.storybook/fixtures';
import { SpotlightImageGroup } from './group';
import { SpotlightImage, type SpotlightImageProps } from './spotlight-image';

type FixtureName = keyof typeof SPOTLIGHT_FIXTURES;

interface PlaygroundArgs extends Omit<SpotlightImageProps, 'src' | 'alt' | 'modalProps'> {
  /** 打开的测试图片，覆盖常见尺寸与极端比例 */
  image: FixtureName;
  /** 对应 `modalProps.closeOnClickOutside` */
  closeOnClickOutside: boolean;
  thumbnailWidth: number;
  thumbnailHeight: number;
}

function Playground({
  image,
  closeOnClickOutside,
  thumbnailWidth,
  thumbnailHeight,
  ...props
}: PlaygroundArgs) {
  const fixture = SPOTLIGHT_FIXTURES[image];
  return (
    <div style={{ padding: 40 }}>
      <SpotlightImage
        {...props}
        src={fixtureSrc(fixture)}
        alt={fixture.name}
        w={thumbnailWidth}
        h={thumbnailHeight}
        modalProps={{ closeOnClickOutside }}
      />
    </div>
  );
}

const meta: Meta<PlaygroundArgs> = {
  title: 'SpotlightImage',
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ padding: 16 }}>
        <Story />
      </div>
    ),
  ],
  component: Playground,
  argTypes: {
    image: {
      control: 'select',
      options: Object.keys(SPOTLIGHT_FIXTURES),
      description: 'Test image (size and aspect ratio)',
    },
    fit: {
      control: 'select',
      options: ['contain', 'cover', 'fill', 'scale-down', 'none'],
      table: { defaultValue: { summary: 'cover' } },
    },
    zoomSpeed: {
      control: { type: 'range', min: 1.05, max: 3, step: 0.05 },
      table: { defaultValue: { summary: '1.2' } },
    },
    maxZoom: {
      control: { type: 'range', min: 1, max: 20, step: 0.5 },
      table: { defaultValue: { summary: '5' } },
    },
    minZoom: {
      control: { type: 'range', min: 0.05, max: 1, step: 0.05 },
      table: { defaultValue: { summary: '0.25' } },
    },
    keepImageInView: {
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    closeOnClickOutside: {
      control: 'boolean',
      description:
        '`modalProps.closeOnClickOutside`: close when the area around the image is clicked',
      table: { defaultValue: { summary: 'false' } },
    },
    radius: {
      control: 'select',
      options: ['xs', 'sm', 'md', 'lg', 'xl'],
    },
    thumbnailWidth: { control: { type: 'range', min: 80, max: 600, step: 10 } },
    thumbnailHeight: { control: { type: 'range', min: 60, max: 400, step: 10 } },
  },
  args: {
    image: 'landscape',
    fit: 'cover',
    zoomSpeed: 1.2,
    maxZoom: 5,
    minZoom: 0.25,
    keepImageInView: false,
    closeOnClickOutside: false,
    radius: 'md',
    thumbnailWidth: 300,
    thumbnailHeight: 200,
  },
};

export default meta;
type Story = StoryObj<PlaygroundArgs>;

export const Usage: Story = {};

export const CustomZoom: Story = {
  args: { zoomSpeed: 1.5, maxZoom: 8, minZoom: 0.5 },
};

export const TranslatedLabels: Story = {
  args: {
    labels: {
      zoomIn: '放大',
      zoomOut: '缩小',
      resetZoom: '重置缩放',
      close: '关闭',
      enterFullscreen: '进入全屏',
      exitFullscreen: '退出全屏',
      fullscreenUnsupported: '当前设备不支持全屏',
      loading: '图片加载中',
    },
  },
};

export const NewOptions: Story = {
  name: 'Close on click outside & keep in view',
  args: { closeOnClickOutside: true, keepImageInView: true },
};

const { landscape, portrait, small } = SPOTLIGHT_FIXTURES;
const photos = [landscape, portrait, small].map((fixture) => ({
  src: fixtureSrc(fixture),
  alt: fixture.name,
}));

export const SeparatePreview: Story = {
  render: () => (
    <SpotlightImage
      src={fixtureSrc(small)}
      previewSrc={fixtureSrc(landscape)}
      alt="Preview"
      w={240}
    />
  ),
};

function ControlledModal({ button }: { button: boolean }) {
  const [opened, { open, close }] = useDisclosure(false);
  return (
    <>
      {button ? (
        <Button onClick={open}>Open image</Button>
      ) : (
        <SpotlightImage.Image {...photos[0]} w={240} onClick={open} />
      )}
      <SpotlightImage.Modal {...photos[0]} opened={opened} onClose={close} />
    </>
  );
}

export const ImageAndModal: Story = { render: () => <ControlledModal button={false} /> };
export const ButtonAndModal: Story = { render: () => <ControlledModal button /> };

export const Grid: Story = {
  render: () => (
    <SpotlightImageGroup images={photos}>
      {({ open }) => (
        <SimpleGrid cols={3} maw={720}>
          {photos.map((photo, index) => (
            <SpotlightImage.Image key={photo.src} {...photo} h={150} onClick={() => open(index)} />
          ))}
        </SimpleGrid>
      )}
    </SpotlightImageGroup>
  ),
};

export const AlbumCover: Story = {
  render: () => (
    <SpotlightImageGroup images={photos}>
      {({ open }) => <SpotlightImage.Image {...photos[0]} w={240} onClick={() => open(0)} />}
    </SpotlightImageGroup>
  ),
};

export const AlbumButton: Story = {
  render: () => (
    <SpotlightImageGroup images={photos}>
      {({ open }) => <Button onClick={() => open(0)}>Browse {photos.length} images</Button>}
    </SpotlightImageGroup>
  ),
};

function ViewerActions() {
  const [original, setOriginal] = React.useState(false);
  const [status, setStatus] = React.useState('Loading');
  const images = [
    { ...photos[0], imageKey: 'cover', src: original ? photos[0].src : photos[2].src },
    { ...photos[1], imageKey: 'portrait' },
  ];

  return (
    <SpotlightImageGroup
      images={images}
      onPreviewLoad={({ naturalWidth, naturalHeight }) =>
        setStatus([naturalWidth, naturalHeight].join(' × '))
      }
      onPreviewError={({ willFallback }) => {
        if (!willFallback) {
          setStatus('Image unavailable');
        }
      }}
      renderActions={({ imageKey, src }) =>
        imageKey === 'cover' ? (
          <>
            <Button
              size="xs"
              onClick={() => {
                setStatus('Loading');
                setOriginal(!original);
              }}
            >
              {original ? 'Preview' : 'Original'}
            </Button>
            <Button size="xs" component="a" href={src} download>
              Download
            </Button>
          </>
        ) : null
      }
    >
      {({ open }) => <Button onClick={() => open(0)}>Open gallery · Last result: {status}</Button>}
    </SpotlightImageGroup>
  );
}

export const ActionsAndEvents: Story = {
  render: () => <ViewerActions />,
};

export const WithoutPreloading: Story = {
  render: () => (
    <SpotlightImageGroup images={photos} preloadAdjacent={false}>
      {({ open }) => <Button onClick={() => open(1)}>Open without preloading</Button>}
    </SpotlightImageGroup>
  ),
};
