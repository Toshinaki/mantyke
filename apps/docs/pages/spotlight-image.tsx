import React from 'react';
import { DocsTabs } from '../components/DocsTabs';
import { PageHeader } from '../components/PageHeader';
import { Shell } from '../components/Shell';
import { SPOTLIGHT_IMAGE_DATA } from '../data';
import docgen from '../docgen.json';
import Docs from '../spotlight-image.mdx';
import { STYLES_API_DATA } from '../styles-api';

// Docgen skips props inherited from Mantine Image and native image elements.
const imageProps = {
  src: { name: 'src', type: { name: 'string' }, description: 'Image URL.' },
  alt: {
    name: 'alt',
    type: { name: 'string' },
    description: 'Describe the image to give the trigger or dialog an accessible name.',
  },
  fallbackSrc: {
    name: 'fallbackSrc',
    type: { name: 'string' },
    description: 'Replacement URL if the image fails to load.',
  },
};

const components = {
  SpotlightImage: { props: { ...imageProps, ...docgen.SpotlightImage.props } },
  'SpotlightImage.Image': {
    props: {
      ...imageProps,
      fit: docgen.SpotlightImage.props.fit,
      onClick: {
        name: 'onClick',
        type: { name: 'React.MouseEventHandler<HTMLImageElement>' },
        required: true,
        description: 'Called when the user clicks the thumbnail or presses Enter or Space.',
      },
    },
  },
  'SpotlightImage.Modal': { props: { ...imageProps, ...docgen.SpotlightImageModal.props } },
  SpotlightImageGroup: docgen.SpotlightImageGroup,
};

export default function SpotlightImagePage() {
  return (
    <Shell>
      <PageHeader data={SPOTLIGHT_IMAGE_DATA} />
      <DocsTabs
        docgen={components}
        componentsProps={Object.keys(components)}
        componentsStyles={['SpotlightImage']}
        stylesApiData={STYLES_API_DATA}
      >
        <Docs />
      </DocsTabs>
    </Shell>
  );
}
