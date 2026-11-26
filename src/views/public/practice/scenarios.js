const bilingual = (en, zh) => ({ en, zh })

export const scenarios = [
  {
    id: 'tea',
    mark: '茶',
    pinyin: 'chá',
    title: bilingual('At the tea shop', '在茶馆'),
    goal: bilingual(
      'Order a drink, choose the temperature and ask to pay.',
      '点一杯茶、选择冷热，再开口结账。'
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
    title: bilingual('Taking the metro', '坐地铁'),
    goal: bilingual(
      'Ask for directions, follow a turn and check your stop.',
      '问路、听懂转弯指令，确认下车的站点。'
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
    title: bilingual('Meeting a classmate', '认识同学'),
    goal: bilingual(
      'Introduce yourself, ask a name and greet a new friend.',
      '介绍自己、询问姓名，与新同学打招呼。'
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
        note: bilingual(
          '认识你 means to meet or know you. 很高兴 adds the feeling of being pleased.',
          '“很高兴认识你”是初次见面时表达友好的常用语。'
        )
      }
    ]
  }
]
