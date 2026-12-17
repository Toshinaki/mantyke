import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { presets } from './appearance';
import { MindMap, type MindMapData } from './mind-map';

const markdown = `# ReJeunesse 笔记
## 项目
### 目标与背景
#### 长中文节点用于检查换行与可读性
### 研究
#### 用户访谈
#### 竞品分析
## 设计
### 信息架构
### 交互原型
## 开发
### 前端
### 数据层
## 发布`;

const semanticMarkdown = `# 知识主题
## 💡 概念
### 心智模型：帮助解释用户如何理解系统
## 📌 事实
### 用户访谈中有 8 人提到导航难找
## ⭐ 重点
### 优先改进首次使用流程
## 🧾 示例
### 新用户完成第一条笔记的路径`;

const styledData: MindMapData = [
  {
    id: 'sheet-1',
    class: 'sheet',
    title: 'Knowledge map',
    rootTopic: {
      id: 'knowledge',
      title: '知识主题',
      children: {
        attached: [
          {
            id: 'concept',
            title: '概念：心智模型帮助解释用户如何理解系统',
            style: {
              id: 'concept-style',
              properties: {
                'shape-class': 'org.xmind.topicShape.ellipse',
                'fo:color': '#172033',
                'svg:fill': '#e7f5ff',
                'border-line-color': '#228be6',
                'line-color': '#228be6',
              },
            },
            children: { attached: [{ id: 'definition', title: '用一个具体定义补充概念' }] },
          },
          {
            id: 'facts',
            title: '事实：访谈结果',
            style: {
              id: 'fact-style',
              properties: {
                'shape-class': 'org.xmind.topicShape.rect',
                'fo:color': '#172033',
                'svg:fill': '#c3fae8',
                'border-line-color': '#099268',
                'line-color': '#099268',
                'line-width': '2pt',
              },
            },
            children: { attached: [{ id: 'fact', title: '8 位参与者提到导航难找' }] },
          },
          {
            id: 'priority',
            title: '重点：优先改进首次使用流程',
            style: {
              id: 'priority-style',
              properties: {
                'shape-class': 'org.xmind.topicShape.diamond',
                'fo:color': '#172033',
                'svg:fill': '#ffe8cc',
                'border-line-color': '#e8590c',
                'line-color': '#e8590c',
              },
            },
          },
          {
            id: 'example',
            title: '示例',
            style: {
              id: 'example-style',
              properties: {
                'shape-class': 'org.xmind.topicShape.roundedRect',
                'fo:color': '#172033',
                'svg:fill': '#e5dbff',
                'border-line-color': '#7950f2',
                'line-color': '#7950f2',
              },
            },
            children: { attached: [{ id: 'example-detail', title: '新用户完成第一条笔记的路径' }] },
          },
        ],
      },
    },
  },
];

const meta: Meta<typeof MindMap> = {
  title: 'MindMap',
  component: MindMap,
  args: {
    markdown,
    height: 520,
    defaultTheme: 'cards',
    layout: 'tree',
    defaultColorScheme: 'auto',
    colorDepth: 2,
  },
  argTypes: {
    markdown: { control: 'text', if: { arg: 'data', exists: false } },
    withControls: { control: 'boolean' },
    withThemeSwitcher: { control: 'boolean' },
    withColorSchemeSwitcher: { control: 'boolean' },
    data: {
      if: { arg: 'markdown', exists: false },
      control: 'object',
      description: 'XMind sheet data or content.json sheet array',
    },
    height: { control: 'number' },
    defaultTheme: {
      control: 'select',
      options: presets,
    },
    layout: { control: 'select', options: ['tree', 'two-sided', 'org-chart'] },
    defaultColorScheme: { control: 'select', options: ['light', 'dark', 'auto'] },
    branchColors: { control: 'object', description: 'One CSS color or a list of branch colors' },
    colorDepth: { control: { type: 'range', min: 0, max: 5, step: 1 } },
    lineColor: { control: 'color' },
    levelGap: { control: { type: 'range', min: 40, max: 180, step: 10 } },
    siblingGap: { control: { type: 'range', min: 4, max: 48, step: 2 } },
    nodeShape: {
      control: 'select',
      options: ['rounded', 'rectangle', 'circle', 'ellipse', 'diamond'],
    },
    nodeRadius: { control: { type: 'range', min: 0, max: 24, step: 1 } },
    wrapWidth: { control: { type: 'range', min: 100, max: 360, step: 20 } },
    nodeStyle: { control: 'object' },
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 'clamp(4px, 2vw, 24px)', maxWidth: 1000, marginInline: 'auto' }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof MindMap>;

export const Basic: Story = { name: 'Playground' };

export const JsonPerNodeStyles: Story = {
  name: 'XMind topic styles',
  args: {
    markdown: undefined,
    data: styledData,
    defaultTheme: 'cards',
    height: 560,
    colorDepth: 0,
  },
};

export const SemanticMarkers: Story = {
  name: 'Markdown markers',
  args: { markdown: semanticMarkdown, defaultTheme: 'cards', colorDepth: 1 },
};

const comparisonMarkdown = '# 笔记\n## 阅读\n### 摘录\n### 疑问\n## 写作\n### 草稿';

export const ThemeGallery: Story = {
  name: 'Theme comparison',
  parameters: { controls: { include: ['defaultColorScheme'] } },
  render: ({ defaultColorScheme }) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
        gap: 20,
      }}
    >
      {presets.map((preset) => (
        <div key={preset}>
          <h3 style={{ margin: '0 0 8px', textTransform: 'capitalize', fontSize: 15 }}>{preset}</h3>
          <MindMap
            key={defaultColorScheme}
            markdown={comparisonMarkdown}
            defaultTheme={preset}
            defaultColorScheme={defaultColorScheme}
            height={240}
            withControls={false}
          />
        </div>
      ))}
    </div>
  ),
};

export const Dark: Story = {
  name: 'Dark mode',
  args: { defaultColorScheme: 'dark', defaultTheme: 'pastel' },
};

export const Layouts: Story = {
  name: 'Layout comparison',
  parameters: { controls: { include: ['defaultTheme', 'defaultColorScheme'] } },
  render: ({ defaultTheme, defaultColorScheme }) => (
    <>
      {(['tree', 'two-sided', 'org-chart'] as const).map((layout) => (
        <div key={layout}>
          <h3 style={{ margin: '16px 0 8px', fontSize: 15 }}>
            {{ tree: 'Tree', 'two-sided': 'Two-sided', 'org-chart': 'Org chart' }[layout]}
          </h3>
          <MindMap
            key={defaultColorScheme}
            markdown={comparisonMarkdown}
            layout={layout}
            defaultTheme={defaultTheme}
            defaultColorScheme={defaultColorScheme}
            height={300}
            withControls={false}
          />
        </div>
      ))}
    </>
  ),
};

export const NodeShapes: Story = {
  name: 'Node shapes and wrapping',
  args: {
    markdown: `# Shapes\n## Root\n### Short label\n### Another label\n### 长中文节点会自动换行，圆形和椭圆会随文字尺寸留出空间`,
    height: 520,
    defaultTheme: 'cards',
    nodeShape: 'rounded',
    wrapWidth: 220,
  },
};

export const ChineseLongNodes: Story = {
  name: 'Mobile · Long Chinese labels',
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360, marginInline: 'auto' }}>
        <Story />
      </div>
    ),
  ],
  args: {
    markdown: `# 中文思维导图\n## 研究主题\n### 长中文节点用于观察在手机窄屏与缩放时的清晰度和阅读体验\n### 使用普通 Markdown 标题和列表构建层级\n## 下一步\n### 访谈与用户需求整理`,
    height: 420,
  },
};

export const LocalizedControls: Story = {
  name: 'Chinese controls',
  args: {
    labels: {
      map: '思维导图',
      controls: '导图控件',
      theme: '导图主题',
      scheme: '明暗模式',
      auto: '跟随页面',
      dark: '深色',
      light: '浅色',
      original: '原始样式',
      cards: '卡片',
      classic: '经典',
      minimal: '极简',
      monochrome: '单色',
      pastel: '柔和',
      outline: '轮廓',
      colorful: '多彩',
      organic: '自然',
      zoomIn: '放大',
      zoomOut: '缩小',
      fit: '适配视图',
      reset: '重置视图',
    },
  },
};

export const LimitedThemes: Story = {
  name: 'Limited theme menu',
  args: { themes: ['pastel', 'organic', 'outline'], defaultTheme: 'organic' },
};

export const NavigationOnly: Story = {
  args: { withThemeSwitcher: false, withColorSchemeSwitcher: false },
};

export const NoControls: Story = { args: { withControls: false } };
