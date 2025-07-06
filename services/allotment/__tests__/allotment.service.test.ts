import { describe, it, expect } from '@jest/globals';

describe('Allotment Service', () => {
  it('should run a simple test', () => {
    expect(2 + 2).toBe(4);
  });

  it('should test string concatenation', () => {
    const result = 'Hello' + ' ' + 'World';
    expect(result).toBe('Hello World');
  });
});