'use client'

import { useEffect, useState } from 'react'
import type { Reaction } from '@/lib/reactions'

type Props = {
  reaction: Reaction | null
  /** full = 左栏全身立绘（桌面）；corner = 右下角小挂件（窄屏） */
  variant?: 'full' | 'corner'
}

/**
 * 刘看山形象 + 说话气泡。
 * 两种形态共用同一套 mood → 动画映射，只有尺寸和定位不同。
 */
export default function Kanshan({ reaction, variant = 'corner' }: Props) {
  const [visible, setVisible] = useState(false)

  // 台词变化时重新触发一次气泡动画
  useEffect(() => {
    if (!reaction) return
    setVisible(false)
    const t = setTimeout(() => setVisible(true), 40)
    return () => clearTimeout(t)
  }, [reaction])

  const mood = reaction?.mood ?? 'idle'

  // 不同心情对应不同的轻微形变，制造"它在反应"的感觉
  const figureClass =
    mood === 'happy'
      ? 'animate-[bob_1.4s_ease-in-out_infinite]'
      : mood === 'proud'
      ? 'animate-[bob_1s_ease-in-out_infinite]'
      : mood === 'concerned'
      ? 'animate-[tilt_2.4s_ease-in-out_infinite]'
      : 'animate-[idle_4s_ease-in-out_infinite]'

  const bubble = (
    <div
      className={`rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed
                  text-neutral-800 shadow-lg ring-1 ring-neutral-200
                  transition-all duration-300
                  ${visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
    >
      {reaction?.text}
    </div>
  )

  if (variant === 'full') {
    return (
      <div className="flex flex-col items-center">
        {/* 气泡在立绘上方，预留高度避免布局跳动 */}
        <div className="mb-3 min-h-[76px] w-full">
          {reaction && bubble}
        </div>

        <img
          src="/kanshan.png"
          alt="刘看山"
          width={434}
          height={900}
          className={`h-auto w-full max-w-[340px] select-none object-contain
                      drop-shadow-xl ${figureClass}`}
          draggable={false}
        />
      </div>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 flex items-end gap-3">
      {reaction && <div className="max-w-[240px] rounded-br-sm">{bubble}</div>}

      <img
        src="/kanshan.png"
        alt="刘看山"
        width={434}
        height={900}
        className={`h-32 w-auto shrink-0 select-none object-contain
                    drop-shadow-md ${figureClass}`}
        draggable={false}
      />
    </div>
  )
}
