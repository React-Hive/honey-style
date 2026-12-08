import type { ReactElement } from 'react';
import React from 'react';
import { render } from '@testing-library/react';

import { HoneyStyleProvider } from '../../providers';
import { themeMock } from '../../__mocks__';
import { styled } from '../../styled';

const customRender = (element: ReactElement) =>
  render(<HoneyStyleProvider theme={themeMock}>{element}</HoneyStyleProvider>);

describe('@honey-grid CSS at-rule', () => {
  it('should only set display grid when used without parameters', () => {
    const Grid = styled('div')`
      @honey-grid;
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      display: 'grid',
      gridTemplateColumns: 'none',
    });
  });

  it('should create equal columns from a column count', () => {
    const Grid = styled('div')`
      @honey-grid (3);
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    });
  });

  it('should resolve a unitless gap through the theme spacing', () => {
    const Grid = styled('div')`
      @honey-grid (3, 2);
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: '16px',
    });
  });

  it('should resolve an interpolated array gap into row and column gaps', () => {
    const Grid = styled('div')`
      @honey-grid (3, ${[2, 1]});
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: '16px 8px',
    });
  });

  it('should keep a gap that carries a unit', () => {
    const Grid = styled('div')`
      @honey-grid (2, 12px);
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      gap: '12px',
    });
  });

  it('should create responsive auto-fill columns with a minimum size', () => {
    const Grid = styled('div')`
      @honey-grid (auto-fill, 200px);
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    });
  });

  it('should keep commas inside a function in the minimum size and apply the gap', () => {
    const Grid = styled('div')`
      @honey-grid (auto-fit, min(100%, 12rem), 2);
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 12rem), 1fr))',
      gap: '16px',
    });
  });

  it('should only set display grid for an auto mode without a minimum size', () => {
    const Grid = styled('div')`
      @honey-grid (auto-fill);
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      display: 'grid',
      gridTemplateColumns: 'none',
    });
  });

  it('should only set display grid for an invalid parameter', () => {
    const Grid = styled('div')`
      @honey-grid (abc);
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      display: 'grid',
      gridTemplateColumns: 'none',
    });
  });

  it('should keep nested declarations of the block form', () => {
    const Grid = styled('div')`
      @honey-grid (2) {
        align-items: start;
      }
    `;

    const { getByTestId } = customRender(<Grid data-testid="grid" />);

    expect(getByTestId('grid')).toHaveStyle({
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      alignItems: 'start',
    });
  });

  it('should work when nested inside another rule', () => {
    const Box = styled('div')`
      .list {
        @honey-grid (4, 1);
      }
    `;

    const { getByTestId } = customRender(
      <Box>
        <div className="list" data-testid="list" />
      </Box>,
    );

    expect(getByTestId('list')).toHaveStyle({
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      gap: '8px',
    });
  });
});
