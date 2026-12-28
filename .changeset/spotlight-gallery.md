---
'@mantyke/spotlight-image': minor
---

Use `previewSrc` to load a larger image when the viewer opens. Use `SpotlightImage.Image` and `SpotlightImage.Modal` separately to control the dialog from your own thumbnail or button.

Import `SpotlightImageGroup` from `@mantyke/spotlight-image/group` to browse multiple images in one dialog. Swipe or use the arrow keys to change images. Zoom in to pan, then reset to swipe again. Set `preloadAdjacent={false}` to load only the current image in the dialog.

Only the group entry needs `@mantine/carousel`, `embla-carousel` and `embla-carousel-react`. Match the Carousel version to Mantine Core and Hooks, and use version 8.6.x of both Embla packages. Existing single-image imports work without these dependencies.
