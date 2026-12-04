import { MOOD_MAP, SELF_CARE_PLANS } from '../data/presets';
import { MoodEntry, MoodType, SelfCareCategory, SelfCarePlan } from '../types/mood';

export interface TriggerStat {
  trigger: string;
  count: number;
  sharePct: number;
  avgValence: number;
  avgStress: number;
  dominantMood: MoodType;
}

export interface TimeSlotStat {
  slot: string;
  label: string;
  count: number;
  avgStress: number;
  avgValence: number;
}

export interface EffectivenessStat {
  category: SelfCareCategory;
  label: string;
  count: number;
  avgDelta: number;
}

export interface MoodAnalytics {
  totalCount: number;
  avgValence: number;
  avgStress: number;
  avgRecoveryDelta: number | null;
  topTriggers: TriggerStat[];
  timeSlots: TimeSlotStat[];
  effectiveness: EffectivenessStat[];
  insightSentences: string[];
}

const CATEGORY_LABEL: Record<SelfCareCategory, string> = {
  meditation: '呼吸与冥想',
  music: '疗愈音景',
  exercise: '微运动释放',
  cbt: '认知松绑',
};

function getTimeSlot(iso: string): { key: string; label: string } {
  const hour = new Date(iso).getHours();
  if (hour >= 5 && hour < 12) return { key: 'morning', label: '上午 (05-12点)' };
  if (hour >= 12 && hour < 18) return { key: 'afternoon', label: '午后 (12-18点)' };
  if (hour >= 18 && hour < 22) return { key: 'evening', label: '傍晚 (18-22点)' };
  return { key: 'latenight', label: '深夜 (22点后)' };
}

export function computeAnalytics(entries: MoodEntry[]): MoodAnalytics {
  if (entries.length === 0) {
    return {
      totalCount: 0,
      avgValence: 0,
      avgStress: 0,
      avgRecoveryDelta: null,
      topTriggers: [],
      timeSlots: [],
      effectiveness: [],
      insightSentences: ['先花 10 秒记下今天第一条情绪，系统会逐步帮你梳理情绪起伏和隐性压力源。'],
    };
  }

  const totalCount = entries.length;
  const avgValence = Number(
    (entries.reduce((s, e) => s + e.valence, 0) / totalCount).toFixed(1)
  );
  const avgStress = Number(
    (entries.reduce((s, e) => s + e.stress, 0) / totalCount).toFixed(1)
  );

  const triggerMap = new Map<
    string,
    { count: number; valenceSum: number; stressSum: number; moods: Record<MoodType, number> }
  >();

  entries.forEach((e) => {
    e.triggers.forEach((t) => {
      const cur = triggerMap.get(t) ?? {
        count: 0,
        valenceSum: 0,
        stressSum: 0,
        moods: { calm: 0, happy: 0, anxious: 0, tired: 0, sad: 0, irritable: 0 },
      };
      cur.count += 1;
      cur.valenceSum += e.valence;
      cur.stressSum += e.stress;
      cur.moods[e.mood] += 1;
      triggerMap.set(t, cur);
    });
  });

  const topTriggers: TriggerStat[] = Array.from(triggerMap.entries())
    .map(([trigger, data]) => {
      const dominantMood = (Object.entries(data.moods).sort((a, b) => b[1] - a[1])[0]?.[0] ??
        'calm') as MoodType;
      return {
        trigger,
        count: data.count,
        sharePct: Math.round((data.count / totalCount) * 100),
        avgValence: Number((data.valenceSum / data.count).toFixed(1)),
        avgStress: Number((data.stressSum / data.count).toFixed(1)),
        dominantMood,
      };
    })
    .sort((a, b) => b.count - a.count || b.avgStress - a.avgStress);

  const slotOrder = ['morning', 'afternoon', 'evening', 'latenight'];
  const slotLabels: Record<string, string> = {
    morning: '上午 (05-12点)',
    afternoon: '午后 (12-18点)',
    evening: '傍晚 (18-22点)',
    latenight: '深夜 (22点后)',
  };
  const slotMap = new Map<string, { count: number; stressSum: number; valenceSum: number }>();
  entries.forEach((e) => {
    const s = getTimeSlot(e.createdAt);
    const cur = slotMap.get(s.key) ?? { count: 0, stressSum: 0, valenceSum: 0 };
    cur.count += 1;
    cur.stressSum += e.stress;
    cur.valenceSum += e.valence;
    slotMap.set(s.key, cur);
  });

  const timeSlots: TimeSlotStat[] = slotOrder
    .filter((k) => slotMap.has(k))
    .map((k) => {
      const d = slotMap.get(k)!;
      return {
        slot: k,
        label: slotLabels[k],
        count: d.count,
        avgStress: Number((d.stressSum / d.count).toFixed(1)),
        avgValence: Number((d.valenceSum / d.count).toFixed(1)),
      };
    });

  const cared = entries.filter((e) => e.selfCare);
  const avgRecoveryDelta =
    cared.length > 0
      ? Number(
          (
            cared.reduce((s, e) => s + (e.selfCare!.afterValence - e.selfCare!.beforeValence), 0) /
            cared.length
          ).toFixed(1)
        )
      : null;

  const effMap = new Map<SelfCareCategory, { count: number; deltaSum: number }>();
  cared.forEach((e) => {
    const sc = e.selfCare!;
    const cur = effMap.get(sc.category) ?? { count: 0, deltaSum: 0 };
    cur.count += 1;
    cur.deltaSum += sc.afterValence - sc.beforeValence;
    effMap.set(sc.category, cur);
  });

  const effectiveness: EffectivenessStat[] = Array.from(effMap.entries())
    .map(([category, d]) => ({
      category,
      label: CATEGORY_LABEL[category],
      count: d.count,
      avgDelta: Number((d.deltaSum / d.count).toFixed(1)),
    }))
    .sort((a, b) => b.avgDelta - a.avgDelta);

  const insightSentences: string[] = [];
  const highStressTrigger = [...topTriggers]
    .filter((t) => t.avgStress >= 6)
    .sort((a, b) => b.count - a.count || b.avgStress - a.avgStress)[0];

  if (highStressTrigger) {
    insightSentences.push(
      `最近触发你高压情绪最多的场景是「${highStressTrigger.trigger}」（出现 ${highStressTrigger.count} 次，平均紧绷感 ${highStressTrigger.avgStress}/10，常表现为${MOOD_MAP[highStressTrigger.dominantMood].label}）。`
    );
  } else if (topTriggers[0]) {
    insightSentences.push(
      `近期最常出现的情绪关联标签是「${topTriggers[0].trigger}」（占比 ${topTriggers[0].sharePct}%）。`
    );
  }

  const peakStressSlot = [...timeSlots].sort((a, b) => b.avgStress - a.avgStress)[0];
  if (peakStressSlot && peakStressSlot.avgStress >= 5.5) {
    insightSentences.push(
      `从时段规律看，「${peakStressSlot.label}」是你的情绪易波动窗口（平均压力 ${peakStressSlot.avgStress}/10），建议在该时段提前安排 3 分钟降噪休息。`
    );
  }

  if (effectiveness[0] && effectiveness[0].avgDelta > 0) {
    insightSentences.push(
      `在过往反馈中，「${effectiveness[0].label}」对你的情绪回温效果最显著，平均带来 +${effectiveness[0].avgDelta} 分的舒适度提升。`
    );
  }

  return {
    totalCount,
    avgValence,
    avgStress,
    avgRecoveryDelta,
    topTriggers,
    timeSlots,
    effectiveness,
    insightSentences,
  };
}

export function recommendPlans(
  mood: MoodType,
  triggers: string[],
  limit = 4
): SelfCarePlan[] {
  const scored = SELF_CARE_PLANS.map((plan) => {
    let score = 0;
    if (plan.targetMoods.includes(mood)) score += 3;
    triggers.forEach((t) => {
      if (plan.targetTriggers.includes(t)) score += 2;
    });
    if (plan.category === 'meditation') score += 0.5;
    return { plan, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const picked: SelfCarePlan[] = [];
  const usedCategories = new Set<SelfCareCategory>();
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (!usedCategories.has(item.plan.category)) {
      picked.push(item.plan);
      usedCategories.add(item.plan.category);
    }
  }
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (!picked.includes(item.plan)) {
      picked.push(item.plan);
    }
  }
  return picked;
}
