import React, { useState } from 'react';
import { AGENT_CONFIGS, AGENT_STATE_LABELS, ASSETS } from '../config/assets';
import { getEnergyBarColor, getSpriteBackgroundPosition, isLowEnergy } from '../game/rules';
import type { AgentQuota, AgentRuntimeState } from '../types';

interface AgentSpriteProps {
  runtime: AgentRuntimeState;
  quota: AgentQuota;
  isSelected: boolean;
  isPaused: boolean;
  speed: 1 | 2;
  imageFailed: boolean;
  onSelect: (agentId: AgentRuntimeState['id']) => void;
}

export const AgentSprite: React.FC<AgentSpriteProps> = ({
  runtime,
  quota,
  isSelected,
  isPaused,
  speed,
  imageFailed,
  onSelect,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const config = AGENT_CONFIGS[runtime.id];
  const lowEnergy = isLowEnergy(quota.percent);
  const spriteUrl = ASSETS.sprites[runtime.id];
  const displayPose = runtime.isMoving ? 'walking' : runtime.state;
  const bgPos = getSpriteBackgroundPosition(displayPose);
  const moveDurationMs = speed === 2 ? 1550 : 2800;

  const animClass = isPaused
    ? ''
    : displayPose === 'walking'
    ? 'anim-agent-walking'
    : displayPose === 'working'
    ? 'anim-agent-working'
    : displayPose === 'resting'
    ? 'anim-agent-resting'
    : displayPose === 'meeting'
    ? 'anim-agent-meeting'
    : displayPose === 'coffee'
    ? 'anim-agent-coffee'
    : 'anim-agent-idle';

  // Depth ordering based on Y position so characters lower on screen overlap naturally
  const zIndex = Math.round(runtime.y * 10) + (isSelected ? 600 : isHovered ? 400 : 0);

  return (
    <div
      style={{
        left: `${runtime.x}%`,
        top: `${runtime.y}%`,
        zIndex,
        transition: `left ${moveDurationMs}ms linear, top ${moveDurationMs}ms linear`,
      }}
      className="absolute -translate-x-1/2 -translate-y-[88%] select-none pointer-events-none"
    >
      {/* Floating Speech Bubble */}
      {runtime.speech && !isSelected && (
        <div
          className="anim-bubble-pop absolute left-1/2 bottom-[calc(100%+18px)] -translate-x-1/2 z-30 max-w-[168px] whitespace-nowrap rounded-lg border border-amber-400/50 bg-[#0F172A]/95 px-2.5 py-1 text-[11px] font-medium text-amber-50 shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
          role="status"
          aria-live="polite"
        >
          {runtime.speech}
          <span
            aria-hidden="true"
            className="absolute left-1/2 -bottom-1.5 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-amber-400/50 bg-[#0F172A]/95"
          />
        </div>
      )}

      {/* Low Battery Warning Icon */}
      {lowEnergy && (
        <div
          className="anim-low-battery absolute left-1/2 -top-5 -translate-x-1/2 z-20 flex items-center gap-0.5 rounded-full border border-red-400/70 bg-red-950/90 px-1.5 py-0.5 text-[11px] font-bold text-red-100 shadow-lg"
          title={`${config.name} 額度低於 20%`}
        >
          <span aria-hidden="true">🪫</span>
          <span className="tabular-nums text-[10px]">{quota.percent}%</span>
        </div>
      )}

      {/* Contact Shadow */}
      <div
        aria-hidden="true"
        className={`absolute left-1/2 bottom-0 h-[14%] w-[62%] -translate-x-1/2 rounded-full bg-slate-950/55 blur-[2px] transition-transform duration-200 ${
          isSelected ? 'scale-125 bg-amber-400/45' : isHovered ? 'scale-110' : ''
        }`}
      />

      {/* Interactive Sprite Button */}
      <button
        type="button"
        data-testid={`agent-${runtime.id}`}
        onClick={() => onSelect(runtime.id)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label={`${config.name}，目前狀態：${AGENT_STATE_LABELS[displayPose]}，剩餘額度 ${quota.percent}%。點擊開啟操作面板`}
        className={`pointer-events-auto relative block h-[clamp(44px,8.8vw,118px)] w-[clamp(44px,8.8vw,118px)] cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
          isSelected ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-900/50' : ''
        }`}
      >
        <div
          className={`h-full w-full transition-transform duration-200 ${
            isHovered || isSelected ? 'scale-[1.06]' : 'scale-100'
          }`}
        >
          <div className={`h-full w-full ${animClass}`}>
            {!imageFailed ? (
              <div
                aria-hidden="true"
                className="h-full w-full"
                style={{
                  backgroundImage: `url("${spriteUrl}")`,
                  backgroundSize: '300% 200%',
                  backgroundPosition: bgPos,
                  backgroundRepeat: 'no-repeat',
                  transform: runtime.flipX ? 'scaleX(-1)' : undefined,
                  filter: lowEnergy
                    ? 'drop-shadow(0 4px 10px rgba(239,68,68,0.45)) saturate(0.85)'
                    : isSelected
                    ? 'drop-shadow(0 4px 12px rgba(251,191,36,0.55))'
                    : 'drop-shadow(0 4px 6px rgba(15,23,42,0.55))',
                }}
              />
            ) : (
              <div
                className="mx-auto mt-2 flex h-[78%] w-[78%] flex-col items-center justify-center rounded-2xl border-2 text-center font-bold shadow-lg"
                style={{
                  backgroundColor: '#0F172A',
                  borderColor: config.accentColor,
                  color: config.accentColor,
                }}
              >
                <span className="text-lg leading-none">{config.fallbackGlyph}</span>
                <span className="mt-1 text-[10px] text-slate-200">{config.shortName}</span>
              </div>
            )}
          </div>
        </div>
      </button>

      {/* Compact Nameplate + Energy Mini-Bar */}
      <div
        className={`pointer-events-none absolute left-1/2 top-[calc(100%-2px)] -translate-x-1/2 flex flex-col items-center transition-opacity duration-150 ${
          isHovered || isSelected || lowEnergy ? 'opacity-100' : 'opacity-90'
        }`}
      >
        <div className="flex items-center gap-0.5 whitespace-nowrap rounded-md border border-slate-700/80 bg-[#0F172A]/90 px-1 py-[1px] text-[8px] font-bold tracking-tight text-slate-100 shadow-md sm:gap-1 sm:px-1.5 sm:text-[10px]">
          <span
            aria-hidden="true"
            className="h-1 w-1 rounded-full shrink-0 sm:h-1.5 sm:w-1.5"
            style={{ backgroundColor: config.accentColor }}
          />
          <span>{config.shortName}</span>
          <span className="tabular-nums text-[7px] text-slate-300 sm:text-[9px]">{quota.percent}%</span>
        </div>
        <div className="mt-0.5 h-[2px] w-8 overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-slate-700/60 sm:h-[3px] sm:w-11">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${quota.percent}%`,
              backgroundColor: getEnergyBarColor(quota.percent),
            }}
          />
        </div>
      </div>
    </div>
  );
};
