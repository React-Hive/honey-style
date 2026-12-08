import { splitTopLevelCommas } from '../split-top-level-commas';

describe('[splitTopLevelCommas]: split an at-rule parameter list on its top-level commas', () => {
  it('should split and trim each part', () => {
    expect(splitTopLevelCommas('auto-fit , 12rem,2')).toStrictEqual(['auto-fit', '12rem', '2']);
  });

  it('should keep commas inside a function call', () => {
    expect(splitTopLevelCommas('auto-fill, min(100%, 200px), 2')).toStrictEqual([
      'auto-fill',
      'min(100%, 200px)',
      '2',
    ]);
  });

  it('should return a single part when there is no comma', () => {
    expect(splitTopLevelCommas('3')).toStrictEqual(['3']);
  });

  it('should keep empty parts so a trailing comma is visible to the caller', () => {
    expect(splitTopLevelCommas('3,')).toStrictEqual(['3', '']);
  });
});
