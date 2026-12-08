import React, { ReactElement } from 'react';
import { render } from '@testing-library/react';

import { HoneyStyleProvider } from '../../providers';
import { themeMock } from '../../__mocks__';
import { styled } from '../../styled';

const customRender = (element: ReactElement) =>
  render(<HoneyStyleProvider theme={themeMock}>{element}</HoneyStyleProvider>);

const getRenderedCssText = (): string =>
  Array.from(document.querySelectorAll('style'))
    .map(tag => tag.textContent ?? '')
    .join('\n');

describe('@honey-size CSS at-rule', () => {
  it('should make a square from one size', () => {
    const Box = styled('div')`
      @honey-size (24px);
    `;

    const { getByTestId } = customRender(<Box data-testid="size" />);

    expect(getByTestId('size')).toHaveStyle({
      width: '24px',
      height: '24px',
    });
  });

  it('should fill the parent from a percentage', () => {
    const Box = styled('div')`
      @honey-size (100%);
    `;

    const { getByTestId } = customRender(<Box data-testid="size" />);

    expect(getByTestId('size')).toHaveStyle({
      width: '100%',
      height: '100%',
    });
  });

  it('should set the width and the height from two sizes', () => {
    const Box = styled('div')`
      @honey-size (320px, auto);
    `;

    const { getByTestId } = customRender(<Box data-testid="size" />);

    expect(getByTestId('size')).toHaveStyle({
      width: '320px',
      height: 'auto',
    });
  });

  it('should keep commas inside a function in a size', () => {
    const Box = styled('div')`
      @honey-size (min(100%, 480px), 2rem);
    `;

    customRender(<Box />);

    // jsdom does not compute min(), so the rule is read from the stylesheet.
    expect(getRenderedCssText()).toContain('width:min(100%, 480px);height:2rem;');
  });

  it('should round a circle and keep it from shrinking, wherever the keyword is', () => {
    const Circle = styled('div')`
      @honey-size (32px, circle);
    `;
    const Leading = styled('div')`
      @honey-size (circle, 32px);
    `;

    const { getByTestId } = customRender(
      <>
        <Circle data-testid="circle" />
        <Leading data-testid="leading" />
      </>,
    );

    for (const testId of ['circle', 'leading']) {
      expect(getByTestId(testId)).toHaveStyle({
        width: '32px',
        height: '32px',
        borderRadius: '50%',
        flexShrink: '0',
      });
    }
  });

  it('should not multiply a size by the spacing base', () => {
    const Box = styled('div')`
      @honey-size (0, 2px);
    `;

    const { getByTestId } = customRender(<Box data-testid="size" />);

    expect(getByTestId('size')).toHaveStyle({
      width: '0px',
      height: '2px',
    });
  });

  it('should leave no size for a unitless size other than 0', () => {
    const Box = styled('div')`
      @honey-size (24) {
        color: red;
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="size" />);

    expect(getByTestId('size')).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(getComputedStyle(getByTestId('size')).width).not.toBe('24px');
  });

  it('should leave no size without one, and keep the block', () => {
    const Box = styled('div')`
      @honey-size (circle) {
        color: red;
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="size" />);

    expect(getByTestId('size')).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(getByTestId('size')).not.toHaveStyle({ borderRadius: '50%' });
  });

  it('should ignore an unknown word rather than take it for the height', () => {
    const Box = styled('div')`
      @honey-size (32px, circel);
    `;

    const { getByTestId } = customRender(<Box data-testid="size" />);

    expect(getByTestId('size')).toHaveStyle({
      width: '32px',
      height: '32px',
    });
    expect(getByTestId('size')).not.toHaveStyle({ borderRadius: '50%' });
  });

  it('should keep nested declarations of the block form after the size', () => {
    const Box = styled('div')`
      @honey-size (40px, circle) {
        background-color: red;
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="size" />);

    expect(getByTestId('size')).toHaveStyle({
      width: '40px',
      height: '40px',
      borderRadius: '50%',
      backgroundColor: 'rgb(255, 0, 0)',
    });
  });
});
