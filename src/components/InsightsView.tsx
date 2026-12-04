import React, { useMemo, useState } from 'react';
import { Trash2, RotateCcw, Sparkles, Clock, Activity, Layers } from 'lucide-react';
import { MOOD_LIST, MOOD_MAP } from '../data/presets';
import { MoodEntry, MoodType } from '../types/mood';
import { computeAnalytics } from '../utils/analysis';
import { TrendChart } from './TrendChart';

interface InsightsViewProps {
  entries: MoodEntry[];
  onDeleteEntry: (id: string) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  entries,
  onDeleteEntry,
  onResetDemo,
  onClearAll,
}) => {
  const [filterMood, setFilterMood] = useState<MoodType | 'all'>('all');
  const [filterTrigger, setFilterTrigger] = useState<string>('all');

  const analytics = useMemo(() => computeAnalytics(entries), [entries]);

  const filteredEntries = useMemo(() => {
    return [...entries]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((e) => (filterMood === 'all' ? true : e.mood === filterMood))
      .filter((e) => (filterTrigger === 'all' ? true : e.triggers.includes(filterTrigger)));
  }, [entries, filterMood, filterTrigger]);

  const allUsedTriggers = useMemo(() => {
    const s = new Set<string>();
    entries.forEach((e) => e.triggers.forEach((t) => s.add(t)));
    return Array.from(s);
  }, [entries]);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
  };

  return (
    <div className="insights-container">
      {/* Top KPI summary */}
      <div className="kpi-grid">
        <div className="card kpi-card">
          <span className="kpi-label">累计情绪记录</span>
          <div className="kpi-value">{analytics.totalCount} 次</div>
          <span className="kpi-sub">每一次觉察都在降低内耗</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">近期平均舒适度</span>
          <div className="kpi-value">{analytics.avgValence} / 10</div>
          <span className="kpi-sub">平均紧绷感 {analytics.avgStress} / 10</span>
        </div>
        <div className="card kpi-card accent">
          <span className="kpi-label">自助调节平均回温</span>
          <div className="kpi-value">
            {analytics.avgRecoveryDelta !== null
              ? `+${analytics.avgRecoveryDelta} 分`
              : '待体验'}
          </div>
          <span className="kpi-sub">完成呼吸/音景/微运动后的体感变化</span>
        </div>
      </div>

      {/* Gentle AI-style pattern summary */}
      <div className="card insight-banner">
        <div className="insight-banner-title">
          <Sparkles size={18} />
          <h3>情绪波动与触发规律小结</h3>
        </div>
        <ul className="insight-bullets">
          {analytics.insightSentences.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>

      {/* Trend Chart */}
      <div className="card section-card">
        <div className="section-head">
          <div>
            <h3>情绪舒适度与紧绷感变化轨迹</h3>
            <p className="muted-sub">点击或悬停节点可回看当时的情绪标签、触发事件与心情摘录</p>
          </div>
        </div>
        <TrendChart entries={entries} />
      </div>

      {/* Trigger attribution & Time patterns */}
      <div className="two-col-grid">
        <div className="card section-card">
          <div className="section-head-inline">
            <Layers size={18} />
            <h3>高频情绪触发因素分析</h3>
          </div>
          {analytics.topTriggers.length === 0 ? (
            <p className="muted-sub">暂无触发因素数据</p>
          ) : (
            <div className="trigger-bars">
              {analytics.topTriggers.slice(0, 6).map((item) => {
                const moodMeta = MOOD_MAP[item.dominantMood];
                return (
                  <div key={item.trigger} className="trigger-bar-item">
                    <div className="trigger-bar-top">
                      <span className="trigger-name">{item.trigger}</span>
                      <span className="trigger-meta">
                        {item.count} 次 · 紧绷均值 {item.avgStress} · 主导{' '}
                        <em style={{ color: moodMeta.color, fontStyle: 'normal' }}>
                          {moodMeta.emoji} {moodMeta.label}
                        </em>
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${Math.min(100, Math.max(14, item.sharePct))}%`,
                          background: moodMeta.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card section-card">
          <div className="section-head-inline">
            <Clock size={18} />
            <h3>时段波动与有效调节方式</h3>
          </div>

          <div className="sub-block">
            <span className="mini-heading">一天中的压力高发时段</span>
            {analytics.timeSlots.length === 0 ? (
              <p className="muted-sub">暂无时段记录</p>
            ) : (
              <div className="slot-grid">
                {analytics.timeSlots.map((slot) => (
                  <div key={slot.slot} className="slot-pill">
                    <div className="slot-name">{slot.label}</div>
                    <div className="slot-nums">
                      压力 <strong>{slot.avgStress}</strong> · 舒适 <strong>{slot.avgValence}</strong>
                    </div>
                    <div className="slot-count">{slot.count} 次记录</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sub-block" style={{ marginTop: 18 }}>
            <span className="mini-heading">什么调节方式对你最有效？</span>
            {analytics.effectiveness.length === 0 ? (
              <p className="muted-sub">
                完成任意呼吸、音景或微运动后点击“我已完成并记录体感”，这里会自动沉淀个人处方排名。
              </p>
            ) : (
              <div className="eff-list">
                {analytics.effectiveness.map((eff) => (
                  <div key={eff.category} className="eff-row">
                    <span>
                      <Activity size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
                      {eff.label}（{eff.count} 次）
                    </span>
                    <span className="eff-delta">平均 +{eff.avgDelta} 分</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Diary timeline */}
      <div className="card section-card">
        <div className="timeline-header">
          <div>
            <h3>情绪日记时间线</h3>
            <p className="muted-sub">本地隐私存储于浏览器中，仅你自己可见</p>
          </div>
          <div className="timeline-actions">
            <button type="button" className="btn-ghost" onClick={onResetDemo}>
              <RotateCcw size={14} /> 恢复示例数据
            </button>
            {entries.length > 0 && (
              <button type="button" className="btn-ghost danger" onClick={onClearAll}>
                <Trash2 size={14} /> 清空体验空白态
              </button>
            )}
          </div>
        </div>

        <div className="filter-bar">
          <div className="filter-group">
            <button
              type="button"
              className={`filter-chip ${filterMood === 'all' ? 'active' : ''}`}
              onClick={() => setFilterMood('all')}
            >
              全部心情
            </button>
            {MOOD_LIST.map((m) => (
              <button
                key={m.type}
                type="button"
                className={`filter-chip ${filterMood === m.type ? 'active' : ''}`}
                onClick={() => setFilterMood(m.type)}
              >
                {m.emoji} {m.label}
              </button>
            ))}
          </div>

          {allUsedTriggers.length > 0 && (
            <select
              className="select-filter"
              value={filterTrigger}
              onChange={(e) => setFilterTrigger(e.target.value)}
              aria-label="按触发因素筛选"
            >
              <option value="all">全部触发因素</option>
              {allUsedTriggers.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}
        </div>

        {filteredEntries.length === 0 ? (
          <div className="empty-state">暂无匹配的情绪记录，去「快速打卡」写下此刻感受吧。</div>
        ) : (
          <div className="timeline-list">
            {filteredEntries.map((entry) => {
              const meta = MOOD_MAP[entry.mood];
              return (
                <div key={entry.id} className="timeline-item">
                  <div
                    className="timeline-mood-badge"
                    style={{ background: meta.softBg, color: meta.color }}
                  >
                    <span>{meta.emoji}</span>
                    <span>{meta.label}</span>
                  </div>
                  <div className="timeline-body">
                    <div className="timeline-meta-row">
                      <span className="time-text">{formatTime(entry.createdAt)}</span>
                      <span className="score-pill">舒适 {entry.valence}/10</span>
                      <span className="score-pill stress">紧绷 {entry.stress}/10</span>
                      {entry.triggers.map((t) => (
                        <span key={t} className="tag-pill">
                          # {t}
                        </span>
                      ))}
                    </div>
                    {entry.note && <p className="timeline-note">{entry.note}</p>}
                    {entry.selfCare && (
                      <div className="selfcare-result-chip">
                        已做「{entry.selfCare.planTitle}」· 舒适度 {entry.selfCare.beforeValence} →{' '}
                        <strong>{entry.selfCare.afterValence}</strong>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="icon-delete-btn"
                    title="删除此记录"
                    onClick={() => onDeleteEntry(entry.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
