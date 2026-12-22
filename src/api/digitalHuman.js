import request from '@/utils/request'

export const LOCAL_PERSONAS = [
  {
    id: 'xiaoya',
    nameZh: '小雅老师',
    nameEn: 'Teacher Xiaoya',
    titleZh: '国际中文数字导师 · CTCSOL 教研模型',
    titleEn: 'AI Chinese Studio Tutor · CTCSOL Model',
    accent: 'Standard Beijing Mandarin',
    badge: 'HSK 3.0 · STUDIO'
  }
]

export const LOCAL_TEACHER_RECS = {
  'daily-cafe': [
    {
      id: '11111111-1111-4111-8111-111111111003',
      displayName: '苏明月 · Su Mingyue',
      title: 'Beginner Pinyin & Survival Mandarin Specialist',
      rating: 4.92,
      avatarUrl: '/catalog/teachers/su-mingyue.webp'
    },
    {
      id: '11111111-1111-4111-8111-111111111007',
      displayName: '陆景行 · Lu Jingxing',
      title: 'Travel, Gastronomy & Cantonese-Mandarin Bridge Coach',
      rating: 4.88,
      avatarUrl: '/catalog/teachers/lu-jingxing.webp'
    }
  ],
  'city-metro': [
    {
      id: '11111111-1111-4111-8111-111111111007',
      displayName: '陆景行 · Lu Jingxing',
      title: 'Travel, Gastronomy & Cantonese-Mandarin Bridge Coach',
      rating: 4.88,
      avatarUrl: '/catalog/teachers/lu-jingxing.webp'
    },
    {
      id: '11111111-1111-4111-8111-111111111003',
      displayName: '苏明月 · Su Mingyue',
      title: 'Beginner Pinyin & Survival Mandarin Specialist',
      rating: 4.92,
      avatarUrl: '/catalog/teachers/su-mingyue.webp'
    }
  ],
  'business-briefing': [
    {
      id: '11111111-1111-4111-8111-111111111002',
      displayName: '陈思远 · Chen Siyuan',
      title: 'Business Chinese (BCT) & Cross-Cultural Lead',
      rating: 4.94,
      avatarUrl: '/catalog/teachers/chen-siyuan.webp'
    },
    {
      id: '11111111-1111-4111-8111-111111111001',
      displayName: '林清晏 · Lin Qingyan',
      title: 'Senior CTCSOL Instructor & HSK Examiner',
      rating: 4.96,
      avatarUrl: '/catalog/teachers/lin-qingyan.webp'
    }
  ],
  'hsk-speaking': [
    {
      id: '11111111-1111-4111-8111-111111111006',
      displayName: '沈知微 · Shen Zhiwei',
      title: 'HSKK Speaking & Pronunciation Clinic Specialist',
      rating: 4.89,
      avatarUrl: '/catalog/teachers/shen-zhiwei.webp'
    },
    {
      id: '11111111-1111-4111-8111-111111111001',
      displayName: '林清晏 · Lin Qingyan',
      title: 'Senior CTCSOL Instructor & HSK Examiner',
      rating: 4.96,
      avatarUrl: '/catalog/teachers/lin-qingyan.webp'
    }
  ],
  'culture-tea': [
    {
      id: '11111111-1111-4111-8111-111111111004',
      displayName: '周子墨 · Zhou Zimo',
      title: 'Classical Culture, Tea & Calligraphy Instructor',
      rating: 4.98,
      avatarUrl: '/catalog/teachers/zhou-zimo.webp'
    },
    {
      id: '11111111-1111-4111-8111-111111111008',
      displayName: '许若晴 · Xu Ruoqing',
      title: 'HSK 7-9 Advanced Discourse & Academic Chinese Tutor',
      rating: 4.95,
      avatarUrl: '/catalog/teachers/xu-ruoqing.webp'
    }
  ],
  'course-concierge': [
    {
      id: '11111111-1111-4111-8111-111111111001',
      displayName: '林清晏 · Lin Qingyan',
      title: 'Senior CTCSOL Instructor & HSK Examiner',
      rating: 4.96,
      avatarUrl: '/catalog/teachers/lin-qingyan.webp'
    },
    {
      id: '11111111-1111-4111-8111-111111111005',
      displayName: "顾念安 · Gu Nian'an",
      title: 'Youth YCT & AP/IB Chinese Exam Coach',
      rating: 4.91,
      avatarUrl: '/catalog/teachers/gu-nianan.webp'
    }
  ]
}

export const LOCAL_COURSE_RECS = {
  'daily-cafe': [
    {
      id: '22222222-2222-4222-8222-222222222002',
      title: '生活汉语入门：衣食住行 · Everyday Survival Mandarin',
      level: 'beginner',
      category: '生活口语',
      hskLevel: 'HSK 1'
    },
    {
      id: '22222222-2222-4222-8222-222222222001',
      title: '零基础拼音与四声突破 · Pinyin & Four-Tone Mastery',
      level: 'beginner',
      category: '语音声调',
      hskLevel: 'HSK 1'
    }
  ],
  'city-metro': [
    {
      id: '22222222-2222-4222-8222-222222222004',
      title: '旅游与地道美食中文 · Travel & Culinary Mandarin',
      level: 'elementary',
      category: '生活口语',
      hskLevel: 'HSK 2'
    },
    {
      id: '22222222-2222-4222-8222-222222222003',
      title: 'HSK 1-2 词汇与情景会话 · HSK 1-2 Foundation & Real Dialogues',
      level: 'elementary',
      category: 'HSK 备考',
      hskLevel: 'HSK 1-2'
    }
  ],
  'business-briefing': [
    {
      id: '22222222-2222-4222-8222-222222222007',
      title:
        '商务汉语 BCT：会议与谈判 · Business Chinese: Meetings & Negotiations',
      level: 'intermediate',
      category: '商务汉语',
      hskLevel: 'BCT B'
    },
    {
      id: '22222222-2222-4222-8222-222222222008',
      title: '跨文化职场邮件与汇报 · Workplace Communication & Presentations',
      level: 'advanced',
      category: '商务汉语',
      hskLevel: 'HSK 5-6'
    }
  ],
  'hsk-speaking': [
    {
      id: '22222222-2222-4222-8222-222222222006',
      title: 'HSKK 中高级口语表达训练 · HSKK Fluency & Storytelling',
      level: 'intermediate',
      category: '综合汉语',
      hskLevel: 'HSKK'
    },
    {
      id: '22222222-2222-4222-8222-222222222005',
      title: 'HSK 3-4 核心语法与听力冲刺 · HSK 3-4 Core Grammar & Listening',
      level: 'intermediate',
      category: 'HSK 备考',
      hskLevel: 'HSK 3-4'
    }
  ],
  'culture-tea': [
    {
      id: '22222222-2222-4222-8222-222222222009',
      title: '中国茶文化与日常雅言 · Tea Culture, Etiquette & Idioms',
      level: 'intermediate',
      category: '文化口语',
      hskLevel: 'HSK 4'
    },
    {
      id: '22222222-2222-4222-8222-222222222010',
      title:
        '诗词书画里的中文之美 · Classical Poetry, Calligraphy & Aesthetics',
      level: 'advanced',
      category: '文化口语',
      hskLevel: 'HSK 6'
    }
  ],
  'course-concierge': [
    {
      id: '22222222-2222-4222-8222-222222222005',
      title: 'HSK 3-4 核心语法与听力冲刺 · HSK 3-4 Core Grammar & Listening',
      level: 'intermediate',
      category: 'HSK 备考',
      hskLevel: 'HSK 3-4'
    },
    {
      id: '22222222-2222-4222-8222-222222222013',
      title: 'HSK 5-6 深度阅读与议论文写作 · HSK 5-6 Reading & Essay Mastery',
      level: 'advanced',
      category: 'HSK 备考',
      hskLevel: 'HSK 5-6'
    }
  ]
}

export const LOCAL_SCENARIOS = [
  {
    id: 'daily-cafe',
    titleZh: '茶室与咖啡馆点单',
    titleEn: 'Daily Tea & Café Ordering',
    level: 'HSK 1-2',
    badgeZh: '日常点单',
    badgeEn: 'Daily Life',
    mark: '茶',
    goalZh: '练习礼貌询问饮品、温度与甜度选择，掌握“请问”和“还是”疑问句。',
    goalEn:
      'Practise polite drink ordering, temperature & sweetness choices, and “请问 / 还是” questions.',
    starterPrompt: {
      hanzi: '你好，欢迎光临！今天想喝点什么茶还是咖啡？',
      pinyin:
        'Nǐ hǎo, huānyíng guānglín! Jīntiān xiǎng hē diǎn shénme chá háishi kāfēi?',
      english: 'Hello and welcome! Would you like some tea or coffee today?',
      toneMarkers: [
        'nǐ hǎo → ní hǎo (3+3 sandhi)',
        'guānglín (1-2)',
        'háishi (2-4)'
      ]
    },
    vocabulary: [
      { hanzi: '请问', pinyin: 'qǐngwèn', meaning: 'excuse me / may I ask' },
      { hanzi: '乌龙茶', pinyin: 'wūlóngchá', meaning: 'oolong tea' },
      { hanzi: '少糖', pinyin: 'shǎo táng', meaning: 'less sugar' },
      { hanzi: '买单', pinyin: 'mǎidān', meaning: 'pay the bill' }
    ],
    suggestedReplies: [
      {
        hanzi: '你好，请问这里有热乌龙茶吗？',
        pinyin: 'Nǐ hǎo, qǐngwèn zhèlǐ yǒu rè wūlóngchá ma?',
        english: 'Hello, do you have hot oolong tea here?'
      },
      {
        hanzi: '我要一杯冰拿铁，少糖，谢谢。',
        pinyin: 'Wǒ yào yì bēi bīng nátiě, shǎo táng, xièxie.',
        english: 'I would like an iced latte with less sugar, thank you.'
      },
      {
        hanzi: '请问一共多少钱？可以扫码吗？',
        pinyin: 'Qǐngwèn yígòng duōshao qián? Kěyǐ sǎomǎ ma?',
        english: 'How much is it in total? Can I scan to pay?'
      }
    ],
    grammarNote: {
      zh: '选择疑问句使用“A 还是 B？”（如“热的还是冰的？”），不用加“吗”。',
      en: 'Use “A 还是 B?” for either/or questions (“hot or iced?”) and omit 吗.'
    },
    pronunciationTip: {
      zh: '“你好”两个三声相连时，前字“你”变读二声（ní hǎo，35 + 214）。',
      en: 'When two 3rd tones meet in 你好, the first shifts to 2nd tone: ní hǎo (35 + 214).'
    },
    culturalNote: {
      zh: '中国茶馆常默认提供热茶；如需冰饮或去冰，可提前说“少冰”或“去冰”。',
      en: 'Chinese tea houses default to hot tea; ask for “少冰” (less ice) or “去冰” (no ice) when ordering cold drinks.'
    }
  },
  {
    id: 'city-metro',
    titleZh: '城市地铁与酒店入住',
    titleEn: 'City Transit & Hotel Check-in',
    level: 'HSK 2',
    badgeZh: '出行问路',
    badgeEn: 'City Travel',
    mark: '行',
    goalZh: '练习问路、换乘地铁以及办理酒店前台入住核验。',
    goalEn:
      'Practise asking directions, subway transfers, and hotel front-desk check-in.',
    starterPrompt: {
      hanzi: '您好，欢迎入住！请问您有预订吗？还是需要问附近的地铁怎么走？',
      pinyin:
        'Nínhǎo, huānyíng rùzhù! Qǐngwèn nín yǒu yùdìng ma? Háishi xūyào wèn fùjìn de dìtiě zěnme zǒu?',
      english:
        'Hello, welcome! Do you have a reservation, or do you need directions to the nearby metro?',
      toneMarkers: ['nínhǎo (2-3)', 'yùdìng (4-4)', 'dìtiě (4-3)']
    },
    vocabulary: [
      { hanzi: '换乘', pinyin: 'huànchéng', meaning: 'transfer lines' },
      { hanzi: '预订', pinyin: 'yùdìng', meaning: 'reservation' },
      { hanzi: '护照', pinyin: 'hùzhào', meaning: 'passport' },
      { hanzi: '出口', pinyin: 'chūkǒu', meaning: 'exit' }
    ],
    suggestedReplies: [
      {
        hanzi: '你好，我预订了一间大床房，这是我的护照。',
        pinyin:
          'Nǐ hǎo, wǒ yùdìng le yì jiān dàchuángfáng, zhè shì wǒ de hùzhào.',
        english: 'Hello, I booked a queen room; here is my passport.'
      },
      {
        hanzi: '请问去天安门坐几号线，在哪里换乘？',
        pinyin: 'Qǐngwèn qù Tiān’ānmén zuò jǐ hào xiàn, zài nǎlǐ huànchéng?',
        english: 'Which line goes to Tiananmen, and where should I transfer?'
      },
      {
        hanzi: '离这里最近的地铁站从哪个出口出去？',
        pinyin: 'Lí zhèlǐ zuì jìn de dìtiězhàn cóng nǎge chūkǒu chūqù?',
        english: 'Which exit leads to the nearest metro station?'
      }
    ],
    grammarNote: {
      zh: '询问路线常用“怎么走？”或“坐几号线？”，搭配方位词“往左/右拐”。',
      en: 'Ask directions with “怎么走?” or “坐几号线?”, paired with “往左/右拐” (turn left/right).'
    },
    pronunciationTip: {
      zh: '“一”在四声前变二声（yì jiān 读作 yì 或 yí，此处“间”为一声，“一间”读 yì jiān）。',
      en: 'Watch yī tone sandhi: before 1st/2nd/3rd tones it becomes 4th tone (yì jiān), before 4th tone it shifts to 2nd (yí cì).'
    },
    culturalNote: {
      zh: '乘坐地铁时常用“几号线”（Line X）和“A/B/C 口”快速定位出口方向。',
      en: 'In Chinese metro stations, exits are labeled A/B/C/D and lines are referred to as “X 号线”.'
    }
  },
  {
    id: 'business-briefing',
    titleZh: '商务会议与项目汇报',
    titleEn: 'Executive Business & BCT Briefing',
    level: 'HSK 4-5',
    badgeZh: '商务 BCT',
    badgeEn: 'Business BCT',
    mark: '商',
    goalZh: '练习正式商务开场、汇报项目进度与礼貌推进合作日程。',
    goalEn:
      'Practise formal meeting openings, project status updates, and polite scheduling.',
    starterPrompt: {
      hanzi:
        '各位好，感谢今天抽空参会。我们先请您简要介绍一下本季度的合作进度，好吗？',
      pinyin:
        'Gèwèi hǎo, gǎnxiè jīntiān chōukòng cānhuì. Wǒmen xiān qǐng nín jiǎnyào jièshào yíxià běn jìdù de hézuò jìndù, hǎo ma?',
      english:
        'Hello everyone, thank you for making time today. Could you briefly walk us through this quarter’s collaboration progress?',
      toneMarkers: ['gèwèi (4-4)', 'jiǎnyào (3-4)', 'jìndù (4-4)']
    },
    vocabulary: [
      { hanzi: '汇报', pinyin: 'huìbào', meaning: 'report / briefing' },
      { hanzi: '进度', pinyin: 'jìndù', meaning: 'progress / schedule' },
      { hanzi: '方案', pinyin: 'fāng’àn', meaning: 'proposal / plan' },
      { hanzi: '落实', pinyin: 'luòshí', meaning: 'implement / finalize' }
    ],
    suggestedReplies: [
      {
        hanzi: '好的，我先汇报一下第一阶段的执行情况和下一步方案。',
        pinyin:
          'Hǎo de, wǒ xiān huìbào yíxià dì-yī jiēduàn de zhíxíng qíngkuàng hé xià-yí-bù fāng’àn.',
        english:
          'Certainly. Let me first review Phase 1 execution and our next-step proposal.'
      },
      {
        hanzi: '关于预算和时间节点，我们希望本周五前能够落实。',
        pinyin:
          'Guānyú yùsuàn hé shíjiān jiédiǎn, wǒmen xīwàng běn zhōuwǔ qián nénggòu luòshí.',
        english:
          'Regarding the budget and milestones, we hope to finalize them by this Friday.'
      },
      {
        hanzi: '如果贵方没有其他问题，会后我把会议纪要发给大家。',
        pinyin:
          'Rúguǒ guìfāng méiyǒu qítā wèntí, huìhòu wǒ bǎ huìyì jìyào fā gěi dàjiā.',
        english:
          'If your team has no further questions, I will send out the meeting minutes afterward.'
      }
    ],
    grammarNote: {
      zh: '商务敬语常用“贵方/贵司”“抽空”“一下”来缓和语气，使请求更显专业得体。',
      en: 'Use “贵方” (your team), “抽空” (make time), and “V + 一下” to keep business requests courteous and measured.'
    },
    pronunciationTip: {
      zh: '“一下”中“一”在四声“下”前读二声 yíxià；表达自然流畅时句末“好吗”略轻。',
      en: 'In 一下, 一 shifts to 2nd tone before 4th-tone 下: yíxià.'
    },
    culturalNote: {
      zh: '正式会议结束前，由主持人或对接人主动说“会后发会议纪要”能体现清晰的协作礼仪。',
      en: 'Offering to circulate “会议纪要” (meeting minutes) at the close signals reliability and clear follow-through.'
    }
  },
  {
    id: 'hsk-speaking',
    titleZh: 'HSKK 口语与声调纠偏诊所',
    titleEn: 'HSKK Speaking & Tone Clinic',
    level: 'HSK 3-4',
    badgeZh: '正音纠偏',
    badgeEn: 'Tone Clinic',
    mark: '声',
    goalZh: '专注三声变调、“一/不”变调、前后鼻音与 HSKK 连贯表达训练。',
    goalEn:
      'Focus on 3rd-tone sandhi, yī/bù tone shifts, nasal finals (-n/-ng), and HSKK fluency.',
    starterPrompt: {
      hanzi:
        '欢迎来到正音诊所！我们先练一组对比词：“买（mǎi）”和“卖（mài）”，或者用“不但……而且……”造个句。',
      pinyin:
        'Huānyíng láidào zhèngyīn zhěnsuǒ! Wǒmen xiān liàn yì zǔ duìbǐcí: “mǎi” hé “mài”, huòzhě yòng “búdàn… érqiě…” zào gè jù.',
      english:
        'Welcome to the Pronunciation Clinic! Let’s contrast “mǎi” (buy) and “mài” (sell), or build a sentence with “not only… but also…”.',
      toneMarkers: ['mǎi (214)', 'mài (51)', 'búdàn (2-4)']
    },
    vocabulary: [
      { hanzi: '声调', pinyin: 'shēngdiào', meaning: 'tone' },
      { hanzi: '变调', pinyin: 'biàndiào', meaning: 'tone sandhi' },
      {
        hanzi: '不但……而且',
        pinyin: 'búdàn… érqiě',
        meaning: 'not only… but also'
      },
      { hanzi: '流利', pinyin: 'liúlì', meaning: 'fluent' }
    ],
    suggestedReplies: [
      {
        hanzi: '我觉得汉语声调很有意思，不但好听，而且能区分意思。',
        pinyin:
          'Wǒ juéde Hànyǔ shēngdiào hěn yǒuyìsi, búdàn hǎotīng, érqiě néng qūfēn yìsi.',
        english:
          'I find Mandarin tones fascinating—not only pleasant, but also essential for meaning.'
      },
      {
        hanzi: '请帮我分辨“买东西”和“卖东西”的声调变化。',
        pinyin:
          'Qǐng bāng wǒ fēnbiàn “mǎi dōngxi” hé “mài dōngxi” de shēngdiào biànhuà.',
        english:
          'Please help me distinguish the tone contours in “buy things” vs “sell things”.'
      },
      {
        hanzi: '我想练习“不”在不同声调前的变调规律。',
        pinyin:
          'Wǒ xiǎng liànxí “bù” zài bùtóng shēngdiào qián de biàndiào guīlǜ.',
        english:
          'I want to practise how “bù” changes tone before different syllables.'
      }
    ],
    grammarNote: {
      zh: '“不但……而且……”连接两个递进分句；同一主语时，“不但”放在主语之后。',
      en: 'With one subject, place the subject before “不但”: “他不但会说，而且会写。”'
    },
    pronunciationTip: {
      zh: '“不”在四声前变二声：不是 bú shì、不但 búdàn；在其他声调前保持四声：不好 bù hǎo。',
      en: '“不” shifts to 2nd tone before a 4th tone (bú shì, búdàn) and stays 4th tone elsewhere (bù hǎo).'
    },
    culturalNote: {
      zh: 'HSKK 评分重视“声调准确率 + 语流停顿”，慢而清晰地读出降升调（214）比快读更易拿高分。',
      en: 'HSKK graders weigh tonal clarity and natural phrasing above raw speed—precision beats rushing.'
    }
  },
  {
    id: 'culture-tea',
    titleZh: '中国茶道与成语雅言',
    titleEn: 'Tea Ceremony & Classical Idioms',
    level: 'HSK 4-6',
    badgeZh: '文化成语',
    badgeEn: 'Culture & Idioms',
    mark: '雅',
    goalZh: '在功夫茶席语境中运用四字成语（成语）与待客雅言。',
    goalEn:
      'Practise four-character idioms (成语) and gracious hospitality expressions in a tea ceremony setting.',
    starterPrompt: {
      hanzi:
        '请坐，刚泡好一壶凤凰单丛。常言道“以茶会友”，你平时喜欢喝绿茶还是乌龙茶？',
      pinyin:
        'Qǐng zuò, gāng pàohǎo yì hú Fènghuáng Dāncōng. Chángyán dào “yǐ chá huì yǒu”, nǐ píngshí xǐhuan hē lǜchá háishi wūlóngchá?',
      english:
        'Please have a seat—I just steeped a pot of Phoenix Dancong. As the saying goes, “make friends through tea.” Do you usually enjoy green tea or oolong?',
      toneMarkers: ['yǐ chá huì yǒu (3-2-4-3)', 'lǜchá (4-2)', 'xǐhuan (3-0)']
    },
    vocabulary: [
      {
        hanzi: '以茶会友',
        pinyin: 'yǐ chá huì yǒu',
        meaning: 'make friends over tea'
      },
      {
        hanzi: '回甘',
        pinyin: 'huígān',
        meaning: 'lingering sweet aftertaste'
      },
      {
        hanzi: '茶香四溢',
        pinyin: 'cháxiāng sìyì',
        meaning: 'tea aroma fills the room'
      },
      {
        hanzi: '恰到好处',
        pinyin: 'qiàdào-hǎochù',
        meaning: 'just right / balanced'
      }
    ],
    suggestedReplies: [
      {
        hanzi: '这壶茶香气浓郁，入口回甘，真是恰到好处！',
        pinyin:
          'Zhè hú chá xiāngqì nóngyù, rùkǒu huígān, zhēn shì qiàdào-hǎochù!',
        english:
          'This tea is richly aromatic with a sweet aftertaste—truly just right!'
      },
      {
        hanzi: '请问“以茶会友”和“心静自然凉”在生活中怎么使用？',
        pinyin:
          'Qǐngwèn “yǐ chá huì yǒu” hé “xīn jìng zìrán liáng” zài shēnghuó zhōng zěnme shǐyòng?',
        english:
          'How are “make friends over tea” and “a calm mind brings coolness” used in daily life?'
      },
      {
        hanzi: '我也很喜欢中国书法和茶道，能学到很多传统文化。',
        pinyin:
          'Wǒ yě hěn xǐhuan Zhōngguó shūfǎ hé chádào, néng xuédào hěn duō chuántǒng wénhuà.',
        english:
          'I also love Chinese calligraphy and tea culture—they teach so much tradition.'
      }
    ],
    grammarNote: {
      zh: '四字成语常作谓语或定语，如“真是恰到好处”，可搭配副词“真是/堪称”提升文雅度。',
      en: 'Idioms like “恰到好处” often act as predicates—pair with “真是” or “堪称” for natural elegance.'
    },
    pronunciationTip: {
      zh: '注意撮口呼“绿（lǜ）”保持圆唇，不要读成“lù”；“喜欢（xǐhuan）”第二字读轻声。',
      en: 'Keep rounded lips on ü in 绿 (lǜ), not lù; pronounce 欢 as a light neutral tone in xǐhuan.'
    },
    culturalNote: {
      zh: '主人斟茶时，客人可用食指与中指轻叩桌面（“叩指礼”）表示感谢，不必打断谈话。',
      en: 'When someone pours tea for you, tapping two fingers lightly on the table (“叩指礼”) is a classic silent thank-you.'
    }
  },
  {
    id: 'course-concierge',
    titleZh: 'AI 学习顾问 · 选课与师资匹配',
    titleEn: 'AI Study Advisor · Courses & Tutors',
    level: 'HSK 1-9',
    badgeZh: '智能匹配',
    badgeEn: 'Study Advisor',
    mark: '导',
    goalZh: '告诉我你的 HSK 目标、时间安排或兴趣方向，为你匹配认证教师与课程。',
    goalEn:
      'Share your HSK target, schedule, or focus area to receive matched certified tutors and courses.',
    starterPrompt: {
      hanzi:
        '你好！我是小雅学习顾问。你现在主要想提升日常口语、准备 HSK/HSKK 考试，还是商务汉语或文化课程？',
      pinyin:
        'Nǐ hǎo! Wǒ shì Xiǎoyǎ xuéxí gùwèn. Nǐ xiànzài zhǔyào xiǎng tíshēng rìcháng kǒuyǔ, zhǔnbèi HSK/HSKK kǎoshì, háishi shāngwù Hànyǔ huò wénhuà kèchéng?',
      english:
        'Hello! I’m Xiaoya, your study advisor. Are you focusing on everyday speaking, HSK/HSKK exams, Business Chinese, or cultural courses?',
      toneMarkers: ['gùwèn (4-4)', 'rìcháng (4-2)', 'shāngwù (1-4)']
    },
    vocabulary: [
      { hanzi: '学习目标', pinyin: 'xuéxí mùbiāo', meaning: 'learning goal' },
      {
        hanzi: '发音正音',
        pinyin: 'fāyīn zhèngyīn',
        meaning: 'pronunciation coaching'
      },
      {
        hanzi: '商务谈判',
        pinyin: 'shāngwù tánpàn',
        meaning: 'business negotiation'
      },
      { hanzi: '试听课', pinyin: 'shìtīngkè', meaning: 'trial lesson' }
    ],
    suggestedReplies: [
      {
        hanzi: '我是零基础，想从拼音、四声和日常口语开始学。',
        pinyin:
          'Wǒ shì líng jīchǔ, xiǎng cóng pīnyīn, sìshēng hé rìcháng kǒuyǔ kāishǐ xué.',
        english:
          'I am a complete beginner and want to start with Pinyin, four tones, and daily speaking.'
      },
      {
        hanzi: '我想准备 HSK 4 或商务汉语 BCT 面试，每周能学两次。',
        pinyin:
          'Wǒ xiǎng zhǔnbèi HSK 4 huò shāngwù Hànyǔ BCT miànshì, měi zhōu néng xué liǎng cì.',
        english:
          'I want to prepare for HSK 4 or BCT business interviews, twice a week.'
      },
      {
        hanzi: '我想给青少年找 YCT 或 AP/IB 中文辅导老师。',
        pinyin:
          'Wǒ xiǎng gěi qīngshàonián zhǎo YCT huò AP/IB Zhōngwén fǔdǎo lǎoshī.',
        english:
          'I am looking for a YCT or AP/IB Chinese tutor for a young learner.'
      }
    ],
    grammarNote: {
      zh: '表达学习计划常用“想从……开始”与频率结构“每周……次”。',
      en: 'Express study plans with “从……开始” (start from…) and frequency “每周 X 次” (X times per week).'
    },
    pronunciationTip: {
      zh: '“零基础（líng jīchǔ）”中“零”为二声上扬，不要与四声混淆；“基础”为一声+三声。',
      en: 'In 零基础 (líng jīchǔ), keep 零 rising (2nd tone) and 基 high-level (1st tone).'
    },
    culturalNote: {
      zh: '平台所有展示教师均对齐 CTCSOL / HSK 3.0 三等九级教学框架，可在右侧直接查看并预约试听。',
      en: 'Every certified tutor aligns with CTCSOL & HSK 3.0 standards—click any recommendation card to inspect their profile.'
    }
  }
]

const VISEME_CYCLE = ['o', 'e', 'a', 'i', 'u', 'closed']

export function deriveVisemeSequence(text = '') {
  const chars = Array.from(String(text || '').trim())
  if (!chars.length) return ['o', 'a', 'e', 'i', 'u']
  const seq = []
  for (let i = 0; i < Math.min(chars.length, 18); i++) {
    const code = chars[i].charCodeAt(0)
    seq.push(VISEME_CYCLE[code % VISEME_CYCLE.length])
  }
  return seq
}

function pickConciergeMatch(message = '') {
  const text = String(message).toLowerCase()
  if (/商务|bct|会议|谈判|职场|工作|business|work|email/.test(text)) {
    return 'business-briefing'
  }
  if (/茶|诗|书|文化|成语|tea|culture|poetry/.test(text)) {
    return 'culture-tea'
  }
  if (/hsk|hskk|声调|发音|考试|tone|exam|grammar/.test(text)) {
    return 'hsk-speaking'
  }
  if (/地铁|旅游|酒店|机场|问路|travel|metro|hotel/.test(text)) {
    return 'city-metro'
  }
  if (/yct|ap|ib|少儿|青少|youth|kid/.test(text)) {
    return 'course-concierge'
  }
  return 'daily-cafe'
}

export function generateLocalDigitalHumanResponse(payload = {}) {
  const scenarioId =
    LOCAL_SCENARIOS.find((s) => s.id === payload.scenarioId)?.id || 'daily-cafe'
  const scenario =
    LOCAL_SCENARIOS.find((s) => s.id === scenarioId) || LOCAL_SCENARIOS[0]
  const rawMessage = String(payload.message || '').trim()
  const historyLen = Array.isArray(payload.history) ? payload.history.length : 0
  const turnNumber = Math.floor(historyLen / 2) + 1

  const matchedKeywords = scenario.vocabulary
    .map((v) => v.hanzi)
    .filter((word) => rawMessage.includes(word))

  let reply = {
    hanzi:
      '说得很自然！我们可以继续往下练：请试着用“请问”或“我想”再补充一个细节。',
    pinyin:
      'Shuō de hěn zìrán! Wǒmen kěyǐ jìxù wǎng xià liàn: qǐng shìzhe yòng “qǐngwèn” huò “wǒ xiǎng” zài bǔchōng yígè xìjié.',
    english:
      'Very natural! Let’s keep going—try adding one more detail using “请问” or “我想”.',
    toneMarkers: ['zìrán (4-2)', 'jìxù (4-4)', 'bǔchōng (3-1)']
  }

  let mood = 'encouraging'
  let gesture = 'nod'

  if (scenarioId === 'daily-cafe') {
    if (/乌龙|茶|绿茶|tea|oolong/i.test(rawMessage)) {
      reply = {
        hanzi:
          '有的，我们有热乌龙茶和冰乌龙茶，您想喝热的还是冰的？甜度需要少糖吗？',
        pinyin:
          'Yǒu de, wǒmen yǒu rè wūlóngchá hé bīng wūlóngchá, nín xiǎng hē rè de háishi bīng de? Tiándù xūyào shǎo táng ma?',
        english:
          'Yes, we have both hot and iced oolong tea. Would you prefer hot or iced, and would you like less sugar?',
        toneMarkers: ['yǒu (3)', 'rè (4)', 'wūlóngchá (1-2-2)', 'háishi (2-4)']
      }
    } else if (/咖啡|拿铁|美式|coffee|latte/i.test(rawMessage)) {
      reply = {
        hanzi:
          '好的，一杯拿铁马上为您现做！请问需要热的还是冰的，要少糖还是正常糖？',
        pinyin:
          'Hǎo de, yì bēi nátiě mǎshàng wèi nín xiànzuò! Qǐngwèn xūyào rè de háishi bīng de, yào shǎo táng háishi zhèngcháng táng?',
        english:
          'Great, one latte coming right up! Would you like it hot or iced, and less sugar or regular?',
        toneMarkers: ['yì bēi (4-1)', 'mǎshàng (3-4)', 'zhèngcháng (4-2)']
      }
    } else if (/多少|买单|扫码|price|pay/i.test(rawMessage)) {
      reply = {
        hanzi: '一共二十八元，支持微信、支付宝扫码，也可以刷卡。欢迎下次再来！',
        pinyin:
          'Yígòng èrshíbā yuán, zhīchí Wēixìn, Zhīfùbǎo sǎomǎ, yě kěyǐ shuākǎ. Huānyíng xiàcì zài lái!',
        english:
          'That’s 28 yuan in total. We accept WeChat Pay, Alipay, or card. Welcome back anytime!',
        toneMarkers: ['yígòng (2-4)', 'sǎomǎ (3-3→2-3)', 'xiàcì (4-4)']
      }
    }
  } else if (scenarioId === 'city-metro') {
    if (/地铁|号线|换乘|怎么走|exit|metro|line/i.test(rawMessage)) {
      reply = {
        hanzi:
          '您从 B 口出去往右走两百米就是地铁站，坐四号线坐三站，在西单换乘一号线。',
        pinyin:
          'Nín cóng B kǒu chūqù wǎng yòu zǒu liǎngbǎi mǐ jiù shì dìtiězhàn, zuò sì hào xiàn zuò sān zhàn, zài Xīdān huànchéng yī hào xiàn.',
        english:
          'Go out Exit B and walk 200 meters right to the metro. Take Line 4 for three stops and transfer to Line 1 at Xidan.',
        toneMarkers: ['wǎng yòu (3-4)', 'dìtiězhàn (4-3-4)', 'huànchéng (4-2)']
      }
    } else if (/预订|护照|房间|check|hotel|room/i.test(rawMessage)) {
      reply = {
        hanzi:
          '谢谢，已经帮您查到预订了！这是您的房卡，房间在八楼 806，早餐七点到十点。',
        pinyin:
          'Xièxie, yǐjīng bāng nín chádào yùdìng le! Zhè shì nín de fángkǎ, fángjiān zài bā lóu 806, zǎocān qī diǎn dào shí diǎn.',
        english:
          'Thank you, I found your reservation! Here is your key card—Room 806 on the 8th floor, breakfast from 7 to 10.',
        toneMarkers: ['yǐjīng (3-1)', 'yùdìng (4-4)', 'zǎocān (3-1)']
      }
    }
  } else if (scenarioId === 'business-briefing') {
    if (/汇报|进度|方案|阶段|report|progress|proposal/i.test(rawMessage)) {
      reply = {
        hanzi:
          '非常清晰！第一阶段的进度比预期提前了一周，大家对下一步方案的预算和时间节点有什么建议？',
        pinyin:
          'Fēicháng qīngxī! Dì-yī jiēduàn de jìndù bǐ yùqī tíqián le yì zhōu, dàjiā duì xià-yí-bù fāng’àn de yùsuàn hé shíjiān jiédiǎn yǒu shénme jiànyì?',
        english:
          'Very clear! Phase 1 is a week ahead of schedule. What feedback does everyone have on the budget and milestones for the next step?',
        toneMarkers: ['qīngxī (1-1)', 'yùqī (4-1)', 'jiànyì (4-4)']
      }
    } else if (/纪要|预算|周五|落实|minutes|budget/i.test(rawMessage)) {
      reply = {
        hanzi:
          '好，就按这个时间表落实。麻烦您把会议纪要抄送给双方项目负责人，我们保持同步。',
        pinyin:
          'Hǎo, jiù àn zhège shíjiānbiǎo luòshí. Máfan nín bǎ huìyì jìyào chāosòng gěi shuāngfāng xiàngmù fùzérén, wǒmen bǎochí tóngbù.',
        english:
          'Agreed—let’s finalize on this timeline. Please cc both project leads on the meeting minutes so we stay aligned.',
        toneMarkers: ['luòshí (4-2)', 'chāosòng (1-4)', 'tóngbù (2-4)']
      }
    }
  } else if (scenarioId === 'hsk-speaking') {
    if (/买|卖|声调|变调|tone|sandhi/i.test(rawMessage)) {
      reply = {
        hanzi:
          '抓得很准！“买（214）”要先降后升，“卖（51）”从最高点干脆降到底；连读“买苹果”时“买”读半三声（21）。',
        pinyin:
          'Zhuā de hěn zhǔn! “Mǎi (214)” yào xiān jiàng hòu shēng, “mài (51)” cóng zuì gāo diǎn gāncuì jiàng dào dǐ; liándú “mǎi píngguǒ” shí “mǎi” dú bàn-sānshēng (21).',
        english:
          'Spot on! “Mǎi” (214) dips then rises, while “mài” (51) drops crisply from high to low. Before another syllable like “píngguǒ”, “mǎi” uses a half-3rd tone (21).',
        toneMarkers: ['mǎi (214)', 'mài (51)', 'gāncuì (1-4)']
      }
    } else if (/不|不但|而且|bù/i.test(rawMessage)) {
      reply = {
        hanzi:
          '这句“不但……而且……”用得非常地道！注意“不但”中的“不”紧跟四声“但”，所以读二声 búdàn。',
        pinyin:
          'Zhè jù “búdàn… érqiě…” yòng de fēicháng dìdao! Zhùyì “búdàn” zhōng de “bù” jǐngēn sìshēng “dàn”, suǒyǐ dú èrshēng búdàn.',
        english:
          'That “not only… but also…” sentence sounds super natural! Remember “不” before 4th-tone “但” shifts to 2nd tone: búdàn.',
        toneMarkers: ['búdàn (2-4)', 'dìdao (4-0)', 'èrshēng (4-1)']
      }
    }
  } else if (scenarioId === 'culture-tea') {
    reply = {
      hanzi:
        '说得雅致极了！品茶讲究“色、香、味、韵”，能用“回甘”和“恰到好处”来形容，已经颇有茶客风范。',
      pinyin:
        'Shuō de yǎzhì jíle! Pǐnchá jiǎngjiu “sè, xiāng, wèi, yùn”, néng yòng “huígān” hé “qiàdào-hǎochù” lái xíngróng, yǐjīng pō yǒu chákè fēngfàn.',
      english:
        'Wonderfully eloquent! Tea appreciation values color, aroma, taste, and resonance—using “回甘” and “恰到好处” shows true connoisseur spirit.',
      toneMarkers: ['yǎzhì (3-4)', 'jiǎngjiu (3-0)', 'fēngfàn (1-4)']
    }
  } else if (scenarioId === 'course-concierge') {
    const matchedTopic = pickConciergeMatch(rawMessage)
    const matchedTeachers =
      LOCAL_TEACHER_RECS[matchedTopic] || LOCAL_TEACHER_RECS['course-concierge']
    const matchedCourses =
      LOCAL_COURSE_RECS[matchedTopic] || LOCAL_COURSE_RECS['course-concierge']

    reply = {
      hanzi: `明白了！根据你的目标，我为你精选了右侧的认证教师（如 ${matchedTeachers[0].displayName.split(' · ')[0]}）与对应课程，点击卡片即可查看详情与大纲。`,
      pinyin:
        'Míngbai le! Gēnjù nǐ de mùbiāo, wǒ wèi nǐ jīngxuǎn le yòucè de rènzhèng jiàoshī yǔ duìyìng kèchéng, diǎnjī kǎpiàn jí kě chá kàn xiángqíng yǔ dàgāng.',
      english:
        'Got it! Based on your goals, I’ve curated matched certified teachers and courses in the panel—click any card to view details and syllabus.',
      toneMarkers: ['míngbai (2-0)', 'jīngxuǎn (1-3)', 'rènzhèng (4-4)']
    }

    return {
      provider: 'local',
      scenarioId,
      reply,
      avatarState: {
        mood: 'encouraging',
        gesture: 'present',
        speakingRate: 0.88,
        visemeSequence: deriveVisemeSequence(reply.hanzi)
      },
      coaching: {
        pinyin: reply.pinyin,
        grammarNote: scenario.grammarNote,
        pronunciationTip: scenario.pronunciationTip,
        culturalNote: scenario.culturalNote,
        vocabulary: scenario.vocabulary,
        suggestedReplies: scenario.suggestedReplies,
        matchedKeywords,
        turnNumber
      },
      recommendations: {
        teachers: matchedTeachers,
        courses: matchedCourses
      }
    }
  }

  return {
    provider: 'local',
    scenarioId,
    reply,
    avatarState: {
      mood,
      gesture,
      speakingRate: 0.88,
      visemeSequence: deriveVisemeSequence(reply.hanzi)
    },
    coaching: {
      pinyin: reply.pinyin,
      grammarNote: scenario.grammarNote,
      pronunciationTip: scenario.pronunciationTip,
      culturalNote: scenario.culturalNote,
      vocabulary: scenario.vocabulary,
      suggestedReplies: scenario.suggestedReplies,
      matchedKeywords,
      turnNumber
    },
    recommendations: {
      teachers:
        LOCAL_TEACHER_RECS[scenarioId] || LOCAL_TEACHER_RECS['daily-cafe'],
      courses: LOCAL_COURSE_RECS[scenarioId] || LOCAL_COURSE_RECS['daily-cafe']
    }
  }
}

function normalizeScenario(remote) {
  const localMatch =
    LOCAL_SCENARIOS.find((s) => s.id === remote?.id) || LOCAL_SCENARIOS[0]
  return {
    ...localMatch,
    ...remote,
    mark: remote?.mark || localMatch.mark,
    badgeZh: remote?.badgeZh || localMatch.badgeZh,
    badgeEn: remote?.badgeEn || localMatch.badgeEn,
    goalZh: remote?.goalZh || remote?.subtitleZh || localMatch.goalZh,
    goalEn: remote?.goalEn || remote?.subtitleEn || localMatch.goalEn,
    starterPrompt:
      remote?.starterPrompt || remote?.openingLine || localMatch.starterPrompt,
    suggestedReplies:
      Array.isArray(remote?.suggestedReplies) && remote.suggestedReplies.length
        ? remote.suggestedReplies
        : Array.isArray(remote?.starterPrompts) && remote.starterPrompts.length
          ? remote.starterPrompts
          : localMatch.suggestedReplies
  }
}

export async function getDigitalHumanScenarios() {
  try {
    const response = await request({
      method: 'GET',
      url: '/digital-human/scenarios',
      suppressGlobalError: true
    })
    const data = response?.data?.data
    if (Array.isArray(data?.scenarios) && data.scenarios.length > 0) {
      return {
        scenarios: data.scenarios.map(normalizeScenario),
        personas:
          Array.isArray(data.personas) && data.personas.length > 0
            ? data.personas
            : LOCAL_PERSONAS
      }
    }
  } catch {
    // Graceful local fallback when offline or API disabled
  }

  return {
    scenarios: LOCAL_SCENARIOS,
    personas: LOCAL_PERSONAS
  }
}

export async function sendDigitalHumanTurn(payload) {
  try {
    const response = await request({
      method: 'POST',
      url: '/digital-human/respond',
      data: payload,
      suppressGlobalError: true
    })
    const data = response?.data?.data
    if (data?.reply?.hanzi) {
      return data
    }
  } catch {
    // Graceful local fallback when offline or external API is unconfigured
  }

  return generateLocalDigitalHumanResponse(payload)
}
