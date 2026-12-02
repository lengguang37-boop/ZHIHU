'use client'

import { useEffect, useRef, useState } from 'react'
import type { Reaction } from '@/lib/reactions'

type Props = {
  reaction: Reaction | null
  /** full = 左栏全身立绘（桌面）；corner = 右下角小挂件（窄屏） */
  variant?: 'full' | 'corner'
}

/**
 * 官方刘看山 IP 动态素材，按心情切换动作。
 *
 * 默认一直待机。触发反应时播一遍对应动作就切回待机，不循环。
 * 动作 GIF 本身也编码成 loop=1，定时器只负责切回待机。
 *   - happy（打勾）在招呼和运球之间轮流
 *   - thinking（规划中）例外，循环到生成结束
 * 要加新动作只改这里：
 *   1. 把 GIF 放进 public/fox/
 *   2. 需要新心情时，在 lib/reactions.ts 的 Reaction['mood'] 里加名字
 *   3. 在下表对应数组里加一项
 * 未登记的 mood 自动回退 idle。
 */
const IDLE = '/fox/idle.gif'

const FOX: Record<string, string[]> = {
  // 打勾：招呼和运球轮流
  happy: ['/fox/happy.gif', '/fox/proud.gif'],
  // 全部完成：运球
  proud: ['/fox/proud.gif'],
  // 搁置太久：瞌睡
  concerned: ['/fox/concerned.gif'],
  // 规划中：敲电脑，一直循环到生成结束
  thinking: ['/fox/thinking.gif'],
  // 取消勾选：晃悠
  swing: ['/fox/swing.gif'],
}

/** 各动作播完一遍的时长（ms），到点切回待机 */
const DURATION: Record<string, number> = {
  happy: 4000,
  proud: 4000,
  swing: 3000,
  concerned: 5000,
}

/** 打勾时在招呼和运球之间轮流，不靠随机，保证交替出现 */
function pickFox(mood: string, turn = 0) {
  const list = FOX[mood]
  if (!list) return IDLE
  return list[turn % list.length]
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

  // 默认待机。有反应时播一遍对应动作，播完切回待机，不重复
  const [gif, setGif] = useState(IDLE)
  const happyTurn = useRef(0)

  useEffect(() => {
    if (!reaction) return

    const next = pickFox(mood, mood === 'happy' ? happyTurn.current++ : 0)
    if (next === IDLE) return

    setGif(next)

    // 敲电脑要一直循环到生成结束，不设回落
    const span = DURATION[mood]
    if (!span) return

    const t = setTimeout(() => setGif(IDLE), span)
    return () => clearTimeout(t)
  }, [mood, reaction])

  // 生成结束（thinking 结束）后回到待机
  useEffect(() => {
    if (mood !== 'thinking' && gif === '/fox/thinking.gif') setGif(IDLE)
  }, [mood, gif])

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
              key={gif}
              src={gif}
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
        key={gif}
        src={gif}
        alt="刘看山"
        width={200}
        height={200}
        className="h-24 w-24 shrink-0 select-none object-contain drop-shadow-md"
        draggable={false}
      />
    </div>
  )
}
