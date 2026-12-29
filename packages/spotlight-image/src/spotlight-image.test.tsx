import React from 'react';
import { act, fireEvent, within } from '@testing-library/react';
import { render, screen, tests } from '@mantine-tests/core';
import { SpotlightImage, SpotlightImageProps, SpotlightImageStylesNames } from './index';

const defaultProps: SpotlightImageProps = {
  src: 'test.jpg',
  alt: 'test image',
};

describe('@mantyke/spotlight-image/SpotlightImage', () => {
  tests.itSupportsSystemProps<SpotlightImageProps, SpotlightImageStylesNames>({
    component: SpotlightImage,
    props: defaultProps,
    polymorphic: false,
    styleProps: true,
    extend: true,
    variant: false,
    size: false,
    classes: true,
    refType: HTMLImageElement,
    displayName: 'SpotlightImage',
    stylesApiSelectors: ['root'],
  });

  it('renders image with correct src and alt', () => {
    render(<SpotlightImage src="test.jpg" alt="test image" />);
    expect(screen.getByAltText('test image')).toBeInTheDocument();
    expect(screen.getByAltText('test image')).toHaveAttribute('src', 'test.jpg');
  });

  it('keeps image and viewer options available to style callbacks', () => {
    render(
      <SpotlightImage
        {...defaultProps}
        fit="contain"
        zoomSpeed={2}
        styles={(_, props) => ({
          root: { width: props.fit === 'contain' && props.zoomSpeed === 2 ? 120 : 240 },
        })}
      />
    );
    expect(screen.getByRole('button')).toHaveStyle({ width: '120px' });
  });

  it('loads previewSrc only in the opened dialog and retains the thumbnail', async () => {
    render(<SpotlightImage {...defaultProps} previewSrc="large.jpg" />);
    const trigger = screen.getByRole('button', { name: 'test image' });
    expect(screen.getAllByAltText('test image')).toHaveLength(1);
    expect(trigger).toHaveAttribute('src', 'test.jpg');
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'large.jpg');
    expect(trigger).toHaveAttribute('src', 'test.jpg');
  });

  it('opens modal on click', async () => {
    render(<SpotlightImage src="test.jpg" alt="test image" />);

    await act(async () => {
      screen.getByAltText('test image').click();
    });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('names the dialog after the image alt', async () => {
    render(<SpotlightImage src="test.jpg" alt="test image" />);

    await act(async () => {
      screen.getByAltText('test image').click();
    });

    expect(screen.getByRole('dialog')).toHaveAccessibleName('test image');
  });

  it('shows a loading indicator until the image has loaded', async () => {
    render(<SpotlightImage src="test.jpg" alt="test image" />);

    await act(async () => {
      screen.getByAltText('test image').click();
    });
    expect(screen.getByRole('status', { name: 'Loading image' })).toBeInTheDocument();

    const viewerImage = within(screen.getByRole('dialog')).getByRole('img');
    fireEvent.load(viewerImage);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('stops the loading indicator when the image fails to load', async () => {
    render(<SpotlightImage src="missing.jpg" alt="test image" />);

    await act(async () => {
      screen.getByAltText('test image').click();
    });

    fireEvent.error(within(screen.getByRole('dialog')).getByRole('img'));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('keeps thumbnail events separate and identifies each requested resource', async () => {
    const load = jest.fn();
    const error = jest.fn();
    const thumbnail = jest.fn();
    render(
      <SpotlightImage
        src="thumb.jpg"
        alt="Lake"
        previewSrc="full.jpg"
        fallbackSrc="backup.jpg"
        onLoad={thumbnail}
        onPreviewLoad={load}
        onPreviewError={error}
        renderActions={({ src }) => <button type="button">{src}</button>}
      />
    );
    const trigger = screen.getByAltText('Lake');
    fireEvent.load(trigger);
    expect(thumbnail).toHaveBeenCalledTimes(1);
    expect(load).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('full.jpg')).toBeInTheDocument();
    fireEvent.error(dialog.getByRole('img'));
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({
        src: 'full.jpg',
        currentSrc: expect.stringMatching(/full.jpg$/),
        isFallback: false,
        willFallback: true,
      })
    );
    fireEvent.load(dialog.getByRole('img'));
    expect(load).toHaveBeenCalledWith(
      expect.objectContaining({
        src: 'full.jpg',
        currentSrc: expect.stringMatching(/backup.jpg$/),
        isFallback: true,
      })
    );
    expect(thumbnail).toHaveBeenCalledTimes(1);
  });

  it('shows fallbackSrc in the viewer when the image fails to load', async () => {
    render(<SpotlightImage src="missing.jpg" alt="test image" fallbackSrc="fallback.jpg" />);

    await act(async () => {
      screen.getByAltText('test image').click();
    });

    const dialog = screen.getByRole('dialog');
    fireEvent.error(within(dialog).getByRole('img'));
    expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'fallback.jpg');
    // 备用图片还在加载，加载指示保留到它加载完成
    expect(screen.getByRole('status')).toBeInTheDocument();

    fireEvent.load(within(dialog).getByRole('img'));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('replaces only the labels that are passed', async () => {
    render(<SpotlightImage src="test.jpg" alt="test image" labels={{ close: '关闭' }} />);

    await act(async () => {
      screen.getByAltText('test image').click();
    });

    expect(screen.getByRole('button', { name: '关闭' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument();
  });
});
