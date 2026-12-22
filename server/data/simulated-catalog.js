const TEACHER_UUIDS = Object.freeze({
  linQingyan: '11111111-1111-4111-8111-111111111001',
  chenSiyuan: '11111111-1111-4111-8111-111111111002',
  suMingyue: '11111111-1111-4111-8111-111111111003',
  zhouZimo: '11111111-1111-4111-8111-111111111004',
  guNianan: '11111111-1111-4111-8111-111111111005',
  shenZhiwei: '11111111-1111-4111-8111-111111111006',
  luJingxing: '11111111-1111-4111-8111-111111111007',
  xuRuoqing: '11111111-1111-4111-8111-111111111008'
})

const COURSE_UUIDS = Object.freeze({
  pinyinTones: '22222222-2222-4222-8222-222222222001',
  survivalMandarin: '22222222-2222-4222-8222-222222222002',
  hsk12Foundation: '22222222-2222-4222-8222-222222222003',
  travelCulinary: '22222222-2222-4222-8222-222222222004',
  hsk34Grammar: '22222222-2222-4222-8222-222222222005',
  hskkFluency: '22222222-2222-4222-8222-222222222006',
  businessBctMeetings: '22222222-2222-4222-8222-222222222007',
  workplacePresentations: '22222222-2222-4222-8222-222222222008',
  teaCultureIdioms: '22222222-2222-4222-8222-222222222009',
  classicalPoetryArt: '22222222-2222-4222-8222-222222222010',
  apIbStrategy: '22222222-2222-4222-8222-222222222011',
  yctYouthStories: '22222222-2222-4222-8222-222222222012',
  hsk56Reading: '22222222-2222-4222-8222-222222222013',
  hsk79Discourse: '22222222-2222-4222-8222-222222222014'
})

export const SIMULATED_TEACHERS = Object.freeze([
  Object.freeze({
    id: TEACHER_UUIDS.linQingyan,
    email: 'lin.qingyan@catalog.icp.local',
    displayName: '林清晏 · Lin Qingyan',
    avatarUrl: '/catalog/teachers/lin-qingyan.webp',
    country: 'China',
    region: 'Beijing',
    headlineZh: '北京语言大学资深 CTCSOL 讲师 · HSK 3.0 官方认证考官',
    headlineEn: 'Senior CTCSOL Instructor at BLCU & Certified HSK 3.0 Examiner',
    bioZh:
      '11 年一线国际中文教学与 HSK 命题测评经验，擅长结合任务型情景教学（TBLT）、声调可视曲线与英法双语对比精讲，已帮助 600 余名海外学习者高分通过 HSK 1–6 级。',
    bioEn:
      '11 years teaching Mandarin internationally and examining HSK candidates. Combines task-based language teaching (TBLT), acoustic tone contour coaching, and English-French contrastive explanations.',
    bio: '11 年国际中文教学与 HSK 测评经验，擅长 TBLT 任务型教学、声调纠偏与 HSK 1–6 级冲刺。 · 11 yrs BLCU CTCSOL & HSK Examiner specializing in TBLT, tone sandhi coaching, and HSK 3.0 preparation.',
    school: '北京语言大学 · Beijing Language and Culture University',
    title: 'Senior CTCSOL Instructor & HSK Examiner',
    experienceYears: 11,
    rating: 4.96,
    hourlyRateCents: 22000,
    specialties: Object.freeze(['HSK 3.0 备考', '正音纠偏', '商务汉语 BCT']),
    certificates: Object.freeze([
      '国际中文教师证书 (CTCSOL)',
      '普通话一级甲等',
      'HSK 考官资格证'
    ]),
    teachingStyle: Object.freeze([
      '任务型情景教学 (TBLT)',
      '声调可视化纠音',
      '双语对比精讲'
    ]),
    languages: Object.freeze(['普通话 Mandarin', 'English', 'Français']),
    verified: true,
    verifiedAt: '2026-01-15T08:00:00.000Z',
    publishedCourseCount: 2,
    accent: 'Standard Beijing Mandarin',
    completedLessons: 1480,
    isSimulated: true,
    achievements: Object.freeze([
      'Guided 600+ learners to HSK 1–6 certification',
      'Co-authored HSK 3.0 speaking rubric workshops'
    ]),
    sampleLessonPlan: Object.freeze({
      titleZh: '45 分钟 HSK 3.0 三声连读与高频句型诊测课',
      titleEn: '45-Min HSK 3.0 Tone Sandhi & Core Syntax Diagnostic',
      steps: Object.freeze([
        '0–10 min: Acoustic pitch-contour check (55/35/214/51) & 3rd-tone sandhi warm-up',
        '10–28 min: Task-based situational role-play aligned to HSK 3.0 communicative tasks',
        '28–40 min: Radical + phonetic character breakdown & sentence expansion',
        '40–45 min: Personalized HSK 3.0 study roadmap & spaced-repetition drills'
      ])
    })
  }),
  Object.freeze({
    id: TEACHER_UUIDS.chenSiyuan,
    email: 'chen.siyuan@catalog.icp.local',
    displayName: '陈思远 · Chen Siyuan',
    avatarUrl: '/catalog/teachers/chen-siyuan.webp',
    country: 'China',
    region: 'Shanghai',
    headlineZh: '复旦大学跨文化商务汉语导师 · BCT 认证培训师',
    headlineEn: 'Fudan University Business Chinese (BCT) & Executive Lead',
    bioZh:
      '曾任跨国咨询顾问与复旦国际商务汉语项目主讲，专注商务会议、合同谈判、高管汇报与正式商务邮件得体表达，熟悉中日英三语职场语境差异。',
    bioEn:
      'Former cross-border strategy consultant and Fudan Business Chinese lead. Trains executives on BCT negotiations, boardroom briefings, and formal email register across CN/EN/JP contexts.',
    bio: '9 年复旦商务汉语与跨文化沟通教学经验，聚焦 BCT 谈判、会议主持与高管汇报。 · 9 yrs Fudan Business Chinese & BCT Lead covering meetings, negotiations, and executive communication.',
    school: '复旦大学 · Fudan University',
    title: 'Business Chinese (BCT) & Cross-Cultural Lead',
    experienceYears: 9,
    rating: 4.94,
    hourlyRateCents: 24000,
    specialties: Object.freeze(['商务汉语 BCT', '职场谈判', '跨文化沟通']),
    certificates: Object.freeze([
      '国际中文教师证书 (CTCSOL)',
      'BCT 商务汉语培训师',
      'TQUK Level 5 TCSOL'
    ]),
    teachingStyle: Object.freeze([
      '真实商业案例模拟',
      '语域得体度精修',
      '结构化汇报演练'
    ]),
    languages: Object.freeze(['普通话 Mandarin', 'English', '日本語']),
    verified: true,
    verifiedAt: '2026-01-20T08:00:00.000Z',
    publishedCourseCount: 2,
    accent: 'Standard Shanghai Mandarin',
    completedLessons: 1210,
    isSimulated: true,
    achievements: Object.freeze([
      'Trained 180+ APAC executives for China market operations',
      'Lead curriculum designer for New Silk Road BCT modules'
    ]),
    sampleLessonPlan: Object.freeze({
      titleZh: '45 分钟商务谈判与语域升级实战课',
      titleEn: '45-Min Executive Negotiation & Register Calibration',
      steps: Object.freeze([
        '0–8 min: Key BCT negotiation lexis & polite disagreement frames',
        '8–26 min: Simulated supplier pricing & timeline negotiation role-play',
        '26–38 min: Live transcript rewrite from casual to boardroom register',
        '38–45 min: Actionable email follow-up template & feedback'
      ])
    })
  }),
  Object.freeze({
    id: TEACHER_UUIDS.suMingyue,
    email: 'su.mingyue@catalog.icp.local',
    displayName: '苏明月 · Su Mingyue',
    avatarUrl: '/catalog/teachers/su-mingyue.webp',
    country: 'China',
    region: 'Shanghai',
    headlineZh: '华东师范大学零基础拼音与生活口语专家',
    headlineEn: 'ECNU Beginner Pinyin & Everyday Survival Mandarin Specialist',
    bioZh:
      '7 年零基础汉语教学经验，将 21 个声母、36 个韵母与四声调值拆解为直观手势与节奏训练，帮初学者在 4 周内独立开口完成点餐、打车与问路。',
    bioEn:
      '7 years guiding absolute beginners through Pinyin’s 21 initials, 36 finals, and 4+neutral tone contours using visual pitch gestures and practical survival scripts.',
    bio: '7 年零基础与生活汉语口语教学经验，擅长拼音声调快速入门与高频生活会话。 · 7 yrs ECNU Beginner Pinyin & Survival Mandarin Specialist for confident day-one speaking.',
    school: '华东师范大学 · East China Normal University',
    title: 'Beginner Pinyin & Survival Mandarin Specialist',
    experienceYears: 7,
    rating: 4.92,
    hourlyRateCents: 16800,
    specialties: Object.freeze(['生活口语', '拼音声调', '零基础入门']),
    certificates: Object.freeze([
      '国际中文教师证书 (CTCSOL)',
      '普通话一级乙等'
    ]),
    teachingStyle: Object.freeze([
      '声调手势记忆法',
      '高频句型即时输出',
      '零压力鼓励式纠音'
    ]),
    languages: Object.freeze(['普通话 Mandarin', 'English', 'Español']),
    verified: true,
    verifiedAt: '2026-02-02T08:00:00.000Z',
    publishedCourseCount: 2,
    accent: 'Standard Mandarin',
    completedLessons: 980,
    isSimulated: true,
    achievements: Object.freeze([
      'Zero-to-HSK1 bridge program creator with 97% completion rate',
      'Specializes in Spanish & English native speaker tone transfer'
    ]),
    sampleLessonPlan: Object.freeze({
      titleZh: '45 分钟声调手势突破与咖啡馆点单第一课',
      titleEn: '45-Min Tone Gesture Breakthrough & First Café Order',
      steps: Object.freeze([
        '0–12 min: 55/35/214/51 pitch mapping + yī/bù tone shift drill',
        '12–28 min: Café & tea ordering role-play with visual menu cards',
        '28–38 min: High-frequency survival numbers, prices, and polite requests',
        '38–45 min: Audio shadowing checklist for daily 10-minute review'
      ])
    })
  }),
  Object.freeze({
    id: TEACHER_UUIDS.zhouZimo,
    email: 'zhou.zimo@catalog.icp.local',
    displayName: '周子墨 · Zhou Zimo',
    avatarUrl: '/catalog/teachers/zhou-zimo.webp',
    country: 'China',
    region: 'Beijing',
    headlineZh: '北京大学 TCSOL 硕士 · 茶道美学与文化雅言导师',
    headlineEn: 'Peking University TCSOL · Tea Culture, Poetry & Idioms Tutor',
    bioZh:
      '12 年文化中文与高阶精读教学经验，将中国茶艺、传统节气、唐宋诗词格律与成语典故融入真实对话，帮助中高级学习者说出有文化温度的中文。',
    bioEn:
      '12 years teaching Chinese aesthetics, tea ceremony pragmatics, four-character chengyu, and classical poetry appreciation to intermediate and advanced learners.',
    bio: '12 年北大 TCSOL 文化中文与高阶精读经验，专注茶道礼仪、成语雅言与诗词书画表达。 · 12 yrs Peking University TCSOL Mentor for Tea Culture, Chengyu Idioms, and Classical Aesthetics.',
    school: '北京大学 · Peking University',
    title: 'Classical Culture, Tea & Calligraphy Instructor',
    experienceYears: 12,
    rating: 4.98,
    hourlyRateCents: 26000,
    specialties: Object.freeze(['文化口语', '茶道与书画', 'HSK 5-6 精读']),
    certificates: Object.freeze([
      'TCSOL 对外汉语教学硕士',
      '国际中文教师证书 (CTCSOL)',
      '高级茶艺师'
    ]),
    teachingStyle: Object.freeze([
      '茶席情景浸润',
      '典故成语串联',
      '文白对照赏析'
    ]),
    languages: Object.freeze(['普通话 Mandarin', 'English']),
    verified: true,
    verifiedAt: '2026-01-12T08:00:00.000Z',
    publishedCourseCount: 2,
    accent: 'Standard Beijing Mandarin',
    completedLessons: 1620,
    isSimulated: true,
    achievements: Object.freeze([
      'Curated cultural immersion seminars for visiting scholars',
      'Author of Everyday Chengyu in Tea & Conversation'
    ]),
    sampleLessonPlan: Object.freeze({
      titleZh: '45 分钟茶礼寒暄与成语语用精讲',
      titleEn: '45-Min Tea Etiquette & Chengyu Pragmatics Salon',
      steps: Object.freeze([
        '0–10 min: Six Chinese tea families & sensory tasting vocabulary',
        '10–25 min: Hosting & gifting dialogue with respectful register',
        '25–38 min: 3 living chengyu idioms in modern conversation',
        '38–45 min: Short classical couplet recitation & tone cadence'
      ])
    })
  }),
  Object.freeze({
    id: TEACHER_UUIDS.guNianan,
    email: 'gu.nianan@catalog.icp.local',
    displayName: "顾念安 · Gu Nian'an",
    avatarUrl: '/catalog/teachers/gu-nianan.webp',
    country: 'China',
    region: 'Beijing',
    headlineZh: '北京师范大学少儿 YCT 与 AP / IB 中文认证教练',
    headlineEn: 'Beijing Normal University YCT Youth & AP/IB Chinese Coach',
    bioZh:
      '8 年青少年中文与海外中学考试辅导经验，熟练运用 TPRS 故事教学法与《中文听说读写》《轻松学中文》体系，助力学生自信应对 YCT 与 AP/IB 评估。',
    bioEn:
      '8 years coaching K-12 & AP/IB learners using TPRS storytelling, Integrated Chinese, and YCT frameworks to build durable reading, writing, and oral scores.',
    bio: '8 年青少儿 YCT 与 AP/IB 中文应试教练，擅长 TPRS 故事教学与《中文听说读写》体系。 · 8 yrs BNU Youth YCT & AP/IB Chinese Coach using TPRS storytelling and Integrated Chinese.',
    school: '北京师范大学 · Beijing Normal University',
    title: 'Youth YCT & AP/IB Chinese Exam Coach',
    experienceYears: 8,
    rating: 4.91,
    hourlyRateCents: 19800,
    specialties: Object.freeze(['AP/IB 中文', '青少儿 YCT', 'TPRS 故事教学']),
    certificates: Object.freeze([
      '国际中文教师证书 (CTCSOL)',
      'AP/IB 中文认证教师',
      'YCT 少儿教学证书'
    ]),
    teachingStyle: Object.freeze([
      'TPRS 故事循环',
      '考点真题拆解',
      '视觉脚手架引导'
    ]),
    languages: Object.freeze(['普通话 Mandarin', 'English']),
    verified: true,
    verifiedAt: '2026-02-08T08:00:00.000Z',
    publishedCourseCount: 2,
    accent: 'Standard Northern Mandarin',
    completedLessons: 1130,
    isSimulated: true,
    achievements: Object.freeze([
      '94% of coached students scored 4–5 on AP Chinese & 6–7 on IB',
      'Designed interactive TPRS bilingual story decks for ages 7–15'
    ]),
    sampleLessonPlan: Object.freeze({
      titleZh: '45 分钟 AP/IB 文化对比口语或 YCT 故事课',
      titleEn: '45-Min AP/IB Cultural Presentation or YCT Story Lab',
      steps: Object.freeze([
        '0–10 min: Visual story hook & target structure comprehension check',
        '10–25 min: Co-created narrative retelling or 2-minute AP cultural comparison',
        '25–38 min: Character radical puzzle & email response rubric check',
        '38–45 min: Parent/student weekly practice takeaway'
      ])
    })
  }),
  Object.freeze({
    id: TEACHER_UUIDS.shenZhiwei,
    email: 'shen.zhiwei@catalog.icp.local',
    displayName: '沈知微 · Shen Zhiwei',
    avatarUrl: '/catalog/teachers/shen-zhiwei.webp',
    country: 'China',
    region: 'Nanjing',
    headlineZh: '南京大学 HSKK 口语测评与普通话正音专家',
    headlineEn: 'Nanjing University HSKK Speaking & Pronunciation Clinic Lead',
    bioZh:
      '持有普通话一级甲等证书，专注 HSKK 初中高级口语训练、连读轻声儿化韵律诊治与看图说话思维框架搭建，帮助学习者告别“哑巴中文”和逐字停顿。',
    bioEn:
      'Grade 1-A Mandarin speaker from Nanjing University specializing in HSKK speaking strategy, prosody shadowing, neutral-tone mastery, and spontaneous picture narration.',
    bio: '6 年 HSKK 口语与语音诊治专家，擅长韵律影子跟读与看图表达训练。 · 6 yrs Nanjing Univ HSKK Speaking & Pronunciation Clinic Specialist focused on natural prosody and fluency.',
    school: '南京大学 · Nanjing University',
    title: 'HSKK Speaking & Pronunciation Clinic Specialist',
    experienceYears: 6,
    rating: 4.89,
    hourlyRateCents: 17800,
    specialties: Object.freeze(['HSKK 口语', '拼音声调', '新闻听力']),
    certificates: Object.freeze([
      '国际中文教师证书 (CTCSOL)',
      '普通话一级甲等',
      'HSKK 命题与测评研修'
    ]),
    teachingStyle: Object.freeze([
      '影子跟读韵律训练',
      '逐音节纠偏诊所',
      '限时即兴表达框'
    ]),
    languages: Object.freeze(['普通话 Mandarin', 'English', 'Deutsch']),
    verified: true,
    verifiedAt: '2026-02-14T08:00:00.000Z',
    publishedCourseCount: 1,
    accent: 'Standard Mandarin',
    completedLessons: 840,
    isSimulated: true,
    achievements: Object.freeze([
      'Built tone-pair minimal contrast drills for German & English learners',
      'Trained 300+ candidates for HSKK Intermediate & Advanced'
    ]),
    sampleLessonPlan: Object.freeze({
      titleZh: '45 分钟 HSKK 韵律跟读与看图即兴表达',
      titleEn: '45-Min HSKK Prosody Shadowing & Spontaneous Narration',
      steps: Object.freeze([
        '0–10 min: Diagnostic read-aloud targeting 2nd/3rd tone pairs & neutral tone',
        '10–25 min: 3-step shadowing clinic on natural phrase chunking',
        '25–38 min: Timed HSKK picture description + opinion defense',
        '38–45 min: Personalized phoneme correction scorecard'
      ])
    })
  }),
  Object.freeze({
    id: TEACHER_UUIDS.luJingxing,
    email: 'lu.jingxing@catalog.icp.local',
    displayName: '陆景行 · Lu Jingxing',
    avatarUrl: '/catalog/teachers/lu-jingxing.webp',
    country: 'China',
    region: 'Guangzhou',
    headlineZh: '中山大学旅行美食中文与粤普双语桥梁导师',
    headlineEn:
      'Sun Yat-sen University Travel, Gastronomy & Canton-Mandarin Coach',
    bioZh:
      '7 年生活旅行与饮食文化中文教学经验，精通普通话与粤语对比教学，用真实高铁购票、酒店入住、地道早茶与夜市点餐任务带学生“边逛边说”。',
    bioEn:
      '7 years teaching real-world travel, regional cuisine, and Cantonese-Mandarin bridge lessons through authentic rail, hotel, dim-sum, and street-market tasks.',
    bio: '7 年旅行美食中文与粤普对比教学经验，聚焦高铁出行、住宿与地道饮食会话。 · 7 yrs Sun Yat-sen Univ Travel, Gastronomy & Cantonese-Mandarin Coach for real-world fluency.',
    school: '中山大学 · Sun Yat-sen University',
    title: 'Travel, Gastronomy & Cantonese-Mandarin Coach',
    experienceYears: 7,
    rating: 4.88,
    hourlyRateCents: 16000,
    specialties: Object.freeze(['旅行中文', '饮食文化', '生活口语']),
    certificates: Object.freeze([
      '国际中文教师证书 (CTCSOL)',
      '粤普对比教学认证'
    ]),
    teachingStyle: Object.freeze([
      '城市实景任务卡',
      '美食菜单拆解',
      '粤普词汇桥梁'
    ]),
    languages: Object.freeze(['普通话 Mandarin', '粤语 Cantonese', 'English']),
    verified: true,
    verifiedAt: '2026-02-18T08:00:00.000Z',
    publishedCourseCount: 1,
    accent: 'Standard Mandarin & Cantonese',
    completedLessons: 790,
    isSimulated: true,
    achievements: Object.freeze([
      'Created practical Greater Bay Area travel & culinary phrasebooks',
      'Helped heritage & expat learners navigate China independently'
    ]),
    sampleLessonPlan: Object.freeze({
      titleZh: '45 分钟高铁出行与地道餐厅点菜任务课',
      titleEn: '45-Min High-Speed Rail & Authentic Dining Mission',
      steps: Object.freeze([
        '0–10 min: Essential transit & dietary-preference vocabulary',
        '10–28 min: Simulated station ticket change + ordering regional dishes',
        '28–38 min: Polite bargaining, payment apps & tipping norms in China',
        '38–45 min: Pocket travel phrase card & audio recap'
      ])
    })
  }),
  Object.freeze({
    id: TEACHER_UUIDS.xuRuoqing,
    email: 'xu.ruoqing@catalog.icp.local',
    displayName: '许若晴 · Xu Ruoqing',
    avatarUrl: '/catalog/teachers/xu-ruoqing.webp',
    country: 'China',
    region: 'Hangzhou',
    headlineZh: '浙江大学对外汉语博士 · HSK 5–9 高阶学术与科技中文导师',
    headlineEn:
      'Zhejiang University PhD · HSK 5–9 Academic & Tech Discourse Tutor',
    bioZh:
      '10 年高阶学术汉语、科技医学中文与 HSK 5–9 议论文写作教学经验，深耕 HSK 3.0 三等九级高阶词库（5,400–11,000 词）与当代中国社会专题研讨。',
    bioEn:
      'PhD in Teaching Chinese as a Second Language from Zhejiang University. Guides HSK 5–9 learners through academic seminars, editorial writing, and tech/medical discourse.',
    bio: '10 年浙大对外汉语博士教学经验，专注 HSK 5–9 高阶精读、议论文写作与学术科技中文。 · 10 yrs Zhejiang Univ PhD guiding HSK 5–9 advanced reading, essay writing, and tech/academic Chinese.',
    school: '浙江大学 · Zhejiang University',
    title: 'HSK 7–9 Advanced Discourse & Academic Tutor',
    experienceYears: 10,
    rating: 4.95,
    hourlyRateCents: 23000,
    specialties: Object.freeze(['HSK 7-9 高阶', '学术汉语', '科技与医疗中文']),
    certificates: Object.freeze([
      '对外汉语教学博士',
      '国际中文教师证书 (CTCSOL)',
      'TQUK Level 5 Diploma'
    ]),
    teachingStyle: Object.freeze([
      '学术研讨辩论',
      '语篇逻辑精批',
      '前沿科技文献精读'
    ]),
    languages: Object.freeze(['普通话 Mandarin', 'English', '한국어']),
    verified: true,
    verifiedAt: '2026-01-25T08:00:00.000Z',
    publishedCourseCount: 2,
    accent: 'Standard Mandarin',
    completedLessons: 1340,
    isSimulated: true,
    achievements: Object.freeze([
      'Published research on HSK 3.0 Band 7–9 discourse cohesion',
      'Mentored doctoral & medical fellows preparing Chinese papers'
    ]),
    sampleLessonPlan: Object.freeze({
      titleZh: '45 分钟当代科技语篇精读与议论文论证训练',
      titleEn: '45-Min Contemporary Tech Discourse & Argumentative Writing',
      steps: Object.freeze([
        '0–10 min: Formal cohesive connectors & written register markers',
        '10–28 min: Guided seminar analysis of an AI / green-energy article',
        '28–40 min: Paragraph restructuring & bidirectional translation check',
        '40–45 min: Band 7–9 vocabulary expansion & argument rubric'
      ])
    })
  })
])

const TEACHER_MAP = Object.freeze(
  Object.fromEntries(SIMULATED_TEACHERS.map((teacher) => [teacher.id, teacher]))
)

function teacherSummary(teacherId) {
  const teacher = TEACHER_MAP[teacherId]
  return Object.freeze({
    id: teacher.id,
    displayName: teacher.displayName,
    avatarUrl: teacher.avatarUrl,
    school: teacher.school,
    title: teacher.title,
    rating: teacher.rating
  })
}

export const SIMULATED_COURSES = Object.freeze([
  Object.freeze({
    id: COURSE_UUIDS.pinyinTones,
    teacherId: TEACHER_UUIDS.suMingyue,
    teacher: teacherSummary(TEACHER_UUIDS.suMingyue),
    title: '零基础拼音与四声突破 · Pinyin & Four-Tone Mastery',
    titleEn: 'Pinyin & Four-Tone Mastery for Complete Beginners',
    summary:
      '系统掌握 21 个声母、36 个韵母与 55/35/214/51 四声调值，攻克三声变调与一/不音变。 · Master 21 initials, 36 finals, tone contours, and 3rd-tone sandhi.',
    summaryEn:
      'Master Pinyin’s 21 initials, 36 finals, 55/35/214/51 tone contours, neutral tone, and 3rd-tone sandhi rules from day one.',
    description:
      '专为零基础学习者设计的正音奠基课程。课程通过五度标记法（55/35/214/51）、舌位图示与最小对立词对比训练，帮助你准确区分 zh/ch/sh 与 j/q/x、前鼻音与后鼻音，并熟练掌握“你好（ní hǎo）”“一/不”变调规则。\n\nDesigned for complete beginners, this phonetics bootcamp breaks down every Pinyin initial, final, and tone sandhi pattern with visual pitch contours and immediate articulatory feedback.',
    descriptionEn:
      'Designed for complete beginners, this phonetics bootcamp breaks down all 21 initials, 36 finals, neutral tones, and yī/bù/3rd-tone sandhi patterns with visual pitch contours and interactive articulatory drills.',
    level: 'beginner',
    category: '语音声调',
    hskLevel: 'Pre-HSK 1',
    textbookAlignment: 'HSK Standard Course 1 · Phonetics Foundation',
    vocabTarget: 120,
    charTarget: 60,
    lessonsCount: 10,
    coverFileId: null,
    coverUrl: '/catalog/courses/pinyin-tones.webp',
    durationMinutes: 45,
    priceCents: 9900,
    capacity: 12,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-01T09:00:00.000Z',
    createdAt: '2026-02-20T09:00:00.000Z',
    updatedAt: '2026-03-01T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Absolute beginners & learners rebuilding clean tone habits',
    learningOutcomes: Object.freeze([
      'Read and pronounce all Pinyin combinations accurately without English approximation',
      'Produce crisp 55/35/214/51 tone contours and natural neutral tones',
      'Apply 3rd-tone sandhi and yī / bù tone shifts automatically in speech'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Tone Contours & Pitch Mapping',
        detail:
          '5-scale tone system (55, 35, 214, 51) & neutral tone light stress'
      },
      {
        module: 'Unit 2 · Tricky Initials Clinic',
        detail: 'Aspiration pairs (b/p, d/t, g/k) & retroflex zh/ch/sh vs j/q/x'
      },
      {
        module: 'Unit 3 · Finals & Nasal Contrast',
        detail: 'ü-umlaut vowels and -n vs -ng ending precision'
      },
      {
        module: 'Unit 4 · Tone Sandhi in Living Speech',
        detail: '3rd-tone chains, yī/bù shifts & basic greeting fluency'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.survivalMandarin,
    teacherId: TEACHER_UUIDS.suMingyue,
    teacher: teacherSummary(TEACHER_UUIDS.suMingyue),
    title: '生活汉语入门：衣食住行 · Everyday Survival Mandarin',
    titleEn: 'Everyday Survival Mandarin (HSK 1)',
    summary:
      '对标 HSK 3.0 一级 300 词与 59 项交际任务，覆盖问候、点餐、购物、问路与数字时间。 · HSK 1 survival dialogues covering greetings, dining, shopping, and transit.',
    summaryEn:
      'Aligned to HSK 3.0 Level 1 (300 core words & 59 communicative tasks) for confident greetings, café orders, shopping, and transit.',
    description:
      '围绕中国日常生活最高频的 12 个情景展开，严格对标 HSK 3.0 一级 300 词与 70 个基础语法点。每节课均以真实点餐、打车、扫码支付和问候对话收尾，确保学完即用。\n\nBuilt around 12 real-life scenarios aligned with HSK 3.0 Level 1 (300 words, 70 grammar points, 59 tasks), enabling learners to handle cafés, taxis, shopping, and introductions naturally.',
    descriptionEn:
      'Built around 12 high-frequency scenarios aligned with HSK 3.0 Level 1 (300 words, 70 grammar points, 59 communicative tasks), equipping beginners to speak naturally in cafés, shops, and taxis.',
    level: 'beginner',
    category: '生活口语',
    hskLevel: 'HSK 1',
    textbookAlignment: 'HSK 3.0 GF 0025-2021 Level 1 · Integrated Chinese L1',
    vocabTarget: 300,
    charTarget: 246,
    lessonsCount: 16,
    coverFileId: null,
    coverUrl: '/catalog/courses/survival-mandarin.webp',
    durationMinutes: 45,
    priceCents: 11800,
    capacity: 14,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-03T09:00:00.000Z',
    createdAt: '2026-02-21T09:00:00.000Z',
    updatedAt: '2026-03-03T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'First-time learners, expats, and travelers preparing for daily life',
    learningOutcomes: Object.freeze([
      'Use 300 high-frequency HSK 1 words in full subject-time-verb-object sentences',
      'Order drinks/meals, state dietary preferences, and ask prices effortlessly',
      'Navigate metro directions, dates, clock times, and polite requests'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Introductions & Numbers',
        detail: 'Greetings, nationalities, phone numbers & calendar dates'
      },
      {
        module: 'Unit 2 · Tea House & Dining Table',
        detail: 'Menu vocabulary, measure words (bēi, wǎn), and mobile checkout'
      },
      {
        module: 'Unit 3 · Getting Around the City',
        detail: 'Metro exits, taxi landmarks, and polite direction questions'
      },
      {
        module: 'Unit 4 · Daily Schedules & Shopping',
        detail: 'Clock times, bargaining phrases, and weather small talk'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.hsk12Foundation,
    teacherId: TEACHER_UUIDS.linQingyan,
    teacher: teacherSummary(TEACHER_UUIDS.linQingyan),
    title: 'HSK 1–2 词汇与情景会话 · HSK 1–2 Standard Foundation',
    titleEn: 'HSK 1–2 Foundation & Real Dialogues',
    summary:
      '对标《HSK标准教程》1–2 册与 HSK 3.0 二级 500 词，强化偏旁部首识字与日常交际语法。 · HSK Standard Course 1–2 alignment with 500 words and radical logic.',
    summaryEn:
      'Aligned to HSK Standard Course 1–2 and HSK 3.0 Level 2 (500 words, 148 grammar points) with radical-based character decoding.',
    description:
      '由资深 HSK 考官林清晏主讲，串联《HSK标准教程》1–2 册核心词汇（500 词）、100 个必写汉字与 148 个基础语法点。通过“形旁表义、声旁表音”拆解汉字规律，并配合全真听力与口语情景巩固。\n\nLed by certified HSK examiner Lin Qingyan, integrating HSK Standard Course 1–2 (500 words, 148 grammar points) with radical + phonetic character logic and communicative listening tasks.',
    descriptionEn:
      'Led by certified HSK examiner Lin Qingyan, integrating HSK Standard Course 1–2 (500 words, 148 grammar points) with radical + phonetic character decomposition and listening comprehension.',
    level: 'elementary',
    category: 'HSK 备考',
    hskLevel: 'HSK 1–2',
    textbookAlignment: 'HSK Standard Course 1–2 (BLCUP & CTI)',
    vocabTarget: 500,
    charTarget: 371,
    lessonsCount: 20,
    coverFileId: null,
    coverUrl: '/catalog/courses/hsk-1-2-foundation.webp',
    durationMinutes: 50,
    priceCents: 13800,
    capacity: 15,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-05T09:00:00.000Z',
    createdAt: '2026-02-22T09:00:00.000Z',
    updatedAt: '2026-03-05T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Elementary learners aiming to pass HSK 2 with strong character literacy',
    learningOutcomes: Object.freeze([
      'Recognize 371 characters and write 100 core characters via radical logic',
      'Control aspect particle le (了), comparison bǐ (比), and modal verbs',
      'Complete HSK 2 listening and reading tasks under timed exam conditions'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Character Radicals & Writing Order',
        detail: '20 high-yield semantic radicals & stroke-order habits'
      },
      {
        module: 'Unit 2 · Time, Aspect & Past Actions',
        detail: 'Completed action 了, experiential 过, and ongoing 在/着'
      },
      {
        module: 'Unit 3 · Comparisons & Everyday Choices',
        detail: '比 sentences, degree complements, and shopping dialogues'
      },
      {
        module: 'Unit 4 · HSK 2 Mock Assessment',
        detail: 'Timed listening/reading drills with error-pattern review'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.travelCulinary,
    teacherId: TEACHER_UUIDS.luJingxing,
    teacher: teacherSummary(TEACHER_UUIDS.luJingxing),
    title: '旅游与地道美食中文 · Travel & Culinary Mandarin',
    titleEn: 'Travel & Culinary Mandarin Across China',
    summary:
      '基于 TBLT 任务教学，涵盖高铁购票、酒店入住、各地茶饮与八大菜系点餐实景对话。 · TBLT travel, high-speed rail, hotel, and regional gastronomy tasks.',
    summaryEn:
      'Task-based travel and culinary Chinese covering high-speed rail, boutique hotels, street markets, and regional Chinese cuisine.',
    description:
      '专为计划赴华旅行、探索美食文化的学习者打造。每单元围绕一座城市与一类美食任务展开：从北京烤鸭、成都火锅到广州早茶，训练真实语速下的菜单阅读、忌口说明、高铁改签与酒店沟通。\n\nBuilt with Task-Based Language Teaching for travelers and food lovers: decode real menus, handle dietary requests, book high-speed rail, and converse warmly with locals across China.',
    descriptionEn:
      'Built with Task-Based Language Teaching for travelers and food lovers: decode real restaurant menus, specify dietary needs, navigate high-speed rail stations, and converse across regional culinary cultures.',
    level: 'elementary',
    category: '生活口语',
    hskLevel: 'HSK 2–3',
    textbookAlignment: 'TBLT City & Gastronomy Curriculum',
    vocabTarget: 650,
    charTarget: 420,
    lessonsCount: 12,
    coverFileId: null,
    coverUrl: '/catalog/courses/travel-culinary.webp',
    durationMinutes: 45,
    priceCents: 12800,
    capacity: 14,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-07T09:00:00.000Z',
    createdAt: '2026-02-23T09:00:00.000Z',
    updatedAt: '2026-03-07T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Elementary learners planning travel, study abroad, or culinary trips',
    learningOutcomes: Object.freeze([
      'Read authentic menus across Sichuan, Cantonese, and Jiangnan cuisines',
      'Communicate allergies, spice levels, and seating preferences politely',
      'Resolve hotel check-in, train transfer, and museum ticketing issues'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · High-Speed Rail & Airport Transfers',
        detail: 'Ticket changes, platform signs, and ride-hailing confirmation'
      },
      {
        module: 'Unit 2 · Hotel & Homestay Check-in',
        detail: 'Room requests, Wi-Fi/deposits, and local neighborhood tips'
      },
      {
        module: 'Unit 3 · Regional Menus & Dietary Requests',
        detail:
          'Cooking methods, flavors, spice customization, and splitting bills'
      },
      {
        module: 'Unit 4 · Markets, Tea Houses & Cantonese Bridges',
        detail: 'Bargaining etiquette and common Southern/Cantonese food terms'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.hsk34Grammar,
    teacherId: TEACHER_UUIDS.linQingyan,
    teacher: teacherSummary(TEACHER_UUIDS.linQingyan),
    title: 'HSK 3–4 核心语法与听力冲刺 · HSK 3–4 Grammar & Listening',
    titleEn: 'HSK 3–4 Core Grammar & Listening Mastery',
    summary:
      '系统贯通 HSK 3.0 三四级 1,000–2,000 词与 339 项语法点，强化“把”字句、结果补语与短文写作。 · HSK 3.0 Levels 3–4 (2,000 vocab, 339 grammar points, speaking & essays).',
    summaryEn:
      'Bridge from elementary to independent fluency with HSK 3.0 Levels 3–4 (1,000–2,000 vocab, 339 grammar points), bǎ/bèi syntax, and short essay writing.',
    description:
      '针对突破中级瓶颈的学习者，系统梳理“把”字句、“被”字句、结果补语、趋向补语与复句关联词，全面覆盖 HSK 3.0 三级至四级的口语融合题型与短文写作要求。\n\nStructured intermediate mastery covering HSK 3.0 Levels 3–4: bǎ/bèi constructions, directional/resultative complements, natural listening inference, and HSK 4 essay organization.',
    descriptionEn:
      'Structured intermediate mastery covering HSK 3.0 Levels 3–4: bǎ/bèi constructions, directional and resultative complements, natural-speed listening inference, and HSK 4 essay writing.',
    level: 'intermediate',
    category: 'HSK 备考',
    hskLevel: 'HSK 3–4',
    textbookAlignment: 'HSK Standard Course 3–4 · HSK 3.0 GF 0025-2021',
    vocabTarget: 2000,
    charTarget: 1096,
    lessonsCount: 24,
    coverFileId: null,
    coverUrl: '/catalog/courses/hsk-3-4-grammar.webp',
    durationMinutes: 60,
    priceCents: 16800,
    capacity: 16,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-09T09:00:00.000Z',
    createdAt: '2026-02-24T09:00:00.000Z',
    updatedAt: '2026-03-09T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Lower-intermediate learners aiming for HSK 3–4 & university/work readiness',
    learningOutcomes: Object.freeze([
      'Use 把/被 sentences and directional/potential complements accurately',
      'Retell past events and explain causes/conditions in connected paragraphs',
      'Write structured 80–150 character HSK 4 paragraphs with clean grammar'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · 把 & 被 Disposal Constructions',
        detail:
          'Object placement, verb-result requirements & natural avoidance of overuse'
      },
      {
        module: 'Unit 2 · Complements of Result & Direction',
        detail: '完/好/到/懂/起来/下去 in everyday storytelling'
      },
      {
        module: 'Unit 3 · Complex Connectors & Listening Speed',
        detail: '不但…而且…, 虽然…但是…, 只要…就… in fast dialogues'
      },
      {
        module: 'Unit 4 · Integrated Speaking & HSK 4 Essay',
        detail: 'Picture-prompt paragraph building & timed full mock review'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.hskkFluency,
    teacherId: TEACHER_UUIDS.shenZhiwei,
    teacher: teacherSummary(TEACHER_UUIDS.shenZhiwei),
    title: 'HSKK 中高级口语表达训练 · HSKK Fluency & Storytelling',
    titleEn: 'HSKK Intermediate & Advanced Oral Fluency',
    summary:
      '聚焦 HSKK 看图说话、观点陈述、语流音变与影子跟读，全面提升即兴表达流畅度。 · HSKK oral exam training: prosody shadowing, picture narration & opinion defense.',
    summaryEn:
      'Boost spontaneous speaking fluency for HSKK Intermediate & Advanced through prosody shadowing, picture narration, and structured opinion framing.',
    description:
      '很多学习者“能看懂却说不连贯”。沈知微老师通过语块切分、轻重音律、影子跟读（Shadowing）与 HSKK 限时即兴答题模板，让你在 60–120 秒内流畅条理地阐述观点。\n\nClose the gap between passive reading and confident speaking. Features prosody shadowing, natural pause chunking, and timed HSKK picture description & opinion responses.',
    descriptionEn:
      'Close the gap between passive comprehension and fluent speaking with prosody shadowing, natural pause chunking, and timed HSKK picture narration and opinion tasks.',
    level: 'intermediate',
    category: '综合汉语',
    hskLevel: 'HSKK Int–Adv',
    textbookAlignment: 'HSKK Official Syllabus · Prosody & Shadowing Clinic',
    vocabTarget: 1800,
    charTarget: 900,
    lessonsCount: 16,
    coverFileId: null,
    coverUrl: '/catalog/courses/hskk-fluency.webp',
    durationMinutes: 50,
    priceCents: 15800,
    capacity: 12,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-11T09:00:00.000Z',
    createdAt: '2026-02-25T09:00:00.000Z',
    updatedAt: '2026-03-11T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Learners preparing for HSKK or seeking smoother, natural-paced speech',
    learningOutcomes: Object.freeze([
      'Eliminate word-by-word hesitation using multi-syllable speech chunks',
      'Narrate 4-panel pictures with clear time sequence and vivid detail',
      'Deliver structured 2-minute persuasive opinions with discourse markers'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Prosody & Neutral-Tone Rhythm',
        detail:
          'Sentence stress, pause boundaries, and natural filler expressions'
      },
      {
        module: 'Unit 2 · Picture Description Blueprint',
        detail: 'Scene setting, action progression, and inferred motivation'
      },
      {
        module: 'Unit 3 · Spontaneous Opinion Framing',
        detail: 'PEEL argument structure in Mandarin (首先/其次/总而言之)'
      },
      {
        module: 'Unit 4 · Live Timed HSKK Simulation',
        detail: 'Recorded oral drills with syllable-level feedback'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.businessBctMeetings,
    teacherId: TEACHER_UUIDS.chenSiyuan,
    teacher: teacherSummary(TEACHER_UUIDS.chenSiyuan),
    title:
      '商务汉语 BCT：会议与谈判 · Business Chinese: Meetings & Negotiations',
    titleEn: 'Business Chinese BCT: Meetings & Negotiations',
    summary:
      '对标《新丝路商务汉语》与 BCT（B）大纲，演练项目立项、报价磋商、异议处理与合作签约。 · New Silk Road Business Chinese & BCT meetings and negotiation simulations.',
    summaryEn:
      'Aligned to New Silk Road Business Chinese and BCT (B): project kickoffs, pricing negotiations, handling objections, and partnership agreements.',
    description:
      '结合《新丝路商务汉语》与真实跨国商贸案例，训练会议议程主持、礼貌提出异议、让步条件表达（“只要贵方在交期上配合……”）与 BCT 高频商务词汇，适合外企与出海团队。\n\nGrounded in New Silk Road Business Chinese and real APAC deal-making scenarios: lead meetings, negotiate pricing and timelines diplomatically, and master BCT terminology.',
    descriptionEn:
      'Grounded in New Silk Road Business Chinese and authentic APAC commercial scenarios: lead agendas, negotiate terms diplomatically, counter objections, and master BCT vocabulary.',
    level: 'intermediate',
    category: '商务汉语',
    hskLevel: 'BCT B · HSK 4–5',
    textbookAlignment:
      'New Silk Road Business Chinese (《新丝路商务汉语》) · BCT',
    vocabTarget: 2400,
    charTarget: 1200,
    lessonsCount: 18,
    coverFileId: null,
    coverUrl: '/catalog/courses/business-bct-meetings.webp',
    durationMinutes: 60,
    priceCents: 21800,
    capacity: 12,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-13T09:00:00.000Z',
    createdAt: '2026-02-26T09:00:00.000Z',
    updatedAt: '2026-03-13T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Professionals working with Chinese partners, suppliers, or APAC teams',
    learningOutcomes: Object.freeze([
      'Chair bilingual/Mandarin project meetings and summarize action items',
      'Negotiate pricing, MOQ, and delivery milestones with diplomatic face-saving phrasing',
      'Interpret BCT (B) contracts, memos, and financial performance summaries'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Introductions & Agenda Setting',
        detail:
          'Titles, company profiles, opening remarks & meeting transitions'
      },
      {
        module: 'Unit 2 · Pricing, Quotes & Trade Terms',
        detail:
          'Quoting figures, discounts, payment schedules & conditional offers'
      },
      {
        module: 'Unit 3 · Diplomatic Pushback & Consensus',
        detail: 'Saving face (留面子), softening refusals, and win-win framing'
      },
      {
        module: 'Unit 4 · Deal Closure & BCT Mock Case',
        detail: 'Simulated contract negotiation & executive summary wrap-up'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.workplacePresentations,
    teacherId: TEACHER_UUIDS.chenSiyuan,
    teacher: teacherSummary(TEACHER_UUIDS.chenSiyuan),
    title: '跨文化职场邮件与汇报 · Business Presentations & Email',
    titleEn: 'Executive Business Briefings, Formal Email & Workplace Register',
    summary:
      '精修中文商务书面敬语、季度汇报结构与跨文化上下级沟通策略，全面提升职场专业度。 · Executive Business Chinese briefings, formal email register, and workplace etiquette.',
    summaryEn:
      'Refine formal written Mandarin, quarterly executive presentations, and cross-cultural stakeholder communication for senior professionals.',
    description:
      '针对需要在中文职场汇报数据、撰写正式邮件及协调跨部门项目的进阶学习者。课程深度剖析中文口语与书面公文语体差异（敬辞、谦辞、过渡逻辑词），并提供逐句修改反馈。\n\nDesigned for professionals presenting KPIs, writing formal correspondence, and managing Chinese-speaking stakeholders with polished register and cultural nuance.',
    descriptionEn:
      'Designed for professionals presenting metrics, drafting formal correspondence, and managing cross-cultural teams with polished executive register.',
    level: 'advanced',
    category: '商务汉语',
    hskLevel: 'BCT B+ · HSK 5–6',
    textbookAlignment: 'Executive Mandarin & Corporate Register Workshop',
    vocabTarget: 3600,
    charTarget: 1600,
    lessonsCount: 14,
    coverFileId: null,
    coverUrl: '/catalog/courses/workplace-presentations.webp',
    durationMinutes: 60,
    priceCents: 22800,
    capacity: 10,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-15T09:00:00.000Z',
    createdAt: '2026-02-27T09:00:00.000Z',
    updatedAt: '2026-03-15T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Managers, consultants, and bilingual team leads operating in Mandarin',
    learningOutcomes: Object.freeze([
      'Write crisp formal Chinese emails using appropriate honorifics and sign-offs',
      'Present quarterly data trends, risks, and mitigation plans persuasively',
      'Navigate implicit feedback cues and cross-cultural hierarchy smoothly'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Formal Email Architecture',
        detail:
          'Salutation hierarchy, request framing, and concise executive summaries'
      },
      {
        module: 'Unit 2 · Data Storytelling & Slide Narratives',
        detail:
          'Year-over-year metrics, variance explanations, and Q&A handling'
      },
      {
        module: 'Unit 3 · Cross-Cultural Stakeholder Alignment',
        detail:
          'Indirect disagreement, escalation etiquette, and consensus building'
      },
      {
        module: 'Unit 4 · Capstone Boardroom Briefing',
        detail: '10-minute live executive presentation with register audit'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.teaCultureIdioms,
    teacherId: TEACHER_UUIDS.zhouZimo,
    teacher: teacherSummary(TEACHER_UUIDS.zhouZimo),
    title: '中国茶文化与日常雅言 · Tea Culture, Etiquette & Idioms',
    titleEn: 'Chinese Tea Culture, Etiquette & Living Idioms',
    summary:
      '从六大茶类、茶席礼仪切入，掌握生活高频成语典故与得体社交雅言。 · Tea ceremony vocabulary, hospitality etiquette, and living four-character chengyu.',
    summaryEn:
      'Explore China’s six tea categories, gongfu tea etiquette, and living four-character idioms (成语) used naturally in cultured conversation.',
    description:
      '由高级茶艺师兼北大 TCSOL 导师周子墨主讲。以茶会友是最地道的中式社交场景之一，课程将带你认识龙井、铁观音、乌龙与普洱的风味表达，并学会在恰当语境自然运用 40 个高频成语。\n\nTaught by Peking University TCSOL mentor & senior tea master Zhou Zimo. Learn gongfu tea vocabulary, hosting etiquette, and 40 living chengyu idioms that elevate everyday conversation.',
    descriptionEn:
      'Taught by Peking University TCSOL mentor and certified tea master Zhou Zimo. Explore gongfu tea aesthetics, hosting rituals, and 40 living chengyu idioms for natural cultural fluency.',
    level: 'intermediate',
    category: '文化口语',
    hskLevel: 'HSK 4–5',
    textbookAlignment: 'Cultural Pragmatics & Chengyu Discourse Series',
    vocabTarget: 2200,
    charTarget: 1100,
    lessonsCount: 14,
    coverFileId: null,
    coverUrl: '/catalog/courses/tea-culture-idioms.webp',
    durationMinutes: 60,
    priceCents: 18800,
    capacity: 12,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-17T09:00:00.000Z',
    createdAt: '2026-02-28T09:00:00.000Z',
    updatedAt: '2026-03-17T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Intermediate+ learners eager to deepen cultural literacy & idiomatic speech',
    learningOutcomes: Object.freeze([
      'Describe tea aroma, brew temperature, and hospitality customs naturally',
      'Use 40 high-frequency chengyu accurately without forced textbook tone',
      'Handle gifting, festival greetings, and refined social small talk'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Six Tea Families & Tasting Lexicon',
        detail:
          'Green, oolong, black, white, yellow, and pu-erh sensory descriptors'
      },
      {
        module: 'Unit 2 · Gongfu Tea Ritual & Hospitality',
        detail:
          'Kouzhi etiquette (叩指礼), host/guest roles, and polite compliments'
      },
      {
        module: 'Unit 3 · Living Chengyu in Conversation',
        detail: 'Origins and modern usage of 40 essential four-character idioms'
      },
      {
        module: 'Unit 4 · Solar Terms & Seasonal Living',
        detail:
          'Traditional festivals, seasonal wellness, and cultural storytelling'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.classicalPoetryArt,
    teacherId: TEACHER_UUIDS.zhouZimo,
    teacher: teacherSummary(TEACHER_UUIDS.zhouZimo),
    title: '诗词书画里的中文之美 · Classical Poetry, Calligraphy & Aesthetics',
    titleEn: 'Classical Poetry, Calligraphy & Chinese Aesthetics',
    summary:
      '品读唐诗宋词平仄韵律，理解篆隶楷行草书法与山水画意境，衔接文言雅语与现代表达。 · Tang/Song poetry cadence, brushwork terminology, and aesthetic discourse.',
    summaryEn:
      'Appreciate Tang and Song poetry cadence, calligraphy scripts, and ink-wash aesthetics while connecting classical expressions to modern Mandarin.',
    description:
      '精选王维、李白、苏轼等代表诗作与传世书画赏析，解析古典意象（留白、意境、平仄）及其在当代演讲、写作与艺术鉴赏中的活态运用，适合中高级文化爱好者。\n\nRead iconic Tang and Song poems alongside calligraphy and ink-painting masterpieces, learning how classical metaphors and literary phrasing enrich modern spoken and written Chinese.',
    descriptionEn:
      'Explore iconic Tang and Song poems alongside calligraphy scripts and ink-wash aesthetics, discovering how classical imagery and concise phrasing enrich modern Chinese discourse.',
    level: 'advanced',
    category: '文化口语',
    hskLevel: 'HSK 5–6',
    textbookAlignment: 'Peking University Cultural Aesthetics Reader',
    vocabTarget: 3800,
    charTarget: 1800,
    lessonsCount: 16,
    coverFileId: null,
    coverUrl: '/catalog/courses/classical-poetry-art.webp',
    durationMinutes: 60,
    priceCents: 20800,
    capacity: 12,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-19T09:00:00.000Z',
    createdAt: '2026-03-01T09:00:00.000Z',
    updatedAt: '2026-03-19T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Advanced learners, humanities students, and art/museum enthusiasts',
    learningOutcomes: Object.freeze([
      'Recite classic Tang/Song poems with authentic tonal cadence and imagery analysis',
      'Discuss calligraphy scripts, seal carving, and ink-painting composition in Chinese',
      'Incorporate concise classical allusions gracefully into modern speech and essays'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Tang Quatrains & Tonal Cadence',
        detail: 'Ping-ze rhythm in Wang Wei and Li Bai landscape poetry'
      },
      {
        module: 'Unit 2 · Song Ci Lyrics & Emotional Imagery',
        detail: 'Su Shi and Li Qingzhao metaphors in modern expression'
      },
      {
        module: 'Unit 3 · The Four Treasures & Five Scripts',
        detail:
          'Seal, clerical, regular, running, and cursive calligraphy aesthetics'
      },
      {
        module: 'Unit 4 · Museum Tour & Aesthetic Critique',
        detail:
          'Articulating artistic impressions (留白/神韵) in fluent Mandarin'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.apIbStrategy,
    teacherId: TEACHER_UUIDS.guNianan,
    teacher: teacherSummary(TEACHER_UUIDS.guNianan),
    title: 'AP / IB 中文高分冲刺 · AP & IB Chinese Exam Strategy',
    titleEn: 'AP & IB Chinese Language & Culture Strategy',
    summary:
      '融合《中文听说读写》与 AP 六大主题 / IB SL·HL 评估标准，精练邮件回复、故事叙述与文化对比。 · Integrated Chinese + AP 6 themes & IB SL/HL oral and email mastery.',
    summaryEn:
      'Combine Integrated Chinese with AP 6 global themes and IB SL/HL assessment rubrics for top scores in email responses, story narration, and cultural comparisons.',
    description:
      '由 AP/IB 认证教师顾念安执教，严格对应 College Board AP Chinese 六大主题与 IB Mandarin B SL/HL 评分标准。重点打磨 2 分钟文化对比演讲、看图讲故事、邮件回复与文本分析。\n\nCoached by certified AP/IB specialist Gu Nian’an, integrating Integrated Chinese with official rubrics for AP’s 6 themes and IB SL/HL oral & written assessments.',
    descriptionEn:
      'Coached by certified AP/IB specialist Gu Nian’an, bridging Integrated Chinese with official scoring rubrics for AP’s six themes and IB Mandarin B SL/HL assessments.',
    level: 'intermediate',
    category: '青少与考试',
    hskLevel: 'AP / IB',
    textbookAlignment:
      'Integrated Chinese (《中文听说读写》) · AP & IB Rubrics',
    vocabTarget: 2200,
    charTarget: 1100,
    lessonsCount: 20,
    coverFileId: null,
    coverUrl: '/catalog/courses/ap-ib-strategy.webp',
    durationMinutes: 60,
    priceCents: 19800,
    capacity: 12,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-21T09:00:00.000Z',
    createdAt: '2026-03-02T09:00:00.000Z',
    updatedAt: '2026-03-21T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'High school students preparing for AP Chinese or IB Mandarin B SL/HL',
    learningOutcomes: Object.freeze([
      'Deliver structured 2-minute AP Cultural Presentations covering all rubric dimensions',
      'Write high-scoring email responses and IB text-type compositions (blog, speech, letter)',
      'Master all 6 AP/IB themes from family/community to global environmental challenges'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · AP 6 Themes & IB Core Vocabulary',
        detail:
          'Families, science/tech, beauty/aesthetics, contemporary life & global issues'
      },
      {
        module: 'Unit 2 · Email Response & Text-Type Writing',
        detail: 'Idiomatic closings, rhetorical questions & cohesive connectors'
      },
      {
        module: 'Unit 3 · 4-Picture Story Narration',
        detail: 'Coherent sequencing, emotional detail & time-clause variety'
      },
      {
        module: 'Unit 4 · 2-Min Cultural Comparison & IB Oral',
        detail: 'Timed simulated exam interviews with rubric scorecards'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.yctYouthStories,
    teacherId: TEACHER_UUIDS.guNianan,
    teacher: teacherSummary(TEACHER_UUIDS.guNianan),
    title: 'YCT 青少年趣味故事中文 · Youth Chinese Storytelling (YCT 1–4)',
    titleEn: 'Youth Chinese Storytelling (YCT 1–4 & Easy Steps)',
    summary:
      '结合《YCT标准教程》《轻松学中文》与 TPRS 互动故事法，让 6–15 岁青少儿快乐开口说中文。 · YCT Standard Course & Easy Steps to Chinese via TPRS storytelling.',
    summaryEn:
      'Engaging Chinese for ages 6–15 combining YCT Standard Course, Easy Steps to Chinese, and interactive TPRS storytelling games.',
    description:
      '告别枯燥抄写！课程以 TPRS 故事教学法为核心，将《YCT标准教程》与《轻松学中文》的核心词句融入趣味角色故事、汉字象形动画与课堂小游戏，稳步覆盖 YCT 1–4 级要求。\n\nSay goodbye to rote memorization. Using TPRS interactive storytelling alongside YCT Standard Course & Easy Steps to Chinese, young learners aged 6–15 build joyful speaking and reading confidence.',
    descriptionEn:
      'Designed for learners aged 6–15 using interactive TPRS storytelling alongside YCT Standard Course and Easy Steps to Chinese, building lasting speaking and reading joy.',
    level: 'beginner',
    category: '青少与考试',
    hskLevel: 'YCT 1–4',
    textbookAlignment:
      'YCT Standard Course & Easy Steps to Chinese (《轻松学中文》)',
    vocabTarget: 600,
    charTarget: 320,
    lessonsCount: 18,
    coverFileId: null,
    coverUrl: '/catalog/courses/yct-youth-stories.webp',
    durationMinutes: 40,
    priceCents: 12000,
    capacity: 10,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-23T09:00:00.000Z',
    createdAt: '2026-03-03T09:00:00.000Z',
    updatedAt: '2026-03-23T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Children & teens aged 6–15 (heritage and non-heritage beginners)',
    learningOutcomes: Object.freeze([
      'Retell short illustrated Mandarin stories using full sentences',
      'Recognize pictographic characters and everyday school/family vocabulary',
      'Pass YCT Levels 1–4 listening and reading sections with confidence'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Animals, Colors & Family Stories',
        detail: 'Interactive TPRS story co-creation & tone play'
      },
      {
        module: 'Unit 2 · School Day & Hobbies',
        detail:
          'Daily routines, sports, and favorite subjects in full sentences'
      },
      {
        module: 'Unit 3 · Pictographs & Character Puzzles',
        detail: 'Evolution of 山/水/火/木/日/月 into modern radicals'
      },
      {
        module: 'Unit 4 · YCT Showcase & Mini Theater',
        detail: 'Student-led story performance & YCT readiness check'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.hsk56Reading,
    teacherId: TEACHER_UUIDS.xuRuoqing,
    teacher: teacherSummary(TEACHER_UUIDS.xuRuoqing),
    title: 'HSK 5–6 深度阅读与议论文写作 · HSK 5–6 Reading & Essays',
    titleEn: 'HSK 5–6 Reading & Argumentative Writing Mastery',
    summary:
      '系统拓展 HSK 3.0 五六级 3,600–5,400 词与 459 项语法，精练长难句拆解、缩写作答与议论文结构。 · HSK 3.0 Levels 5–6 (5,400 vocab, editorial reading & essays).',
    summaryEn:
      'Master HSK 3.0 Levels 5–6 (3,600–5,400 vocab, 459 grammar points): long-sentence parsing, summary rewriting, and persuasive essay composition.',
    description:
      '面向冲刺高阶水平的成人与高校学习者，系统拆解《HSK标准教程》5–6 册报刊文摘、长难定语从句与近义词辨析（如“必须/必需”“反映/反应”），并针对 HSK 6 缩写与议论文写作逐篇精批。\n\nFor upper-intermediate and advanced learners targeting HSK 5–6: dissect authentic essays, master near-synonym nuances, and sharpen HSK 6 summary-rewriting and argumentative essays.',
    descriptionEn:
      'For upper-intermediate learners targeting HSK 5–6: dissect authentic essays, distinguish near-synonyms, parse complex modifiers, and master HSK 6 summary rewriting and argumentation.',
    level: 'advanced',
    category: 'HSK 备考',
    hskLevel: 'HSK 5–6',
    textbookAlignment: 'HSK Standard Course 5–6 · HSK 3.0 GF 0025-2021',
    vocabTarget: 5400,
    charTarget: 1940,
    lessonsCount: 24,
    coverFileId: null,
    coverUrl: '/catalog/courses/hsk-5-6-reading.webp',
    durationMinutes: 60,
    priceCents: 23800,
    capacity: 14,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-25T09:00:00.000Z',
    createdAt: '2026-03-04T09:00:00.000Z',
    updatedAt: '2026-03-25T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Upper-intermediate learners pursuing HSK 5–6 or Chinese-taught degrees',
    learningOutcomes: Object.freeze([
      'Distinguish 120+ high-frequency HSK 5–6 near-synonym pairs in context',
      'Spot syntactic errors rapidly in HSK 6 sick-sentence (语病) sections',
      'Write concise 400-character HSK 6 summaries and persuasive essays'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Near-Synonym & Collocation Precision',
        detail:
          'Semantic prosody, formal verbs, and fixed idiomatic collocations'
      },
      {
        module: 'Unit 2 · Long-Sentence & 语病 Diagnostics',
        detail:
          'Untangling multi-clause modifiers and structural sentence errors'
      },
      {
        module: 'Unit 3 · HSK 6 10-Minute Narrative Summary',
        detail: 'Memory anchoring and 400-character objective condensation'
      },
      {
        module: 'Unit 4 · Editorial Discourse & Mock Exams',
        detail: 'Timed reading comprehension and argumentative essay critiques'
      }
    ])
  }),
  Object.freeze({
    id: COURSE_UUIDS.hsk79Discourse,
    teacherId: TEACHER_UUIDS.xuRuoqing,
    teacher: teacherSummary(TEACHER_UUIDS.xuRuoqing),
    title: '当代中国社会与学术科技中文 · HSK 7–9 Academic & Tech Discourse',
    titleEn: 'HSK 7–9 Academic, Tech & Social Discourse Seminar',
    summary:
      '对标 HSK 3.0 七至九级 11,000 词库与 593 项语法点，聚焦学术讲座、人工智能与医疗政策深度研讨。 · HSK 3.0 Band 7–9 (11,000 vocab): seminars, tech/medical translation & debate.',
    summaryEn:
      'Aligned to HSK 3.0 Advanced Band 7–9 (11,000 vocab, 593 grammar points): academic seminars, AI & healthcare terminology, and bidirectional translation.',
    description:
      '代表国际中文教育最高阶标准（HSK 3.0 七至九级，11,000 词、3,088 识读字、593 语法点）。每期围绕人工智能伦理、新能源产业、公共卫生与社会治理展开研讨，训练学术演讲与英汉双向口笔译能力。\n\nBuilt for HSK 3.0 Band 7–9 mastery (11,000 words, 593 grammar points): seminar debates on AI, green tech, healthcare, and public policy alongside academic writing and translation.',
    descriptionEn:
      'Built for HSK 3.0 Band 7–9 mastery (11,000 vocabulary target, 593 grammar points): lead academic seminars on AI, sustainability, healthcare, and public policy with bidirectional translation.',
    level: 'advanced',
    category: '综合汉语',
    hskLevel: 'HSK 7–9',
    textbookAlignment: 'HSK 3.0 GF 0025-2021 Advanced Band 7–9',
    vocabTarget: 11000,
    charTarget: 3088,
    lessonsCount: 20,
    coverFileId: null,
    coverUrl: '/catalog/courses/hsk-7-9-discourse.webp',
    durationMinutes: 60,
    priceCents: 22000,
    capacity: 10,
    status: 'published',
    rejectionReason: null,
    publishedAt: '2026-03-27T09:00:00.000Z',
    createdAt: '2026-03-05T09:00:00.000Z',
    updatedAt: '2026-03-27T09:00:00.000Z',
    isSimulated: true,
    targetAudience:
      'Sinology scholars, researchers, translators, and HSK 6+ graduates',
    learningOutcomes: Object.freeze([
      'Deliver 15-minute academic presentations and defend claims under Q&A',
      'Comprehend specialized lectures across tech, economics, and public health',
      'Perform accurate Chinese–English bidirectional summarization and translation'
    ]),
    syllabus: Object.freeze([
      {
        module: 'Unit 1 · Academic Register & Classical Compression',
        detail:
          'Four-character literary frames and formal hedging in research papers'
      },
      {
        module: 'Unit 2 · AI, Digital Economy & Tech Lexicon',
        detail:
          'Contemporary policy briefs, computing terms, and industry interviews'
      },
      {
        module: 'Unit 3 · Healthcare, Society & Urbanization',
        detail: 'Sociological data commentary and nuanced debate structures'
      },
      {
        module: 'Unit 4 · HSK 7–9 Translation & Seminar Defense',
        detail: 'Sight translation and formal academic paper abstract workshop'
      }
    ])
  })
])

export const SIMULATED_TEACHER_IDS = new Set(
  SIMULATED_TEACHERS.map((teacher) => teacher.id)
)

export const SIMULATED_COURSE_IDS = new Set(
  SIMULATED_COURSES.map((course) => course.id)
)

export const SIMULATED_TEACHER_EMAILS = new Set(
  SIMULATED_TEACHERS.map((teacher) => teacher.email)
)

export function getSimulatedTeacherById(teacherId) {
  return TEACHER_MAP[teacherId] ?? null
}

export function getSimulatedCoursesForTeacher(teacherId) {
  return SIMULATED_COURSES.filter((course) => course.teacherId === teacherId)
}

export function getSimulatedCourseById(courseId) {
  return SIMULATED_COURSES.find((course) => course.id === courseId) ?? null
}

export function getSimulatedTeacherBusySlots(teacherId, nowMs = Date.now()) {
  if (!SIMULATED_TEACHER_IDS.has(teacherId)) {
    return []
  }

  const index = SIMULATED_TEACHERS.findIndex((item) => item.id === teacherId)
  const baseDate = new Date(nowMs)
  baseDate.setUTCMinutes(0, 0, 0)

  const slots = []
  const offsets = [
    { dayOffset: 1, hourUtc: 2 + (index % 3), durationMinutes: 60 },
    { dayOffset: 2, hourUtc: 11 + (index % 2), durationMinutes: 45 },
    { dayOffset: 4, hourUtc: 6 + (index % 4), durationMinutes: 60 }
  ]

  for (const offset of offsets) {
    const start = new Date(baseDate)
    start.setUTCDate(start.getUTCDate() + offset.dayOffset)
    start.setUTCHours(offset.hourUtc, 0, 0, 0)
    if (start.getTime() <= nowMs) {
      start.setUTCDate(start.getUTCDate() + 1)
    }
    const end = new Date(start.getTime() + offset.durationMinutes * 60_000)
    slots.push({
      start: start.toISOString(),
      end: end.toISOString()
    })
  }

  return slots
}
