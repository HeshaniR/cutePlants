import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CuteLogo } from './CuteLogo';
import { getGrowthMilestone, GrowthGardenCard } from './GrowthGardenCard';
import { CelebrationBurst } from './CelebrationBurst';
import { AnimatedCounter } from './AnimatedCounter';
import { buildPlantShareText } from '../utils/image';
import { DEFAULT_SETTINGS } from '../db/storage';

describe('Cute Interactive React Features', () => {
  it('renders Pip interactive mascot logo and invokes onClick when tapped', async () => {
    const user = userEvent.setup();
    const onTap = vi.fn();
    render(<CuteLogo mood="happy" interactive onClick={onTap} />);

    const btn = screen.getByRole('button', { name: /Tap Pip the CutePlants mascot/i });
    await user.click(btn);
    expect(onTap).toHaveBeenCalledTimes(1);
  });

  it('computes all 5 nursery growth milestone stages accurately', () => {
    expect(getGrowthMilestone(0).stageName).toBe('Cozy Seedling');
    expect(getGrowthMilestone(2).stageName).toBe('Happy Sprout');
    expect(getGrowthMilestone(7).stageName).toBe('Budding Nursery');
    expect(getGrowthMilestone(18).stageName).toBe('Blooming Garden');
    expect(getGrowthMilestone(35)).toMatchObject({
      stageName: 'Master Greenhouse',
      nextTarget: null,
      progressPercent: 100,
    });
  });

  it('waters Pip interactively on GrowthGardenCard and reveals encouraging tips', async () => {
    const user = userEvent.setup();
    render(<GrowthGardenCard soldCount={2} availableCount={3} />);

    expect(screen.getByText('Happy Sprout')).toBeInTheDocument();
    expect(screen.getByText(/Next stage at 5 sales/i)).toBeInTheDocument();

    const waterBtn = screen.getByRole('button', { name: /Water Pip/i });
    await user.click(waterBtn);

    expect(screen.getByText('Happy!')).toBeInTheDocument();
    expect(screen.getByText(/WhatsApp Card/i)).toBeInTheDocument();

    // Tapping again cycles to the next nursery tip
    await user.click(waterBtn);
    expect(screen.getByText(/Bright morning sunlight/i)).toBeInTheDocument();
  });

  it('renders CelebrationBurst particles only when triggered', () => {
    const { rerender } = render(<CelebrationBurst triggerKey={0} />);
    expect(screen.queryByTestId('celebration-burst')).not.toBeInTheDocument();

    rerender(<CelebrationBurst triggerKey={1} />);
    expect(screen.getByTestId('celebration-burst')).toBeInTheDocument();
  });

  it('formats values cleanly via AnimatedCounter', () => {
    render(<AnimatedCounter value={1850} formatter={(n) => `Rs. ${n.toLocaleString('en-US')}`} />);
    expect(screen.getByText('Rs. 1,850')).toBeInTheDocument();
  });

  it('builds formatted WhatsApp plant share caption with price and phone', () => {
    const caption = buildPlantShareText(
      {
        id: 'p1',
        name: 'Golden Snake Plant',
        category: 'Indoor',
        potSize: 'Medium',
        notes: 'Easy care',
        listingPrice: 1850,
        materials: { potCost: 250, basePlantCost: 200, otherCost: 0 },
        pottingHelpers: [],
        status: 'available',
        pottedDate: '2026-12-22',
        createdAt: 1,
      },
      { ...DEFAULT_SETTINGS, phoneNumber: '077 123 4567' },
    );
    expect(caption).toContain('Golden Snake Plant');
    expect(caption).toContain('Rs. 1,850');
    expect(caption).toContain('077 123 4567');
  });
});
