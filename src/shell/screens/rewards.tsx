// src/shell/screens/rewards.tsx: the rewards world's screens, shared by every subject: Games, the collection (the monster
// stable), the coin history and the calendar. They were the spelling world's; their ids are kept, their routes are /rewards/<id>
// (mw-9m54psq.8). The props are the ones spelling.tsx gave them.
import { CoinHistory, PracticeCalendar } from '../../features/dashboard';
import { PracticeGames } from '../../features/practice/practice-games';
import { MonsterStable } from '../../features/rewards/monster-stable';
import { monsterCollection } from '../../features/rewards';
import { useApp } from '../app-state';
import { openView, type ViewId } from '../worlds';

export function RewardsWorld({ view }: { view: ViewId | null }) {
  const app = useApp();
  const { activeProfile, setView, goBack, audioManager, audioBusy } = app;
  if (!activeProfile) return null;

  // A game says its word in the active list's language.
  const language = app.activeList?.language ?? 'en';
  const onSpeak = (word: string) => {
    console.log(`[Audio] onSpeak("${word}", ${language})`);
    return audioManager.runExclusive(() => audioManager.sayWord(word, language));
  };

  switch (view) {
    case 'practice-games':
      return (
        <PracticeGames
          profile={activeProfile}
          activeList={app.activeList}
          allWords={app.activeWords}
          coinBalance={app.coinBalance}
          allMastered={app.allMastered}
          onSpendCoin={app.handleSpendCoin}
          onSessionEnd={app.handleSessionEnd}
          onBack={goBack}
          onGoLearn={() => setView('learning')}
          onSpeak={onSpeak}
          audioBusy={audioBusy}
        />
      );

    case 'monster-stable':
      return (
        <MonsterStable
          profile={activeProfile}
          collection={monsterCollection.getCollection(activeProfile.id)}
          onBack={goBack}
        />
      );

    case 'coin-history':
      return (
        <CoinHistory
          profileId={activeProfile.id}
          coinBalance={app.coinBalance}
          allStats={app.activeStats}
          activeWordCount={app.activeWords.length}
          onBack={goBack}
          onNavigate={(v, wordFilter) => { if (wordFilter) app.setPracticeWordFilter(wordFilter); openView(v, setView); }}
          onAddWords={() => { app.setEditingList(null); setView('list-editor'); }}
        />
      );

    case 'practice-calendar':
      return <PracticeCalendar profileId={activeProfile.id} streakData={app.streakData} onBack={goBack} />;

    default:
      return null;
  }
}
