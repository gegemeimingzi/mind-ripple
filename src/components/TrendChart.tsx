import React, { useMemo, useState } from 'react';
import { MOOD_MAP } from '../data/presets';
import { MoodEntry } from '../types/mood';

interface TrendChartProps {
  entries: MoodEntry[];
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const TrendChart: React.FC<TrendChartProps> = ({ entries }) => {
  const ordered = useMemo(() => {
    return [...entries]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .slice(-12);
  }, [entries]);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (ordered.length === 0) {
    return (
      <div className="empty-chart">
        暂无足够的情绪轨迹数据，记录 1 条即可开启趋势曲线。
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const padL = 36;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const getX = (idx: number) =>
    ordered.length === 1
      ? padL + innerW / 2
      : padL + (idx / (ordered.length - 1)) * innerW;

  const getY = (val: number) => padT + ((10 - val) / 9) * innerH;

  const valencePts = ordered.map((e, i) => ({ x: getX(i), y: getY(e.valence) }));
  const stressPts = ordered.map((e, i) => ({ x: getX(i), y: getY(e.stress) }));

  const valencePath = buildSmoothPath(valencePts);
  const stressPath = buildSmoothPath(stressPts);

  const areaPath =
    valencePts.length > 1
      ? `${valencePath} L ${valencePts[valencePts.length - 1].x} ${height - padB} L ${valencePts[0].x} ${height - padB} Z`
      : '';

  const activeIndex = hoveredIdx !== null && hoveredIdx < ordered.length ? hoveredIdx : ordered.length - 1;
  const activeEntry = ordered[activeIndex];

  const formatShortDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  const formatDateTime = (iso: string) => {
    const d = new Date(iso);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
  };

  return (
    <div className="trend-chart-wrap">
      <div className="chart-legend-row">
        <div className="legend-items">
          <span className="legend-item">
            <span className="legend-dot valence" />
            心情愉悦度 (1-10)
          </span>
          <span className="legend-item">
            <span className="legend-dot stress" />
            紧绷压力感 (1-10)
          </span>
        </div>
        {activeEntry && (
          <div className="chart-active-pill">
            <span>{MOOD_MAP[activeEntry.mood].emoji}</span>
            <span>{formatDateTime(activeEntry.createdAt)}</span>
            <span>· 愉悦 {activeEntry.valence}</span>
            <span>· 压力 {activeEntry.stress}</span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="trend-svg"
        role="img"
        aria-label="情绪愉悦度与压力波动趋势图"
      >
        <defs>
          <linearGradient id="valenceGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4F7A65" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#4F7A65" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[2, 5, 8, 10].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#E5EAE6"
                strokeDasharray="4 4"
              />
              <text x={padL - 10} y={y + 4} textAnchor="end" className="chart-axis-text">
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#valenceGrad)" />}

        {stressPath && (
          <path
            d={stressPath}
            fill="none"
            stroke="#C97B6B"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            strokeLinecap="round"
          />
        )}

        {valencePath && (
          <path
            d={valencePath}
            fill="none"
            stroke="#4F7A65"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {ordered.map((entry, idx) => {
          const x = getX(idx);
          const yV = getY(entry.valence);
          const yS = getY(entry.stress);
          const isActive = idx === activeIndex;
          return (
            <g
              key={entry.id}
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => setHoveredIdx(idx)}
              style={{ cursor: 'pointer' }}
            >
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={height - padB}
                stroke={isActive ? 'rgba(79, 122, 101, 0.25)' : 'transparent'}
                strokeWidth="1.5"
              />
              <circle
                cx={x}
                cy={yS}
                r={isActive ? 5 : 3.5}
                fill="#FFFFFF"
                stroke="#C97B6B"
                strokeWidth="2"
              />
              <circle
                cx={x}
                cy={yV}
                r={isActive ? 6.5 : 4.5}
                fill={MOOD_MAP[entry.mood].color}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <text
                x={x}
                y={height - 10}
                textAnchor="middle"
                className={`chart-axis-text ${isActive ? 'active' : ''}`}
              >
                {formatShortDate(entry.createdAt)}
              </text>
            </g>
          );
        })}
      </svg>

      {activeEntry && (
        <div className="chart-detail-strip">
          <span
            className="detail-badge"
            style={{
              background: MOOD_MAP[activeEntry.mood].softBg,
              color: MOOD_MAP[activeEntry.mood].color,
            }}
          >
            {MOOD_MAP[activeEntry.mood].emoji} {MOOD_MAP[activeEntry.mood].label}
          </span>
          <span className="detail-triggers">
            {activeEntry.triggers.length > 0
              ? `触发因素：${activeEntry.triggers.join('、')}`
              : '未标注触发因素'}
          </span>
          {activeEntry.note && <span className="detail-note">“{activeEntry.note}”</span>}
        </div>
      )}
    </div>
  );
};
