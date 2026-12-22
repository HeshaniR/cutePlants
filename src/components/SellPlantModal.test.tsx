import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SellPlantModal } from './SellPlantModal';
import { DEFAULT_SETTINGS } from '../db/storage';
import { Helper, PlantItem } from '../types';

const helpers: Helper[] = [
  {
    id: 'h_kamala',
    name: 'Kamala',
    roleLabel: 'Planter',
    stage: 'potting',
    payType: 'fixed',
    defaultRate: 150,
    active: true,
    createdAt: 1,
  },
  {
    id: 'h_mala',
    name: 'Mala',
    roleLabel: 'Sales',
    stage: 'sale',
    payType: 'percent',
    defaultRate: 20,
    active: true,
    createdAt: 2,
  },
  {
    id: 'h_nimal',
    name: 'Nimal',
    roleLabel: 'Delivery',
    stage: 'sale',
    payType: 'fixed',
    defaultRate: 200,
    active: true,
    createdAt: 3,
  },
];

const plant: PlantItem = {
  id: 'plt_1',
  name: 'Golden Snake Plant',
  category: 'Indoor',
  potSize: 'Medium',
  listingPrice: 2200,
  materials: { potCost: 250, basePlantCost: 200, otherCost: 0 },
  pottingHelpers: [
    {
      helperId: 'h_kamala',
      helperName: 'Kamala',
      roleLabel: 'Planter',
      stage: 'potting',
      payType: 'fixed',
      rate: 150,
      amount: 150,
    },
  ],
  status: 'available',
  pottedDate: '2026-05-10',
  createdAt: 100,
};

describe('SellPlantModal UI', () => {
  it('supports adding multiple sale/delivery helpers and calculates live multi-helper split', async () => {
    const user = userEvent.setup();
    const onConfirmSale = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <SellPlantModal
        plant={plant}
        settings={DEFAULT_SETTINGS}
        helpers={helpers}
        onConfirmSale={onConfirmSale}
        onClose={onClose}
      />,
    );

    // Direct sale initial profit: 2200 - 450 - 150 = 1600
    expect(screen.getByText('Rs. 1,600')).toBeInTheDocument();

    // Toggle Sales Helper (Mala 20%) and Delivery Helper (Nimal Rs. 200)
    await user.click(screen.getByRole('button', { name: /Mala/i }));
    await user.click(screen.getByRole('button', { name: /Nimal/i }));

    // Net base: 2200 - 450 - (150 + 200) = 1400 -> Mala 20% = 280 -> Owner profit = 1120
    expect(screen.getAllByText('Rs. 280').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Rs. 1,120')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Dilani/i), 'Kasun');
    await user.click(screen.getByRole('button', { name: /Confirm Sale & Split Profit/i }));

    expect(onConfirmSale).toHaveBeenCalledTimes(1);
    const updated = onConfirmSale.mock.calls[0][0] as PlantItem;
    expect(updated.status).toBe('sold');
    expect(updated.sale?.customerName).toBe('Kasun');
    expect(updated.sale?.helperShares).toHaveLength(3);
    expect(updated.sale?.ownerNetProfit).toBe(1120);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('allows switching a percentage helper to a custom Rs. amount', async () => {
    const user = userEvent.setup();
    const onConfirmSale = vi.fn().mockResolvedValue(undefined);

    render(
      <SellPlantModal
        plant={plant}
        settings={DEFAULT_SETTINGS}
        helpers={helpers}
        onConfirmSale={onConfirmSale}
        onClose={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Mala/i }));
    await user.click(screen.getByRole('button', { name: /Enter custom Rs\./i }));

    const numberInputs = screen.getAllByRole('spinbutton');
    const customInput = numberInputs[numberInputs.length - 1];
    await user.clear(customInput);
    await user.type(customInput, '400');

    // 2200 - 450 - 150 - 400 = 1200
    expect(screen.getByText('Rs. 1,200')).toBeInTheDocument();
  });
});
