import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlantFormModal } from './PlantFormModal';
import { DEFAULT_SETTINGS } from '../db/storage';
import { Helper, SupplyExpense } from '../types';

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
    id: 'h_sita',
    name: 'Sita',
    roleLabel: 'Planter',
    stage: 'potting',
    payType: 'fixed',
    defaultRate: 100,
    active: true,
    createdAt: 2,
  },
  {
    id: 'h_mala',
    name: 'Mala',
    roleLabel: 'Sales',
    stage: 'sale',
    payType: 'percent',
    defaultRate: 20,
    active: true,
    createdAt: 3,
  },
];

const supplies: SupplyExpense[] = [
  {
    id: 'sup_pot',
    category: 'pot',
    name: 'Clay Pots',
    quantity: 10,
    unitLabel: 'pots',
    totalCost: 2500,
    unitCost: 250,
    date: '2026-05-01',
    createdAt: 1,
  },
  {
    id: 'sup_plant',
    category: 'plant',
    name: 'Cuttings',
    quantity: 10,
    unitLabel: 'plants',
    totalCost: 2000,
    unitCost: 200,
    date: '2026-05-01',
    createdAt: 2,
  },
];

describe('PlantFormModal UI', () => {
  it('auto-fills pot and plant unit costs, selects multiple potting helpers, and saves a plant', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <PlantFormModal
        settings={DEFAULT_SETTINGS}
        helpers={helpers}
        supplies={supplies}
        onSave={onSave}
        onClose={onClose}
      />,
    );

    // Confirm Compost & Stones are not asked per plant
    expect(screen.queryByText(/Compost \/ Soil/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Stones \/ Pebbles/i)).not.toBeInTheDocument();

    // Only potting/any helpers appear in potting picker (not Mala who is sale-only)
    expect(screen.getByRole('button', { name: /\bKamala\b/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /\bSita\b/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /\bMala\b/i })).not.toBeInTheDocument();

    // Fill name & price
    await user.type(
      screen.getByPlaceholderText(/Golden Snake Plant/i),
      'Variegated Pothos',
    );
    await user.type(screen.getByPlaceholderText('1500'), '1800');

    // Auto-fill direct pot + plant unit costs from Supplies
    await user.click(screen.getByRole('button', { name: /Auto-fill/i }));
    expect(screen.getByText('Rs. 450')).toBeInTheDocument();

    // Select both Kamala (150) and Sita (100)
    await user.click(screen.getByRole('button', { name: /Kamala/i }));
    await user.click(screen.getByRole('button', { name: /Sita/i }));

    // Estimated direct sale profit: 1800 - 450 - 250 = 1100
    expect(screen.getByText('Rs. 1,100')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add Plant to Nursery/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0];
    expect(saved.name).toBe('Variegated Pothos');
    expect(saved.listingPrice).toBe(1800);
    expect(saved.materials).toEqual({ potCost: 250, basePlantCost: 200, otherCost: 0 });
    expect(saved.pottingHelpers).toHaveLength(2);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows warning when selling price is below direct + potting costs', async () => {
    const user = userEvent.setup();
    render(
      <PlantFormModal
        settings={DEFAULT_SETTINGS}
        helpers={[helpers[0]]} // single active planter auto-selected (Rs. 150)
        supplies={supplies}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    await user.type(screen.getByPlaceholderText('1500'), '400');
    await user.click(screen.getByRole('button', { name: /Auto-fill/i }));

    expect(
      screen.getByText(/Selling price is below your direct \+ potting costs/i),
    ).toBeInTheDocument();
  });
});
