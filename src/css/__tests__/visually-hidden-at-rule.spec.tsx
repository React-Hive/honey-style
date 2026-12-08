import type { ReactElement } from 'react';
import React from 'react';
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

const VISUALLY_HIDDEN_CSS =
  'position:absolute;width:1px;height:1px;margin:-1px;padding:0px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0;';

describe('@honey-visually-hidden CSS at-rule', () => {
  it('should hide the element visually while keeping it in the layout tree', () => {
    const Label = styled('span')`
      @honey-visually-hidden;
    `;

    const { getByTestId } = customRender(<Label data-testid="label">Close</Label>);

    expect(getByTestId('label')).toHaveStyle({
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
    });

    expect(getByTestId('label')).toHaveTextContent('Close');
    expect(getRenderedCssText()).toContain(VISUALLY_HIDDEN_CSS);
  });

  it('should keep nested rules of the block form after the generated declarations', () => {
    const SkipLink = styled('a')`
      @honey-visually-hidden {
        &:focus-visible {
          position: static;
          width: auto;
          height: auto;
        }
      }
    `;

    customRender(<SkipLink data-testid="skip" />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain(VISUALLY_HIDDEN_CSS);
    expect(cssText).toMatch(
      /\.hscn-[a-z0-9]+:focus-visible\{position:static;width:auto;height:auto;\}/,
    );
  });

  it('should allow declarations after @honey-visually-hidden; to override it', () => {
    const Label = styled('span')`
      @honey-visually-hidden;

      position: fixed;
    `;

    const { getByTestId } = customRender(<Label data-testid="label" />);

    expect(getByTestId('label')).toHaveStyle({
      position: 'fixed',
      width: '1px',
    });
  });

  it('should emit identical declarations for every component that uses it', () => {
    const First = styled('span')`
      @honey-visually-hidden;
      color: red;
    `;

    const Second = styled('span')`
      @honey-visually-hidden;
      color: blue;
    `;

    customRender(
      <>
        <First />
        <Second />
      </>,
    );

    const cssText = getRenderedCssText();

    expect(cssText.split(VISUALLY_HIDDEN_CSS)).toHaveLength(3);
  });
});
