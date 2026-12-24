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

describe('@honey-media CSS at-rule', () => {
  it('should ignore @honey-media when no arguments are provided', () => {
    const Box = styled('div')`
      @honey-media;
    `;

    const { getByTestId } = customRender(<Box data-testid="media" />);

    expect(getByTestId('media')).toBeInTheDocument();
  });

  it('should apply styles inside @honey-media(sm:up)', () => {
    const Box = styled('div')`
      color: black;

      @honey-media (sm:up) {
        color: red;
      }
    `;

    const { getByTestId } = customRender(<Box data-testid="media" />);

    // The jsdom window is 1024px wide, so the `sm` breakpoint applies
    expect(getByTestId('media')).toHaveStyle({
      color: 'rgb(255, 0, 0)',
    });

    const cssText = getRenderedCssText();

    expect(cssText).toBe(
      '.hscn-r1q20b{color:black;}@media screen and (min-width: 768px){.hscn-r1q20b{color:red;}}',
    );
  });

  it('should apply styles inside @honey-media(sm:down)', () => {
    const Box = styled('div')`
      @honey-media (sm:down) {
        padding: 12px;
      }
    `;

    customRender(<Box data-testid="media" />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media screen and (max-width: 768px)');
    expect(cssText).toContain('padding:12px');
  });

  it('should support multiple breakpoint rules in @honey-media(sm:up md:down)', () => {
    const Box = styled('div')`
      @honey-media (sm:up md:down) {
        font-size: 20px;
      }
    `;

    customRender(<Box data-testid="media" />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media');
    expect(cssText).toContain('(min-width: 768px)');
    expect(cssText).toContain('(max-width: 992px)');
    expect(cssText).toContain('font-size:20px');
  });

  it('should support orientation tokens inside @honey-media', () => {
    const Box = styled('div')`
      @honey-media (sm:up landscape) {
        background: blue;
      }
    `;

    customRender(<Box data-testid="media" />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain('(min-width: 768px)');
    expect(cssText).toContain('(orientation: landscape)');
    expect(cssText).toContain('background:blue');
  });

  it('should support media type tokens inside @honey-media(print)', () => {
    const Box = styled('div')`
      @honey-media (print sm:up) {
        display: none;
      }
    `;

    customRender(<Box data-testid="media" />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media print');
    expect(cssText).toContain('(min-width: 768px)');
    expect(cssText).toContain('display:none');
  });

  it('should not apply styles when using unknown breakpoint token', () => {
    const Box = styled('div')`
      @honey-media (xxl:up) {
        color: green;
      }
    `;

    customRender(<Box data-testid="media" />);

    const cssText = getRenderedCssText();

    expect(cssText).not.toContain('@media');
    expect(cssText).toBe('');
  });

  it('should transform nested @honey-media directives correctly', () => {
    const Box = styled('div')`
      @honey-media (sm:up) {
        .child {
          padding: 16px;

          @honey-media (md:down) {
            padding: 8px;
          }
        }
      }
    `;

    customRender(
      <Box data-testid="media">
        <div className="child" data-testid="child" />
      </Box>,
    );

    const cssText = getRenderedCssText();

    expect(cssText).toContain('(min-width: 768px)');
    expect(cssText).toContain('(max-width: 992px)');
    expect(cssText).toContain('padding:8px');
  });

  it('should support multiple @honey-media blocks at the same selector level', () => {
    const Box = styled('div')`
      font-size: 16px;

      @honey-media (md:down) {
        font-size: 14px;
      }

      @honey-media (sm:down) {
        font-size: 12px;
        font-weight: 700;
      }
    `;

    customRender(<Box data-testid="media" />);

    const cssText = getRenderedCssText();

    // Base style must remain
    expect(cssText).toContain('font-size:16px');

    // First media block: md:down
    expect(cssText).toContain('@media screen and (max-width: 992px)');
    expect(cssText).toContain('font-size:14px');

    // Second media block: sm:down
    expect(cssText).toContain('@media screen and (max-width: 768px)');
    expect(cssText).toContain('font-size:12px');
    expect(cssText).toContain('font-weight:700');
  });

  it('should merge &: pseudo selectors correctly inside @honey-media block', () => {
    const Box = styled('div')`
      @honey-media (xs:down) {
        &:hover {
          opacity: 0.5;
        }
      }
    `;

    customRender(<Box data-testid="media" />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media');

    // Must NOT introduce descendant selectors like ".class :hover"
    expect(cssText).not.toMatch(/\.hscn-[a-z0-9]+\s+:/);
    expect(cssText).toMatch(/\.hscn-[a-z0-9]+:hover/);
    expect(cssText).toContain('opacity:0.5');
  });

  it('should support child combinator selector and declarations inside @honey-media block', () => {
    const Box = styled('div')`
      @honey-media (sm:down) {
        background-color: green;

        > .content {
          width: 100%;
        }
      }
    `;

    customRender(
      <Box data-testid="media">
        <div className="content" data-testid="content" />
      </Box>,
    );

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media screen and (max-width: 768px)');
    // Parent-level declaration must be applied inside media
    expect(cssText).toContain('background-color:green');
    // Selector must be correctly expanded with parent + combinator
    expect(cssText).toMatch(/\.hscn-[a-z0-9]+\s*>\s*\.content/);
    expect(cssText).toContain('width:100%');
  });

  it('should support descendant id selector inside @honey-media block', () => {
    const Box = styled('div')`
      @honey-media (sm:up) {
        #burger-btn {
          display: none;
        }
      }
    `;

    customRender(
      <Box data-testid="media">
        <button id="burger-btn" data-testid="burger-btn" />
      </Box>,
    );

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media screen and (min-width: 768px)');
    expect(cssText).toMatch(/\.hscn-[a-z0-9]+\s+#burger-btn/);
    expect(cssText).toContain('display:none');
  });

  it('should support attribute selectors inside @honey-media block', () => {
    const Box = styled('div')`
      @honey-media (xs:down) {
        &[data-open] {
          opacity: 1;
        }
      }
    `;

    customRender(<Box data-testid="media" data-open />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media screen and (max-width: 480px)');
    expect(cssText).toMatch(/\.hscn-[a-z0-9]+\[data-open\]/);
    expect(cssText).toContain('opacity:1');
  });

  it('should support sibling selectors inside @honey-media block', () => {
    const Box = styled('div')`
      @honey-media (sm:down) {
        & + & {
          margin-top: 12px;
        }
      }
    `;

    customRender(
      <>
        <Box data-testid="first" />
        <Box data-testid="second" />
      </>,
    );

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media screen and (max-width: 768px)');
    expect(cssText).toMatch(/\.hscn-[a-z0-9]+\s*\+\s*\.hscn-[a-z0-9]+/);
    expect(cssText).toContain('margin-top:12px');
  });

  it('should support the dark color scheme keyword', () => {
    const Box = styled('div')`
      @honey-media (dark) {
        color: white;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toMatch(
      /^@media screen and \(prefers-color-scheme: dark\)\{\.hscn-[a-z0-9]+\{color:white;\}\}$/,
    );
  });

  it('should support the light color scheme keyword', () => {
    const Box = styled('div')`
      @honey-media (light) {
        color: black;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toContain('@media screen and (prefers-color-scheme: light)');
  });

  it('should support the reduced-motion keyword', () => {
    const Box = styled('div')`
      @honey-media (reduced-motion) {
        transition: none;
      }
    `;

    customRender(<Box data-testid="media" />);

    const cssText = getRenderedCssText();

    expect(cssText).toContain('@media screen and (prefers-reduced-motion: reduce)');
    expect(cssText).toContain('transition:none');
  });

  it('should apply styles only without a reduced motion request for the motion keyword', () => {
    const Box = styled('div')`
      @honey-media (motion) {
        transition: width 250ms ease;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toMatch(
      /^@media screen and \(prefers-reduced-motion: no-preference\)\{\.hscn-[a-z0-9]+\{transition:width 250ms ease;\}\}$/,
    );
  });

  it('should combine the motion keyword with a breakpoint into one query', () => {
    const Box = styled('div')`
      @honey-media (sm:up motion) {
        transition: width 250ms ease;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toContain(
      '@media screen and (min-width: 768px) and (prefers-reduced-motion: no-preference)',
    );
  });

  it('should support the motion keyword inside @honey-if', () => {
    const Box = styled('div')<{ $animated: boolean }>`
      width: 100px;

      @honey-if (${({ $animated }) => $animated}) {
        @honey-media (motion) {
          transition: width 250ms cubic-bezier(0.4, 0, 0.2, 1);
        }
      }
    `;

    customRender(<Box $animated={false} />);

    expect(getRenderedCssText()).toContain('width:100px');
    expect(getRenderedCssText()).not.toContain('prefers-reduced-motion');

    customRender(<Box $animated={true} />);

    expect(getRenderedCssText()).toMatch(
      /@media screen and \(prefers-reduced-motion: no-preference\)\{\.hscn-[a-z0-9]+\{transition:width 250ms cubic-bezier\(0\.4, 0, 0\.2, 1\);\}\}/,
    );
  });

  it('should require a fine pointer for the hover keyword', () => {
    const Box = styled('div')`
      @honey-media (hover) {
        &:hover {
          color: red;
        }
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toMatch(
      /^@media screen and \(hover: hover\) and \(pointer: fine\)\{\.hscn-[a-z0-9]+:hover\{color:red;\}\}$/,
    );
  });

  it('should ask for a coarse pointer for the touch keyword', () => {
    const Box = styled('div')`
      @honey-media (touch) {
        min-height: 44px;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toMatch(
      /^@media screen and \(pointer: coarse\)\{\.hscn-[a-z0-9]+\{min-height:44px;\}\}$/,
    );
  });

  it('should combine a keyword with a breakpoint into one query', () => {
    const Box = styled('div')`
      @honey-media (sm:up dark) {
        color: white;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toContain(
      '@media screen and (min-width: 768px) and (prefers-color-scheme: dark)',
    );
  });

  it('should add keywords to every breakpoint query in the list', () => {
    const Box = styled('div')`
      @honey-media (sm:up md:down reduced-motion) {
        animation: none;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toContain(
      '@media screen and (min-width: 768px) and (prefers-reduced-motion: reduce), screen and (max-width: 992px) and (prefers-reduced-motion: reduce)',
    );
  });

  it('should combine a keyword with a media type', () => {
    const Box = styled('div')`
      @honey-media (print light) {
        color: black;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toContain('@media print and (prefers-color-scheme: light)');
  });

  it('should combine several keywords into one query', () => {
    const Box = styled('div')`
      @honey-media (dark reduced-motion) {
        transition: none;
      }
    `;

    customRender(<Box data-testid="media" />);

    expect(getRenderedCssText()).toContain(
      '@media screen and (prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)',
    );
  });
});
