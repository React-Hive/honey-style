import type { ComponentProps, ReactElement } from 'react';
import React from 'react';
import { render } from '@testing-library/react';

import { themeMock } from '../__mocks__';
import { HoneyStyleProvider } from '../providers';
import { styled } from '../styled';
import { filterNonHtmlAttrs, isValidHtmlAttr } from '../utils';

const customRender = (element: ReactElement) =>
  render(<HoneyStyleProvider theme={themeMock}>{element}</HoneyStyleProvider>);

describe('[styled]: default props', () => {
  it('should not let an undefined prop override a default prop', () => {
    const Button = styled('button', { type: 'submit' })``;

    const { getByTestId } = customRender(<Button type={undefined} data-testid="button" />);

    expect(getByTestId('button')).toHaveAttribute('type', 'submit');
  });

  it('should let a defined prop override a default prop', () => {
    const Button = styled('button', { type: 'submit' })``;

    const { getByTestId } = customRender(<Button type="reset" data-testid="button" />);

    expect(getByTestId('button')).toHaveAttribute('type', 'reset');
  });

  it('should resolve function default props from the props and the theme', () => {
    const Box = styled<{ $label: string }, 'div'>('div', ({ $label, theme }) => ({
      title: `${$label}:${theme.spacings.base}`,
    }))``;

    const { getByTestId } = customRender(<Box $label="box" data-testid="box" />);

    expect(getByTestId('box')).toHaveAttribute('title', 'box:8');
  });

  it('should add the className prop to the generated class names, in place of a default one', () => {
    const Box = styled('div', { className: 'default-class' })``;

    const { getByTestId } = customRender(
      <>
        <Box data-testid="default" />
        <Box className="given-class" data-testid="given" />
      </>,
    );

    expect(getByTestId('default')).toHaveClass('default-class');
    expect(getByTestId('given')).toHaveClass('given-class');
    expect(getByTestId('given')).not.toHaveClass('default-class');
    expect(getByTestId('given').className).toMatch(/hsc-.+ hscn-.+ given-class/);
  });
});

describe('[styled]: forwarded props', () => {
  it('should not read the key of a styled component wrapping another one', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const Base = styled('div')``;
    const Box = styled(Base)``;

    customRender(
      <>
        {['a', 'b'].map(id => (
          <Box key={id} />
        ))}
      </>,
    );

    expect(consoleError).not.toHaveBeenCalled();

    consoleError.mockRestore();
  });

  it('should forward only valid attributes to a native element', () => {
    const Image = styled<{ $size: number }, 'img'>('img')``;
    const Box = styled('div')``;

    const { getByTestId } = customRender(
      <>
        <Image $size={2} loading="lazy" alt="image" data-testid="image" aria-label="picture" />
        <Box {...({ loading: 'lazy' } as ComponentProps<'div'>)} data-testid="box" />
      </>,
    );

    const image = getByTestId('image');

    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('alt', 'image');
    expect(image).toHaveAttribute('aria-label', 'picture');
    expect(image).not.toHaveAttribute('$size');
    expect(getByTestId('box')).not.toHaveAttribute('loading');
  });

  it('should forward every prop to a component given as "as"', () => {
    const Target = (props: { $custom?: string; 'data-testid'?: string }) => (
      <span data-testid={props['data-testid']} data-custom={props.$custom} />
    );

    const Box = styled<{ $custom?: string }, 'div'>('div')``;

    const { getByTestId } = customRender(<Box as={Target} $custom="value" data-testid="target" />);

    expect(getByTestId('target')).toHaveAttribute('data-custom', 'value');
  });

  it('should keep omitted props in the styles but not on the element', () => {
    const Box = styled<{ $color: string }, 'div'>('div', undefined, {
      omitProps: propName => propName === '$color' || propName === 'title',
    })`
      color: ${({ $color }) => $color};
    `;

    const { getByTestId } = customRender(<Box $color="red" title="box" data-testid="box" />);

    expect(getByTestId('box')).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(getByTestId('box')).not.toHaveAttribute('title');
  });

  it('should drop the class names when omitProps omits className', () => {
    const Box = styled('div', undefined, { omitProps: propName => propName === 'className' })``;

    const { getByTestId } = customRender(<Box className="given" data-testid="box" />);

    expect(getByTestId('box')).not.toHaveAttribute('class');
  });

  it('should forward a theme prop to a wrapped component while the styles get the provider theme', () => {
    const received: unknown[] = [];

    const Target = (props: { theme?: unknown; className?: string }) => {
      received.push(props.theme);

      return <div data-testid="target" className={props.className} />;
    };

    const Box = styled<{ theme?: unknown }, typeof Target>(Target)`
      padding: ${({ theme }) => theme.spacings.base}px;
    `;

    const { getByTestId } = customRender(<Box theme="given-theme" />);

    expect(received).toEqual(['given-theme']);
    expect(getByTestId('target')).toHaveStyle({ padding: '8px' });
  });

  it('should not pass the provider theme to a wrapped component given no theme prop', () => {
    const received: object[] = [];

    const Target = (props: object) => {
      received.push(props);

      return null;
    };

    const Box = styled(Target)``;

    customRender(<Box />);

    expect(received[0]).not.toHaveProperty('theme');
  });

  it('should pass the composition depth only to a wrapped styled component', () => {
    const received: object[] = [];

    const Target = (props: object) => {
      received.push(props);

      return null;
    };

    const Box = styled(Target)``;

    customRender(<Box />);

    expect(received[0]).not.toHaveProperty('__compositionDepth');
    expect(received[0]).not.toHaveProperty('as');
  });
});

describe('[isValidHtmlAttr]', () => {
  it('should accept DOM, data and aria attributes and reject others', () => {
    expect(isValidHtmlAttr('id')).toBe(true);
    expect(isValidHtmlAttr('data-x')).toBe(true);
    expect(isValidHtmlAttr('aria-hidden')).toBe(true);
    expect(isValidHtmlAttr('$size')).toBe(false);
  });

  it('should accept an element-specific attribute only on that element', () => {
    expect(isValidHtmlAttr('loading', 'img')).toBe(true);
    expect(isValidHtmlAttr('loading', 'div')).toBe(false);
    expect(isValidHtmlAttr('loading')).toBe(false);
  });

  it('should keep filterNonHtmlAttrs consistent with it', () => {
    expect(filterNonHtmlAttrs({ id: 'a', $size: 2, loading: 'lazy' }, 'img')).toEqual({
      id: 'a',
      loading: 'lazy',
    });
  });
});
