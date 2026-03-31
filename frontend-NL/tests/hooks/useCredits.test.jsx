// frontend-NL/tests/hooks/useCredits.test.jsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useCredits } from '../../src/hooks/useCredits';
import api from '../../src/utils/api';

vi.mock('../../src/utils/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() }
    }
  }
}));

describe('useCredits Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes with provided balance', () => {
    const { result } = renderHook(() => useCredits(10));
    expect(result.current.creditBalance).toBe(10);
  });

  it('initializes with zero if invalid balance provided', () => {
    const { result } = renderHook(() => useCredits('invalid'));
    expect(result.current.creditBalance).toBe(0);
  });

  it('refreshes balance from server', async () => {
    api.get.mockResolvedValueOnce({ 
      data: { success: true, balance: 15 } 
    });
    
    const { result } = renderHook(() => useCredits(10));
    
    await act(async () => {
      await result.current.refreshBalance();
    });
    
    expect(result.current.creditBalance).toBe(15);
  });
});