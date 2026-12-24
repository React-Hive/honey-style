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

describe('@honey-ellipsis CSS at-rule', () => {
  it('should convert @honey-ellipsis block into single-line text truncation styles', () => {
    const Box = styled('div')`
      @honey-ellipsis {
        //
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="ellipsis" />);

    expect(getByTestId('ellipsis')).toHaveStyle({
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    });
  });

  it('should preserve additional declarations inside @honey-ellipsis block', () => {
    const Box = styled('div')`
      @honey-ellipsis {
        color: red;
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="ellipsis" />);

    expect(getByTestId('ellipsis')).toHaveStyle({
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      color: 'rgb(255, 0, 0)',
    });
  });

  it('should work when using @honey-ellipsis without braces', () => {
    const Box = styled('div')`
      @honey-ellipsis;
    `;

    const { getByTestId } = customRender(<Box data-testid="ellipsis" />);

    expect(getByTestId('ellipsis')).toHaveStyle({
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    });
  });

  it('should allow declarations after @honey-ellipsis; and keep them applied', () => {
    const Box = styled('div')`
      @honey-ellipsis;

      color: red;
      max-width: 120px;
    `;

    const { getByTestId } = customRender(<Box data-testid="ellipsis" />);

    expect(getByTestId('ellipsis')).toHaveStyle({
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      color: 'rgb(255, 0, 0)',
      maxWidth: '120px',
    });
  });

  it('should allow nested selectors after @honey-ellipsis; and not break parsing', () => {
    const Box = styled('div')`
      @honey-ellipsis;

      .child {
        color: red;
      }
    `;

    const { getByTestId } = customRender(
      <Box data-testid="parent">
        <div className="child" data-testid="child" />
      </Box>,
    );

    // Ensure parent got ellipsis styles
    expect(getByTestId('parent')).toHaveStyle({
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    });

    // Ensure nested selector still worked
    expect(getByTestId('child')).toHaveStyle({
      color: 'rgb(255, 0, 0)',
    });
  });

  it('should work correctly when nested inside another rule', () => {
    const Box = styled('div')`
      .child {
        @honey-ellipsis {
          font-weight: bold;
        }
      }
    `;

    const { getByTestId } = customRender(
      <Box data-testid="parent">
        <div className="child" data-testid="child" />
      </Box>,
    );

    expect(getByTestId('child')).toHaveStyle({
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      fontWeight: '700',
    });
  });

  it('should not override unrelated styles outside the at-rule', () => {
    const Box = styled('div')`
      background: blue;

      @honey-ellipsis {
        //
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="ellipsis" />);

    expect(getByTestId('ellipsis')).toHaveStyle({
      backgroundColor: 'rgb(0, 0, 255)',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    });
  });

  it('should clamp text to the given number of lines with @honey-ellipsis (n)', () => {
    const Box = styled('div')`
      @honey-ellipsis (3);
    `;

    const { getByTestId } = customRender(<Box data-testid="ellipsis" />);

    expect(getByTestId('ellipsis')).toHaveStyle({
      display: '-webkit-box',
      overflow: 'hidden',
    });

    expect(getRenderedCssText()).toMatch(
      /\.hscn-[a-z0-9]+\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;\}/,
    );
  });

  it('should not emit single-line truncation styles when clamping lines', () => {
    const Box = styled('div')`
      @honey-ellipsis (2);
    `;

    customRender(<Box data-testid="ellipsis" />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain('-webkit-line-clamp:2');
    expect(cssText).not.toContain('white-space:nowrap');
    expect(cssText).not.toContain('text-overflow:ellipsis');
  });

  it('should keep nested declarations of the block form when clamping lines', () => {
    const Box = styled('div')`
      @honey-ellipsis (2) {
        color: red;
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="ellipsis" />);

    expect(getByTestId('ellipsis')).toHaveStyle({
      color: 'rgb(255, 0, 0)',
    });

    expect(getRenderedCssText()).toContain('-webkit-line-clamp:2');
  });

  it.each(['abc', '0', '1.5', '-2'])(
    'should fall back to single-line truncation for an invalid line count (%s)',
    param => {
      const Box = styled('div')([`@honey-ellipsis (${param});`] as unknown as TemplateStringsArray);

      const { getByTestId } = customRender(<Box data-testid="ellipsis" />);

      expect(getByTestId('ellipsis')).toHaveStyle({
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      });

      expect(getRenderedCssText()).not.toContain('-webkit-line-clamp');
    },
  );
});
