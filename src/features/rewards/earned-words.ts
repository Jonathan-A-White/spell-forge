// src/features/rewards/earned-words.ts: the one line at the end of a sitting that says what it earned (docs/kestrel-home.md, 'Where he sees it'). Pure:
// what was paid in, the words out, in his tone ("You fed your monster 12 energy. 1 coin!"). The unit is the theme's own (energy, scales, stars), never written here.
import type { Earned } from '../../rewards';
import { themeEngine } from '../../themes/engine';

/** What a sitting paid, as the line reads it: the units and coins, and whether the day counted. */
export type EarnedSum = Pick<Earned, 'units' | 'coins' | 'streakDay'>;

/** The theme's unit of growth: 'energy', 'scales' or 'stars'. */
export function unitNameOf(themeId: string): string {
  return themeEngine.getTheme(themeId).rewardMechanic.unitName;
}

/** The line for what a sitting earned, or null when it earned nothing (nothing is drawn, and nothing is said). Never a percent, and never more than two numbers. */
export function earnedLine(earned: EarnedSum, unitName: string): string | null {
  const parts: string[] = [];
  if (earned.units > 0) parts.push(`You fed your monster ${earned.units} ${unitName}.`);
  if (earned.coins > 0) {
    const coins = `${earned.coins} ${earned.coins === 1 ? 'coin' : 'coins'}!`;
    parts.push(earned.units > 0 ? coins : `You earned ${coins}`);
  }
  if (earned.streakDay) parts.push('Today counts for your streak!');
  return parts.length > 0 ? parts.join(' ') : null;
}
