import { parseCss, stringifyCss } from '@react-hive/honey-css';
import type { HoneyCssAstRuleNode } from '@react-hive/honey-css';

import { themeMock } from '../../__mocks__';
import { createSpacingTransformer } from '../create-spacing-transformer';
import { processCss } from '../process-css';

const transformSpacing = createSpacingTransformer({ theme: themeMock });

describe('[createSpacingTransformer]: transform', () => {
  it('should multiply unitless spacing values by the base spacing', () => {
    const ast = parseCss('.a{padding:2;margin:1 0;color:red;}');

    expect(stringifyCss(transformSpacing(ast))).toBe('.a{padding:16px;margin:8px 0px;color:red;}');
  });

  it('should resolve the logical sides and the scroll margins and paddings', () => {
    const ast = parseCss(
      '.a{margin-inline:-2;padding-inline:2 3;inset-block-start:1;scroll-padding-inline:3;scroll-margin-top:1;}',
    );

    expect(stringifyCss(transformSpacing(ast))).toBe(
      '.a{margin-inline:-16px;padding-inline:16px 24px;inset-block-start:8px;scroll-padding-inline:24px;scroll-margin-top:8px;}',
    );
  });

  it('should keep values that carry a unit or a function', () => {
    const ast = parseCss('.a{padding:2px;margin:calc(1px + 2px);}');

    expect(stringifyCss(transformSpacing(ast))).toBe('.a{padding:2px;margin:calc(1px + 2px);}');
  });
});

describe('[createSpacingTransformer]: structural sharing', () => {
  it('should return the same AST when no value changes', () => {
    const ast = parseCss('.a{color:red;padding:2px;&:hover{margin:calc(1px + 1px);}}');

    expect(transformSpacing(ast)).toBe(ast);
  });

  it('should share the rules whose values do not change', () => {
    const ast = parseCss('.a{padding:2;}.b{color:red;}');

    const result = transformSpacing(ast);

    const [a, b] = ast.body as HoneyCssAstRuleNode[];
    const [nextA, nextB] = result.body as HoneyCssAstRuleNode[];

    expect(nextA).not.toBe(a);
    expect(nextB).toBe(b);
  });
});

describe('[processCss]: theme', () => {
  it('should resolve the CSS against the theme of each call', () => {
    const halfTheme = { ...themeMock, spacings: { ...themeMock.spacings, base: 4 } };

    expect(processCss('padding: 2;', { theme: themeMock, selector: '.a' })).toBe(
      '.a{padding:16px;}',
    );
    expect(processCss('padding: 2;', { theme: halfTheme, selector: '.a' })).toBe(
      '.a{padding:8px;}',
    );
    expect(processCss('padding: 2;', { theme: themeMock, selector: '.a' })).toBe(
      '.a{padding:16px;}',
    );
  });

  it('should resolve spacing in CSS without any @honey at-rule', () => {
    expect(processCss('margin: 1;', { theme: themeMock, selector: '.a' })).toBe('.a{margin:8px;}');
  });

  it('should still transform @honey at-rules', () => {
    expect(
      processCss('@honey-if (true) { padding: 1; }', { theme: themeMock, selector: '.a' }),
    ).toBe('.a{padding:8px;}');
  });
});
