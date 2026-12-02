'use client'

import { useEffect, useState } from 'react'
import type { Reaction } from '@/lib/reactions'

type Props = {
  reaction: Reaction | null
  /** full = 左栏全身立绘（桌面）；corner = 右下角小挂件（窄屏） */
  variant?: 'full' | 'corner'
}

/**
 * 官方刘看山 IP 动态素材，按心情切换动作。
 *
 * 要加新动作只改这里，三步：
 *   1. 把 GIF 放进 public/fox/
 *   2. 在 lib/reactions.ts 的 Reaction['mood'] 联合类型里加上新名字
 *   3. 在下表登记 mood -> 文件路径
 * 组件不用动；未登记的 mood 会自动回退到 idle。
 */
const FOX: Record<string, string> = {
  idle: '/fox/idle.gif',           // 待机
  happy: '/fox/happy.gif',         // 打招呼
  proud: '/fox/proud.gif',         // 运球
  concerned: '/fox/concerned.gif', // 瞌睡
  thinking: '/fox/thinking.gif',   // 敲电脑，生成计划时
  swing: '/fox/swing.gif',         // 晃悠，取消勾选时
}

/**
 * 看山拟人立绘 + 脚边的官方刘看山 + 说话气泡。
 * 两种形态共用同一套 mood 映射，只有尺寸和定位不同。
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
      : mood === 'swing'
      ? 'animate-[tilt_1.6s_ease-in-out_infinite]'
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
      <div className="flex h-full w-full flex-col items-center justify-end">
        {/* 气泡在立绘上方，预留高度避免布局跳动 */}
        <div className="mb-3 min-h-[76px] w-full shrink-0">
          {reaction && bubble}
        </div>

        {/* 按可用高度自适应：矮屏自动缩小，不会把头顶挤出视口 */}
        <div className="relative flex min-h-0 w-full flex-1 items-end justify-center">
          <div className="relative aspect-[434/900] h-full max-h-[700px]">
            {/* 两片相叠的接地投影。需比鞋底更宽，否则会被鞋子完全盖住 */}
            <div
              className="pointer-events-none absolute bottom-[0.1%] left-[17%] h-[2.6%] w-[66%]
                         rounded-[50%] bg-neutral-900/22 blur-[7px]"
            />
            <div
              className="pointer-events-none absolute bottom-[-0.4%] left-[-11%] h-[2.2%] w-[38%]
                         rounded-[50%] bg-neutral-900/22 blur-[7px]"
            />

            <img
              src="/kanshan.png"
              alt="看山"
              width={434}
              height={900}
              className={`absolute inset-0 h-full w-full select-none object-contain
                          drop-shadow-xl ${figureClass}`}
              draggable={false}
            />

            {/* 放在左脚外侧：立绘底部左侧为空白区，右侧是尾巴，避开尾巴尖 */}
            <img
              key={mood}
              src={FOX[mood] ?? FOX.idle}
              alt="刘看山"
              width={200}
              height={200}
              className="pointer-events-none absolute bottom-[-0.5%] left-[-13%] w-[46%]
                         select-none"
              draggable={false}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 flex items-end gap-3">
      {reaction && <div className="max-w-[240px] rounded-br-sm">{bubble}</div>}

      {/* 窄屏只放刘看山，立绘太高会挡住内容 */}
      <img
        key={mood}
        src={FOX[mood] ?? FOX.idle}
        alt="刘看山"
        width={200}
        height={200}
        className="h-24 w-24 shrink-0 select-none object-contain drop-shadow-md"
        draggable={false}
      />
    </div>
  )
}
