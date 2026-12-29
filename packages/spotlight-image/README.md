# @mantyke/spotlight-image

Open one image or browse a gallery in a shared Mantine dialog with zoom, pan and fullscreen controls.

[![NPM Version](https://img.shields.io/npm/v/@mantyke/spotlight-image)](https://www.npmjs.com/package/@mantyke/spotlight-image)
[![NPM Downloads](https://img.shields.io/npm/dm/@mantyke/spotlight-image)](https://www.npmjs.com/package/@mantyke/spotlight-image)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/@mantyke/spotlight-image)](https://bundlephobia.com/package/@mantyke/spotlight-image)
[![License](https://img.shields.io/npm/l/@mantyke/spotlight-image)](./LICENSE)
[![CI](https://github.com/Toshinaki/mantyke/workflows/CI/badge.svg)](https://github.com/Toshinaki/mantyke/actions)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/Toshinaki/mantyke/pulls)


## Features

- 🔍 **Zoom Controls** - Mouse wheel or buttons to zoom in/out
- 🖱️ **Pan & Drag** - Drag image when zoomed in
- 🖼️ **Fullscreen Mode** - Toggle fullscreen for immersive viewing
- ⚡ **Smooth Animations** - Fluid transitions and interactions
- 🎨 **Mantine Integration** - Works seamlessly with Mantine theme
- ♿ **Keyboard Support** - ESC to close, accessible controls
- 🌐 **Localizable** - Replace the viewer's texts with the `labels` prop
- ⏳ **Loading & Fallback** - Loading indicator for slow images, `fallbackSrc` when an image fails to load
- 📱 **Responsive** - Adapts to viewport size
- 🎯 **TypeScript** - Full type safety and IntelliSense

## Installation

Use React and React DOM 19.2 or newer in the 19.x series. Install matching versions of Mantine Core and Hooks. For Mantine 7 or 8, use the last 0.x release of SpotlightImage.

```bash
pnpm add @mantyke/spotlight-image @mantine/core@9 @mantine/hooks@9 @tabler/icons-react@^3 clsx@^2
```

With npm or Yarn, replace `pnpm add` with `npm install` or `yarn add`.
Import both stylesheets once and wrap your app in `MantineProvider` from `@mantine/core`.

```tsx
import '@mantine/core/styles.css';
import '@mantyke/spotlight-image/styles.css';
```

## Single image

Use your own image URLs in these examples. The thumbnail displays `src`. The dialog requests `previewSrc` when opened. Omit `previewSrc` to use the same file in both places. The main entry works without Carousel or Embla.

```tsx
import { SpotlightImage } from '@mantyke/spotlight-image';

function Photo() {
  return (
    <SpotlightImage
      src="/lake-thumbnail.jpg"
      previewSrc="/lake.jpg"
      alt="A mountain reflected in a lake"
      w={300}
      radius="md"
    />
  );
}
```

## Control the dialog

`SpotlightImage.Image` renders a thumbnail and calls your `onClick` handler on click, Enter or Space. It does not create a dialog. Use it or a regular button to open `SpotlightImage.Modal`.

```tsx
import { useState } from 'react';
import { SpotlightImage } from '@mantyke/spotlight-image';

function PhotoPreview() {
  const [opened, setOpened] = useState(false);
  const open = () => setOpened(true);

  return (
    <>
      <SpotlightImage.Image src="/lake-thumbnail.jpg" alt="Mountain lake" onClick={open} />
      <button type="button" onClick={open}>Open photo</button>
      <SpotlightImage.Modal
        src="/lake.jpg"
        alt="Mountain lake"
        opened={opened}
        onClose={() => setOpened(false)}
      />
    </>
  );
}
```

To manage navigation yourself, pass `onPrevious` and `onNext` to the modal. Each callback enables its button and arrow key. Update the displayed image in the callback. Omit the callback for a direction when no image is available. Change `imageKey` to reset zoom between entries with the same URL.

## Gallery

Only the `/group` entry needs the following packages. Replace `9.8.3` with the exact version of Mantine Core and Hooks in your app.

```bash
pnpm add @mantine/carousel@9.8.3 embla-carousel@^8.6.0 embla-carousel-react@^8.6.0
```

Import `SpotlightImageGroup` separately. Its child function receives `open(index)`, which opens the shared viewer at the corresponding position in `images`. The first position is 0.

```tsx
import { SpotlightImage } from '@mantyke/spotlight-image';
import { SpotlightImageGroup } from '@mantyke/spotlight-image/group';

const images = [
  { src: '/lake.jpg', alt: 'Mountain lake', thumbnail: '/lake-small.jpg' },
  { src: '/coast.jpg', alt: 'Rocky coast', thumbnail: '/coast-small.jpg' },
];

function Gallery() {
  return (
    <SpotlightImageGroup images={images}>
      {({ open }) => (
        <>
          {images.map((image, index) => (
            <SpotlightImage.Image
              key={image.src}
              src={image.thumbnail}
              alt={image.alt}
              w={120}
              onClick={() => open(index)}
            />
          ))}
          <button type="button" onClick={() => open(1)}>Open the coast</button>
        </>
      )}
    </SpotlightImageGroup>
  );
}
```

Here `thumbnail` is an extra field used by the example. The viewer reads `src`, `alt` and `fallbackSrc` from each item.
By default it loads the current image and its immediate neighbors. Set `preloadAdjacent={false}` to load only the current image in the dialog. The page still loads its thumbnails.

Swipe, drag or use the arrow keys to change images. Dragging a zoomed-in image pans it. Reset zoom to swipe again. Changing images resets the view.

## Toolbar actions and image loading

Use `renderActions` to add controls alongside the built-in buttons. The gallery
below offers a download only for the first image.

```tsx
<SpotlightImageGroup
  images={images}
  renderActions={({ index, src }) =>
    index === 0 ? <a href={src} download>Download</a> : null
  }
>
  {({ open }) => <button onClick={() => open(0)}>Open gallery</button>}
</SpotlightImageGroup>
```

`renderActions`, `onPreviewLoad` and `onPreviewError` work on `SpotlightImage`, `SpotlightImage.Modal`
and `SpotlightImageGroup`. Each receives the requested viewer URL (`src`),
`alt`, the optional `imageKey` from the modal or group item, and the zero-based
`index` for groups. The thumbnail still uses its own `onLoad` and `onError`.

Viewer events also report the URL that triggered the event (`currentSrc`) and
whether it belongs to the backup image (`isFallback`). If the main image fails
and a different `fallbackSrc` is available, `onPreviewError` reports
`willFallback: true` before the retry. The retry either succeeds and calls
`onPreviewLoad` or fails and calls `onPreviewError` with `willFallback: false`.
Without a backup, the first failure is final. Only the image currently open
in the viewer sends callbacks. Adjacent images preloaded by the gallery do not.

## Viewer options

### With Custom Zoom Settings

```tsx
<SpotlightImage
  src="/image.jpg"
  alt="Custom zoom"
  zoomSpeed={1.5}
  maxZoom={8}
  minZoom={0.5}
/>
```

### With Modal Props

```tsx
<SpotlightImage
  src="/image.jpg"
  alt="Custom modal"
  modalProps={{
    overlayProps: {
      backgroundOpacity: 0.95,
      blur: 5
    }
  }}
/>
```

Use `backgroundOpacity` to change how dark the backdrop is. Do not set `opacity` on the overlay: Mantine animates it to fade the backdrop in and out, so a fixed value makes the backdrop appear and disappear abruptly.

### With a Fallback Image

`fallbackSrc` is used if the thumbnail or the image in the dialog fails to load.

```tsx
<SpotlightImage
  src="/image.jpg"
  alt="With fallback"
  fallbackSrc="/placeholder.jpg"
/>
```

### With Translated Labels

Pass only the texts to replace. The rest keep their English defaults:

```tsx
<SpotlightImage
  src="/image.jpg"
  alt="山景"
  labels={{
    zoomIn: '放大',
    zoomOut: '缩小',
    resetZoom: '重置缩放',
    close: '关闭',
    enterFullscreen: '进入全屏',
    exitFullscreen: '退出全屏',
    fullscreenUnsupported: '当前设备不支持全屏',
    loading: '图片加载中',
    previous: '上一张',
    next: '下一张',
  }}
/>
```

To translate every `SpotlightImage` at once, set `labels` as a default prop in the Mantine theme (`theme.components.SpotlightImage`).

## Props

### SpotlightImageProps

Accepts Mantine image props. To handle clicks yourself, use `SpotlightImage.Image`.

| Prop         | Type                                                       | Default      | Description                   |
| ------------ | ---------------------------------------------------------- | ------------ | ----------------------------- |
| `src`        | `string`                                                   | **required** | Image source URL              |
| `renderActions` | `(context: SpotlightImageContext) => React.ReactNode` | — | Add toolbar controls |
| `onPreviewLoad` | `(event: SpotlightImageLoadEvent) => void` | — | Read the loaded image dimensions from `naturalWidth` and `naturalHeight` |
| `onPreviewError` | `(event: SpotlightImageErrorEvent) => void` | — | Check `willFallback` to see if the viewer will try a backup |
| `previewSrc` | `string` | `src` | Image URL for the dialog |
| `alt` | `string` | — | Provide a description to name the thumbnail and dialog |
| `fit`        | `'contain' \| 'cover' \| 'fill' \| 'scale-down' \| 'none'` | `'cover'`    | Thumbnail fit            |
| `zoomSpeed`  | `number`                                                   | `1.2`        | Zoom multiplier per step      |
| `maxZoom`    | `number`                                                   | `5`          | Maximum zoom level            |
| `minZoom`    | `number`                                                   | `0.25`       | Minimum zoom level. If the fit-to-screen zoom is lower, it is used instead |
| `keepImageInView` | `boolean`                                             | `false`      | Stop the zoomed image from being dragged out of view |
| `modalProps` | `Omit<ModalProps, 'opened' \| 'onClose' \| 'fullScreen' \| 'withCloseButton'>` | `{}`         | Props passed to Mantine Modal. Set `closeOnClickOutside: true` to close when the area around the image is clicked |
| `fallbackSrc` | `string`                                                  | -            | Each image uses this URL only if its own request fails. A failed thumbnail does not replace a working `previewSrc`. |
| `labels`     | `Partial<SpotlightImageLabels>`                            | English      | Texts of the viewer: button names, loading indicator and the fullscreen hint |
| `width`      | `number \| string`                                         | -            | Image width                   |
| `height`     | `number \| string`                                         | -            | Image height                  |
| `radius`     | `MantineRadius`                                            | -            | Border radius                 |

### Trigger, modal and group props

- `SpotlightImageTriggerProps` accepts thumbnail props, a required `onClick` handler and an optional image `ref`.
- `SpotlightImageModalProps` requires `opened: boolean` and `onClose: () => void`. Supply the displayed URL as `src`. Optional props include `imageKey` (string or number), `onPrevious` and `onNext` (callbacks without arguments).
- `SpotlightImageGroupProps` requires `images` (a readonly array of `SpotlightImageItem`) and a child function receiving `{ open }`. The optional boolean `preloadAdjacent` defaults to true.
- Each `SpotlightImageItem` requires a string `src`. The strings `alt` and `fallbackSrc` are optional.
- Both the modal and the group accept `zoomSpeed`, `minZoom`, `maxZoom`, `keepImageInView`, `modalProps` and `labels`. Pass `labels.previous` and `labels.next` to translate navigation buttons.

## Styles API

### Selectors

- `root` - Clickable thumbnail in `SpotlightImage` or `SpotlightImage.Image`. Use `modalProps` to style the dialog.

## Controls

### Mouse

- **Click image** - Open spotlight view
- **Mouse wheel** - Zoom in/out around the pointer
- **Trackpad pinch** - Zoom in/out smoothly
- **Click & drag** - Pan when zoomed
- **Click outside the image** - Close spotlight (when `modalProps.closeOnClickOutside` is enabled)

### Touch

- **Tap image** - Open spotlight view
- **Pinch** - Zoom in/out
- **Single-finger drag** - Pan when zoomed

### Buttons

- **Zoom In** - Increase zoom level
- **Zoom Out** - Decrease zoom level
- **Reset** - Return to fit-to-screen
- **Fullscreen** - Toggle fullscreen mode. Shown as disabled on devices without the Fullscreen API (such as iPhone Safari)
- **Close** - Close spotlight

### Keyboard

- **ESC** - Close spotlight view
- **+** / **=** - Zoom in
- **-** - Zoom out
- **0** - Reset zoom
- **Enter** / **Space** - Open spotlight from thumbnail

## Accessibility

- The thumbnail is a button: it can be focused and opened with **Enter** or **Space**.
- The viewer dialog is named after the image's `alt`, so screen readers announce which image is open.
- While the full-size image is loading, the viewer shows a loading indicator (`role="status"`).
- Every control has an accessible name, which can be translated with `labels`.

## Styling

### Layer Styles

If you use CSS layers, import the layered stylesheet instead of the regular SpotlightImage stylesheet.

```tsx
import '@mantyke/spotlight-image/styles.layer.css';
```

### Custom Styles

```tsx
<SpotlightImage
  src="/image.jpg"
  alt="Custom styles"
  classNames={{
    root: 'my-custom-image'
  }}
  styles={{
    root: { borderRadius: '8px' }
  }}
/>
```

## TypeScript

Fully typed with exported interfaces:

```tsx
import type {
  SpotlightImageProps,
  SpotlightImageTriggerProps,
  SpotlightImageModalProps,
  SpotlightImageContext,
  SpotlightImageLoadEvent,
  SpotlightImageErrorEvent,
  SpotlightImageFactory,
  SpotlightImageLabels,
  SpotlightImageStylesNames,
  SpotlightImageCssVariables,
} from '@mantyke/spotlight-image';
import type { SpotlightImageGroupProps, SpotlightImageItem } from '@mantyke/spotlight-image/group';
```

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers

<!-- sponsor:start -->
<!-- 由 Ishtar-Gate/.github 的 sponsor/build.mjs 生成，不要直接修改 -->

## Support

`@mantyke/spotlight-image` is free and maintained in my spare time. If it helps you, you can buy me a cup of tea:

| [![Ko-fi](https://img.shields.io/badge/Ko--fi-ishtar__gate-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/ishtar_gate) | [![WeChat](https://img.shields.io/badge/WeChat-07C160?logo=wechat&logoColor=white)](https://raw.githubusercontent.com/Ishtar-Gate/.github/main/sponsor/qr/wechat.png) | [![Alipay](https://img.shields.io/badge/Alipay-1677FF?logo=alipay&logoColor=white)](https://raw.githubusercontent.com/Ishtar-Gate/.github/main/sponsor/qr/alipay.png) | [![GitHub Sponsors](https://img.shields.io/badge/GitHub%20Sponsors-Ishtar--Gate-EA4AAA?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/Ishtar-Gate) |
| :---: | :---: | :---: | :---: |
| <img src="https://raw.githubusercontent.com/Ishtar-Gate/.github/main/sponsor/qr/kofi.png" width="140" alt="Ko-fi QR code"> | <img src="https://raw.githubusercontent.com/Ishtar-Gate/.github/main/sponsor/qr/wechat.png" width="140" alt="WeChat QR code"> | <img src="https://raw.githubusercontent.com/Ishtar-Gate/.github/main/sponsor/qr/alipay.png" width="140" alt="Alipay QR code"> | <img src="https://raw.githubusercontent.com/Ishtar-Gate/.github/main/sponsor/qr/github-sponsors.png" width="140" alt="GitHub Sponsors QR code"> |
| Card and more, no sign-up needed | Scan with WeChat | Scan with Alipay | For people already on GitHub, one-time or monthly |

Ishtar Gate (多宝 in Chinese and Japanese) is where I publish my small tools, and sponsorships go through its accounts.

## Author

[Author's website](https://re-jeunesse.org/) · [Ishtar Gate on GitHub](https://github.com/Ishtar-Gate)
<!-- sponsor:end -->

## License

MIT

## Links

- [Documentation](https://toshinaki.github.io/mantyke/spotlight-image)
- [GitHub](https://github.com/Toshinaki/mantyke)
- [Issues](https://github.com/Toshinaki/mantyke/issues)
- [Mantine](https://mantine.dev)

## Keywords

`mantine` `react` `image-viewer` `lightbox` `zoom` `pan` `fullscreen` `typescript` `image-zoom` `photo-viewer` `image-lightbox` `responsive` `interactive` `ui-component`