/**
 * 看山的反应台词。
 * 全部写死在前端，打勾这种高频动作不调用任何接口，不消耗额度。
 */

export type Reaction = {
  text: string
  /** 驱动左栏立绘的动作 */
  mood: 'idle' | 'wave' | 'clap' | 'heart' | 'think' | 'sleep'
}

/** 首次打开页面 */
const GREET: string[] = [
  '你好呀，说出一个你想做的事吧，我来帮你排计划。',
  '来了。先把目标说出来，剩下的交给我。',
  '想做点什么？写一句就行，我来排顺序。',
]

/** 完成第一件事 */
const FIRST_DONE: string[] = [
  '第一件就做完了哦，这算是我们俩一起迈出的第一步！',
  '看，我们配合得不错吧！下次继续？',
  '第一件事搞定了，你想继续就叫我一声。',
  '第一个勾。后面那些现在看起来应该没那么吓人了。',
  '你比我预想的效率高呀，我夸你的话还没排好呢。',
]

/** 连续完成（3 件及以上但没全部完成） */
const ON_A_ROLL: string[] = [
  '已经连着做完好几件啦，这个节奏挺好。',
  '做完的我都收好了，剩下的我们一件件来。',
  '前面几件都清了，还剩几件，要不要一起收尾？',
]

/** 普通完成（第 2 件） */
const NORMAL_DONE: string[] = [
  '做得不错！不用回头看，前面两件我都替你收着。',
  '两件过去，第三件要不要现在就开？',
  '又√一件啦，开头两件都没卡，后面应该会更顺。',
]

/** 全部完成 */
const ALL_DONE: string[] = [
  '清空成功，本次陪伴任务也圆满完成了啦。',
  '收工！任务已经全部完成了。',
  '全部完成，这一轮我们配合得很不错嘛。',
]

/** 取消勾选 */
const UNCHECK: string[] = [
  '没关系，重新打开也算正常调整。',
  '标记已恢复，不影响其他的记录哦。',
  '这件先放回待办，想继续就说一声。',
]

/** 拖了很久没动（页面加载时如果有未完成任务超过 3 天） */
const STALE: string[] = [
  '有任务在原地等了你超过三天了，我替它们说一句 "还等你"。',
  '要不要把这件往后放一放，先做别的？',
]

/** 换掉做不到的那一步 */
const SWAP: string[] = [
  '这条不一定适合你，换个做法挺合理。',
  '换一步很常见，不是所有人都走同一条路。',
  '我帮你换好啦，其他环节不会受影响。',
]

/** 生成计划期间 */
const PLANNING: string[] = [
  '我查一下这件事一般怎么拆……',
  '在翻别人是怎么做的，稍等。',
  '让我想想从哪一步开始最省力。',
]

/** 记住每个台词库上次抽到的那句，避免连续两次一样 */
const lastPick = new WeakMap<string[], string>()

function pick(list: string[]): string {
  if (list.length === 1) return list[0]
  const prev = lastPick.get(list)
  const pool = prev ? list.filter((t) => t !== prev) : list
  const picked = pool[Math.floor(Math.random() * pool.length)]
  lastPick.set(list, picked)
  return picked
}

/** 打勾时鼓掌和招手交替 */
let doneTurn = 0

/** 根据当前完成情况选一句台词 */
export function reactToToggle(params: {
  justDone: boolean
  doneCount: number
  total: number
}): Reaction {
  const { justDone, doneCount, total } = params

  if (!justDone) {
    return { text: pick(UNCHECK), mood: 'idle' }
  }

  // 全部完成固定鼓掌，其余完成鼓掌 / 招手交替
  if (doneCount === total && total > 0) {
    doneTurn = 0
    return { text: pick(ALL_DONE), mood: 'clap' }
  }

  const mood: Reaction['mood'] = doneTurn++ % 2 === 0 ? 'clap' : 'wave'

  if (doneCount === 1) return { text: pick(FIRST_DONE), mood }
  if (doneCount >= 3) return { text: pick(ON_A_ROLL), mood }
  return { text: pick(NORMAL_DONE), mood }
}

/** 换掉做不到的那一步 */
export function swapReaction(): Reaction {
  return { text: pick(SWAP), mood: 'heart' }
}

/** 生成计划期间 */
export function planningReaction(): Reaction {
  return { text: pick(PLANNING), mood: 'think' }
}

/** 计划搁置太久时的提醒 */
export function staleReaction(): Reaction {
  return { text: pick(STALE), mood: 'idle' }
}

/** 首次打开页面的开场 */
export function openingReaction(): Reaction {
  return { text: pick(GREET), mood: 'wave' }
}

/** 生成计划后的第一句话 */
export function greeting(total: number): Reaction {
  return {
    text: `我把它拆成 ${total} 件了。你不用一次想完全部，从最上面那件开始就行。`,
    mood: 'idle',
  }
}
