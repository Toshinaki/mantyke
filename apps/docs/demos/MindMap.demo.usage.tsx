import React from 'react';
import { MindMap } from '@mantyke/mind-map';
import type { MantineDemo } from '@mantinex/demo';

const code = `import { MindMap } from '@mantyke/mind-map';
import '@mantyke/mind-map/styles.css';

function Demo() {
  return <MindMap markdown={\`# Notes\\n## Ideas\\n### Research\`} />;
}`;

function Demo() {
  return <MindMap markdown={'# Notes\n## Ideas\n### Research'} />;
}

export const usage: MantineDemo = {
  type: 'code',
  code,
  component: Demo,
};
