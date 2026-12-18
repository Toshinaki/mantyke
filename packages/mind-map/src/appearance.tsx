import React from 'react';
import { IconCheck, IconDeviceDesktop, IconMoon, IconPalette, IconSun } from '@tabler/icons-react';
import { ActionIcon, Menu } from '@mantine/core';
import type { MindMapLabels } from './mind-map';

export const presets = [
  'cards',
  'classic',
  'minimal',
  'monochrome',
  'pastel',
  'outline',
  'colorful',
  'organic',
] as const;
export type MindMapTheme = (typeof presets)[number];
export type MindMapSelection = MindMapTheme | 'original';
export type MindMapScheme = 'light' | 'dark' | 'auto';

export function appearance(name: MindMapTheme, dark: boolean) {
  const palette = dark
    ? ['#91a7ff', '#63e6be', '#ffc078', '#e599f7']
    : ['#4263eb', '#087f5b', '#d9480f', '#9c36b5'];
  const colors =
    name === 'monochrome'
      ? [dark ? '#ced4da' : '#495057']
      : name === 'organic'
        ? dark
          ? ['#96f2d7', '#d8f5a2', '#ffec99']
          : ['#099268', '#5c940d', '#b08900']
        : palette;
  const base = name === 'classic' || name === 'minimal' ? name : 'cards';
  return { base, colors, radius: name === 'organic' ? 1000 : name === 'outline' ? 0 : 8 };
}

const schemeIcons = { auto: IconDeviceDesktop, light: IconSun, dark: IconMoon };

export function AppearanceMenu({
  selection,
  scheme,
  resolved,
  labels,
  themes,
  select,
  changeScheme,
}: {
  selection: MindMapSelection;
  scheme: MindMapScheme;
  resolved: 'light' | 'dark';
  labels: MindMapLabels;
  themes: readonly MindMapTheme[];
  select?: (value: MindMapSelection) => void;
  changeScheme?: (value: MindMapScheme) => void;
}) {
  const SchemeIcon = schemeIcons[scheme];
  const dark = resolved === 'dark';
  return (
    <>
      {select && (
        <Menu position="top-end" shadow="md" width={190}>
          <Menu.Target>
            <ActionIcon variant="default" aria-label={labels.theme} title={labels.theme}>
              <IconPalette size={17} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown
            data-mantine-color-scheme={resolved}
            style={{ maxHeight: 'min(65vh, 430px)', overflowY: 'auto' }}
          >
            {(['original', ...themes] as const).map((name) => {
              const { colors, radius, base } = appearance(
                name === 'original' ? 'cards' : name,
                dark
              );
              const color = colors[0];
              return (
                <Menu.Item
                  key={name}
                  aria-pressed={selection === name}
                  onClick={() => select(name)}
                  leftSection={
                    name === 'original' ? (
                      <IconPalette size={20} />
                    ) : (
                      <svg aria-hidden width="30" height="19" viewBox="0 0 30 19">
                        <path
                          d="M1 10 Q9 10 11 4 H28 M1 10 Q9 10 11 15 H28"
                          fill="none"
                          stroke={color}
                          strokeWidth={name === 'organic' ? 2.5 : 1.3}
                        />
                        {[4, 15].map((y, i) => (
                          <rect
                            key={y}
                            x="11"
                            y={y - 3}
                            width="17"
                            height="6"
                            rx={Math.min(radius, 3)}
                            stroke={base === 'cards' ? colors[i % colors.length] : 'none'}
                            fill={colors[i % colors.length]}
                            fillOpacity={name === 'colorful' ? 1 : name === 'pastel' ? 0.35 : 0}
                          />
                        ))}
                      </svg>
                    )
                  }
                  rightSection={selection === name ? <IconCheck size={15} /> : null}
                >
                  {labels[name]}
                </Menu.Item>
              );
            })}
          </Menu.Dropdown>
        </Menu>
      )}
      {changeScheme && (
        <Menu position="top-end" shadow="md">
          <Menu.Target>
            <ActionIcon variant="default" aria-label={labels.scheme} title={labels.scheme}>
              <SchemeIcon size={17} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown data-mantine-color-scheme={resolved}>
            {(['auto', 'light', 'dark'] as const).map((value) => {
              const Icon = schemeIcons[value];
              return (
                <Menu.Item
                  key={value}
                  aria-pressed={scheme === value}
                  onClick={() => changeScheme(value)}
                  leftSection={<Icon size={16} />}
                  rightSection={scheme === value ? <IconCheck size={15} /> : null}
                >
                  {labels[value]}
                </Menu.Item>
              );
            })}
          </Menu.Dropdown>
        </Menu>
      )}
    </>
  );
}
