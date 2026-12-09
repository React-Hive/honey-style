import React, { ReactElement } from 'react';
import { render } from '@testing-library/react';

import { HoneyStyleProvider } from '../../providers';
import { themeMock } from '../../__mocks__';
import { styled } from '../../styled';

const customRender = (element: ReactElement) =>
  render(<HoneyStyleProvider theme={themeMock}>{element}</HoneyStyleProvider>);

describe('@honey-inline CSS at-rule', () => {
  it('should convert @honey-inline block to flex container with center alignment', () => {
    const Box = styled('div')`
      @honey-inline {
        //
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
    });
  });

  it('should work with semicolon syntax', () => {
    const Box = styled('div')`
      @honey-inline;
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
    });
  });

  it('should convert numeric gap param using theme spacing multiplier', () => {
    const Box = styled('div')`
      @honey-inline (3);
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
      gap: '24px', // 3 * base(8)
    });
  });

  it('should resolve an interpolated array gap into row and column gaps', () => {
    const Box = styled('div')`
      @honey-inline (${[1.25, 1]});
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
      gap: '10px 8px',
    });
  });

  it('should preserve explicit unit gap param without modification', () => {
    const Box = styled('div')`
      @honey-inline (12px);
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
    });
  });

  it('should preserve additional declarations inside block', () => {
    const Box = styled('div')`
      @honey-inline {
        justify-content: space-between;
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    });
  });

  it('should work correctly when nested inside another rule', () => {
    const Box = styled('div')`
      .child {
        @honey-inline (2) {
          padding: ${1};
        }
      }
    `;

    const { getByTestId } = customRender(
      <Box data-testid="parent">
        <div className="child" data-testid="child" />
      </Box>,
    );

    expect(getByTestId('child')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      padding: '8px',
    });
  });

  it.each([
    ['start', 'flex-start'],
    ['center', 'center'],
    ['end', 'flex-end'],
    ['between', 'space-between'],
    ['around', 'space-around'],
    ['evenly', 'space-evenly'],
  ])('should set justify-content for the "%s" keyword', (keyword, justifyContent) => {
    const Box = styled('div')`
      @honey-inline (${keyword});
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
      justifyContent,
    });
  });

  it('should align the children on their baseline for the "baseline" keyword', () => {
    const Box = styled('div')`
      @honey-inline (baseline);
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'baseline',
    });
  });

  it.each([
    ['top', 'flex-start'],
    ['middle', 'center'],
    ['bottom', 'flex-end'],
    ['stretch', 'stretch'],
  ])('should set align-items for the "%s" keyword', (keyword, alignItems) => {
    const Box = styled('div')`
      @honey-inline (${keyword});
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems,
    });
  });

  it('should place the children on both axes with a horizontal and a vertical keyword', () => {
    const Box = styled('div')`
      @honey-inline (top, between, 2);
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: '16px',
    });
  });

  it('should let the later of two align-items keywords win', () => {
    const Box = styled('div')`
      @honey-inline (baseline, bottom);
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'flex-end',
    });
  });

  it('should combine a gap with several keywords in any order', () => {
    const Box = styled('div')`
      @honey-inline (between, 1, wrap) {
        padding: ${1};
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '8px',
      padding: '8px',
    });
  });

  it('should ignore an unknown keyword rather than emit it as the gap', () => {
    const Box = styled('div')`
      @honey-inline (2, betwen);
    `;

    const { getByTestId } = customRender(<Box data-testid="inline" />);

    expect(getByTestId('inline')).toHaveStyle({
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
    });
    expect(getByTestId('inline')).not.toHaveStyle({ justifyContent: 'space-between' });
  });
});
