import { describe, expect, it } from 'bun:test';
import { formatUptime, formatMemory, formatCPU } from '../../../src/utils/resources/index.js';

describe('Formatting Utilities', () => {
  describe('formatUptime', () => {
    it('should format seconds correctly', () => {
      expect(formatUptime(0)).toBe('0s');
      expect(formatUptime(30)).toBe('30s');
      expect(formatUptime(60)).toBe('1m 0s');
      expect(formatUptime(90)).toBe('1m 30s');
      expect(formatUptime(3600)).toBe('1h 0m 0s');
      expect(formatUptime(3661)).toBe('1h 1m 1s');
    });

    it('should return N/A for undefined/null', () => {
      expect(formatUptime(undefined)).toBe('N/A');
    });
  });

  describe('formatMemory', () => {
    it('should format MB correctly', () => {
      expect(formatMemory(500)).toBe('500.0 MB');
      expect(formatMemory(1024)).toBe('1.00 GB');
      expect(formatMemory(2048)).toBe('2.00 GB');
    });
  });

  describe('formatCPU', () => {
    it('should format CPU percentage correctly', () => {
      expect(formatCPU(0)).toBe('0.0%');
      expect(formatCPU(5.5)).toBe('5.5%');
      expect(formatCPU(100)).toBe('100.0%');
    });
  });
});
