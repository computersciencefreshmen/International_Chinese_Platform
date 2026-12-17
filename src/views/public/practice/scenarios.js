const bilingual = (en, zh) => ({ en, zh })

export const scenarios = [
  {
    id: 'tea',
    mark: '茶',
    pinyin: 'chá',
    level: 'HSK 1',
    topic: bilingual('Daily Dining', '日常点单'),
    title: bilingual('At the tea shop', '在茶馆'),
    goal: bilingual(
      'Order a drink, choose the temperature and ask to pay.',
      '点一杯茶、选择冷热，再开口结账。'
    ),
    cultureTip: bilingual(
      'In Chinese tea houses and cafés, starting with 请 (qǐng) and ending with 谢谢 (xièxie) feels warm and natural. Servers often ask “热的还是冰的？” (hot or iced?) right after you order.',
      '在中国茶馆或饮品店点单时，用“请”开头、句末加“谢谢”会显得礼貌自然。店员常会在下单后直接询问“热的还是冰的？”。'
    ),
    questions: [
      {
        prompt: bilingual(
          'The server asks what you would like. Order a cup of tea.',
          '店员问你想喝什么。请点一杯茶。'
        ),
        choices: ['请问，地铁站在哪儿？', '请给我一杯茶。', '现在几点？'],
        answer: 1,
        pinyin: 'Qǐng gěi wǒ yì bēi chá.',
        toneGuide:
          '请 qǐng (3) · 给 gěi (3) · 我 wǒ (3) · 一 yì (4) · 杯 bēi (1) · 茶 chá (2)',
        grammar: bilingual(
          'Pattern: 请给我 + [number] + [measure word] + [item]. 一 changes to 4th tone (yì) before 1st-tone 杯 (bēi).',
          '句型：请给我 + 数量词 + 物品。“一”在第一声“杯”前变调为第四声（yì）。'
        ),
        note: bilingual(
          '“一杯” means one cup. Use 请给我 to make a polite request.',
          '“杯”是量词。“请给我……”可以用来礼貌地点单。'
        )
      },
      {
        prompt: bilingual(
          '“您要热的还是冰的？” Ask for your tea hot.',
          '店员问：“您要热的还是冰的？” 你想喝热茶。'
        ),
        choices: ['我要热的，谢谢。', '我姓王。', '明天见。'],
        answer: 0,
        pinyin: 'Wǒ yào rè de, xièxie.',
        toneGuide:
          '我 wǒ (3) · 要 yào (4) · 热 rè (4) · 的 de (0) · 谢 xiè (4) · 谢 xie (0)',
        grammar: bilingual(
          'Pattern: [Adjective] + 的 omits the shared noun (茶). Use 我要…… to confirm your choice.',
          '句型：形容词 + 的，可省略双方已知的名词（茶）。用“我要……”来确认选择。'
        ),
        note: bilingual(
          '热的 means the hot one. 的 lets you leave out 茶 because both people know the topic.',
          '双方都知道谈的是茶，所以“热的”可以代替“热茶”。'
        )
      },
      {
        prompt: bilingual(
          'You have finished your tea. Ask for the bill.',
          '你喝完了茶，想请店员结账。'
        ),
        choices: ['请慢走。', '好久不见。', '请结账。'],
        answer: 2,
        pinyin: 'Qǐng jiézhàng.',
        toneGuide: '请 qǐng (3) · 结 jié (2) · 账 zhàng (4)',
        grammar: bilingual(
          'Pattern: 请 + [verb phrase] politely invites action. You can also say “买单 (mǎidān)” in casual dining.',
          '句型：请 + 动词短语，用于礼貌提出请求；在日常餐馆中也常说“买单”。'
        ),
        note: bilingual(
          '结账 means to settle the bill. Adding 请 makes the request polite.',
          '“结账”表示支付这次消费的费用，加“请”更礼貌。'
        )
      }
    ]
  },
  {
    id: 'metro',
    mark: '站',
    pinyin: 'zhàn',
    level: 'HSK 2',
    topic: bilingual('City Transit', '城市出行'),
    title: bilingual('Taking the metro', '坐地铁'),
    goal: bilingual(
      'Ask for directions, follow a turn and check your stop.',
      '问路、听懂转弯指令，确认下车的站点。'
    ),
    cultureTip: bilingual(
      'When asking directions on the street, opening with 请问 (qǐngwèn, excuse me) catches attention politely. In northern China, 在哪儿 (zài nǎr) is very common, while 在哪里 (zài nǎlǐ) works everywhere.',
      '在街头向路人问路时，先说“请问”会很有礼貌。北方日常多用“在哪儿”，全国范围内说“在哪里”也同样自然。'
    ),
    questions: [
      {
        prompt: bilingual(
          'Ask a passer-by where the metro station is.',
          '请向路人询问地铁站的位置。'
        ),
        choices: ['这是谁的？', '我坐好了。', '请问，地铁站在哪儿？'],
        answer: 2,
        pinyin: 'Qǐngwèn, dìtiězhàn zài nǎr?',
        toneGuide:
          '请 qǐng (3) · 问 wèn (4) · 地铁 dìtiě (4-3) · 站 zhàn (4) · 在 zài (4) · 哪儿 nǎr (3)',
        grammar: bilingual(
          'Pattern: 请问，[place] + 在哪儿？ Places stay before 在哪儿, unlike English word order.',
          '句型：请问，[地点] + 在哪儿？询问位置时，地点放在“在哪儿”前面。'
        ),
        note: bilingual(
          '请问 opens a question politely. 在哪儿 asks where something is.',
          '“请问”常用于向陌生人提问。“在哪儿”用来询问位置。'
        )
      },
      {
        prompt: bilingual(
          'You hear “往左拐”. Confirm the direction before you turn.',
          '你听到“往左拐”。请确认转弯方向。'
        ),
        choices: ['向右走，对吗？', '向左转，对吗？', '一直走，对吗？'],
        answer: 1,
        pinyin: 'Xiàng zuǒ zhuǎn, duì ma?',
        toneGuide:
          '向 xiàng (4) · 左 zuǒ (3) · 转 zhuǎn (3) · 对 duì (4) · 吗 ma (0)',
        grammar: bilingual(
          'Pattern: [Statement], 对吗？ Notice 左 (3) + 转 (3) shifts to 2nd-3rd tone sandhi when spoken smoothly: zuó zhuǎn.',
          '句型：[陈述句]，对吗？注意两个第三声相连时，“左转”会连读成“zuó zhuǎn”。'
        ),
        note: bilingual(
          '左 is left. 对吗 at the end turns your statement into a request for confirmation.',
          '“左”是方向，“对吗”用来请对方确认自己的理解。'
        )
      },
      {
        prompt: bilingual(
          'Check whether the next stop is the museum.',
          '确认下一站是不是博物馆。'
        ),
        choices: ['下一站是博物馆吗？', '博物馆几点开门？', '我喜欢博物馆。'],
        answer: 0,
        pinyin: 'Xià yí zhàn shì bówùguǎn ma?',
        toneGuide:
          '下 xià (4) · 一 yí (2) · 站 zhàn (4) · 是 shì (4) · 博物馆 bówùguǎn (2-4-3) · 吗 ma (0)',
        grammar: bilingual(
          'Pattern: [Subject] + 是 + [Noun] + 吗？ 一 changes to 2nd tone (yí) before 4th-tone 站 (zhàn).',
          '句型：[主语] + 是 + [名词] + 吗？“一”在第四声“站”前变调为第二声（yí）。'
        ),
        note: bilingual(
          '下一站 means next stop. 吗 turns the statement into a yes-or-no question.',
          '“下一站”表示即将到达的站点。句末的“吗”表示疑问。'
        )
      }
    ]
  },
  {
    id: 'meeting',
    mark: '识',
    pinyin: 'shí',
    level: 'HSK 1',
    topic: bilingual('Social Greeting', '初识社交'),
    title: bilingual('Meeting a classmate', '认识同学'),
    goal: bilingual(
      'Introduce yourself, ask a name and greet a new friend.',
      '介绍自己、询问姓名，与新同学打招呼。'
    ),
    cultureTip: bilingual(
      'In casual student or peer introductions, 你好，我叫…… (Nǐ hǎo, wǒ jiào...) is friendly and natural. In formal settings or with elders, 您贵姓？ (Nín guìxìng?) shows extra respect.',
      '在同学或同龄人初次见面时，“你好，我叫……”自然亲切；在正式场合或面对长辈时，可以用“您贵姓？”表达敬意。'
    ),
    questions: [
      {
        prompt: bilingual(
          'Introduce yourself to a new classmate. Your name is Lin An.',
          '你叫林安，请向一位新同学介绍自己。'
        ),
        choices: ['你好，我叫林安。', '林安去哪儿了？', '你认识林安吗？'],
        answer: 0,
        pinyin: 'Nǐ hǎo, wǒ jiào Lín Ān.',
        toneGuide:
          '你 nǐ (3) · 好 hǎo (3) · 我 wǒ (3) · 叫 jiào (4) · 林 Lín (2) · 安 Ān (1)',
        grammar: bilingual(
          'Pattern: 你好，我叫 + [Name]. Remember 你好 shifts from 3-3 to 2-3 (ní hǎo) in natural speech.',
          '句型：你好，我叫 + [姓名]。两个第三声连读时，“你好”常自然读成“ní hǎo”。'
        ),
        note: bilingual(
          '我叫 is a common way to introduce your name.',
          '“我叫……”是介绍自己姓名的常见说法。'
        )
      },
      {
        prompt: bilingual(
          'Ask your classmate their name.',
          '你想知道这位同学叫什么。'
        ),
        choices: ['你在哪儿？', '你学什么？', '你叫什么名字？'],
        answer: 2,
        pinyin: 'Nǐ jiào shénme míngzi?',
        toneGuide:
          '你 nǐ (3) · 叫 jiào (4) · 什么 shénme (2-0) · 名字 míngzi (2-0)',
        grammar: bilingual(
          'Pattern: 你叫 + 什么名字？ Question words like 什么 stay in the same spot where the answer goes.',
          '句型：你叫 + 什么名字？中文疑问词“什么”直接放在回答对应词的位置，语序不变。'
        ),
        note: bilingual(
          '什么名字 means what name. 叫 connects the person with their name.',
          '“什么名字”询问姓名。这里“叫”连接人和名字。'
        )
      },
      {
        prompt: bilingual(
          'Your classmate introduces herself. Say you are pleased to meet her.',
          '同学介绍了自己。请表达见到她很开心。'
        ),
        choices: ['祝你一路顺风。', '很高兴认识你。', '不用谢。'],
        answer: 1,
        pinyin: 'Hěn gāoxìng rènshi nǐ.',
        toneGuide:
          '很 hěn (3) · 高兴 gāoxìng (1-4) · 认识 rènshi (4-0) · 你 nǐ (3)',
        grammar: bilingual(
          'Pattern: 很高兴 + [Verb] + [Person]. 很 (hěn) softens adjectives and sounds natural without translating strictly as “very”.',
          '句型：很高兴 + 动词 + 对象。“很”在这里起连接形容词的自然作用，不一定是强烈的“非常”。'
        ),
        note: bilingual(
          '认识你 means to meet or know you. 很高兴 adds the feeling of being pleased.',
          '“很高兴认识你”是初次见面时表达友好的常用语。'
        )
      }
    ]
  }
]
