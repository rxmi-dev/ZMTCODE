// frontend-NL/tests/hooks/useAuth.test.jsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../../src/contexts/AuthContext';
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

const mockStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};

Object.defineProperty(window, 'localStorage', { value: mockStorage });
Object.defineProperty(window, 'sessionStorage', { value: mockStorage });

describe('useAuth Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStorage.getItem.mockReset();
  });

  const wrapper = ({ children }) => (
    <AuthProvider>{children}</AuthProvider>
  );

  it('initializes with unauthenticated state', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 401 } });
    
    const { result } = renderHook(() => useAuth(), { wrapper });
    
    await waitFor(() => {
      expect(result.current.isLoggedIn).toBe(false);
      expect(result.current.user).toBe(null);
      expect(result.current.authChecked).toBe(true);
    });
  });

  it('handles login correctly', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    
    const userData = {
      id: 1,
      email: 'test@example.com',
      full_name: 'Test User',
      credit_balance: 10
    };
    
    await act(async () => {
      result.current.login(userData, 'mock-token', 'mock-refresh');
    });
    
    expect(result.current.isLoggedIn).toBe(true);
    expect(result.current.user).toEqual(userData);
    expect(result.current.creditBalance).toBe(10);
  });
});