import React from 'react';
import { X, Compass, Heart, BarChart3, Sparkles } from 'lucide-react';

interface ProductSpecModalProps {
  open: boolean;
  onClose: () => void;
}

export const ProductSpecModal: React.FC<ProductSpecModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card spec-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="关闭说明"
        >
          <X size={18} />
        </button>

        <span className="eyebrow">产品设计与架构概览</span>
        <h2>微澜 MindRipple · 情绪日记与自我关怀</h2>
        <p className="spec-lead">
          针对年轻人面临学业、职场与社交高频压力，但“记不下去、看不清规律、高压力当下不知道怎么办”的痛点，设计轻量闭环的情绪自我关怀工具。
        </p>

        <div className="spec-grid">
          <div className="spec-card">
            <div className="spec-icon">
              <Heart size={18} />
            </div>
            <h4>1. 10 秒低门槛记录</h4>
            <p>
              以“情绪气象点选 + 双维滑块（舒适度/紧绷感）+ 场景触发标签”替代空白日记本，把记录阻力降到最低；同时预留一句轻写区与引导短句。
            </p>
          </div>

          <div className="spec-card">
            <div className="spec-icon">
              <BarChart3 size={18} />
            </div>
            <h4>2. 触发归因与趋势洞察</h4>
            <p>
              自动聚合近期情绪曲线、高频压力源占比、一天中易波动时段与时间线，帮用户从“情绪模糊泛滥”走向“看清触发模式”。
            </p>
          </div>

          <div className="spec-card">
            <div className="spec-icon">
              <Sparkles size={18} />
            </div>
            <h4>3. 即时可用的自我关怀处方</h4>
            <p>
              根据当前情绪与触发词实时推荐 1~5 分钟方案：动态 4-7-8/盒式呼吸引导、Web Audio 实时合成白噪音（雨声/潮汐/林风/颂钵）、躯体微运动与认知松绑练习。
            </p>
          </div>

          <div className="spec-card">
            <div className="spec-icon">
              <Compass size={18} />
            </div>
            <h4>4. 调节前后效果闭环</h4>
            <p>
              每次练习结束记录“调节后舒适度”，沉淀“什么方法最能帮你回温”的个人有效处方榜，形成「觉察 → 归因 → 调节 → 反馈」正向循环。
            </p>
          </div>
        </div>

        <div className="spec-footer-note">
          <strong>隐私与边界声明：</strong>所有日记数据默认保存在浏览器本地（localStorage），支持一键恢复示例或清空；本产品提供日常情绪记录与自助正念调节支持，不替代专业心理咨询或医疗诊断。
        </div>
      </div>
    </div>
  );
};
