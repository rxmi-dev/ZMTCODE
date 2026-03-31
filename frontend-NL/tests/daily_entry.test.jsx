// frontend-NL/tests/daily_entry.test.jsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DailyEntryModal from '../src/components/DailyTracker/DailyEntryModal';
import api from '../src/utils/api';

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

const mockAuth = {
  creditBalance: 100,
  setCreditBalance: vi.fn(),
  refreshUser: vi.fn()
};

vi.mock('../src/contexts/AuthContext', () => ({
  useAuth: () => mockAuth
}));

describe('DailyEntryModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.creditBalance = 100;
  });

  const defaultProps = {
    onSave: vi.fn(),
    onCancel: vi.fn(),
    userType: 'individual'
  };

  it('renders the modal when open', () => {
    render(<DailyEntryModal {...defaultProps} />);
    expect(screen.getByText(/Daily Sales Entry/i)).toBeDefined();
  });

  it('shows login prompt when not authenticated', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 401 } });
    
    render(<DailyEntryModal {...defaultProps} />);
    
    await waitFor(() => {
      expect(screen.getByText(/Login Required/i)).toBeDefined();
    });
  });

  it('allows entering sales amount', async () => {
    render(<DailyEntryModal {...defaultProps} />);
    
    const salesInput = screen.getByPlaceholderText(/0/);
    await userEvent.type(salesInput, '50000');
    
    expect(salesInput.value).toBe('50,000');
  });

  it('handles review endpoint call', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        new_balance: 97,
        projection: {
          profit: 20000,
          estimated_tax: 1500
        }
      }
    });
    
    render(<DailyEntryModal {...defaultProps} />);
    
    // Fill step 1
    const salesInput = screen.getByPlaceholderText(/0/);
    await userEvent.type(salesInput, '30000');
    
    const continueBtn = screen.getByText(/Continue →/);
    await userEvent.click(continueBtn);
    
    // Continue through steps until review
    for (let i = 0; i < 5; i++) {
      await userEvent.click(screen.getByText(/Continue →/));
    }
    
    // Click View Projection
    const viewBtn = await screen.findByText(/View Projection \(3 credits\) →/);
    await userEvent.click(viewBtn);
    
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/api/daily/review', expect.any(Object));
    });
  });

  it('handles save endpoint call', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        new_balance: 95,
        entry: { id: 1, sales: 30000 }
      }
    });
    
    render(<DailyEntryModal {...defaultProps} />);
    
    // Fill step 1
    const salesInput = screen.getByPlaceholderText(/0/);
    await userEvent.type(salesInput, '30000');
    
    const continueBtn = screen.getByText(/Continue →/);
    await userEvent.click(continueBtn);
    
    // Continue through steps to reach review
    for (let i = 0; i < 5; i++) {
      await userEvent.click(screen.getByText(/Continue →/));
    }
    
    // Click View Projection (mock review success)
    api.post.mockResolvedValueOnce({
      data: { success: true, new_balance: 97, projection: {} }
    });
    
    const viewBtn = await screen.findByText(/View Projection \(3 credits\) →/);
    await userEvent.click(viewBtn);
    
    // Wait for step 7 to load
    await waitFor(() => {
      expect(screen.getByText(/✅ Review Your Entry/i)).toBeDefined();
    });
    
    // Mock save response
    api.post.mockResolvedValueOnce({
      data: { success: true, new_balance: 95 }
    });
    
    const saveBtn = await screen.findByText(/✅ Save Entry \(2 credits\)/);
    await userEvent.click(saveBtn);
    
    await waitFor(() => {
      expect(api.post).toHaveBeenLastCalledWith('/api/daily/summary', expect.objectContaining({
        review_only: false
      }));
    });
  });
});