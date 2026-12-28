import { SpotlightImage } from './index';

// 单图入口必须能在未安装多图依赖时独立使用。
jest.mock('@mantine/carousel', () => {
  throw new Error('单图入口加载了 @mantine/carousel');
});
jest.mock('embla-carousel', () => {
  throw new Error('单图入口加载了 embla-carousel');
});
jest.mock('embla-carousel-react', () => {
  throw new Error('单图入口加载了 embla-carousel-react');
});

it('单图入口无需安装轮播依赖', () => {
  expect(SpotlightImage.Image).toBeDefined();
  expect(SpotlightImage.Modal).toBeDefined();
});
