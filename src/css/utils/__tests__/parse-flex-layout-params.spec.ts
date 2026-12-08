import type { FlexLayoutKeywords } from '../parse-flex-layout-params';

import { parseFlexLayoutParams } from '../parse-flex-layout-params';

const KEYWORDS: FlexLayoutKeywords = {
  center: ['justify-content', 'center'],
  between: ['justify-content', 'space-between'],
  wrap: ['flex-wrap', 'wrap'],
};

const parse = (param: string) => parseFlexLayoutParams('honey-inline', param, KEYWORDS);

describe('[parseFlexLayoutParams]: split a flex layout at-rule parameter into its gap and keywords', () => {
  it('should return no gap and no declarations for an empty parameter', () => {
    expect(parse('')).toStrictEqual({ gap: null, declarations: new Map() });
  });

  it('should take a part that is not a keyword as the gap', () => {
    expect(parse('2')).toStrictEqual({ gap: '2', declarations: new Map() });
  });

  it('should keep a gap with a unit, a function or two values as written', () => {
    expect(parse('12px').gap).toBe('12px');
    expect(parse('var(--gap, 8px)').gap).toBe('var(--gap, 8px)');
    expect(parse('2 1').gap).toBe('2 1');
  });

  it('should read keywords and a gap in any order', () => {
    const expected = {
      gap: '1',
      declarations: new Map([
        ['justify-content', 'space-between'],
        ['flex-wrap', 'wrap'],
      ]),
    };

    expect(parse('1, between, wrap')).toStrictEqual(expected);
    expect(parse('between, 1, wrap')).toStrictEqual(expected);
  });

  it('should read keywords without a gap', () => {
    expect(parse('between')).toStrictEqual({
      gap: null,
      declarations: new Map([['justify-content', 'space-between']]),
    });
  });

  it('should let a later keyword replace an earlier one on the same property', () => {
    expect(parse('center, between').declarations).toStrictEqual(
      new Map([['justify-content', 'space-between']]),
    );
  });

  it('should ignore an unknown bare word rather than take it for the gap', () => {
    expect(parse('betwen')).toStrictEqual({ gap: null, declarations: new Map() });
    expect(parse('2, betwen')).toStrictEqual({ gap: '2', declarations: new Map() });
  });

  it('should take a CSS-wide word as the gap', () => {
    expect(parse('normal').gap).toBe('normal');
    expect(parse('inherit').gap).toBe('inherit');
  });

  it('should keep the first gap and ignore a second one and empty parts', () => {
    expect(parse('2, 3')).toStrictEqual({ gap: '2', declarations: new Map() });
    expect(parse('2, , wrap')).toStrictEqual({
      gap: '2',
      declarations: new Map([['flex-wrap', 'wrap']]),
    });
  });
});
