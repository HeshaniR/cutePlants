import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { createDefaultHelpers, DEFAULT_SETTINGS, replaceAllData } from './db/storage';

describe('CutePlants Full UI Integration', () => {
  beforeEach(async () => {
    await replaceAllData({
      plants: [],
      supplies: [],
      payouts: [],
      helpers: createDefaultHelpers(),
      settings: DEFAULT_SETTINGS,
    });
  });

  it('loads sample data, navigates all tabs, adds a helper, logs bulk supply, sells a plant, and settles payout', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Wait for IndexedDB load
    await screen.findByText(/Welcome to CutePlants Nursery/i);

    // 1. Load sample dataset from Home
    await user.click(screen.getByRole('button', { name: /Load Sample Nursery Data to Preview/i }));
    await screen.findByText(/Ready to Sell \(2\)/i);
    expect(screen.getByText(/Team Balances \(2\)/i)).toBeInTheDocument();

    // 2. Navigate to Plants tab, search, and filter
    await user.click(screen.getByRole('button', { name: /^Plants$/i }));
    const searchInput = await screen.findByPlaceholderText(/Search plant/i);
    expect(screen.getByText('Monstera Deliciosa Baby')).toBeInTheDocument();
    expect(screen.getByText('Jade Lucky Succulent')).toBeInTheDocument();

    await user.type(searchInput, 'Jade');
    expect(screen.getByText('Jade Lucky Succulent')).toBeInTheDocument();
    expect(screen.queryByText('Monstera Deliciosa Baby')).not.toBeInTheDocument();
    await user.clear(searchInput);

    // Switch to Sold filter
    await user.click(screen.getByRole('button', { name: /^Sold \(2\)/i }));
    expect(screen.getByText('Golden Snake Plant')).toBeInTheDocument();

    // 3. Navigate to Supplies tab and log a Bulk Compost purchase
    await user.click(screen.getByRole('button', { name: /^Supplies$/i }));
    expect(await screen.findByText(/Total Supplies Investment/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Buy Supply/i }));

    const supplyDialog = await screen.findByRole('dialog', { name: /Supply Purchase/i });
    await user.click(within(supplyDialog).getByRole('button', { name: /^Compost$/i }));
    expect(within(supplyDialog).getByText(/Bulk Nursery Expense/i)).toBeInTheDocument();
    await user.type(
      within(supplyDialog).getByPlaceholderText(/Organic Compost 10kg Bag/i),
      'Coco Peat Block',
    );
    await user.type(within(supplyDialog).getByPlaceholderText('2500'), '800');
    await user.click(within(supplyDialog).getByRole('button', { name: /Save Supply Purchase/i }));

    expect(await screen.findByText('Coco Peat Block')).toBeInTheDocument();

    // 4. Navigate to Profits tab, add a 3rd helper (Delivery), and settle Kamala's balance
    await user.click(screen.getByRole('button', { name: /^Profits$/i }));
    expect(await screen.findByText(/Team Earnings & Settlements/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add Helper/i }));
    await user.type(await screen.findByPlaceholderText(/Kamala, Mala, Nimal/i), 'Nimal');
    await user.click(screen.getByRole('button', { name: /^Delivery$/i }));
    await user.click(screen.getByRole('button', { name: /Add to Team/i }));

    expect(await screen.findByText('Nimal')).toBeInTheDocument();

    // Pay Kamala her owed balance (Rs. 300)
    const payButtons = screen.getAllByRole('button', { name: /Pay Now/i });
    await user.click(payButtons[0]);
    expect(await screen.findByText(/Record Helper Payout/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm Cash Payout/i }));

    expect(await screen.findByText(/Payout History/i)).toBeInTheDocument();
    expect(screen.getByText(/Paid Kamala/i)).toBeInTheDocument();

    // 5. Navigate to Settings tab and verify Team Directory + archive toggle
    await user.click(screen.getByRole('button', { name: /^Settings$/i }));
    expect(await screen.findByText(/Team & Helpers \(3\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Edit Nimal/i }));
    await user.click(screen.getByRole('button', { name: /Archive Helper/i }));
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(screen.getByText('Archived')).toBeInTheDocument();
    });
  });

  it('opens center Camera FAB to capture a new plant and immediately sells it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText(/Welcome to CutePlants Nursery/i);

    // Click center Capture FAB
    await user.click(screen.getByRole('button', { name: /Capture new plant/i }));
    expect(await screen.findByText(/Capture New Plant/i)).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Golden Snake Plant/i), 'Aloe Vera Mini');
    await user.type(screen.getByPlaceholderText('1500'), '950');
    await user.click(screen.getByRole('button', { name: /Add Plant to Nursery/i }));

    // Plant appears on Home Ready to Sell
    expect(await screen.findByText('Aloe Vera Mini')).toBeInTheDocument();

    // Open plant detail and sell it
    await user.click(screen.getByText('Aloe Vera Mini'));
    expect(await screen.findByRole('button', { name: /WhatsApp Card/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Mark as Sold/i }));
    await user.click(await screen.findByRole('button', { name: /Confirm Sale & Split Profit/i }));

    // Verify Sold badge appears
    await waitFor(() => {
      expect(screen.getByText(/1 Sold • 0 Ready/i)).toBeInTheDocument();
    });
  });
});
