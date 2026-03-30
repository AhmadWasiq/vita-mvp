import { formatTimeString } from './formatting';

describe('formatting utilities', () => {
  describe('formatTimeString', () => {
    it('should format morning hours correctly', () => {
      expect(formatTimeString('09:30')).toBe('9:30 AM');
      expect(formatTimeString('00:00')).toBe('12:00 AM');
      expect(formatTimeString('11:45')).toBe('11:45 AM');
    });

    it('should format afternoon/evening hours correctly', () => {
      expect(formatTimeString('13:15')).toBe('1:15 PM');
      expect(formatTimeString('16:45')).toBe('4:45 PM');
      expect(formatTimeString('23:59')).toBe('11:59 PM');
    });

    it('should handle noon and midnight correctly', () => {
      expect(formatTimeString('12:00')).toBe('12:00 PM');
      expect(formatTimeString('00:00')).toBe('12:00 AM');
    });

    it('should return empty string for invalid inputs', () => {
      expect(formatTimeString('')).toBe('');
      expect(formatTimeString('invalid')).toBe('');
      expect(formatTimeString('25:00')).toBe('');
    });
  });
}); 