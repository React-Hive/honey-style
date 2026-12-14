import type { ReactElement } from 'react';
import React from 'react';
import { render } from '@testing-library/react';

import { themeMock } from '../__mocks__';
import { HoneyStyleProvider } from '../providers';
import { processCss } from '../css';
import { styled } from '../styled';

vi.mock('../css', async importOriginal => {
  const actual = await importOriginal<typeof import('../css')>();

  return {
    ...actual,
    processCss: vi.fn(actual.processCss),
  };
});

const customRender = (element: ReactElement) =>
  render(<HoneyStyleProvider theme={themeMock}>{element}</HoneyStyleProvider>);

const getMountedCss = () =>
  Array.from(document.head.querySelectorAll('style[data-honey-style]'))
    .map(styleElement => styleElement.textContent)
    .join('\n');

const getHoneyClassName = (element: Element) =>
  Array.from(element.classList).find(className => className.startsWith('hscn-'));

beforeEach(() => {
  vi.mocked(processCss).mockClear();
});

describe('[styled]: style mounting', () => {
  it('should process the CSS of a class name once for all instances sharing it', () => {
    const Box = styled('div')`
      color: rgb(1, 2, 3);
    `;

    const { getAllByTestId } = customRender(
      <>
        {Array.from({ length: 50 }, (_, index) => (
          <Box key={index} data-testid="box" />
        ))}
      </>,
    );

    const classNames = new Set(getAllByTestId('box').map(getHoneyClassName));

    expect(classNames.size).toBe(1);
    expect(processCss).toHaveBeenCalledTimes(1);
    expect(getMountedCss()).toContain(`.${[...classNames][0]}`);
    expect(getMountedCss()).toContain('rgb(1, 2, 3)');
  });

  it('should process the CSS of each distinct class name once', () => {
    const Box = styled<{ shade: number }, 'div'>('div')`
      ${({ shade }) => `color: rgb(${shade}, 20, 30);`}
    `;

    customRender(
      <>
        {Array.from({ length: 30 }, (_, index) => (
          <Box key={index} shade={index % 3} />
        ))}
      </>,
    );

    expect(processCss).toHaveBeenCalledTimes(3);

    [0, 1, 2].forEach(shade => {
      expect(getMountedCss()).toContain(`rgb(${shade}, 20, 30)`);
    });
  });

  it('should process the CSS again once every instance of a class name has unmounted', async () => {
    const Box = styled('div')`
      color: rgb(4, 5, 6);
    `;

    const { unmount } = customRender(
      <>
        <Box />
        <Box />
      </>,
    );

    unmount();

    await Promise.resolve();

    expect(getMountedCss()).not.toContain('rgb(4, 5, 6)');

    customRender(<Box />);

    expect(processCss).toHaveBeenCalledTimes(2);
    expect(getMountedCss()).toContain('rgb(4, 5, 6)');
  });
});
