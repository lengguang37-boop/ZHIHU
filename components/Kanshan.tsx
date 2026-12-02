'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Reaction } from '@/lib/reactions'

type Props = {
  reaction: Reaction | null
  /** full = 左栏全身立绘（桌面）；corner = 右下角小挂件（窄屏） */
  variant?: 'full' | 'corner'
}

/**
 * 看山的动作素材。
 *
 * 加新动作：把 webm 放进 public/girl/，在 lib/reactions.ts 的
 * Reaction['mood'] 里加名字，再到下表登记即可。未登记的回退 idle。
 */
const CLIP: Record<string, string> = {
  idle: '/girl/idle.webm',    // 待机，循环
  wave: '/girl/wave.webm',    // 招手
  clap: '/girl/clap.webm',    // 鼓掌
  heart: '/girl/heart.webm',  // 比心
  think: '/girl/think.webm',  // 思考，循环到生成结束
  sleep: '/girl/sleep.webm',  // 瞌睡
}

/** 脚边的官方刘看山，跟着心情换动作 */
const FOX: Record<string, string> = {
  idle: '/fox/idle.gif',
  wave: '/fox/happy.gif',
  clap: '/fox/proud.gif',
  heart: '/fox/happy.gif',
  think: '/fox/thinking.gif',
  sleep: '/fox/concerned.gif',
}

/** 这两个会一直循环，其余播完回待机 */
const LOOPING = new Set(['idle', 'think'])

/** 首次进入待机后多久打瞌睡 */
const FIRST_SLEEP = 90_000
/** 之后每隔多久再打一次 */
const REPEAT_SLEEP = 10_000

export default function Kanshan({ reaction, variant = 'corner' }: Props) {
  const [visible, setVisible] = useState(false)
  const [mood, setMood] = useState<string>('idle')
  const videoRef = useRef<HTMLVideoElement | null>(null)
  /** 本轮闲置里已经打过瞌睡没有，用来决定下次间隔 */
  const dozed = useRef(false)

  // 台词变化时重新触发一次气泡动画
  useEffect(() => {
    if (!reaction) return
    setVisible(false)
    const t = setTimeout(() => setVisible(true), 40)
    return () => clearTimeout(t)
  }, [reaction])

  // 有新反应就切到对应动作，并重置闲置状态
  useEffect(() => {
    if (!reaction) return
    setMood(reaction.mood)
    dozed.current = false
  }, [reaction])

  // 待机期间计时：首次 90 秒，之后每 10 秒再打一次
  useEffect(() => {
    if (mood !== 'idle') return
    const delay = dozed.current ? REPEAT_SLEEP : FIRST_SLEEP
    const t = setTimeout(() => {
      dozed.current = true
      setMood('sleep')
    }, delay)
    return () => clearTimeout(t)
  }, [mood, reaction])

  // 动作播完回待机
  const handleEnded = useCallback(() => {
    if (!LOOPING.has(mood)) setMood('idle')
  }, [mood])

  // 切片源变化后重新播放
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.currentTime = 0
    const p = v.play()
    if (p) p.catch(() => {})
  }, [mood])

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

  const video = (extraClass: string) => (
    <video
      ref={videoRef}
      key={mood}
      src={CLIP[mood] ?? CLIP.idle}
      className={extraClass}
      autoPlay
      muted
      playsInline
      loop={LOOPING.has(mood)}
      onEnded={handleEnded}
      preload="auto"
      disablePictureInPicture
    />
  )

  if (variant === 'full') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-end">
        <div className="mb-3 min-h-[76px] w-full shrink-0">
          {reaction && bubble}
        </div>

        {/* 按可用高度自适应：矮屏自动缩小，不会把头顶挤出视口 */}
        <div className="relative flex min-h-0 w-full flex-1 items-end justify-center">
          <div className="relative aspect-[401/620] h-full max-h-[700px]">
            {/* 接地投影：立绘一片、刘看山一片 */}
            <div
              className="pointer-events-none absolute bottom-[1.5%] left-[24%] h-[2.2%] w-[54%]
                         rounded-[50%] bg-neutral-900/20 blur-[7px]"
            />
            <div
              className="pointer-events-none absolute bottom-[0.6%] left-[-10%] h-[2%] w-[34%]
                         rounded-[50%] bg-neutral-900/20 blur-[7px]"
            />

            {video('absolute inset-0 h-full w-full select-none object-contain drop-shadow-xl')}

            {/* 脚边的刘看山 */}
            <img
              key={mood + '-fox'}
              src={FOX[mood] ?? FOX.idle}
              alt="刘看山"
              width={200}
              height={200}
              className="pointer-events-none absolute bottom-[-0.5%] left-[-12%] w-[42%] select-none"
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
      {/* 窄屏只放刘看山，立绘太高会挡内容 */}
      <img
        key={mood + '-fox'}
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
