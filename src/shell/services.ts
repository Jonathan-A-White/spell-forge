// src/shell/services.ts: the things the whole app shares, made once: the event bus, the rewards (src/rewards, which
// say on the bus what they paid), the audio manager and the OCR manager.
import type { Profile } from '../contracts/types';
import { createEventBus } from '../contracts/events';
import { AudioManagerImpl } from '../audio';
import { createOcrManager } from '../ocr';
import { createRewards } from '../rewards';

export const eventBus = createEventBus();

// The open child, whose theme the rewards read without a trip to the profile table.
let activeProfileForBus: Profile | null = null;

/** The open child: the one whose theme prices what earn pays, or null when none is open. */
export function setBusProfile(profile: Profile | null): void {
  activeProfileForBus = profile;
}

// The rewards every subject feeds (src/rewards). earn feeds the creature, pays coins and keeps the streak, then says so
// on the bus; nothing here feeds the tracker from word:attempted, session:ended or streak:updated, so nothing is paid twice.
export const rewards = createRewards({
  bus: eventBus,
  themeOf: (profileId) => (activeProfileForBus?.id === profileId ? activeProfileForBus.themeId : undefined),
});

export const audioManager = new AudioManagerImpl();

export const ocrManager = createOcrManager();
