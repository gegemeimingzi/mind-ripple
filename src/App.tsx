import React, { useEffect, useMemo, useState } from 'react';
import {
  Feather,
  LineChart,
  Wind,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { createInitialEntries, SELF_CARE_PLANS } from './data/presets';
import { MoodEntry, SelfCarePlan } from './types/mood';
import { QuickCheckIn } from './components/QuickCheckIn';
import { InsightsView } from './components/InsightsView';
import { SelfCareHub } from './components/SelfCareHub';
import { ProductSpecModal } from './components/ProductSpecModal';

type TabKey = 'checkin' | 'insights' | 'selfcare';

const STORAGE_KEY = 'mind_ripple_entries_v1';

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('checkin');
  const [entries, setEntries] = useState<MoodEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MoodEntry[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return createInitialEntries();
  });

  const [selectedPlan, setSelectedPlan] = useState<SelfCarePlan | null>(null);
  const [targetEntryId, setTargetEntryId] = useState<string | null>(null);
  const [specOpen, setSpecOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // ignore quota errors
    }
  }, [entries]);

  const latestEntry = useMemo(() => {
    if (entries.length === 0) return undefined;
    return [...entries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  }, [entries]);

  const handleSaveEntry = (entry: MoodEntry) => {
    setEntries((prev) => [entry, ...prev]);
    setTargetEntryId(entry.id);
  };

  const handleStartPlan = (plan: SelfCarePlan, relatedEntry?: MoodEntry) => {
    setSelectedPlan(plan);
    setTargetEntryId(relatedEntry?.id ?? latestEntry?.id ?? null);
    setActiveTab('selfcare');
  };

  const handleRecordSelfCare = (plan: SelfCarePlan, afterValence: number) => {
    const entryIdToUpdate = targetEntryId ?? latestEntry?.id;
    if (!entryIdToUpdate) {
      const newEntry: MoodEntry = {
        id: `entry-${Date.now()}`,
        createdAt: new Date().toISOString(),
        mood: afterValence >= 6 ? 'calm' : 'tired',
        valence: afterValence,
        stress: Math.max(1, 10 - afterValence),
        triggers: [],
        note: `完成了「${plan.title}」自我关怀练习`,
        selfCare: {
          planId: plan.id,
          planTitle: plan.title,
          category: plan.category,
          beforeValence: Math.max(1, afterValence - 2),
          afterValence,
          completedAt: new Date().toISOString(),
        },
      };
      setEntries((prev) => [newEntry, ...prev]);
      return;
    }

    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== entryIdToUpdate) return item;
        return {
          ...item,
          selfCare: {
            planId: plan.id,
            planTitle: plan.title,
            category: plan.category,
            beforeValence: item.valence,
            afterValence,
            completedAt: new Date().toISOString(),
          },
        };
      })
    );
  };

  const handleQuickCalm = () => {
    const emergencyPlan = SELF_CARE_PLANS[0]; // 4-7-8 breathing
    setSelectedPlan(emergencyPlan);
    setActiveTab('selfcare');
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const handleResetDemo = () => {
    setEntries(createInitialEntries());
  };

  const handleClearAll = () => {
    setEntries([]);
  };

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-block">
          <div className="brand-logo">🌊</div>
          <div>
            <div className="brand-title-row">
              <h1>微澜 MindRipple</h1>
              <span className="beta-tag">自我关怀空间</span>
            </div>
            <p className="brand-sub">低门槛情绪日记 · 触发因素洞察 · 即时身心调节</p>
          </div>
        </div>

        <div className="nav-actions">
          <button
            type="button"
            className="btn-emergency"
            onClick={handleQuickCalm}
          >
            <Sparkles size={15} /> 此刻情绪急救（2分钟降噪）
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setSpecOpen(true)}
          >
            <BookOpen size={15} /> 产品设计思路
          </button>
        </div>
      </header>

      <nav className="tab-switcher" aria-label="主功能导航">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'checkin' ? 'active' : ''}`}
          onClick={() => setActiveTab('checkin')}
        >
          <Feather size={16} />
          <span>快速打卡与处方</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'insights' ? 'active' : ''}`}
          onClick={() => setActiveTab('insights')}
        >
          <LineChart size={16} />
          <span>趋势与触发分析</span>
          <span className="count-badge">{entries.length}</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'selfcare' ? 'active' : ''}`}
          onClick={() => setActiveTab('selfcare')}
        >
          <Wind size={16} />
          <span>自助调节工具箱</span>
        </button>
      </nav>

      <main className="main-content">
        {activeTab === 'checkin' && (
          <QuickCheckIn
            onSaveEntry={handleSaveEntry}
            onStartPlan={handleStartPlan}
          />
        )}
        {activeTab === 'insights' && (
          <InsightsView
            entries={entries}
            onDeleteEntry={handleDeleteEntry}
            onResetDemo={handleResetDemo}
            onClearAll={handleClearAll}
          />
        )}
        {activeTab === 'selfcare' && (
          <SelfCareHub
            latestEntry={latestEntry}
            activePlan={selectedPlan}
            onSelectPlan={setSelectedPlan}
            onRecordSelfCare={handleRecordSelfCare}
          />
        )}
      </main>

      <footer className="app-footer">
        <span>微澜 MindRipple · 数据纯本地保存，温柔记录你的每次起伏</span>
        <span>·</span>
        <span>如持续感到难以承受的痛苦，请及时向专业心理咨询师或医院求助</span>
      </footer>

      <ProductSpecModal open={specOpen} onClose={() => setSpecOpen(false)} />
    </div>
  );
}

export default App;
