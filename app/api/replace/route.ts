export const maxDuration = 60

const REPLACER_PROMPT = `你是一个任务规划器。用户在执行计划时卡在了某一步，需要你把这一步换成另一个更容易上手的做法。

严格格式，只输出一行 Markdown 表格数据，不输出表头，不输出任何其他文字：
| 具体动作 | 1 小时 | 新手常见的坑 |

硬性要求：
1. 只输出这一行，用 | 分隔三列：任务、预计耗时、为什么这步重要。
2. 新任务要达成和原任务相同的目的，但换一种更容易上手的做法：门槛更低、耗时更短、或者换一个切入角度。
3. 「任务」必须是可以直接动手的具体动作，不要写"理解某某概念"这类无法执行的内容。
4. 不能和用户已有的其他任务重复。
5. 「为什么这步重要」写新手在这一步最容易踩的坑，20-40 字。
6. 不要使用 markdown 标题、列表、加粗。`

function hasCustomModel() {
  return Boolean(
    process.env.MODEL_BASE_URL &&
      process.env.MODEL_API_KEY &&
      process.env.MODEL_NAME
  )
}

type Ctx = {
  goal: string
  current: string
  others: string[]
}

function buildRequest({ goal, current, others }: Ctx) {
  const useCustom = hasCustomModel()

  const base = useCustom ? process.env.MODEL_BASE_URL!.replace(/\/+$/, '') : ''
  const url = useCustom
    ? base.endsWith('/chat/completions')
      ? base
      : `${base}/chat/completions`
    : 'https://developer.zhihu.com/v1/chat/completions'

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (useCustom) {
    headers['Authorization'] = `Bearer ${process.env.MODEL_API_KEY}`
  } else {
    headers['Authorization'] = `Bearer ${process.env.ZHIHU_ACCESS_SECRET}`
    headers['X-Request-Timestamp'] = String(Math.floor(Date.now() / 1000))
  }

  const userMsg = [
    `总目标：${goal}`,
    `做不到的这一步：${current}`,
    others.length ? `计划里的其他步骤（不要重复）：\n${others.map((t) => `- ${t}`).join('\n')}` : '',
    '请给出这一步的替代做法。',
  ]
    .filter(Boolean)
    .join('\n\n')

  const messages = [
    { role: 'system', content: REPLACER_PROMPT },
    { role: 'user', content: userMsg },
  ]

  // 换一个任务只有几十字，不走流式，直接取完整结果更好解析
  const body = useCustom
    ? { model: process.env.MODEL_NAME, stream: false, temperature: 0.7, messages }
    : { model: 'zhida-fast-1p5', stream: false, messages }

  return { url, headers, body, source: useCustom ? 'custom' : 'zhihu' }
}

/** 从模型输出里取出 任务 / 耗时 / 原因 三列 */
function parseRow(text: string) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.includes('|'))

  for (const line of lines) {
    const cells = line
      .split('|')
      .map((c) => c.trim())
      .filter(Boolean)

    // 跳过表头和分隔行
    if (cells.length < 2) continue
    if (/^-+$/.test(cells[0])) continue
    if (cells[0] === '任务' || cells[0] === '序号') continue

    // 模型可能多输出一个序号列
    const body = /^\d+$/.test(cells[0]) ? cells.slice(1) : cells
    if (!body[0]) continue

    return {
      title: body[0],
      estimate: body[1] ?? '',
      why: body[2] ?? '',
    }
  }
  return null
}

export async function POST(req: Request) {
  const { goal, current, others } = await req.json()

  if (!goal?.trim() || !current?.trim()) {
    return Response.json({ error: '缺少目标或当前任务' }, { status: 400 })
  }

  try {
    const { url, headers, body, source } = buildRequest({
      goal,
      current,
      others: Array.isArray(others) ? others.filter(Boolean) : [],
    })

    const upstream = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })

    if (!upstream.ok) {
      const text = await upstream.text().catch(() => '')
      console.error(
        `[replace] 上游错误 source=${source} status=${upstream.status}`,
        text.slice(0, 300)
      )
      if (upstream.status === 429)
        return Response.json({ error: '额度用完了，明天再来试试' }, { status: 429 })
      if (upstream.status === 401 || upstream.status === 403)
        return Response.json({ error: '密钥无效' }, { status: 502 })
      return Response.json({ error: '换不出来，稍后再试' }, { status: 502 })
    }

    const data = await upstream.json()
    const content: string = data?.choices?.[0]?.message?.content ?? ''
    const task = parseRow(content)

    if (!task) {
      console.error('[replace] 解析失败', content.slice(0, 200))
      return Response.json({ error: '没想出更好的做法，再点一次试试' }, { status: 502 })
    }

    return Response.json({ task })
  } catch (e) {
    console.error('[replace] 异常', e)
    return Response.json({ error: '连不上模型服务' }, { status: 502 })
  }
}
