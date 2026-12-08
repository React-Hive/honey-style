import React, { ReactElement } from 'react';
import { render } from '@testing-library/react';

import { HoneyStyleProvider } from '../../providers';
import { themeMock } from '../../__mocks__';
import { styled } from '../../styled';

const customRender = (element: ReactElement) =>
  render(<HoneyStyleProvider theme={themeMock}>{element}</HoneyStyleProvider>);

describe('@honey-stack CSS at-rule', () => {
  it('should apply flex column layout without gap when using @honey-stack without arguments', () => {
    const Box = styled('div')`
      @honey-stack;
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
    });
  });

  it('should apply flex column layout and gap using @honey-stack with numeric multiplier', () => {
    const Box = styled('div')`
      @honey-stack (2);
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    });
  });

  it('should resolve an interpolated array gap into row and column gaps', () => {
    const Box = styled('div')`
      @honey-stack (${[2, 1]});
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: '16px 8px',
    });
  });

  it('should apply flex column layout with explicit gap unit when using @honey-stack(12px)', () => {
    const Box = styled('div')`
      @honey-stack (12px);
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    });
  });

  it('should support @honey-stack with braces and apply calculated gap', () => {
    const Box = styled('div')`
      @honey-stack (1) {
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
    });
  });

  it('should apply flex column layout and transform numeric gap inside @honey-stack block while preserving other styles', () => {
    const Box = styled('div')`
      @honey-stack {
        gap: ${1};
        align-items: center;
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      alignItems: 'center',
    });
  });

  it('should transform nested @honey-stack directives and apply correct layout, gap, and spacing styles to child elements', () => {
    const Box = styled('div')`
      @honey-stack {
        gap: ${1};
        align-items: center;

        .nested-stack {
          @honey-stack (0.5) {
            padding: ${1};
          }
        }
      }
    `;

    const { getByTestId } = customRender(
      <Box data-testid="stack">
        <div className="nested-stack" data-testid="nested-stack" />
      </Box>,
    );

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      alignItems: 'center',
    });

    expect(getByTestId('nested-stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      padding: '8px',
    });
  });

  it.each([
    ['start', 'flex-start'],
    ['center', 'center'],
    ['end', 'flex-end'],
  ])('should set align-items for the "%s" keyword', (keyword, alignItems) => {
    const Box = styled('div')`
      @honey-stack (${keyword});
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      alignItems,
    });
  });

  it.each([
    ['between', 'space-between'],
    ['around', 'space-around'],
    ['evenly', 'space-evenly'],
  ])('should set justify-content for the "%s" keyword', (keyword, justifyContent) => {
    const Box = styled('div')`
      @honey-stack (${keyword});
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      justifyContent,
    });
  });

  it('should combine a gap with several keywords in any order', () => {
    const Box = styled('div')`
      @honey-stack (center, 2, wrap);
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '16px',
    });
  });

  it('should ignore "baseline", which only @honey-inline takes', () => {
    const Box = styled('div')`
      @honey-stack (1, baseline);
    `;

    const { getByTestId } = customRender(<Box data-testid="stack" />);

    expect(getByTestId('stack')).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
    });
    expect(getByTestId('stack')).not.toHaveStyle({ alignItems: 'baseline' });
  });
});
