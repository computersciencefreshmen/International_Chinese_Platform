import {
  SIMULATED_COURSES,
  SIMULATED_TEACHERS
} from '../data/simulated-catalog.js'

const MAX_EXTERNAL_BYTES = 128 * 1024
const VALID_MOODS = new Set([
  'ready',
  'listening',
  'thinking',
  'speaking',
  'encouraging'
])
const VALID_GESTURES = new Set([
  'nod',
  'welcome',
  'explain',
  'present',
  'listen'
])

export const DIGITAL_HUMAN_PERSONAS = Object.freeze([
  Object.freeze({
    id: 'xiaoya',
    nameZh: '小雅老师',
    nameEn: 'Teacher Xiaoya',
    roleZh: '国际中文数字人主讲导师 · 语音与情景教练',
    roleEn: 'Lead Digital Mandarin Tutor · Phonetics & Scenario Coach',
    voiceRateDefault: 0.88,
    accent: 'Standard Beijing Mandarin (一级甲等)',
    avatarTheme: 'jade'
  }),
  Object.freeze({
    id: 'siyuan-ai',
    nameZh: '思远顾问',
    nameEn: 'Advisor Siyuan',
    roleZh: '商务汉语与跨文化谈判数字人顾问',
    roleEn: 'Business Chinese (BCT) & Executive Communication Coach',
    voiceRateDefault: 0.92,
    accent: 'Standard Mandarin',
    avatarTheme: 'ink'
  }),
  Object.freeze({
    id: 'zimo-ai',
    nameZh: '子墨先生',
    nameEn: 'Mentor Zimo',
    roleZh: '茶礼美学与成语雅言数字人导师',
    roleEn: 'Cultural Heritage, Tea Ceremony & Chengyu Mentor',
    voiceRateDefault: 0.84,
    accent: 'Standard Beijing Mandarin',
    avatarTheme: 'gold'
  })
])

export const DIGITAL_HUMAN_SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'daily-cafe',
    titleZh: '茶馆与咖啡馆点单',
    titleEn: 'Daily Mandarin & Tea/Café Ordering',
    subtitleZh: '练习饮品点单、冷热甜度偏好与礼貌结账（HSK 1–2）',
    subtitleEn:
      'Practice drink orders, ice/sugar customization, and polite checkout (HSK 1–2).',
    level: 'HSK 1-2',
    personaId: 'xiaoya',
    keywords: Object.freeze(['乌龙茶', '热', '冰', '少糖', '买单', '推荐']),
    openingLine: Object.freeze({
      hanzi: '欢迎光临！我是小雅，今天你想喝点儿什么茶或者咖啡？',
      pinyin:
        'Huānyíng guānglín! Wǒ shì Xiǎoyǎ, jīntiān nǐ xiǎng hē diǎnr shénme chá huòzhě kāfēi?',
      english:
        'Welcome! I am Xiaoya. What kind of tea or coffee would you like to drink today?',
      toneMarkers: Object.freeze([
        'huānyíng (1-2)',
        'chá (2)',
        'kāfēi (1-1)',
        'shénme (2-0)'
      ])
    }),
    starterPrompts: Object.freeze([
      {
        hanzi: '你好，请问这里有乌龙茶吗？',
        pinyin: 'Nǐ hǎo, qǐngwèn zhèlǐ yǒu wūlóngchá ma?',
        english: 'Hello, do you have oolong tea here?'
      },
      {
        hanzi: '我要一杯冰美式咖啡，少糖，谢谢。',
        pinyin: 'Wǒ yào yì bēi bīng Měishì kāfēi, shǎo táng, xièxie.',
        english: 'I would like an iced Americano, less sugar, thank you.'
      },
      {
        hanzi: '请问你们有什么招牌推荐？',
        pinyin: 'Qǐngwèn nǐmen yǒu shénme zhāopái tuījiàn?',
        english: 'Excuse me, what signature drinks do you recommend?'
      }
    ]),
    recommendedTeacherIds: Object.freeze([
      '11111111-1111-4111-8111-111111111003',
      '11111111-1111-4111-8111-111111111007'
    ]),
    recommendedCourseIds: Object.freeze([
      '22222222-2222-4222-8222-222222222001',
      '22222222-2222-4222-8222-222222222002'
    ])
  }),
  Object.freeze({
    id: 'city-metro',
    titleZh: '城市地铁换乘与酒店入住',
    titleEn: 'City Transit & Hotel Check-in',
    subtitleZh: '模拟地铁问路、出口确认、高铁改签与酒店前台办理（HSK 2）',
    subtitleEn:
      'Practice metro transfers, station exits, rail bookings, and hotel check-in (HSK 2).',
    level: 'HSK 2',
    personaId: 'xiaoya',
    keywords: Object.freeze(['地铁', '换乘', '出口', '酒店', '入住', '高铁']),
    openingLine: Object.freeze({
      hanzi: '你好！这里是中国城市出行服务台，你要去地铁站还是办理酒店入住？',
      pinyin:
        'Nǐ hǎo! Zhèlǐ shì Zhōngguó chéngshì chūxíng fúwùtái, nǐ yào qù dìtiězhàn háishi bànlǐ jiǔdiàn rùzhù?',
      english:
        'Hello! Welcome to the city transit desk. Are you heading to the metro or checking into a hotel?',
      toneMarkers: Object.freeze([
        'dìtiězhàn (4-3-4)',
        'háishi (2-4)',
        'jiǔdiàn (3-4)',
        'rùzhù (4-4)'
      ])
    }),
    starterPrompts: Object.freeze([
      {
        hanzi: '请问去国贸站怎么换乘二号线？',
        pinyin: 'Qǐngwèn qù Guómào zhàn zěnme huànchéng Èr hào xiàn?',
        english: 'Excuse me, how do I transfer to Line 2 for Guomao Station?'
      },
      {
        hanzi: '你好，我预订了今晚的大床房，想办理入住。',
        pinyin:
          'Nǐ hǎo, wǒ yùdìng le jīnwǎn de dàchuángfáng, xiǎng bànlǐ rùzhù.',
        english:
          'Hello, I booked a king room for tonight and would like to check in.'
      },
      {
        hanzi: '请问最近的出口从哪里走？',
        pinyin: 'Qǐngwèn zuìjìn de chūkǒu cóng nǎlǐ zǒu?',
        english: 'Excuse me, which way to the nearest exit?'
      }
    ]),
    recommendedTeacherIds: Object.freeze([
      '11111111-1111-4111-8111-111111111007',
      '11111111-1111-4111-8111-111111111003'
    ]),
    recommendedCourseIds: Object.freeze([
      '22222222-2222-4222-8222-222222222004',
      '22222222-2222-4222-8222-222222222002'
    ])
  }),
  Object.freeze({
    id: 'business-briefing',
    titleZh: '商务会议与 BCT 谈判',
    titleEn: 'Executive Business Chinese & BCT Negotiation',
    subtitleZh: '演练项目进度汇报、报价磋商、礼貌异议与邮件跟进（HSK 4–5）',
    subtitleEn:
      'Rehearse project briefings, BCT pricing negotiations, and diplomatic pushback (HSK 4–5).',
    level: 'HSK 4-5',
    personaId: 'siyuan-ai',
    keywords: Object.freeze(['报价', '交期', '合作', '方案', '预算', '会议']),
    openingLine: Object.freeze({
      hanzi:
        '陈总您好，感谢拨冗参会。关于本季度的合作方案与报价，贵方有哪些重点关注？',
      pinyin:
        'Chén zǒng nín hǎo, gǎnxiè bōrǒng cānhuì. Guānyú běn jìdù de hézuò fāng’àn yǔ bàojià, guìfāng yǒu nǎxiē zhòngdiǎn guānzhù?',
      english:
        'Good day. Thank you for making time to meet. Regarding this quarter’s proposal and quote, what priorities does your side have?',
      toneMarkers: Object.freeze([
        'bōrǒng (1-3)',
        'hézuò (2-4)',
        'bàojià (4-4)',
        'guìfāng (4-1)'
      ])
    }),
    starterPrompts: Object.freeze([
      {
        hanzi: '我们对方案整体很认可，不过交期能否提前两周？',
        pinyin:
          'Wǒmen duì fāng’àn zhěngtǐ hěn rènkě, búguò jiāoqī néngfǒu tíqián liǎng zhōu?',
        english:
          'We appreciate the proposal overall, though could the delivery timeline move up by two weeks?'
      },
      {
        hanzi: '如果采购量达到两千套，报价可以优惠多少？',
        pinyin:
          'Rúguǒ cǎigòuliàng dádào liǎng qiān tào, bàojià kěyǐ yōuhuì duōshao?',
        english:
          'If order volume reaches 2,000 units, what discount can you offer on the quote?'
      },
      {
        hanzi: '请会后把最新预算表发到我的邮箱。',
        pinyin: 'Qǐng huìhòu bǎ zuìxīn yùsuànbiǎo fā dào wǒ de yóuxiāng.',
        english:
          'Please send the updated budget sheet to my email after the meeting.'
      }
    ]),
    recommendedTeacherIds: Object.freeze([
      '11111111-1111-4111-8111-111111111002',
      '11111111-1111-4111-8111-111111111001'
    ]),
    recommendedCourseIds: Object.freeze([
      '22222222-2222-4222-8222-222222222007',
      '22222222-2222-4222-8222-222222222008'
    ])
  }),
  Object.freeze({
    id: 'hsk-speaking',
    titleZh: 'HSKK 口语与声调纠偏诊所',
    titleEn: 'HSKK Speaking & Tone Contrast Clinic',
    subtitleZh:
      '专项突破三声连读、一/不变调、轻声儿化与看图流利表达（HSK 3–4）',
    subtitleEn:
      'Targeted drills for 3rd-tone sandhi, yī/bù shifts, neutral tones, and HSKK responses (HSK 3–4).',
    level: 'HSK 3-4',
    personaId: 'xiaoya',
    keywords: Object.freeze(['声调', '三声', '变调', '轻声', '流利', '看法']),
    openingLine: Object.freeze({
      hanzi:
        '我们开始今天的声调与 HSKK 口语微训练吧！请试着朗读“你好，我很好”，或者用“因为……所以……”造一个句子。',
      pinyin:
        'Wǒmen kāishǐ jīntiān de shēngdiào yǔ HSKK kǒuyǔ wēi xùnliàn ba! Qǐng shìzhe lǎngdú “Nǐ hǎo, wǒ hěn hǎo”, huòzhě yòng “yīnwèi... suǒyǐ...” zào yí gè jùzi.',
      english:
        'Let’s begin today’s tone & HSKK micro-clinic! Try reading “Nǐ hǎo, wǒ hěn hǎo” aloud or build a sentence using “yīnwèi... suǒyǐ...”.',
      toneMarkers: Object.freeze([
        'ní hǎo (2-3 sandhi)',
        'wǒ hén hǎo (3-2-3)',
        'yīnwèi (1-4)',
        'suǒyǐ (3-3→2-3)'
      ])
    }),
    starterPrompts: Object.freeze([
      {
        hanzi: '我觉得每天跟读十分钟，声调会自然很多。',
        pinyin:
          'Wǒ juéde měitiān gēndú shí fēnzhōng, shēngdiào huì zìrán hěn duō.',
        english:
          'I think shadowing for ten minutes every day makes tones much more natural.'
      },
      {
        hanzi: '因为我喜欢旅行，所以想把中文口语练流利。',
        pinyin:
          'Yīnwèi wǒ xǐhuan lǚxíng, suǒyǐ xiǎng bǎ Zhōngwén kǒuyǔ liàn liúlì.',
        english:
          'Because I love traveling, I want to make my spoken Chinese fluent.'
      },
      {
        hanzi: '请问“一”和“不”在什么情况下会变调？',
        pinyin: 'Qǐngwèn “yī” hé “bù” zài shénme qíngkuàng xià huì biàndiào?',
        english: 'Excuse me, in what situations do “yī” and “bù” change tones?'
      }
    ]),
    recommendedTeacherIds: Object.freeze([
      '11111111-1111-4111-8111-111111111006',
      '11111111-1111-4111-8111-111111111001'
    ]),
    recommendedCourseIds: Object.freeze([
      '22222222-2222-4222-8222-222222222006',
      '22222222-2222-4222-8222-222222222005'
    ])
  }),
  Object.freeze({
    id: 'culture-tea',
    titleZh: '中国茶礼与古典成语雅言',
    titleEn: 'Chinese Tea Ceremony & Classical Idioms',
    subtitleZh: '品茗六大茶类、叩指茶礼与生活高频四字成语语用（HSK 4–6）',
    subtitleEn:
      'Discuss China’s six tea categories, tea hospitality etiquette, and living chengyu idioms (HSK 4–6).',
    level: 'HSK 4-6',
    personaId: 'zimo-ai',
    keywords: Object.freeze(['茶', '龙井', '普洱', '成语', '文化', '礼仪']),
    openingLine: Object.freeze({
      hanzi:
        '茶席已备好，请坐。今天我沏了一壶明前龙井，你平时偏好清香的绿茶，还是醇厚的普洱？',
      pinyin:
        'Cháxí yǐ bèi hǎo, qǐng zuò. Jīntiān wǒ qī le yì hú Míngqián Lóngjǐng, nǐ píngshí piānhào qīngxiāng de lǜchá, háishi chúnhòu de Pǔ’ěr?',
      english:
        'The tea table is ready—please have a seat. Today I brewed pre-Qingming Longjing. Do you prefer fragrant green tea or mellow Pu-erh?',
      toneMarkers: Object.freeze([
        'Míngqián (2-2)',
        'Lóngjǐng (2-3)',
        'qīngxiāng (1-1)',
        'chúnhòu (2-4)'
      ])
    }),
    starterPrompts: Object.freeze([
      {
        hanzi: '我喜欢清香回甘的龙井，喝完让人心旷神怡。',
        pinyin:
          'Wǒ xǐhuan qīngxiāng huígān de Lóngjǐng, hē wán ràng rén xīnkuàng-shényí.',
        english:
          'I enjoy fragrant Longjing with a sweet aftertaste; it feels refreshing and serene.'
      },
      {
        hanzi: '别人帮我倒茶时，用手指轻敲桌面是什么意思？',
        pinyin:
          'Biérén bāng wǒ dào chá shí, yòng shǒuzhǐ qīng qiāo zhuōmiàn shì shénme yìsi?',
        english:
          'What does lightly tapping the table with your fingers mean when someone pours tea for you?'
      },
      {
        hanzi: '我想学几个在日常聊天里用得上的成语。',
        pinyin:
          'Wǒ xiǎng xué jǐ gè zài rìcháng liáotiān lǐ yòng de shàng de chéngyǔ.',
        english:
          'I want to learn a few idioms that are genuinely useful in everyday conversation.'
      }
    ]),
    recommendedTeacherIds: Object.freeze([
      '11111111-1111-4111-8111-111111111004',
      '11111111-1111-4111-8111-111111111008'
    ]),
    recommendedCourseIds: Object.freeze([
      '22222222-2222-4222-8222-222222222009',
      '22222222-2222-4222-8222-222222222010'
    ])
  }),
  Object.freeze({
    id: 'course-concierge',
    titleZh: 'AI 学习顾问：精准匹配课程与认证教师',
    titleEn: 'AI Study Advisor — Match Courses & Certified Teachers',
    subtitleZh:
      '告诉我你的中文水平、学习目标或考试计划，立即为你定制路线与导师推荐',
    subtitleEn:
      'Share your current level, goals, or exam timeline for tailored course & CTCSOL teacher matches.',
    level: 'All Levels',
    personaId: 'xiaoya',
    keywords: Object.freeze([
      '零基础',
      'HSK',
      '商务',
      '口语',
      '考试',
      '文化',
      '旅游'
    ]),
    openingLine: Object.freeze({
      hanzi:
        '你好！我是你的专属中文学习规划师。告诉我你目前的水平和目标（例如零基础拼音、HSK 备考、商务谈判或 AP/IB），我帮你匹配最合适的课程和认证老师。',
      pinyin:
        'Nǐ hǎo! Wǒ shì nǐ de zhuānshǔ Zhōngwén xuéxí guīhuàshī. Gàosu wǒ nǐ mùqián de shuǐpíng hé mùbiāo, wǒ bāng nǐ pǐpèi zuì héshì de kèchéng hé rènzhèng lǎoshī.',
      english:
        'Hello! I am your Mandarin study advisor. Share your current level and goals—such as Pinyin basics, HSK prep, Business Chinese, or AP/IB—and I will match courses and certified tutors.',
      toneMarkers: Object.freeze([
        'guīhuàshī (1-4-1)',
        'shuǐpíng (3-2)',
        'pǐpèi (3-4)',
        'rènzhèng (4-4)'
      ])
    }),
    starterPrompts: Object.freeze([
      {
        hanzi: '我是零基础，想先学会拼音和日常点餐问路。',
        pinyin:
          'Wǒ shì líng jīchǔ, xiǎng xiān xuéhuì pīnyīn hé rìcháng diǎncān wènlù.',
        english:
          'I am a complete beginner and want to learn Pinyin and everyday ordering/directions first.'
      },
      {
        hanzi: '我目前 HSK 3 水平，想准备商务会议和 BCT 谈判。',
        pinyin:
          'Wǒ mùqián HSK sān shuǐpíng, xiǎng zhǔnbèi shāngwù huìyì hé BCT tánpàn.',
        english:
          'I am around HSK 3 and want to prepare for business meetings and BCT negotiations.'
      },
      {
        hanzi: '我想找一位老师帮孩子准备 AP 中文或 YCT 课程。',
        pinyin:
          'Wǒ xiǎng zhǎo yí wèi lǎoshī bāng háizi zhǔnbèi AP Zhōngwén huò YCT kèchéng.',
        english:
          'I am looking for a teacher to help my child prepare for AP Chinese or YCT.'
      }
    ]),
    recommendedTeacherIds: Object.freeze([
      '11111111-1111-4111-8111-111111111001',
      '11111111-1111-4111-8111-111111111002',
      '11111111-1111-4111-8111-111111111003'
    ]),
    recommendedCourseIds: Object.freeze([
      '22222222-2222-4222-8222-222222222001',
      '22222222-2222-4222-8222-222222222005',
      '22222222-2222-4222-8222-222222222007'
    ])
  })
])

const SCENARIO_MAP = Object.freeze(
  Object.fromEntries(
    DIGITAL_HUMAN_SCENARIOS.map((scenario) => [scenario.id, scenario])
  )
)

const TEACHER_BY_ID = Object.freeze(
  Object.fromEntries(SIMULATED_TEACHERS.map((teacher) => [teacher.id, teacher]))
)

const COURSE_BY_ID = Object.freeze(
  Object.fromEntries(SIMULATED_COURSES.map((course) => [course.id, course]))
)

function buildVisemeSequence(text) {
  const source = String(text ?? '').toLowerCase()
  const vowels = ['a', 'o', 'e', 'i', 'u']
  const sequence = []

  for (const ch of source) {
    if ('aāáǎà'.includes(ch)) sequence.push('a')
    else if ('oōóǒò'.includes(ch)) sequence.push('o')
    else if ('eēéěè'.includes(ch)) sequence.push('e')
    else if ('iīíǐì'.includes(ch)) sequence.push('i')
    else if ('uūúǔùüǖǘǚǜ'.includes(ch)) sequence.push('u')
    if (sequence.length >= 16) break
  }

  if (sequence.length < 4) {
    return ['o', 'e', 'a', 'i', 'u', 'o']
  }
  return sequence.filter((item) => vowels.includes(item))
}

function summarizeTeacher(teacher) {
  return {
    id: teacher.id,
    displayName: teacher.displayName,
    title: teacher.title,
    school: teacher.school,
    avatarUrl: teacher.avatarUrl,
    rating: teacher.rating,
    hourlyRateCents: teacher.hourlyRateCents,
    specialties: teacher.specialties,
    isSimulated: true
  }
}

function summarizeCourse(course) {
  return {
    id: course.id,
    title: course.title,
    level: course.level,
    category: course.category,
    hskLevel: course.hskLevel,
    coverUrl: course.coverUrl,
    durationMinutes: course.durationMinutes,
    priceCents: course.priceCents,
    teacher: course.teacher,
    isSimulated: true
  }
}

function pickRecommendations(scenario, message) {
  const text = String(message ?? '').toLowerCase()
  let teacherIds = [...scenario.recommendedTeacherIds]
  let courseIds = [...scenario.recommendedCourseIds]

  if (/(商务|bct|谈判|会议|汇报|邮件|business|executive|meeting)/i.test(text)) {
    teacherIds = [
      '11111111-1111-4111-8111-111111111002',
      '11111111-1111-4111-8111-111111111001'
    ]
    courseIds = [
      '22222222-2222-4222-8222-222222222007',
      '22222222-2222-4222-8222-222222222008'
    ]
  } else if (/(零基础|拼音|声调|beginner|pinyin|tone)/i.test(text)) {
    teacherIds = [
      '11111111-1111-4111-8111-111111111003',
      '11111111-1111-4111-8111-111111111006'
    ]
    courseIds = [
      '22222222-2222-4222-8222-222222222001',
      '22222222-2222-4222-8222-222222222002'
    ]
  } else if (/(ap|ib|yct|孩子|少儿|青少年|teen|youth|exam)/i.test(text)) {
    teacherIds = [
      '11111111-1111-4111-8111-111111111005',
      '11111111-1111-4111-8111-111111111001'
    ]
    courseIds = [
      '22222222-2222-4222-8222-222222222011',
      '22222222-2222-4222-8222-222222222012'
    ]
  } else if (/(茶|诗词|书法|成语|tea|poetry|culture|idiom)/i.test(text)) {
    teacherIds = [
      '11111111-1111-4111-8111-111111111004',
      '11111111-1111-4111-8111-111111111008'
    ]
    courseIds = [
      '22222222-2222-4222-8222-222222222009',
      '22222222-2222-4222-8222-222222222010'
    ]
  } else if (
    /(旅游|高铁|美食|菜|酒店|地铁|travel|food|hotel|metro)/i.test(text)
  ) {
    teacherIds = [
      '11111111-1111-4111-8111-111111111007',
      '11111111-1111-4111-8111-111111111003'
    ]
    courseIds = [
      '22222222-2222-4222-8222-222222222004',
      '22222222-2222-4222-8222-222222222002'
    ]
  } else if (
    /(hsk\s*[56789]|学术|科技|论文|academic|research|advanced)/i.test(text)
  ) {
    teacherIds = [
      '11111111-1111-4111-8111-111111111008',
      '11111111-1111-4111-8111-111111111004'
    ]
    courseIds = [
      '22222222-2222-4222-8222-222222222013',
      '22222222-2222-4222-8222-222222222014'
    ]
  } else if (/(hskk|口语|hsk)/i.test(text)) {
    teacherIds = [
      '11111111-1111-4111-8111-111111111001',
      '11111111-1111-4111-8111-111111111006'
    ]
    courseIds = [
      '22222222-2222-4222-8222-222222222005',
      '22222222-2222-4222-8222-222222222006'
    ]
  }

  return {
    teachers: teacherIds
      .map((id) => TEACHER_BY_ID[id])
      .filter(Boolean)
      .map(summarizeTeacher),
    courses: courseIds
      .map((id) => COURSE_BY_ID[id])
      .filter(Boolean)
      .map(summarizeCourse)
  }
}

function buildGrammarNote(message, scenarioId) {
  const trimmed = String(message ?? '').trim()
  const hasPolite = /(请问|麻烦|您好|你好|谢谢|感谢|拨冗)/.test(trimmed)
  const hasConnector = /(因为|所以|虽然|但是|不过|如果|然后)/.test(trimmed)
  const hasQuestion = /[吗呢？?]$/.test(trimmed)

  if (scenarioId === 'business-briefing') {
    return hasConnector
      ? {
          zh: '你自然使用了转折或条件连接词，让商务诉求更委婉、留有协商空间。',
          en: 'You used a diplomatic transition or conditional frame, preserving collaborative tone in negotiation.'
        }
      : {
          zh: '商务沟通建议用“关于……，不过能否……”先肯定对方再提出调整诉求。',
          en: 'In executive Chinese, soften requests by pairing appreciation with “不过能否…” (however, could we…).'
        }
  }

  if (!hasPolite) {
    return {
      zh: '小提示：在请求前加上“请问……”或“麻烦您……”会让对话更地道礼貌。',
      en: 'Tip: Opening with “请问…” (Excuse me, may I ask) or “麻烦您…” sounds naturally courteous.'
    }
  }

  if (!hasConnector && trimmed.length >= 8) {
    return {
      zh: '礼貌开场非常自然！下一步可以尝试用“因为……所以……”或“不过……”补充原因。',
      en: 'Great polite opener! Next, try linking reasons or preferences with “因为…所以…” or “不过…”.'
    }
  }

  if (hasQuestion) {
    return {
      zh: '疑问句语序准确！中文是非问句只需在陈述句末尾加“吗”，无需调换主谓语序。',
      en: 'Clean question word order! Mandarin yes/no questions simply append “吗 (ma)” without inverting subject and verb.'
    }
  }

  return {
    zh: '主谓宾与时间/地点状语语序流畅，继续保持完整句输出。',
    en: 'Clear Subject–Verb–Object word order. Keep building complete multi-clause turns.'
  }
}

function createTurnResponse({
  scenario,
  message,
  turnNumber,
  reply,
  mood = 'encouraging',
  gesture = 'nod',
  speakingRate = 0.88,
  pronunciationTip,
  culturalNote,
  vocabulary,
  suggestedReplies
}) {
  const matchedKeywords = scenario.keywords.filter((kw) =>
    message.toLowerCase().includes(kw.toLowerCase())
  )
  const recommendations = pickRecommendations(scenario, message)

  return {
    provider: 'local',
    scenarioId: scenario.id,
    reply,
    avatarState: {
      mood: VALID_MOODS.has(mood) ? mood : 'encouraging',
      gesture: VALID_GESTURES.has(gesture) ? gesture : 'nod',
      speakingRate,
      visemeSequence: buildVisemeSequence(reply.pinyin || reply.hanzi)
    },
    coaching: {
      pinyin: reply.pinyin,
      grammarNote: buildGrammarNote(message, scenario.id),
      pronunciationTip,
      culturalNote,
      vocabulary,
      suggestedReplies,
      matchedKeywords,
      turnNumber
    },
    recommendations
  }
}

function generateLocalScenarioTurn({ scenario, message, turnNumber }) {
  const text = message.trim()

  if (scenario.id === 'daily-cafe') {
    if (/(买单|结账|多少钱|pay|bill|price|how much)/i.test(text)) {
      return createTurnResponse({
        scenario,
        message: text,
        turnNumber,
        mood: 'encouraging',
        gesture: 'present',
        reply: {
          hanzi: '一共二十八块钱，您用微信还是支付宝扫码都可以。',
          pinyin:
            'Yígòng èrshíbā kuài qián, nín yòng Wēixìn háishi Zhīfùbǎo sǎomǎ dōu kěyǐ.',
          english:
            'That comes to 28 yuan in total. You can scan with either WeChat Pay or Alipay.',
          toneMarkers: ['yígòng (1→2-4)', 'kuài qián (4-2)', 'sǎomǎ (3-3→2-3)']
        },
        pronunciationTip: {
          zh: '“一共”中的“一”在四声字前读二声 yígòng；“扫码”两个三声相连，前字变二声 sáo mǎ。',
          en: '“一 (yī)” shifts to 2nd tone yígòng before a 4th-tone syllable; “扫码 (sǎomǎ)” undergoes 3rd-tone sandhi to sáo mǎ.'
        },
        culturalNote: {
          zh: '在中国茶饮店通常说“买单”或“结账”，而且移动扫码支付比现金更常见。',
          en: 'In China, “买单 (mǎidān)” or “结账 (jiézhàng)” are natural for paying the bill, usually via QR scan.'
        },
        vocabulary: [
          { hanzi: '一共', pinyin: 'yígòng', meaning: 'altogether / in total' },
          { hanzi: '扫码', pinyin: 'sǎomǎ', meaning: 'scan a QR code' },
          { hanzi: '买单', pinyin: 'mǎidān', meaning: 'pay the bill' }
        ],
        suggestedReplies: [
          {
            hanzi: '好的，我用支付宝扫码，请问需要小票吗？',
            pinyin:
              'Hǎo de, wǒ yòng Zhīfùbǎo sǎomǎ, qǐngwèn xūyào xiǎopiào ma?',
            english: 'Okay, I will scan with Alipay. Do I need a receipt?'
          },
          {
            hanzi: '谢谢！请问洗手间在哪个方向？',
            pinyin: 'Xièxie! Qǐngwèn xǐshǒujiān zài nǎge fāngxiàng?',
            english: 'Thank you! Which direction is the restroom?'
          },
          {
            hanzi: '请帮我打包带走，谢谢您！',
            pinyin: 'Qǐng bāng wǒ dǎbāo dài zǒu, xièxie nín!',
            english: 'Please pack it to go for me, thank you!'
          }
        ]
      })
    }

    if (/(热|冰|少糖|微糖|去冰|hot|iced|sugar)/i.test(text)) {
      return createTurnResponse({
        scenario,
        message: text,
        turnNumber,
        mood: 'speaking',
        gesture: 'nod',
        reply: {
          hanzi:
            '好的，一杯少糖乌龙茶马上为您现泡，请稍等三分钟。需要打包带走吗？',
          pinyin:
            'Hǎo de, yì bēi shǎo táng wūlóngchá mǎshàng wèi nín xiànpào, qǐng shāoděng sān fēnzhōng. Xūyào dǎbāo dài zǒu ma?',
          english:
            'Got it—one less-sugar oolong tea freshly brewed for you, please wait three minutes. Would you like it to go?',
          toneMarkers: ['yì bēi (4-1)', 'shǎo táng (3-2)', 'dǎbāo (3-1)']
        },
        pronunciationTip: {
          zh: '“一杯”里的“一”在一声前变读四声 yì bēi；“打包”要清晰区分三声降升调与一声高平调（55）。',
          en: '“一” becomes 4th tone yì before 1st-tone bēi. Contrast the dipping 3rd tone (214) in dǎ with level 1st tone (55) in bāo.'
        },
        culturalNote: {
          zh: '中国点茶饮常可精准选择甜度（无糖/三分糖/五分糖/七分糖）与冰量（去冰/少冰/正常冰）。',
          en: 'Chinese tea shops let you specify exact sweetness (三分糖 30%, 五分糖 50%) and ice level (去冰 no ice, 少冰 less ice).'
        },
        vocabulary: [
          { hanzi: '少糖', pinyin: 'shǎo táng', meaning: 'less sugar' },
          { hanzi: '现泡', pinyin: 'xiànpào', meaning: 'freshly brewed' },
          { hanzi: '打包', pinyin: 'dǎbāo', meaning: 'pack to go / takeout' }
        ],
        suggestedReplies: [
          {
            hanzi: '我在这里喝，请问一共多少钱？',
            pinyin: 'Wǒ zài zhèlǐ hē, qǐngwèn yígòng duōshao qián?',
            english: 'I will drink it here. How much is it altogether?'
          },
          {
            hanzi: '麻烦帮我打包，我想边走边喝。',
            pinyin: 'Máfan bāng wǒ dǎbāo, wǒ xiǎng biān zǒu biān hē.',
            english: 'Please pack it to go—I want to drink as I walk.'
          },
          {
            hanzi: '请问还可以再加一份燕麦奶吗？',
            pinyin: 'Qǐngwèn hái kěyǐ zài jiā yí fèn yànmàinǎi ma?',
            english: 'Could I also add a portion of oat milk?'
          }
        ]
      })
    }

    return createTurnResponse({
      scenario,
      message: text,
      turnNumber,
      mood: 'encouraging',
      gesture: 'explain',
      reply: {
        hanzi:
          '有的！我们今天有炭焙热乌龙茶和冷萃桂花乌龙，都很受欢迎。您想喝热的还是冰的，甜度需要少糖吗？',
        pinyin:
          'Yǒu de! Wǒmen jīntiān yǒu tànbèi rè wūlóngchá hé lěngcuì guìhuā wūlóng, dōu hěn shòu huānyíng. Nín xiǎng hē rè de háishi bīng de, tiándù xūyào shǎo táng ma?',
        english:
          'Yes, we do! Today we have roasted hot oolong and cold-brew osmanthus oolong, both very popular. Would you like hot or iced, and less sugar?',
        toneMarkers: [
          'yǒu de (3-0)',
          'wūlóngchá (1-2-2)',
          'rè de (4-0)',
          'háishi (2-4)'
        ]
      },
      pronunciationTip: {
        zh: '注意“乌龙茶 wūlóngchá”是一声+二声+二声的组合；句尾“热的/冰的”的“的 de”读轻声，短而轻。',
        en: 'Keep “wū-lóng-chá” distinct (1-2-2). The trailing “de” in “rè de / bīng de” is a light neutral tone.'
      },
      culturalNote: {
        zh: '用“……还是……？”（A or B?）来询问选择，是生活汉语中最常用的礼貌确认句型。',
        en: 'Asking with “…还是…?” (A or B?) is the standard Mandarin pattern for offering choices politely.'
      },
      vocabulary: [
        { hanzi: '乌龙茶', pinyin: 'wūlóngchá', meaning: 'oolong tea' },
        { hanzi: '还是', pinyin: 'háishi', meaning: 'or (in questions)' },
        { hanzi: '桂花', pinyin: 'guìhuā', meaning: 'sweet osmanthus' }
      ],
      suggestedReplies: [
        {
          hanzi: '我要一杯热乌龙茶，少糖，谢谢。',
          pinyin: 'Wǒ yào yì bēi rè wūlóngchá, shǎo táng, xièxie.',
          english: 'I would like a cup of hot oolong tea, less sugar, thanks.'
        },
        {
          hanzi: '我试试冷萃桂花乌龙，去冰，谢谢！',
          pinyin: 'Wǒ shìshi lěngcuì guìhuā wūlóng, qù bīng, xièxie!',
          english: 'I will try the cold-brew osmanthus oolong, no ice, please!'
        },
        {
          hanzi: '请问这杯多少钱？我可以买单了吗？',
          pinyin: 'Qǐngwèn zhè bēi duōshao qián? Wǒ kěyǐ mǎidān le ma?',
          english: 'How much is this cup? May I pay the bill now?'
        }
      ]
    })
  }

  if (scenario.id === 'city-metro') {
    if (/(酒店|入住|大床|护照|房|hotel|check)/i.test(text)) {
      return createTurnResponse({
        scenario,
        message: text,
        turnNumber,
        mood: 'speaking',
        gesture: 'welcome',
        reply: {
          hanzi:
            '好的，请出示一下您的护照。您的房间在十二楼，含双早，房卡在这里，电梯就在右手边。',
          pinyin:
            'Hǎo de, qǐng chūshì yíxià nín de hùzhào. Nín de fángjiān zài shí’èr lóu, hán shuāng zǎo, fángkǎ zài zhèlǐ, diàntī jiù zài yòushǒubiān.',
          english:
            'Certainly, please show your passport. Your room is on the 12th floor with breakfast for two included. Here is your keycard; the elevator is on your right.',
          toneMarkers: [
            'yíxià (2-4)',
            'hùzhào (4-4)',
            'fángkǎ (2-3)',
            'yòushǒubiān (4-3-1)'
          ]
        },
        pronunciationTip: {
          zh: '“一下 yíxià”中“一”变读二声；“左手边/右手边”注意儿化或轻重节奏。',
          en: '“一” shifts to 2nd tone in “yíxià” (a moment). Keep “yòu-shǒu-biān” crisp across tones 4-3-1.'
        },
        culturalNote: {
          zh: '中国酒店办理入住（bànlǐ rùzhù）需要核验护照原件，常会询问是否含早餐（hán zǎocān）。',
          en: 'Hotel check-in in China requires your physical passport; “含双早” means breakfast for two is included.'
        },
        vocabulary: [
          { hanzi: '办理入住', pinyin: 'bànlǐ rùzhù', meaning: 'check in' },
          { hanzi: '房卡', pinyin: 'fángkǎ', meaning: 'room keycard' },
          {
            hanzi: '右手边',
            pinyin: 'yòushǒubiān',
            meaning: 'on the right-hand side'
          }
        ],
        suggestedReplies: [
          {
            hanzi: '请问早餐几点到几点，在几楼？',
            pinyin: 'Qǐngwèn zǎocān jǐ diǎn dào jǐ diǎn, zài jǐ lóu?',
            english: 'What hours is breakfast served, and which floor is it on?'
          },
          {
            hanzi: '请问附近最近的地铁站怎么走？',
            pinyin: 'Qǐngwèn fùjìn zuìjìn de dìtiězhàn zěnme zǒu?',
            english: 'How do I walk to the nearest metro station?'
          },
          {
            hanzi: '好的，谢谢您！请问房间里有 Wi-Fi 密码吗？',
            pinyin:
              'Hǎo de, xièxie nín! Qǐngwèn fángjiān lǐ yǒu Wi-Fi mìmǎ ma?',
            english: 'Thank you! Is the Wi-Fi password in the room?'
          }
        ]
      })
    }

    return createTurnResponse({
      scenario,
      message: text,
      turnNumber,
      mood: 'encouraging',
      gesture: 'explain',
      reply: {
        hanzi:
          '您先坐一号线到建国门站，然后换乘二号线往东直门方向，坐三站就到了，从 C 出口出来最近。',
        pinyin:
          'Nín xiān zuò Yī hào xiàn dào Jiànguómén zhàn, ránhòu huànchéng Èr hào xiàn wǎng Dōngzhímén fāngxiàng, zuò sān zhàn jiù dào le, cóng C chūkǒu chūlái zuìjìn.',
        english:
          'Take Line 1 to Jianguomen Station first, then transfer to Line 2 toward Dongzhimen for three stops—Exit C is closest.',
        toneMarkers: ['huànchéng (4-2)', 'fāngxiàng (1-4)', 'chūkǒu (1-3)']
      },
      pronunciationTip: {
        zh: '练习顺序连接词“先……然后……就……”时，“换乘 huànchéng”和“方向 fāngxiàng”注意后鼻音 -ng。',
        en: 'Focus on the -ng nasal finals in “huànchéng” (transfer) and “fāngxiàng” (direction) alongside “先…然后…”.'
      },
      culturalNote: {
        zh: '国内地铁站通常有 A/B/C/D 多个出口（chūkǒu），问路时确认“从哪个出口出来”能省很多步行时间。',
        en: 'Major Chinese metro stations have lettered exits (A/B/C/D); always ask which exit is closest to your destination.'
      },
      vocabulary: [
        { hanzi: '换乘', pinyin: 'huànchéng', meaning: 'transfer lines' },
        { hanzi: '方向', pinyin: 'fāngxiàng', meaning: 'direction' },
        { hanzi: '出口', pinyin: 'chūkǒu', meaning: 'exit' }
      ],
      suggestedReplies: [
        {
          hanzi: '明白了，先坐一号线再换乘二号线，对吗？',
          pinyin:
            'Míngbai le, xiān zuò Yī hào xiàn zài huànchéng Èr hào xiàn, duì ma?',
          english:
            'Got it—take Line 1 first and then transfer to Line 2, right?'
        },
        {
          hanzi: '从 C 出口出来以后，离酒店还有多远？',
          pinyin: 'Cóng C chūkǒu chūlái yǐhòu, lí jiǔdiàn hái yǒu duō yuǎn?',
          english: 'After exiting from Exit C, how far is it to the hotel?'
        },
        {
          hanzi: '谢谢您的指路！我去办入住。',
          pinyin: 'Xièxie nín de zhǐlù! Wǒ qù bàn rùzhù.',
          english: 'Thank you for the directions! I will go check in.'
        }
      ]
    })
  }

  if (scenario.id === 'business-briefing') {
    if (/(报价|优惠|折扣|价格|预算|quote|discount|price|budget)/i.test(text)) {
      return createTurnResponse({
        scenario,
        message: text,
        turnNumber,
        mood: 'speaking',
        gesture: 'explain',
        speakingRate: 0.92,
        reply: {
          hanzi:
            '如果贵方年度采购量达到两千套，我们可以申请百分之八的阶梯折扣，并在周五前发出正式修订报价单。',
          pinyin:
            'Rúguǒ guìfāng niándù cǎigòuliàng dádào liǎng qiān tào, wǒmen kěyǐ shēnqǐng bǎifēnzhī bā de jiētī zhékòu, bìng zài Zhōuwǔ qián fāchū zhèngshì xiūdìng bàojiàdān.',
          english:
            'If your annual order reaches 2,000 units, we can apply for an 8% tiered discount and issue the revised formal quote before Friday.',
          toneMarkers: [
            'guìfāng (4-1)',
            'bǎifēnzhī bā (3-1-1 1)',
            'zhékòu (2-4)',
            'bàojiàdān (4-4-1)'
          ]
        },
        pronunciationTip: {
          zh: '百分比读法是“百分之 + 数字”（bǎifēnzhī bā = 8%）；正式场合多用“贵方”（your company）与“我方”（our side）。',
          en: 'Percentages follow “百分之 + number” (bǎifēnzhī bā = 8%). Use formal “贵方” (your side) and “我方” (our side) in BCT meetings.'
        },
        culturalNote: {
          zh: '中式商务谈判强调“条件交换”与留有余地，常用“我们可以申请……”而非直接一口答应或回绝。',
          en: 'Chinese B2B negotiation values conditional reciprocity and saving face—saying “we can apply for…” keeps flexibility.'
        },
        vocabulary: [
          {
            hanzi: '贵方',
            pinyin: 'guìfāng',
            meaning: 'your company (formal)'
          },
          {
            hanzi: '阶梯折扣',
            pinyin: 'jiētī zhékòu',
            meaning: 'tiered discount'
          },
          {
            hanzi: '报价单',
            pinyin: 'bàojiàdān',
            meaning: 'price quotation sheet'
          }
        ],
        suggestedReplies: [
          {
            hanzi: '百分之八很有诚意，请问首批交期能安排在月底吗？',
            pinyin:
              'Bǎifēnzhī bā hěn yǒu chéngyì, qǐngwèn shǒupī jiāoqī néng ānpái zài yuèdǐ ma?',
            english:
              '8% shows great sincerity. Could the first batch be delivered by month-end?'
          },
          {
            hanzi: '好的，请把修订后的报价单和合同草案发我邮箱。',
            pinyin:
              'Hǎo de, qǐng bǎ xiūdìng hòu de bàojiàdān hé hétong cǎo’àn fā wǒ yóuxiāng.',
            english:
              'Great, please email me the revised quote and draft contract.'
          },
          {
            hanzi: '如果先签半年试单，折扣比例怎么算？',
            pinyin: 'Rúguǒ xiān qiān bànnián shìdān, zhékòu bǐlì zěnme suàn?',
            english:
              'If we sign a six-month trial order first, how is the discount calculated?'
          }
        ]
      })
    }

    return createTurnResponse({
      scenario,
      message: text,
      turnNumber,
      mood: 'encouraging',
      gesture: 'present',
      speakingRate: 0.92,
      reply: {
        hanzi:
          '理解贵方对交付周期的重视。如果我们采用分批交付方案，第一批下周即可发出，您看这样安排是否可行？',
        pinyin:
          'Lǐjiě guìfāng duì jiāofù zhōuqī de zhòngshì. Rúguǒ wǒmen cǎiyòng fēnpī jiāofù fāng’àn, dì-yī pī xiàzhōu jí kě fāchū, nín kàn zhèyàng ānpái shìfǒu kěxíng?',
        english:
          'We understand your focus on delivery lead time. If we use a phased shipment plan, the first batch can ship next week—would that schedule work for you?',
        toneMarkers: ['jiāofù (1-4)', 'fēnpī (1-1)', 'kěxíng (3-2)']
      },
      pronunciationTip: {
        zh: '“是否可行 shìfǒu kěxíng”比口语的“行不行”更正式得体，适合董事会及客户谈判。',
        en: '“是否可行 (shìfǒu kěxíng)” is a polished formal alternative to “行不行” for client & executive discussions.'
      },
      culturalNote: {
        zh: '先共情“理解贵方对……的重视”，再给出折中方案“分批交付”，是商务谈判中极佳的建桥表达。',
        en: 'Acknowledging the partner’s priority before proposing a phased compromise builds trust in Chinese business culture.'
      },
      vocabulary: [
        {
          hanzi: '交付周期',
          pinyin: 'jiāofù zhōuqī',
          meaning: 'delivery lead time'
        },
        {
          hanzi: '分批交付',
          pinyin: 'fēnpī jiāofù',
          meaning: 'phased delivery'
        },
        {
          hanzi: '是否可行',
          pinyin: 'shìfǒu kěxíng',
          meaning: 'whether it is feasible'
        }
      ],
      suggestedReplies: [
        {
          hanzi: '分批交付很可行，接下来我们确认一下报价与付款节点。',
          pinyin:
            'Fēnpī jiāofù hěn kěxíng, jiēxiàlái wǒmen quèrèn yíxià bàojià yǔ fùkuǎn jiédiǎn.',
          english:
            'Phased delivery is very feasible. Next let us confirm pricing and payment milestones.'
        },
        {
          hanzi: '如果首期交付顺利，我们第二季度会追加预算。',
          pinyin:
            'Rúguǒ shǒuqī jiāofù shùnlì, wǒmen dì-èr jìdù huì zhuījiā yùsuàn.',
          english:
            'If the first phase ships smoothly, we will expand the budget in Q2.'
        },
        {
          hanzi: '麻烦会后整理一份会议纪要发给双方团队。',
          pinyin:
            'Máfan huìhòu zhěnglǐ yí fèn huìyì jìyào fā gěi shuāngfāng tuánduì.',
          english:
            'Please summarize the meeting minutes for both teams afterward.'
        }
      ]
    })
  }

  if (scenario.id === 'hsk-speaking') {
    if (/(看图|说话|picture|describe|描述)/i.test(text)) {
      return createTurnResponse({
        scenario,
        message: text,
        turnNumber,
        mood: 'speaking',
        gesture: 'present',
        speakingRate: 0.84,
        reply: {
          hanzi:
            '好！看图说话建议用“时间+地点+人物动作+个人感受”四步框架，例如：“周末早晨，一家人在公园里慢跑，大家都显得很有活力。”你可以试着用这个结构描述一张生活场景吗？',
          pinyin:
            'Hǎo! Kàntú shuōhuà jiànyì yòng “shíjiān + dìdiǎn + rénwù dòngzuò + gèrén gǎnshòu” sì bù kuàngjià, lìrú: “Zhōumò zǎochén, yì jiā rén zài gōngyuán lǐ mànpǎo, dàjiā dōu xiǎnde hěn yǒu huólì.” Nǐ kěyǐ shìzhe yòng zhège jiégòu miáoshù yì zhāng shēnghuó chǎngjǐng ma?',
          english:
            'Great! For HSKK picture description, use the 4-step frame “Time + Place + Action + Feeling”—e.g., “On a weekend morning, a family is jogging in the park; everyone looks energetic.” Want to describe a scene with this frame?',
          toneMarkers: ['kàntú (4-2)', 'yì jiā rén (4-1-2)', 'huólì (2-4)']
        },
        pronunciationTip: {
          zh: '描述画面时避免每个词后都停顿，按“周末早晨 | 一家人在公园里 | 慢跑”三段意群连读更自然。',
          en: 'Avoid pausing after every character—group speech into meaningful chunks: “Zhōumò zǎochén | yì jiā rén zài gōngyuán lǐ | mànpǎo”.'
        },
        culturalNote: {
          zh: 'HSKK 中高级看图题常考校园、职场协作或社区生活，结尾加上“我认为/这体现了……”更容易拿高分。',
          en: 'HSKK picture prompts frequently depict teamwork or community scenes; closing with “我认为… (I think…)” elevates your score.'
        },
        vocabulary: [
          {
            hanzi: '看图说话',
            pinyin: 'kàntú shuōhuà',
            meaning: 'picture narration'
          },
          {
            hanzi: '意群',
            pinyin: 'yìqún',
            meaning: 'sense group / speech chunk'
          },
          { hanzi: '活力', pinyin: 'huólì', meaning: 'energy / vitality' }
        ],
        suggestedReplies: [
          {
            hanzi: '星期天下午，两位同学在图书馆一起讨论报告，看起来很认真。',
            pinyin:
              'Xīngqītiān xiàwǔ, liǎng wèi tóngxué zài túshūguǎn yìqǐ tǎolùn bàogào, kàn qǐlái hěn rènzhēn.',
            english:
              'On Sunday afternoon, two classmates are discussing a report together in the library; they look focused.'
          },
          {
            hanzi: '我也想重点练习“zh / ch / sh”和“j / q / x”的声母对比！',
            pinyin:
              'Wǒ yě xiǎng zhòngdiǎn liànxí “zh / ch / sh” hé “j / q / x” de shēngmǔ duìbǐ!',
            english:
              'I also want to practice contrasting initials “zh/ch/sh” and “j/q/x”!'
          },
          {
            hanzi: '请问“一”和“不”的变调在口语里怎么快速反应？',
            pinyin:
              'Qǐngwèn “yī” hé “bù” de biàndiào zài kǒuyǔ lǐ zěnme kuàisù fǎnyìng?',
            english:
              'How can I react quickly with “yī” and “bù” tone sandhi while speaking?'
          }
        ]
      })
    }

    if (/(zh|ch|sh|j\s*\/\s*q|卷舌|平舌|对比)/i.test(text)) {
      return createTurnResponse({
        scenario,
        message: text,
        turnNumber,
        mood: 'encouraging',
        gesture: 'explain',
        speakingRate: 0.8,
        reply: {
          hanzi:
            '很好的选择！翘舌音 zh / ch / sh 舌尖轻轻抵住硬腭前部（如“知识 zhīshi”“长城 Chángchéng”）；而舌面音 j / q / x 舌尖放平抵住下齿背（如“机器 jīqì”“学习 xuéxí”）。请试着慢速对比朗读“支持 zhīchí”和“继续 jìxù”！',
          pinyin:
            'Hěn hǎo de xuǎnzé! Qiàoshéyīn zh / ch / sh shéjiān qīngqīng dǐzhù yìng’è qiánbù (zhīshi, Chángchéng); ér shémiànyīn j / q / x shéjiān dǐzhù xià chǐ bèi (jīqì, xuéxí). Qǐng shìzhe duìbǐ lǎngdú “zhīchí” hé “jìxù”!',
          english:
            'Great choice! For retroflex zh/ch/sh, curl the tongue tip gently toward the hard palate (zhīshi, Chángchéng); for palatal j/q/x, rest the tongue tip behind the lower teeth (jīqì, xuéxí). Contrast “zhīchí” vs “jìxù” slowly!',
          toneMarkers: [
            'zhīchí (1-2)',
            'jìxù (4-4)',
            'xuéxí (2-2)',
            'Chángchéng (2-2)'
          ]
        },
        pronunciationTip: {
          zh: '区分窍门：zh/ch/sh 后面只能拼开口或合口呼（a/e/u/i-舌尖后），而 j/q/x 只能拼齐齿或撮口呼（i/ü），两者在拼音里互补！',
          en: 'Key rule: zh/ch/sh never combine with true palatal [i]/[y], while j/q/x only pair with i/ü—they are in complementary distribution!'
        },
        culturalNote: {
          zh: '在普通话水平测试与 HSKK 中，平翘舌与 j/q/x 清晰度是语音面貌评分的核心指标之一。',
          en: 'Distinguishing retroflex zh/ch/sh from palatal j/q/x is one of the highest-impact clarity markers in HSKK scoring.'
        },
        vocabulary: [
          { hanzi: '支持', pinyin: 'zhīchí', meaning: 'support' },
          { hanzi: '继续', pinyin: 'jìxù', meaning: 'continue' },
          {
            hanzi: '翘舌音',
            pinyin: 'qiàoshéyīn',
            meaning: 'retroflex consonant'
          }
        ],
        suggestedReplies: [
          {
            hanzi: '我来试试：我们继续支持这个中文学习项目！',
            pinyin:
              'Wǒ lái shìshi: wǒmen jìxù zhīchí zhège Zhōngwén xuéxí xiàngmù!',
            english:
              'Let me try: We continue to support this Chinese learning program!'
          },
          {
            hanzi: '请给我一道 HSKK 看图说话练习题吧！',
            pinyin: 'Qǐng gěi wǒ yí dào HSKK kàntú shuōhuà liànxítí ba!',
            english: 'Please give me an HSKK picture-description prompt!'
          },
          {
            hanzi: '不仅声调更稳了，而且我敢开口说长句子了。',
            pinyin:
              'Bùjǐn shēngdiào gèng wěn le, érqiě wǒ gǎn kāikǒu shuō cháng jùzi le.',
            english:
              'Not only are my tones steadier, I also feel confident speaking longer sentences.'
          }
        ]
      })
    }

    return createTurnResponse({
      scenario,
      message: text,
      turnNumber,
      mood: 'encouraging',
      gesture: 'explain',
      speakingRate: 0.82,
      reply: {
        hanzi:
          '非常标准！记住三个核心变调法则：两个三声相连前变二声（如“你好 ní hǎo”）；“一”和“不”在四声前都变读二声（yígè、búshì）。你可以用“不过 / 而且”再扩展一句吗？',
        pinyin:
          'Fēicháng biāozhǔn! Jìzhù sān gè héxīn biàndiào fǎzé: liǎng gè sānshēng xiānglián qián biàn èrshēng (ní hǎo); “yī” hé “bù” zài sìshēng qián dōu biàndú èrshēng (yígè, búshì). Nǐ kěyǐ yòng “búguò / érqiě” zài kuòzhǎn yí jù ma?',
        english:
          'Great work! Remember the core sandhi rules: two 3rd tones shift the first to 2nd (nǐ hǎo → ní hǎo); both “yī” and “bù” shift to 2nd before a 4th tone (yígè, búshì). Can you expand one more sentence with “búguò / érqiě”?',
        toneMarkers: [
          'ní hǎo (3+3→2-3)',
          'yígè (1+4→2-4)',
          'búshì (4+4→2-4)',
          'érqiě (2-3)'
        ]
      },
      pronunciationTip: {
        zh: '五度调值自检：一声 55 平高音、二声 35 干脆上扬、三声 214（句中常只读低平半三声 21）、四声 51 饱满降调。',
        en: '5-scale tone check: T1=55 high level, T2=35 rising, T3=214 (often half-3rd 21 in phrases), T4=51 sharp falling.'
      },
      culturalNote: {
        zh: 'HSKK 中高级考官最看重“成段连贯表达”，善用“不仅……而且……”“总而言之”可迅速拉升流利分。',
        en: 'HSKK examiners reward connected discourse; connectors like “不仅…而且…” and “总而言之” immediately raise fluency scores.'
      },
      vocabulary: [
        { hanzi: '变调', pinyin: 'biàndiào', meaning: 'tone sandhi' },
        {
          hanzi: '半三声',
          pinyin: 'bàn sānshēng',
          meaning: 'half-3rd tone (21)'
        },
        { hanzi: '而且', pinyin: 'érqiě', meaning: 'moreover / and also' }
      ],
      suggestedReplies: [
        {
          hanzi: '不仅声调更稳了，而且我敢开口说长句子了。',
          pinyin:
            'Bùjǐn shēngdiào gèng wěn le, érqiě wǒ gǎn kāikǒu shuō cháng jùzi le.',
          english:
            'Not only are my tones steadier, I also feel confident speaking longer sentences.'
        },
        {
          hanzi: '请给我一道 HSKK 看图说话练习题吧！',
          pinyin: 'Qǐng gěi wǒ yí dào HSKK kàntú shuōhuà liànxítí ba!',
          english: 'Please give me an HSKK picture-description prompt!'
        },
        {
          hanzi: '我想重点练习“zh / ch / sh”和“j / q / x”的对比。',
          pinyin:
            'Wǒ xiǎng zhòngdiǎn liànxí “zh / ch / sh” hé “j / q / x” de duìbǐ.',
          english: 'I want to focus on contrasting “zh/ch/sh” and “j/q/x”.'
        }
      ]
    })
  }

  if (scenario.id === 'culture-tea') {
    if (/(敲|指|倒茶|礼仪|tap|finger|etiquette)/i.test(text)) {
      return createTurnResponse({
        scenario,
        message: text,
        turnNumber,
        mood: 'speaking',
        gesture: 'explain',
        speakingRate: 0.84,
        reply: {
          hanzi:
            '这叫“叩指礼”，源于清代微服私访的典故：晚辈或宾客用食指与中指轻叩桌面三下，代表以指代跪、礼貌致谢。另外敬茶讲究“茶满欺人，酒满敬人”，通常倒七分满。',
          pinyin:
            'Zhè jiào “kòuzhǐlǐ”, yuányú Qīngdài wēifú-sīfǎng de diǎngù: bīnkè yòng shízhǐ yǔ zhōngzhǐ qīng kòu zhuōmiàn sān xià, dàibiǎo lǐmào zhìxiè. Jìngchá tōngcháng dào qīfēn mǎn.',
          english:
            'That is the “finger-tapping salute” (叩指礼): guests tap two fingers lightly three times to thank the host gracefully. Also, tea is traditionally poured 70% full—leaving room for friendship.',
          toneMarkers: ['kòuzhǐlǐ (4-3-3)', 'diǎngù (3-4)', 'qīfēn mǎn (1-1 3)']
        },
        pronunciationTip: {
          zh: '成语“微服私访”连读时节奏二二切分（wēifú · sīfǎng），注意“私 sī”平舌音不要卷舌。',
          en: 'Four-character idioms rhythmically split 2+2 (wēifú · sīfǎng). Keep the flat s- initial in “sī” crisp without retroflex.'
        },
        culturalNote: {
          zh: '“七分茶、三分情”体现了中国待客之道中的留白与分寸感，不会烫手也便于品味茶香。',
          en: '“70% tea, 30% warmth” reflects Chinese hospitality’s sense of balance—easy to hold and ideal for savoring aroma.'
        },
        vocabulary: [
          {
            hanzi: '叩指礼',
            pinyin: 'kòuzhǐlǐ',
            meaning: 'finger-tap thank-you etiquette'
          },
          { hanzi: '典故', pinyin: 'diǎngù', meaning: 'classical allusion' },
          { hanzi: '七分满', pinyin: 'qīfēn mǎn', meaning: '70% full' }
        ],
        suggestedReplies: [
          {
            hanzi: '真有意思！“七分茶，三分情”这个说法很雅致。',
            pinyin:
              'Zhēn yǒu yìsi! “Qīfēn chá, sānfēn qíng” zhège shuōfa hěn yǎzhì.',
            english: 'Fascinating! Saying “70% tea, 30% warmth” is so elegant.'
          },
          {
            hanzi: '除了心旷神怡，还有哪些描写茶香或风景的成语？',
            pinyin:
              'Chúle xīnkuàng-shényí, hái yǒu nǎxiē miáoxiě cháxiāng huò fēngjǐng de chéngyǔ?',
            english:
              'Besides xīnkuàng-shényí, what other idioms describe tea aroma or scenery?'
          },
          {
            hanzi: '我想预约周子墨老师的茶道文化课程。',
            pinyin: 'Wǒ xiǎng yùyuē Zhōu Zǐmò lǎoshī de chádào wénhuà kèchéng.',
            english:
              'I would like to book Mentor Zhou Zimo’s tea culture course.'
          }
        ]
      })
    }

    return createTurnResponse({
      scenario,
      message: text,
      turnNumber,
      mood: 'encouraging',
      gesture: 'nod',
      speakingRate: 0.84,
      reply: {
        hanzi:
          '好品味！“心旷神怡”用得十分贴切。中国茶分绿、白、黄、青（乌龙）、红、黑六大茶类，品茶时常说“回甘悠长”“沁人心脾”，既雅致又自然。',
        pinyin:
          'Hǎo pǐnwèi! “Xīnkuàng-shényí” yòng de shífēn tiēqiè. Zhōngguó chá fēn lǜ, bái, huáng, qīng (wūlóng), hóng, hēi liù dà chálèi, pǐnchá shí cháng shuō “huígān yōucháng” yǔ “qìnrén-xīnpí”.',
        english:
          'Lovely taste! You used “xīnkuàng-shényí” aptly. Chinese tea comprises six families—green, white, yellow, oolong, black, and dark—often praised as “huígān yōucháng” (lingering sweet finish) and “qìnrén-xīnpí” (deeply refreshing).',
        toneMarkers: ['tiēqiè (1-4)', 'huígān (2-1)', 'qìnrén-xīnpí (4-2 1-2)']
      },
      pronunciationTip: {
        zh: '注意“沁 qìn”为前鼻音，“脾 pí”为二声阳平；六大茶类中的“红茶”在英文对应 black tea，不要直译为“黑茶”。',
        en: 'Note that Chinese “红茶 (hóngchá)” is English “black tea”, whereas “黑茶 (hēichá)” refers to fermented dark teas like Pu-erh.'
      },
      culturalNote: {
        zh: '在中文里夸赞茶汤清甜不苦涩，地道词是“回甘”（returning sweetness），比单纯说“好喝”更有韵味。',
        en: 'Praising tea’s lingering sweet aftertaste with “回甘 (huígān)” sounds far more cultured than a simple “good to drink”.'
      },
      vocabulary: [
        {
          hanzi: '回甘',
          pinyin: 'huígān',
          meaning: 'lingering sweet aftertaste'
        },
        {
          hanzi: '沁人心脾',
          pinyin: 'qìnrén-xīnpí',
          meaning: 'refreshing to mind and spirit'
        },
        { hanzi: '贴切', pinyin: 'tiēqiè', meaning: 'apt / well-chosen' }
      ],
      suggestedReplies: [
        {
          hanzi: '我记住“回甘”和“沁人心脾”了，别人倒茶时怎么行叩指礼？',
          pinyin:
            'Wǒ jìzhù “huígān” hé “qìnrén-xīnpí” le, biérén dào chá shí zěnme xíng kòuzhǐlǐ?',
          english:
            'I remember huígān and qìnrén-xīnpí! How do I perform the finger-tap salute when someone pours tea?'
        },
        {
          hanzi: '能分享一句和喝茶有关的唐诗吗？',
          pinyin: 'Néng fēnxiǎng yí jù hé hēchá yǒuguān de Tángshī ma?',
          english: 'Could you share a line of Tang poetry related to tea?'
        },
        {
          hanzi: '我对诗词书画里的中文之美也很感兴趣！',
          pinyin:
            'Wǒ duì shīcí shūhuà lǐ de Zhōngwén zhī měi yě hěn gǎn xìngqù!',
          english:
            'I am also very interested in Chinese aesthetics in poetry and calligraphy!'
        }
      ]
    })
  }

  // course-concierge (or any default)
  const recs = pickRecommendations(scenario, text)
  const topTeacher = recs.teachers[0]
  const topCourse = recs.courses[0]
  const isBusiness = /(商务|bct|谈判|会议|business)/i.test(text)
  const isYouth = /(ap|ib|yct|孩子|少儿|teen|youth)/i.test(text)
  const isBeginner = /(零基础|拼音|beginner|pinyin)/i.test(text)
  const isCulture = /(茶|诗词|文化|tea|culture|poetry)/i.test(text)

  let trackLabelZh = 'HSK 进阶与口语表达路线'
  let trackLabelEn = 'HSK Progression & Spoken Fluency Track'
  if (isBeginner) {
    trackLabelZh = '零基础拼音正音 + 生活情景路线（对标 HSK 1）'
    trackLabelEn = 'Beginner Pinyin & Survival Mandarin Track (HSK 1)'
  } else if (isBusiness) {
    trackLabelZh = '商务汉语 BCT 谈判与职场沟通路线'
    trackLabelEn = 'Executive Business Chinese (BCT) Track'
  } else if (isYouth) {
    trackLabelZh = '青少年 YCT 故事中文 & AP/IB 高分路线'
    trackLabelEn = 'Youth YCT Storytelling & AP/IB Exam Track'
  } else if (isCulture) {
    trackLabelZh = '茶礼美学与古典成语文化路线'
    trackLabelEn = 'Chinese Tea Culture & Classical Aesthetics Track'
  }

  return createTurnResponse({
    scenario,
    message: text,
    turnNumber,
    mood: 'encouraging',
    gesture: 'present',
    reply: {
      hanzi: `非常清晰的目标！我为你推荐「${trackLabelZh}」：优先试听 ${topTeacher.displayName} 的《${topCourse.title.split(' · ')[0]}》，下方卡片可直接查看老师详情、可预约时段与完整课程大纲。`,
      pinyin:
        'Fēicháng qīngxī de mùbiāo! Wǒ wèi nǐ tuījiàn zhè tiáo xuéxí lùxiàn, xiàfāng kǎpiàn kě zhíjiē chákan rènzhèng lǎoshī xiángqíng yǔ wánzhěng kèchéng dàgāng.',
      english: `Clear goal! I recommend the ${trackLabelEn}—starting with ${topTeacher.displayName} and "${topCourse.title}". Click the matched cards below to inspect schedules and full syllabi.`,
      toneMarkers: ['tuījiàn (1-4)', 'lùxiàn (4-4)', 'dàgāng (4-1)']
    },
    pronunciationTip: {
      zh: '“推荐 tuījiàn”注意 ui 的拼写省略中间元音 e，实际发音接近 uei（t-uēi）。',
      en: 'In “推荐 (tuījiàn)”, Pinyin “ui” represents [uei]; hold the high level 1st tone smoothly across the glide.'
    },
    culturalNote: {
      zh: '国际中文教师证书（CTCSOL）与普通话等级是甄选靠谱中文老师的两大核心资质。',
      en: 'CTCSOL certification (by CLEC) and Putonghua Proficiency grades are the gold-standard credentials for Mandarin tutors.'
    },
    vocabulary: [
      {
        hanzi: '学习路线',
        pinyin: 'xuéxí lùxiàn',
        meaning: 'learning roadmap'
      },
      { hanzi: '推荐', pinyin: 'tuījiàn', meaning: 'recommend' },
      {
        hanzi: '课程大纲',
        pinyin: 'kèchéng dàgāng',
        meaning: 'course syllabus'
      }
    ],
    suggestedReplies: [
      {
        hanzi: '我想先用拼音和生活场景试练一轮对话！',
        pinyin:
          'Wǒ xiǎng xiān yòng pīnyīn hé shēnghuó chǎngjǐng shìliàn yì lún duìhuà!',
        english:
          'I want to try a practice round with Pinyin and everyday scenarios!'
      },
      {
        hanzi: '能告诉我 HSK 3.0 三级和四级的主要区别吗？',
        pinyin:
          'Néng gàosu wǒ HSK sāndiǎnlíng sān jí hé sì jí de zhǔyào qūbié ma?',
        english:
          'Can you tell me the main difference between HSK 3.0 Level 3 and Level 4?'
      },
      {
        hanzi: '如果我想提高商务会议表达，每周建议学几节课？',
        pinyin:
          'Rúguǒ wǒ xiǎng tígāo shāngwù huìyì biǎodá, měi zhōu jiànyì xué jǐ jié kè?',
        english:
          'If I want to improve business meeting Chinese, how many lessons per week do you suggest?'
      }
    ]
  })
}

async function requestExternalDigitalHuman({
  apiUrl,
  apiKey,
  scenario,
  message,
  locale,
  history,
  learnerLevel
}) {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {})
    },
    body: JSON.stringify({
      task: 'digital-human-tutor',
      language: 'zh-CN',
      locale,
      scenarioId: scenario.id,
      keywords: scenario.keywords,
      learnerLevel,
      history: history.slice(-12),
      message
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(10_000)
  })

  if (!response.ok) {
    throw new Error(`External AI provider returned HTTP ${response.status}`)
  }

  const declared = Number(response.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > MAX_EXTERNAL_BYTES) {
    throw new Error('External AI response exceeds byte limit')
  }

  const rawText = await response.text()
  if (new TextEncoder().encode(rawText).byteLength > MAX_EXTERNAL_BYTES) {
    throw new Error('External AI response exceeds byte limit')
  }

  const parsed = JSON.parse(rawText)
  const hanzi =
    typeof parsed?.reply?.hanzi === 'string'
      ? parsed.reply.hanzi.trim()
      : typeof parsed?.reply === 'string'
        ? parsed.reply.trim()
        : ''
  if (!hanzi || hanzi.length > 4000) {
    throw new Error('External AI response missing valid reply text')
  }

  const fallback = generateLocalScenarioTurn({
    scenario,
    message,
    turnNumber: history.filter((item) => item?.speaker === 'student').length + 1
  })

  return {
    ...fallback,
    provider: 'external',
    reply: {
      hanzi,
      pinyin:
        typeof parsed?.reply?.pinyin === 'string' && parsed.reply.pinyin.trim()
          ? parsed.reply.pinyin.trim()
          : fallback.reply.pinyin,
      english:
        typeof parsed?.reply?.english === 'string' &&
        parsed.reply.english.trim()
          ? parsed.reply.english.trim()
          : fallback.reply.english,
      toneMarkers: Array.isArray(parsed?.reply?.toneMarkers)
        ? parsed.reply.toneMarkers.slice(0, 6).map(String)
        : fallback.reply.toneMarkers
    },
    avatarState: {
      ...fallback.avatarState,
      visemeSequence: buildVisemeSequence(parsed?.reply?.pinyin || hanzi)
    }
  }
}

export function getDigitalHumanScenarios() {
  return {
    scenarios: DIGITAL_HUMAN_SCENARIOS,
    personas: DIGITAL_HUMAN_PERSONAS
  }
}

const ALLOWED_INPUT_KEYS = new Set([
  'scenarioId',
  'message',
  'locale',
  'learnerLevel',
  'history'
])
const ALLOWED_HISTORY_KEYS = new Set(['speaker', 'content'])
const VALID_HISTORY_SPEAKERS = new Set(['student', 'tutor', 'system'])

export function validateDigitalHumanInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      ok: false,
      errors: [{ field: '', message: 'Request body must be a JSON object' }]
    }
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_INPUT_KEYS.has(key)) {
      return {
        ok: false,
        errors: [{ field: key, message: `不允许的字段: ${key}` }]
      }
    }
  }

  let scenarioId = 'daily-cafe'
  if (input.scenarioId !== undefined) {
    if (typeof input.scenarioId !== 'string') {
      return {
        ok: false,
        errors: [{ field: 'scenarioId', message: '场景 ID 必须是字符串' }]
      }
    }
    const trimmedScenario = input.scenarioId.trim()
    if (!trimmedScenario || trimmedScenario.length > 60) {
      return {
        ok: false,
        errors: [{ field: 'scenarioId', message: '场景 ID 不能为空' }]
      }
    }
    if (!SCENARIO_MAP[trimmedScenario]) {
      return {
        ok: false,
        errors: [{ field: 'scenarioId', message: '未知的数字人练习场景' }]
      }
    }
    scenarioId = trimmedScenario
  }

  if (typeof input.message !== 'string') {
    return {
      ok: false,
      errors: [{ field: 'message', message: '请输入练习内容' }]
    }
  }
  const message = input.message.trim()
  if (!message) {
    return {
      ok: false,
      errors: [{ field: 'message', message: '请输入练习内容' }]
    }
  }
  if (message.length > 2000) {
    return {
      ok: false,
      errors: [{ field: 'message', message: '消息长度不能超过 2000 字' }]
    }
  }

  let locale = 'en'
  if (input.locale !== undefined) {
    if (input.locale !== 'zh' && input.locale !== 'en') {
      return {
        ok: false,
        errors: [{ field: 'locale', message: 'locale 必须为 zh 或 en' }]
      }
    }
    locale = input.locale
  }

  let learnerLevel = 'HSK2'
  if (input.learnerLevel !== undefined) {
    if (typeof input.learnerLevel !== 'string') {
      return {
        ok: false,
        errors: [
          { field: 'learnerLevel', message: 'learnerLevel 必须是字符串' }
        ]
      }
    }
    const trimmedLevel = input.learnerLevel.trim()
    if (trimmedLevel.length > 32) {
      return {
        ok: false,
        errors: [
          { field: 'learnerLevel', message: 'learnerLevel 长度不能超过 32' }
        ]
      }
    }
    learnerLevel = trimmedLevel
  }

  const history = []
  if (input.history !== undefined) {
    if (!Array.isArray(input.history)) {
      return {
        ok: false,
        errors: [{ field: 'history', message: 'history 必须是数组' }]
      }
    }
    if (input.history.length > 20) {
      return {
        ok: false,
        errors: [{ field: 'history', message: 'history 最多包含 20 条记录' }]
      }
    }

    for (let index = 0; index < input.history.length; index += 1) {
      const item = input.history[index]
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return {
          ok: false,
          errors: [{ field: `history.${index}`, message: '历史消息格式不正确' }]
        }
      }
      for (const key of Object.keys(item)) {
        if (!ALLOWED_HISTORY_KEYS.has(key)) {
          return {
            ok: false,
            errors: [
              {
                field: `history.${index}.${key}`,
                message: `不允许的字段: ${key}`
              }
            ]
          }
        }
      }
      const speaker = item.speaker === undefined ? 'student' : item.speaker
      if (!VALID_HISTORY_SPEAKERS.has(speaker)) {
        return {
          ok: false,
          errors: [
            {
              field: `history.${index}.speaker`,
              message: 'speaker 必须为 student、tutor 或 system'
            }
          ]
        }
      }
      if (typeof item.content !== 'string') {
        return {
          ok: false,
          errors: [
            { field: `history.${index}.content`, message: 'content 不能为空' }
          ]
        }
      }
      const content = item.content.trim()
      if (!content || content.length > 2000) {
        return {
          ok: false,
          errors: [
            {
              field: `history.${index}.content`,
              message: 'content 长度必须在 1 到 2000 之间'
            }
          ]
        }
      }
      history.push({ speaker, content })
    }
  }

  return {
    ok: true,
    data: {
      scenarioId,
      message,
      locale,
      learnerLevel,
      history
    }
  }
}

export async function respondAsDigitalHuman(
  input,
  { apiUrl = '', apiKey = '', logger } = {}
) {
  const validated = validateDigitalHumanInput(input)
  if (!validated.ok) {
    const error = new Error('请求参数不正确')
    error.statusCode = 400
    error.errors = validated.errors
    throw error
  }

  const { scenarioId, message, locale, learnerLevel, history } = validated.data
  const scenario = SCENARIO_MAP[scenarioId]
  const turnNumber =
    history.filter((turn) => turn.speaker === 'student').length + 1

  if (apiUrl) {
    try {
      return await requestExternalDigitalHuman({
        apiUrl,
        apiKey,
        scenario,
        message,
        locale,
        history,
        learnerLevel
      })
    } catch (error) {
      logger?.warn?.(
        { err: error },
        'External AI provider unavailable; falling back to local digital human engine'
      )
    }
  }

  return generateLocalScenarioTurn({ scenario, message, turnNumber })
}
