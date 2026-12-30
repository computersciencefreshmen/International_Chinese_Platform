import { Buffer } from 'node:buffer'
import { TextDecoder } from 'node:util'

import { z } from 'zod'

const generatedSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    turns: z
      .array(
        z.object({
          speaker: z.enum(['student', 'tutor', 'system']),
          content: z.string().trim().min(1).max(4000)
        })
      )
      .min(2)
      .max(20)
  })
  .strict()

const replySchema = z
  .object({ reply: z.string().trim().min(1).max(4000) })
  .strict()

const MAX_PROVIDER_RESPONSE_BYTES = 128 * 1024
const responseDecoder = new TextDecoder('utf-8', { fatal: true })

const PINYIN_GLOSSARY = Object.freeze({
  点餐: 'diǎn cān (order food)',
  餐厅: 'cān tīng (restaurant)',
  价格: 'jià gé (price)',
  机场: 'jī chǎng (airport)',
  行李: 'xíng li (luggage)',
  登机: 'dēng jī (board a plane)',
  茶: 'chá (tea)',
  喝茶: 'hē chá (drink tea)',
  地铁: 'dì tiě (subway/metro)',
  问路: 'wèn lù (ask for directions)',
  换乘: 'huàn chéng (transfer lines)',
  购物: 'gòu wù (shopping)',
  打折: 'dǎ zhé (discount)',
  预约: 'yù yuē (make an appointment)',
  老师: 'lǎo shī (teacher)',
  同学: 'tóng xué (classmate)',
  你好: 'nǐ hǎo (hello)',
  谢谢: 'xiè xie (thank you)',
  天气: 'tiān qì (weather)',
  文化: 'wén huà (culture)',
  节日: 'jié rì (festival)',
  春节: 'Chūn jié (Spring Festival)',
  旅游: 'lǚ yóu (travel)',
  工作: 'gōng zuò (work)',
  面试: 'miàn shì (interview)',
  医院: 'yī yuàn (hospital)',
  看病: 'kàn bìng (see a doctor)',
  咖啡: 'kā fēi (coffee)',
  菜单: 'cài dān (menu)',
  买单: 'mǎi dān (pay the bill)'
})

const DEFAULT_KEYWORDS = ['你好', '中文']

function normalizeKeywords(keywords) {
  const cleaned = Array.isArray(keywords)
    ? keywords
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
    : []
  return cleaned.length > 0 ? cleaned : DEFAULT_KEYWORDS
}

function localTitle(keywords) {
  const safeKeywords = normalizeKeywords(keywords)
  return `${safeKeywords.slice(0, 3).join(' · ')} 对话练习`
}

function localDialogue(keywords) {
  const safeKeywords = normalizeKeywords(keywords)
  const topic = safeKeywords.join('、')
  const focus = safeKeywords[0]
  return {
    title: localTitle(safeKeywords),
    turns: [
      {
        speaker: 'system',
        content: `本次练习围绕“${topic}”展开，请尽量使用完整中文句子。`
      },
      {
        speaker: 'tutor',
        content: `你好！今天我们来练习“${topic}”。你能先用“${focus}”说一句话吗？`
      }
    ]
  }
}

function buildPinyinHint(keywords, matchedKeywords, nextPromptKeyword) {
  const targetList =
    matchedKeywords.length > 0
      ? matchedKeywords
      : [nextPromptKeyword ?? keywords[0]]
  const resolved = targetList
    .filter(Boolean)
    .map(
      (word) => PINYIN_GLOSSARY[word] || `「${word}」注意声调平稳、词尾不吞音`
    )
    .slice(0, 3)

  if (
    nextPromptKeyword &&
    !targetList.includes(nextPromptKeyword) &&
    PINYIN_GLOSSARY[nextPromptKeyword]
  ) {
    resolved.push(`下一词：${PINYIN_GLOSSARY[nextPromptKeyword]}`)
  }

  return (
    resolved.join('；') ||
    `围绕 ${keywords.join('、')} 慢速朗读，注意四声对比。`
  )
}

function buildGrammarTips({
  message,
  matchedKeywords,
  remainingKeywords,
  turnNumber
}) {
  const tips = []
  const trimmed = message.trim()
  const hasPoliteOpener = /(请问|麻烦|您好|你好|我想|可以|能不能)/.test(trimmed)
  const hasConnector = /(因为|所以|但是|虽然|如果|然后|不过)/.test(trimmed)
  const isQuestion = /[吗呢？?]$/.test(trimmed)

  if (matchedKeywords.length > 0) {
    tips.push(
      `已命中目标词「${matchedKeywords.join('、')}」，可以继续补充时间、地点或具体需求。`
    )
  } else {
    tips.push(
      `本句暂未包含目标词，试着把「${remainingKeywords[0] ?? '目标词'}」自然放进主谓宾结构中。`
    )
  }

  if (!hasPoliteOpener && turnNumber <= 2) {
    tips.push('交际提示：句首加上“请问……”或“我想……”会让请求更礼貌自然。')
  } else if (!hasConnector && trimmed.length >= 6) {
    tips.push('语法进阶：尝试用“因为……所以……”或“不过……”连接原因与想法。')
  } else if (!isQuestion) {
    tips.push(
      '互动技巧：在句尾加上“……可以吗？”或“……怎么样？”能顺畅推动下一轮对话。'
    )
  }

  return tips.slice(0, 2)
}

function buildSuggestedReplies({ keywords, remainingKeywords, turnNumber }) {
  const primary = remainingKeywords[0] ?? keywords[0]
  const secondary = remainingKeywords[1] ?? keywords[1] ?? primary

  if (turnNumber <= 1) {
    return [
      `请问，这里可以了解一下${primary}吗？`,
      `我想今天先准备一下${primary}，然后再看看${secondary}。`,
      `不好意思，请问关于${primary}，您有什么建议吗？`
    ]
  }

  if (remainingKeywords.length > 0) {
    return [
      `好的，我明白了。另外我想问一下${primary}怎么安排比较好？`,
      `因为我对${primary}不太熟悉，所以想请您多介绍一下。`,
      `如果加上${primary}，是不是更符合${secondary}的场景？`
    ]
  }

  return [
    `谢谢您的耐心指导，我觉得现在用${keywords[0]}表达顺畅多了！`,
    `如果换一个更正式的场合，我还可以怎么改写刚才关于${keywords[0]}的句子？`,
    `好的，我们再来总结一下今天练习的${keywords.slice(0, 2).join('和')}吧。`
  ]
}

function localReply({ keywords, history = [], message = '' }) {
  const safeKeywords = normalizeKeywords(keywords)
  const safeMessage = typeof message === 'string' ? message : ''
  const studentTurns = Array.isArray(history)
    ? history.filter((turn) => turn.speaker === 'student')
    : []
  const turnNumber = studentTurns.length + 1
  const matchedKeywords = safeKeywords.filter((keyword) =>
    safeMessage.includes(keyword)
  )
  const coveredSet = new Set(matchedKeywords)
  for (const turn of studentTurns) {
    for (const keyword of safeKeywords) {
      if (turn.content?.includes(keyword)) {
        coveredSet.add(keyword)
      }
    }
  }
  const coveredKeywords = safeKeywords.filter((keyword) =>
    coveredSet.has(keyword)
  )
  const remainingKeywords = safeKeywords.filter(
    (keyword) => !coveredSet.has(keyword)
  )
  const nextPromptKeyword = remainingKeywords[0] ?? null
  const guidanceKeyword = nextPromptKeyword ?? safeKeywords[0]

  let content
  if (matchedKeywords.length > 0) {
    const usedLabel = matchedKeywords.join('、')
    if (remainingKeywords.length > 0) {
      if (turnNumber === 1) {
        content = `很好，你已经自然地使用了“${usedLabel}”。接下来可以再补充具体时间、地点，或者试着用“${nextPromptKeyword}”追问一句吗？`
      } else if (turnNumber === 2) {
        content = `第 ${turnNumber} 轮表达更完整了！你准确用到了“${usedLabel}”。如果把“${nextPromptKeyword}”也加进来，试试向对方提一个具体问题吧。`
      } else {
        content = `非常棒，你在第 ${turnNumber} 轮继续巩固了“${usedLabel}”。试着再用“因为……所以……”把“${nextPromptKeyword}”连成一段完整回答。`
      }
    } else if (turnNumber === 1) {
      content = `太厉害了，第一轮就涵盖了全部关键词（${usedLabel}）！可以再加一句礼貌的追问或原因说明，让对话更地道。`
    } else {
      content = `太棒了！你已经掌握了“${safeKeywords.join('、')}”这些核心词（本句使用了“${usedLabel}”）。试着用更礼貌或更详细的句式再来扩展一次，或者向我确认一个细节吧。`
    }
  } else if (turnNumber === 1) {
    content = `我明白了，句意很清楚。试着把“${guidanceKeyword}”放进刚才的句子里，比如“我想……${guidanceKeyword}……”，再说一遍吧。`
  } else {
    content = `意思表达得不错！不过这一句里还没出现“${guidanceKeyword}”。试着结合上一轮的内容，用“请问……${guidanceKeyword}……”造一个新句子看看。`
  }

  return {
    content,
    coaching: {
      pinyin: buildPinyinHint(safeKeywords, matchedKeywords, nextPromptKeyword),
      tips: buildGrammarTips({
        message: safeMessage,
        matchedKeywords,
        remainingKeywords:
          remainingKeywords.length > 0 ? remainingKeywords : safeKeywords,
        turnNumber
      }),
      suggestedReplies: buildSuggestedReplies({
        keywords: safeKeywords,
        remainingKeywords,
        turnNumber
      }),
      matchedKeywords,
      coveredKeywords,
      remainingKeywords,
      turnNumber
    }
  }
}

async function readBoundedResponseText(response) {
  const declaredHeader = response.headers.get('content-length')
  const declaredLength =
    declaredHeader === null || declaredHeader.trim() === ''
      ? Number.NaN
      : Number(declaredHeader)
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_PROVIDER_RESPONSE_BYTES
  ) {
    if (typeof response.body?.cancel === 'function') {
      await response.body.cancel().catch(() => {})
    }
    throw new Error('AI provider response exceeds the size limit')
  }

  if (!response.body || typeof response.body.getReader !== 'function') {
    const responseText = await response.text()
    if (Buffer.byteLength(responseText, 'utf8') > MAX_PROVIDER_RESPONSE_BYTES) {
      throw new Error('AI provider response exceeds the size limit')
    }
    return responseText
  }

  const reader = response.body.getReader()
  const chunks = []
  let totalBytes = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      totalBytes += value.byteLength
      if (totalBytes > MAX_PROVIDER_RESPONSE_BYTES) {
        await reader.cancel().catch(() => {})
        throw new Error('AI provider response exceeds the size limit')
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }

  return responseDecoder.decode(Buffer.concat(chunks, totalBytes))
}

async function requestExternal({ apiUrl, apiKey, payload, schema }) {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {})
    },
    body: JSON.stringify(payload),
    redirect: 'error',
    signal: AbortSignal.timeout(10_000)
  })

  if (!response.ok) {
    throw new Error(`AI provider returned HTTP ${response.status}`)
  }

  const responseText = await readBoundedResponseText(response)
  return schema.parse(JSON.parse(responseText))
}

export function createDialogueProvider({
  apiUrl = '',
  apiKey = '',
  logger
} = {}) {
  const externalEnabled = Boolean(apiUrl)

  return Object.freeze({
    async generate({ keywords, title }) {
      const safeKeywords = normalizeKeywords(keywords)
      if (externalEnabled) {
        try {
          const generated = await requestExternal({
            apiUrl,
            apiKey,
            payload: {
              task: 'generate-dialogue',
              language: 'zh-CN',
              keywords: safeKeywords,
              title: title || undefined
            },
            schema: generatedSchema
          })
          return {
            provider: 'external',
            title: title || generated.title || localTitle(safeKeywords),
            turns: generated.turns
          }
        } catch (error) {
          logger?.warn?.(
            { err: error },
            'AI provider unavailable; using local dialogue'
          )
        }
      }

      const generated = localDialogue(safeKeywords)
      return {
        provider: 'local',
        title: title || generated.title,
        turns: generated.turns
      }
    },

    async reply({ keywords, history, message }) {
      const safeKeywords = normalizeKeywords(keywords)
      if (externalEnabled) {
        try {
          const generated = await requestExternal({
            apiUrl,
            apiKey,
            payload: {
              task: 'continue-dialogue',
              language: 'zh-CN',
              keywords: safeKeywords,
              history,
              message
            },
            schema: replySchema
          })
          return { provider: 'external', content: generated.reply }
        } catch (error) {
          logger?.warn?.(
            { err: error },
            'AI provider unavailable; using local reply'
          )
        }
      }

      const local = localReply({ keywords: safeKeywords, history, message })
      return {
        provider: 'local',
        content: local.content,
        coaching: local.coaching
      }
    }
  })
}

export default createDialogueProvider
