import React from 'react';
import { render } from '@testing-library/react';

import { themeMock } from '../../__mocks__';
import { HoneyStyleProvider } from '../../providers';
import { styled } from '../../styled';
import { css } from '../css';
import { isStaticCssInterpolation, isStaticCssResolver } from '../static-css';

describe('[isStaticCssInterpolation]: detection', () => {
  it('should treat primitives, nil values and objects as static', () => {
    expect(isStaticCssInterpolation('color: red;')).toBe(true);
    expect(isStaticCssInterpolation(2)).toBe(true);
    expect(isStaticCssInterpolation(false)).toBe(true);
    expect(isStaticCssInterpolation(null)).toBe(true);
    expect(isStaticCssInterpolation(undefined)).toBe(true);
    expect(isStaticCssInterpolation({ color: 'red' })).toBe(true);
  });

  it('should treat a styled component as static', () => {
    const Box = styled('div')``;

    expect(isStaticCssInterpolation(Box)).toBe(true);
  });

  it('should treat a function of the context as dynamic', () => {
    expect(isStaticCssInterpolation(({ theme }) => theme.colors.primary.main)).toBe(false);
  });

  it('should treat a static css block as static and a dynamic one as dynamic', () => {
    expect(
      isStaticCssInterpolation(css`
        color: red;
      `),
    ).toBe(true);
    expect(
      isStaticCssInterpolation(css`
        color: ${({ theme }) => theme.colors.primary.main};
      `),
    ).toBe(false);
  });

  it('should treat an array as static only when every item is static', () => {
    expect(
      isStaticCssInterpolation([
        'color: red;',
        css`
          margin: 0;
        `,
      ]),
    ).toBe(true);
    expect(isStaticCssInterpolation(['color: red;', () => 'margin: 0;'])).toBe(false);
  });
});

describe('[css]: static templates', () => {
  it('should mark a template without interpolations as static', () => {
    expect(
      isStaticCssResolver(css`
        color: red;
      `),
    ).toBe(true);
  });

  it('should mark a template with a static css block or a styled component as static', () => {
    const Box = styled('div')``;
    const mixin = css`
      margin: 0;
    `;

    expect(
      isStaticCssResolver(css`
        ${mixin}
        ${Box} {
          color: red;
        }
      `),
    ).toBe(true);
  });

  it('should not mark a template that nests a dynamic css block as static', () => {
    const mixin = css<{ $color: string }>`
      color: ${({ $color }) => $color};
    `;

    expect(
      isStaticCssResolver(css<{ $color: string }>`
        ${mixin}
      `),
    ).toBe(false);
  });

  it('should return the same CSS whatever the context for a static template', () => {
    const resolveCss = css`
      padding: ${2};
    `;

    expect(resolveCss({ theme: themeMock }).trim()).toBe('padding: 2;');
    expect(resolveCss({ theme: { ...themeMock, spacings: { base: 4 } } } as never).trim()).toBe(
      'padding: 2;',
    );
  });

  it('should keep resolving a dynamic template against each context', () => {
    const resolveCss = css<{ $color: string }>`
      color: ${({ $color }) => $color};
    `;

    expect(resolveCss({ theme: themeMock, $color: 'red' }).trim()).toBe('color: red;');
    expect(resolveCss({ theme: themeMock, $color: 'blue' }).trim()).toBe('color: blue;');
  });
});

describe('[styled]: static templates', () => {
  const customRender = (element: React.ReactElement) =>
    render(<HoneyStyleProvider theme={themeMock}>{element}</HoneyStyleProvider>);

  it('should give every instance of a static component the same class and styles', () => {
    const Icon = styled('span')``;
    const mixin = css`
      color: red;
    `;

    const Card = styled('div')`
      padding: 2;

      ${mixin}

      ${Icon} {
        margin-right: 1;
      }
    `;

    const { getByTestId } = customRender(
      <>
        <Card data-testid="first">
          <Icon data-testid="icon" />
        </Card>
        <Card data-testid="second" />
      </>,
    );

    expect(getByTestId('first').className).toBe(getByTestId('second').className);
    expect(getByTestId('first')).toHaveStyle({ padding: '16px', color: 'rgb(255, 0, 0)' });
    expect(getByTestId('icon')).toHaveStyle({ marginRight: '8px' });
  });

  it('should still restyle a component whose static mixin sits beside a prop interpolation', () => {
    const mixin = css`
      padding: 1;
    `;

    const Box = styled<{ $color: string }>('div')`
      ${mixin}
      color: ${({ $color }) => $color};
    `;

    const { getByTestId } = customRender(
      <>
        <Box data-testid="red" $color="red" />
        <Box data-testid="blue" $color="blue" />
      </>,
    );

    expect(getByTestId('red')).toHaveStyle({ padding: '8px', color: 'rgb(255, 0, 0)' });
    expect(getByTestId('blue')).toHaveStyle({ padding: '8px', color: 'rgb(0, 0, 255)' });
    expect(getByTestId('red').className).not.toBe(getByTestId('blue').className);
  });
});
