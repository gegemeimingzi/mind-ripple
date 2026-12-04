import React, { useState } from 'react';
import { Sparkles, Plus, Check, ArrowRight, HeartHandshake } from 'lucide-react';
import { MOOD_LIST, MOOD_MAP, PRESET_TRIGGERS, QUICK_NOTE_PROMPTS } from '../data/presets';
import { MoodEntry, MoodType, SelfCarePlan } from '../types/mood';
import { recommendPlans } from '../utils/analysis';

interface QuickCheckInProps {
  onSaveEntry: (entry: MoodEntry) => void;
  onStartPlan: (plan: SelfCarePlan, relatedEntry?: MoodEntry) => void;
}

export const QuickCheckIn: React.FC<QuickCheckInProps> = ({
  onSaveEntry,
  onStartPlan,
}) => {
  const [selectedMood, setSelectedMood] = useState<MoodType>('anxious');
  const [valence, setValence] = useState<number>(5);
  const [stress, setStress] = useState<number>(6);
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>(['职场沟通/加班']);
  const [customTrigger, setCustomTrigger] = useState('');
  const [note, setNote] = useState('');
  const [savedEntry, setSavedEntry] = useState<MoodEntry | null>(null);

  const handleMoodPick = (mood: MoodType) => {
    setSelectedMood(mood);
    setSavedEntry(null);
    if (mood === 'calm') {
      setValence(7);
      setStress(3);
    } else if (mood === 'happy') {
      setValence(8);
      setStress(2);
    } else if (mood === 'anxious') {
      setValence(4);
      setStress(7);
    } else if (mood === 'tired') {
      setValence(4);
      setStress(6);
    } else if (mood === 'sad') {
      setValence(3);
      setStress(6);
    } else if (mood === 'irritable') {
      setValence(3);
      setStress(8);
    }
  };

  const toggleTrigger = (tag: string) => {
    setSavedEntry(null);
    setSelectedTriggers((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 4 ? [...prev, tag] : prev
    );
  };

  const handleAddCustomTrigger = () => {
    const trimmed = customTrigger.trim();
    if (!trimmed) return;
    if (!selectedTriggers.includes(trimmed) && selectedTriggers.length < 4) {
      setSelectedTriggers((prev) => [...prev, trimmed]);
    }
    setCustomTrigger('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: MoodEntry = {
      id: `entry-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mood: selectedMood,
      valence,
      stress,
      triggers: selectedTriggers,
      note: note.trim(),
    };
    onSaveEntry(entry);
    setSavedEntry(entry);
    setNote('');
  };

  const currentMeta = MOOD_MAP[selectedMood];
  const recommended = recommendPlans(
    savedEntry ? savedEntry.mood : selectedMood,
    savedEntry ? savedEntry.triggers : selectedTriggers,
    3
  );

  return (
    <div className="checkin-layout">
      <form className="card checkin-card" onSubmit={handleSubmit}>
        <div className="card-header-row">
          <div>
            <span className="eyebrow">10 秒低门槛记录</span>
            <h2>此刻你的内心气象如何？</h2>
          </div>
          <span className="gentle-chip">无需长篇大论，点选即可</span>
        </div>

        <div className="mood-grid">
          {MOOD_LIST.map((m) => {
            const active = selectedMood === m.type;
            return (
              <button
                key={m.type}
                type="button"
                className={`mood-pill ${active ? 'active' : ''}`}
                style={
                  active
                    ? {
                        background: m.softBg,
                        borderColor: m.color,
                        color: m.color,
                      }
                    : undefined
                }
                onClick={() => handleMoodPick(m.type)}
              >
                <span className="mood-emoji">{m.emoji}</span>
                <div className="mood-text">
                  <span className="mood-name">{m.label}</span>
                  <span className="mood-desc">{m.description}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="sliders-row">
          <div className="slider-box">
            <div className="slider-label-row">
              <span>心情舒适度</span>
              <strong>{valence} / 10</strong>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={valence}
              onChange={(e) => setValence(Number(e.target.value))}
              className="calm-range"
            />
            <div className="slider-scale">
              <span>低沉</span>
              <span>平稳</span>
              <span>明朗</span>
            </div>
          </div>

          <div className="slider-box">
            <div className="slider-label-row">
              <span>紧绷压力感</span>
              <strong>{stress} / 10</strong>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={stress}
              onChange={(e) => setStress(Number(e.target.value))}
              className="calm-range stress-range"
            />
            <div className="slider-scale">
              <span>松弛</span>
              <span>微紧</span>
              <span>高压</span>
            </div>
          </div>
        </div>

        <div className="triggers-section">
          <div className="section-mini-title">
            <span>是什么触发了这种感受？（最多选 4 项）</span>
          </div>
          <div className="trigger-tags-wrap">
            {PRESET_TRIGGERS.map((tag) => {
              const active = selectedTriggers.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  className={`trigger-chip ${active ? 'active' : ''}`}
                  onClick={() => toggleTrigger(tag)}
                >
                  {active && <Check size={13} />}
                  {tag}
                </button>
              );
            })}
            {selectedTriggers
              .filter((t) => !PRESET_TRIGGERS.includes(t))
              .map((custom) => (
                <button
                  key={custom}
                  type="button"
                  className="trigger-chip active"
                  onClick={() => toggleTrigger(custom)}
                >
                  <Check size={13} />
                  {custom}
                </button>
              ))}
          </div>
          <div className="custom-trigger-row">
            <input
              type="text"
              value={customTrigger}
              onChange={(e) => setCustomTrigger(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomTrigger();
                }
              }}
              placeholder="或输入自定义触发词，如“地铁拥挤”、“被已读不回”"
              className="text-input compact"
            />
            <button
              type="button"
              className="btn-ghost"
              onClick={handleAddCustomTrigger}
            >
              <Plus size={15} /> 添加
            </button>
          </div>
        </div>

        <div className="note-section">
          <div className="section-mini-title">
            <span>留一句给自己看的话（可选）</span>
            <div className="prompt-pills">
              {QUICK_NOTE_PROMPTS.slice(0, 3).map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="prompt-helper-btn"
                  onClick={() => setNote((prev) => (prev ? prev : p.text))}
                >
                  + {p.label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="不用写得工整，哪怕只有几个关键词也可以放在这里……"
            className="text-area"
          />
        </div>

        <div className="checkin-footer">
          <div className="empathy-preview" style={{ background: currentMeta.softBg }}>
            <HeartHandshake size={16} color={currentMeta.color} />
            <span>{currentMeta.gentleMessage}</span>
          </div>
          <button type="submit" className="btn-primary">
            <Sparkles size={16} />
            记录此刻并生成关怀方案
          </button>
        </div>
      </form>

      <aside className="side-recommend-panel">
        <div className="card recommend-card">
          <div className="recommend-header">
            <span className="eyebrow">
              {savedEntry ? '已记录！为你即时匹配' : '基于当前情绪实时匹配'}
            </span>
            <h3>此刻适合你的自我关怀处方</h3>
            <p className="muted-sub">
              {savedEntry
                ? `已保存「${MOOD_MAP[savedEntry.mood].label}」记录，选一个 1~5 分钟的小练习陪自己缓一缓：`
                : '不用等状态完全崩掉，随时选一个轻量练习开始调节：'}
            </p>
          </div>

          {savedEntry && (
            <div className="saved-banner">
              <Check size={16} />
              <span>记录已存入情绪轨迹与触发分析</span>
            </div>
          )}

          <div className="recommend-list">
            {recommended.map((plan) => (
              <div key={plan.id} className="mini-plan-card">
                <div className="mini-plan-top">
                  <span className={`cat-badge cat-${plan.category}`}>
                    {plan.category === 'meditation' && '呼吸冥想'}
                    {plan.category === 'music' && '疗愈音景'}
                    {plan.category === 'exercise' && '微运动'}
                    {plan.category === 'cbt' && '认知松绑'}
                  </span>
                  <span className="duration-tag">{plan.durationLabel}</span>
                </div>
                <h4>{plan.title}</h4>
                <p>{plan.reason}</p>
                <button
                  type="button"
                  className="btn-soft-action"
                  onClick={() => onStartPlan(plan, savedEntry ?? undefined)}
                >
                  立即开始体验 <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};
