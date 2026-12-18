import React from 'react';
import { DocsTabs } from '../components/DocsTabs';
import { PageHeader } from '../components/PageHeader';
import { Shell } from '../components/Shell';
import { MIND_MAP_DATA } from '../data';
import docgen from '../docgen.json';
import Docs from '../mind-map.mdx';
import { STYLES_API_DATA } from '../styles-api';

export default function MindMapPage() {
  return (
    <Shell>
      <PageHeader data={MIND_MAP_DATA} />
      <DocsTabs
        docgen={docgen}
        componentsProps={['MindMap']}
        componentsStyles={['MindMap']}
        stylesApiData={STYLES_API_DATA}
      >
        <Docs />
      </DocsTabs>
    </Shell>
  );
}
