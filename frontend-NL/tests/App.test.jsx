import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../src/App';
import api from '../src/utils/api';

// Mock console.log to suppress "Not authenticated" messages
vi.spyOn(console, 'log').mockImplementation(() => {});
vi.spyOn(console, 'error').mockImplementation(() => {});

vi.mock('../src/utils/api', () => ({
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

describe('App Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStorage.getItem.mockReset();
    mockStorage.setItem.mockReset();
    // Reset console mocks
    vi.mocked(console.log).mockClear();
    vi.mocked(console.error).mockClear();
  });

  it('shows landing page when not logged in', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 401 } });
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(/ZERO MUMU TAX/i)).toBeDefined();
    });
  });

  it('shows dashboard when logged in', async () => {
    const mockUser = {
      id: 1,
      email: 'test@example.com',
      full_name: 'Test User',
      credit_balance: 10,
      date_of_birth: '1990-01-01',
      occupation: 'Engineer',
      state_of_origin: 'Lagos',
      state_of_residence: 'Lagos',
      phone: '08012345678',
      email_verified: true,
      phone_verified: false,
      created_at: '2025-01-01T00:00:00Z',
      last_login: '2025-03-22T00:00:00Z',
      login_count: 5,
      is_active: true
    };
    
    api.get.mockResolvedValueOnce({ 
      data: { success: true, user: mockUser } 
    });
    
    api.get.mockResolvedValueOnce({ data: { success: true, calculations: [] } });
    api.get.mockResolvedValueOnce({ data: { success: true, stats: {} } });
    api.get.mockResolvedValueOnce({ data: { success: true, history: [] } });
    api.get.mockResolvedValueOnce({ data: { success: true, badges: [] } });
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(/My Account/i)).toBeDefined();
    }, { timeout: 3000 });
  });
});