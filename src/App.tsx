import React, { useState } from 'react';
import { CuteCatBadge } from './components/CuteCatBadge';
import { Stage1Teach } from './components/Stage1Teach';
import { Stage2Practice } from './components/Stage2Practice';
import { Stage3Implement } from './components/Stage3Implement';
import { stopStage1Voice } from './utils/stage1Voice';

type StageKey = 1 | 2 | 3;

export const App: React.FC = () => {
  const [stage, setStage] = useState<StageKey>(1);

  const switchStage = (next: StageKey) => {
    if (next !== 1) stopStage1Voice();
    setStage(next);
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="top-header-inner">
          <div className="brand-lockup">
            <CuteCatBadge size={34} />
            <span>Fourier Studio</span>
          </div>

          <nav className="stage-nav" aria-label="Stages">
            <button
              type="button"
              className={`stage-tab ${stage === 1 ? 'active' : ''}`}
              onClick={() => switchStage(1)}
            >
              Learn
            </button>
            <button
              type="button"
              className={`stage-tab ${stage === 2 ? 'active' : ''}`}
              onClick={() => switchStage(2)}
            >
              Practice
            </button>
            <button
              type="button"
              className={`stage-tab ${stage === 3 ? 'active' : ''}`}
              onClick={() => switchStage(3)}
            >
              Create
            </button>
          </nav>
        </div>
      </header>

      <main className="main-content">
        {stage === 1 && <Stage1Teach onAdvanceStage2={() => switchStage(2)} />}
        {stage === 2 && <Stage2Practice onAdvanceStage3={() => switchStage(3)} />}
        {stage === 3 && <Stage3Implement />}
      </main>
    </div>
  );
};

export default App;
