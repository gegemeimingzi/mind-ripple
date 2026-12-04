import React, { useEffect, useMemo, useState } from 'react';
import {
  Wind,
  Music,
  Footprints,
  Brain,
  Play,
  Pause,
  Volume2,
  CheckCircle2,
  Sparkles,
  X,
  RotateCcw,
} from 'lucide-react';
import { MOOD_MAP, SELF_CARE_PLANS } from '../data/presets';
import { MoodEntry, SelfCareCategory, SelfCarePlan, SoundscapeId } from '../types/mood';
import { recommendPlans } from '../utils/analysis';
import { soundEngine } from '../utils/audioEngine';

interface SelfCareHubProps {
  latestEntry?: MoodEntry;
  activePlan: SelfCarePlan | null;
  onSelectPlan: (plan: SelfCarePlan | null) => void;
  onRecordSelfCare: (plan: SelfCarePlan, afterValence: number) => void;
}

const SOUND_LABELS: Record<SoundscapeId, { name: string; emoji: string }> = {
  rain: { name: '细雨落窗', emoji: '🌧️' },
  waves: { name: '暮色潮汐', emoji: '🌊' },
  forest: { name: '林间风语', emoji: '🌲' },
  bowl: { name: '432Hz 颂钵', emoji: '🔔' },
};

export const SelfCareHub: React.FC<SelfCareHubProps> = ({
  latestEntry,
  activePlan,
  onSelectPlan,
  onRecordSelfCare,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<SelfCareCategory | 'all'>('all');

  // Breathing session state
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathElapsed, setBreathElapsed] = useState(0);

  // Soundscape state
  const [playingSound, setPlayingSound] = useState<SoundscapeId | null>(null);
  const [volume, setVolume] = useState(0.45);
  const [soundTimerLeft, setSoundTimerLeft] = useState<number | null>(null);

  // Exercise / CBT timer & feedback state
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [afterValence, setAfterValence] = useState<number>(
    latestEntry ? Math.min(10, latestEntry.valence + 2) : 7
  );
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  // Reset modal internal state when activePlan changes
  useEffect(() => {
    setBreathRunning(false);
    setBreathElapsed(0);
    setCheckedSteps({});
    setFeedbackSaved(false);
    setAfterValence(latestEntry ? Math.min(10, latestEntry.valence + 2) : 7);

    if (activePlan?.soundId) {
      soundEngine.play(activePlan.soundId);
      setPlayingSound(activePlan.soundId);
      setSoundTimerLeft(activePlan.durationSeconds);
    }
  }, [activePlan, latestEntry]);

  // Breathing interval
  useEffect(() => {
    if (!breathRunning || !activePlan?.breathPattern) return;
    const bp = activePlan.breathPattern;
    const totalCycle = bp.inhale + bp.hold1 + bp.exhale + bp.hold2;
    const totalDuration = totalCycle * bp.cycles;

    const timer = setInterval(() => {
      setBreathElapsed((prev) => {
        const next = prev + 1;
        const pos = next % totalCycle;
        if (pos === 0 || pos === bp.inhale || pos === bp.inhale + bp.hold1) {
          soundEngine.playSoftChime();
        }
        if (next >= totalDuration) {
          setBreathRunning(false);
          soundEngine.playSoftChime();
          return totalDuration;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [breathRunning, activePlan]);

  // Sound countdown
  useEffect(() => {
    if (!playingSound || soundTimerLeft === null) return;
    const timer = setInterval(() => {
      setSoundTimerLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          soundEngine.stop();
          setPlayingSound(null);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playingSound, soundTimerLeft]);

  const toggleSound = (id: SoundscapeId, defaultDuration = 600) => {
    if (playingSound === id) {
      soundEngine.stop();
      setPlayingSound(null);
      setSoundTimerLeft(null);
    } else {
      soundEngine.play(id);
      setPlayingSound(id);
      setSoundTimerLeft(defaultDuration);
    }
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    soundEngine.setVolume(val);
  };

  const recommended = useMemo(() => {
    if (!latestEntry) return SELF_CARE_PLANS.slice(0, 3);
    return recommendPlans(latestEntry.mood, latestEntry.triggers, 3);
  }, [latestEntry]);

  const filteredPlans = useMemo(() => {
    if (categoryFilter === 'all') return SELF_CARE_PLANS;
    return SELF_CARE_PLANS.filter((p) => p.category === categoryFilter);
  }, [categoryFilter]);

  const breathPhase = useMemo(() => {
    if (!activePlan?.breathPattern) return null;
    const bp = activePlan.breathPattern;
    const cycleLen = bp.inhale + bp.hold1 + bp.exhale + bp.hold2;
    const totalLen = cycleLen * bp.cycles;
    const completed = breathElapsed >= totalLen;
    const pos = breathElapsed % cycleLen;
    const currentCycle = Math.min(bp.cycles, Math.floor(breathElapsed / cycleLen) + 1);

    let phaseName = '吸气';
    let phaseHint = '用鼻缓缓吸气，腹部微隆';
    let phaseRemaining = bp.inhale - pos;
    let scale = 1.25;

    if (pos < bp.inhale) {
      phaseName = '吸气';
      phaseHint = '用鼻柔和吸气';
      phaseRemaining = bp.inhale - pos;
      scale = 1.28;
    } else if (pos < bp.inhale + bp.hold1) {
      phaseName = '保持';
      phaseHint = '轻柔屏息，双肩放松';
      phaseRemaining = bp.inhale + bp.hold1 - pos;
      scale = 1.28;
    } else if (pos < bp.inhale + bp.hold1 + bp.exhale) {
      phaseName = '呼气';
      phaseHint = '慢而长地吐出紧绷';
      phaseRemaining = bp.inhale + bp.hold1 + bp.exhale - pos;
      scale = 0.86;
    } else {
      phaseName = '停顿';
      phaseHint = '感受一瞬安静';
      phaseRemaining = cycleLen - pos;
      scale = 0.86;
    }

    return {
      completed,
      currentCycle,
      totalCycles: bp.cycles,
      phaseName,
      phaseHint,
      phaseRemaining,
      scale: breathRunning ? scale : 1,
    };
  }, [activePlan, breathElapsed, breathRunning]);

  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  return (
    <div className="selfcare-container">
      {/* Persistent Soundscape Mini Bar */}
      <div className="card sound-bar">
        <div className="sound-bar-left">
          <div className="sound-title-group">
            <Music size={18} />
            <div>
              <strong>即时疗愈音景（纯前端 Web Audio 实时合成）</strong>
              <span>随时点击播放，可边浏览或边写日记边听</span>
            </div>
          </div>
          <div className="sound-pills">
            {(Object.keys(SOUND_LABELS) as SoundscapeId[]).map((sid) => {
              const active = playingSound === sid;
              return (
                <button
                  key={sid}
                  type="button"
                  className={`sound-pill ${active ? 'active' : ''}`}
                  onClick={() => toggleSound(sid)}
                >
                  <span>{SOUND_LABELS[sid].emoji}</span>
                  <span>{SOUND_LABELS[sid].name}</span>
                  {active ? <Pause size={13} /> : <Play size={13} />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="sound-bar-right">
          {soundTimerLeft !== null && (
            <span className="timer-badge">定时 {formatSec(soundTimerLeft)}</span>
          )}
          <Volume2 size={16} color="#5C6B62" />
          <input
            type="range"
            min={0.05}
            max={0.9}
            step={0.05}
            value={volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="volume-slider"
            aria-label="背景音量"
          />
        </div>
      </div>

      {/* Personalized recommendation strip */}
      <div className="card recommend-strip">
        <div className="strip-head">
          <div>
            <span className="eyebrow">
              {latestEntry
                ? `根据你最近一次「${MOOD_MAP[latestEntry.mood].label}」状态推荐`
                : '精选自助关怀处方'}
            </span>
            <h3>3 分钟快速平复推荐</h3>
          </div>
        </div>
        <div className="recommend-grid-3">
          {recommended.map((plan) => (
            <div key={plan.id} className="plan-card featured">
              <div className="plan-top-row">
                <span className={`cat-badge cat-${plan.category}`}>
                  {plan.category === 'meditation' && '呼吸冥想'}
                  {plan.category === 'music' && '疗愈音景'}
                  {plan.category === 'exercise' && '微运动'}
                  {plan.category === 'cbt' && '认知松绑'}
                </span>
                <span className="duration-tag">{plan.durationLabel}</span>
              </div>
              <h4>{plan.title}</h4>
              <p className="plan-sub">{plan.subtitle}</p>
              <p className="plan-reason">{plan.reason}</p>
              <button
                type="button"
                className="btn-primary compact-btn"
                onClick={() => onSelectPlan(plan)}
              >
                <Sparkles size={14} /> 开始练习
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* All self-care catalog */}
      <div className="catalog-section">
        <div className="catalog-header">
          <h3>全部自助调节工具箱</h3>
          <div className="filter-group">
            <button
              type="button"
              className={`filter-chip ${categoryFilter === 'all' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('all')}
            >
              全部 ({SELF_CARE_PLANS.length})
            </button>
            <button
              type="button"
              className={`filter-chip ${categoryFilter === 'meditation' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('meditation')}
            >
              <Wind size={14} /> 呼吸冥想
            </button>
            <button
              type="button"
              className={`filter-chip ${categoryFilter === 'music' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('music')}
            >
              <Music size={14} /> 疗愈音景
            </button>
            <button
              type="button"
              className={`filter-chip ${categoryFilter === 'exercise' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('exercise')}
            >
              <Footprints size={14} /> 微运动
            </button>
            <button
              type="button"
              className={`filter-chip ${categoryFilter === 'cbt' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('cbt')}
            >
              <Brain size={14} /> 认知松绑
            </button>
          </div>
        </div>

        <div className="catalog-grid">
          {filteredPlans.map((plan) => (
            <div key={plan.id} className="card plan-card">
              <div className="plan-top-row">
                <span className={`cat-badge cat-${plan.category}`}>
                  {plan.category === 'meditation' && '呼吸冥想'}
                  {plan.category === 'music' && '疗愈音景'}
                  {plan.category === 'exercise' && '微运动'}
                  {plan.category === 'cbt' && '认知松绑'}
                </span>
                <span className="duration-tag">{plan.durationLabel}</span>
              </div>
              <h4>{plan.title}</h4>
              <p className="plan-sub">{plan.subtitle}</p>
              <p className="plan-reason">{plan.reason}</p>
              <button
                type="button"
                className="btn-soft-action"
                onClick={() => onSelectPlan(plan)}
              >
                打开引导页
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Guided Practice Modal */}
      {activePlan && (
        <div className="modal-backdrop" onClick={() => onSelectPlan(null)}>
          <div className="modal-card practice-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => onSelectPlan(null)}
              aria-label="关闭练习窗口"
            >
              <X size={18} />
            </button>

            <div className="practice-head">
              <span className={`cat-badge cat-${activePlan.category}`}>
                {activePlan.durationLabel}
              </span>
              <h2>{activePlan.title}</h2>
              <p>{activePlan.subtitle}</p>
            </div>

            {/* Breathing Interactive Visualizer */}
            {activePlan.breathPattern && breathPhase && (
              <div className="breath-stage">
                <div
                  className="breath-halo"
                  style={{ transform: `scale(${breathPhase.scale})` }}
                >
                  <div className="breath-core">
                    {breathPhase.completed ? (
                      <>
                        <strong>已完成</strong>
                        <span>呼吸已平缓</span>
                      </>
                    ) : (
                      <>
                        <strong>{breathPhase.phaseName}</strong>
                        <span className="breath-sec">{breathPhase.phaseRemaining}s</span>
                        <span className="breath-hint">{breathPhase.phaseHint}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="breath-controls">
                  <span className="cycle-pill">
                    第 {breathPhase.currentCycle} / {breathPhase.totalCycles} 轮
                  </span>
                  <div className="breath-btns">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        if (breathPhase.completed) {
                          setBreathElapsed(0);
                          setBreathRunning(true);
                        } else {
                          setBreathRunning((r) => !r);
                        }
                      }}
                    >
                      {breathRunning ? <Pause size={15} /> : <Play size={15} />}
                      {breathRunning
                        ? '暂停节奏'
                        : breathPhase.completed
                        ? '再来一轮'
                        : '开始跟随呼吸'}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        setBreathRunning(false);
                        setBreathElapsed(0);
                      }}
                    >
                      <RotateCcw size={14} /> 重置
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Soundscape Interactive Controls */}
            {activePlan.soundId && (
              <div className="sound-modal-box">
                <div className="sound-modal-visual">
                  <span className="sound-big-emoji">
                    {SOUND_LABELS[activePlan.soundId].emoji}
                  </span>
                  <div>
                    <strong>
                      {playingSound === activePlan.soundId ? '正在播放声景…' : '声景已暂停'}
                    </strong>
                    <p>
                      {soundTimerLeft !== null
                        ? `剩余专注定时：${formatSec(soundTimerLeft)}`
                        : '点击播放开始沉浸放松'}
                    </p>
                  </div>
                </div>
                <div className="sound-modal-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() =>
                      toggleSound(activePlan.soundId!, activePlan.durationSeconds)
                    }
                  >
                    {playingSound === activePlan.soundId ? (
                      <>
                        <Pause size={15} /> 暂停声景
                      </>
                    ) : (
                      <>
                        <Play size={15} /> 播放声景
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* CBT Reframe Example */}
            {activePlan.reframePrompt && (
              <div className="reframe-box">
                <div className="reframe-row critic">
                  <span>脑海里的苛责：</span>
                  <p>“{activePlan.reframePrompt.innerCritic}”</p>
                </div>
                <div className="reframe-row shift">
                  <span>试着这样对自己说：</span>
                  <p>“{activePlan.reframePrompt.gentleShift}”</p>
                </div>
              </div>
            )}

            {/* Step Checklist */}
            <div className="steps-box">
              <h4>行动小步指引</h4>
              {activePlan.steps.map((step, i) => {
                const key = `${activePlan.id}-${i}`;
                const done = !!checkedSteps[key];
                return (
                  <label key={key} className={`step-check-item ${done ? 'done' : ''}`}>
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() =>
                        setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                    />
                    <span>{step}</span>
                  </label>
                );
              })}
            </div>

            {/* Post-practice mood feedback loop */}
            <div className="feedback-loop-box">
              {feedbackSaved ? (
                <div className="feedback-done">
                  <CheckCircle2 size={20} color="#4F7A65" />
                  <div>
                    <strong>已记录本次调节效果！</strong>
                    <p>舒适度更新为 {afterValence}/10，已同步到「趋势与触发分析」。</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="feedback-top">
                    <span>完成调节后，此刻的舒适度变成几分了？</span>
                    <strong>{afterValence} / 10</strong>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={afterValence}
                    onChange={(e) => setAfterValence(Number(e.target.value))}
                    className="calm-range"
                  />
                  <button
                    type="button"
                    className="btn-primary full-width"
                    onClick={() => {
                      onRecordSelfCare(activePlan, afterValence);
                      setFeedbackSaved(true);
                    }}
                  >
                    <CheckCircle2 size={16} /> 我已完成这次自我关怀，记录变化
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
