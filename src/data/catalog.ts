import {
  projectProducts,
  existingProjectProducts,
} from './project-products.ts';
import { familyProducts } from './family-products.ts';
import { products, type ProductData, type Copy } from './products.ts';
export type CatalogProduct = Pick<
  ProductData,
  | 'slug'
  | 'name'
  | 'storeName'
  | 'subtitle'
  | 'summary'
  | 'value'
  | 'description'
>;
export const catalog: readonly CatalogProduct[] = [
  ...products,
  ...familyProducts,
  ...projectProducts,
  ...existingProjectProducts,
  {
    slug: 'formalsflow',
    name: 'FormalsFlow',
    storeName: 'FormalsFlow: Wedding Shot List',
    subtitle: ['Family Formals & Retake Cues', '家庭合影与补拍提示'],
    summary: [
      'Keep family formals moving when the plan changes.',
      '计划变化时，让家庭合影继续进行。',
    ],
    value: [
      'Away, partial and retake stay accountable.',
      '暂离、部分拍摄与补拍均明确核对。',
    ],
    description: [
      'A local iPhone tool for wedding photographers and assistants managing named groups, missing people, retakes and portable backups.',
      '为婚礼摄影师和现场助理提供的本地 iPhone 工具，管理具名组合、暂离人员、补拍和便携备份。',
    ],
  },
  {
    slug: 'linelilt',
    name: 'LineLilt',
    storeName: 'LineLilt: Reading Fluency',
    subtitle: ['Read Aloud in Tiny Plays', '在小短剧中大声朗读'],
    summary: ['Take a role. Read with feeling.', '选一个角色，读出感情。'],
    value: [
      'Retry a line. Hear both takes in the scene.',
      '重读一句，在剧情里听两个版本。',
    ],
    description: [
      'For children who can read short English sentences: 12 original plays, optional phrase cues, same-scene comparisons and parent-created materials.',
      '适合已能读简短英文句子的儿童：12 篇原创短剧、可选意群提示、同情境比较和家长自建材料。',
    ],
  },
  {
    slug: 'affixhop',
    name: 'AffixHop',
    storeName: 'AffixHop: Word Meaning Games',
    subtitle: ['Make Prefixes Come to Life', '让前缀含义活起来'],
    summary: ['Change a word. Explore its meaning.', '改变词语，探索含义。'],
    value: ['Predict, compare and try a new word.', '预测、比较并尝试新词。'],
    description: [
      'For ages 6–8: explore selected meanings of re- and un- through 36 visual word activities. Three demos stay free.',
      '适合 6–8 岁儿童：通过 36 个可视化词语活动探索 re- 和 un- 的部分含义，三个演示永久免费。',
    ],
  },
  {
    slug: 'cluemend',
    name: 'ClueMend',
    storeName: 'ClueMend: Talk & Build',
    subtitle: ['Listening & Describing Games', '倾听与描述游戏'],
    summary: ['Describe, listen and build together.', '描述、倾听，一起搭建。'],
    value: ['Two players. One device.', '两位伙伴，一台设备。'],
    description: [
      'For ages 6–8 and a familiar partner: make your own clues, rebuild a secret scene and ask for clearer information.',
      '适合 6–8 岁儿童与熟悉的伙伴：自己描述线索、重建秘密场景，并主动提问获取更清楚的信息。',
    ],
  },
  {
    slug: 'minutesprout',
    name: 'MinuteSprout',
    storeName: 'MinuteSprout: Kids Time Games',
    subtitle: ['Learn time by doing', '动手学习时间'],
    summary: [
      'Predict and measure everyday activities together.',
      '一起预测并测量日常活动的用时。',
    ],
    value: [
      'Make time something children can explore.',
      '让孩子在探索中理解时间。',
    ],
    description: [
      'For ages 6–8: guess how long an activity takes, measure it, and plan with personal time cards.',
      '适合 6–8 岁儿童：猜测活动用时，动手测量，再用个人时间卡练习安排。',
    ],
  },
  {
    slug: 'storyundo',
    name: 'StoryUndo',
    storeName: 'StoryUndo: Math Word Problems',
    subtitle: ['Act out addition and subtraction', '动手理解加法与减法'],
    summary: [
      'Build, play and undo math stories.',
      '构造、正放与倒放数学故事。',
    ],
    value: ['Build a story you can check.', '构造可以检验的故事。'],
    description: [
      'For ages 6–8: place the facts, predict, and check one-step math stories. Six stories stay free; one purchase unlocks 42 more.',
      '适合 6–8 岁儿童：摆放事实、预测并检验一步数学故事。六题永久免费，一次购买解锁其余 42 题。',
    ],
  },
];
export const categories: readonly {
  id: string;
  title: Copy;
  slugs: readonly string[];
}[] = [
  {
    id: 'work',
    title: ['Work & Business', '工作与业务'],
    slugs: [
      'samejob',
      'gearproof',
      'tmproof',
      'pressrecipe',
      'formalsflow',
      'batchmise',
      'patchrelay',
      'seamcarry',
      'siterevisit',
      'panebatch',
      'kilnpair',
      'refsettle',
      'loadquilt',
    ],
  },
  {
    id: 'animals',
    title: ['Animal Records', '动物记录'],
    slugs: ['litterround', 'calvingpocket'],
  },
  { id: 'music', title: ['Music Practice', '音乐练习'], slugs: ['cueladder'] },
  { id: 'fitness', title: ['Fitness', '运动训练'], slugs: ['hybridloop'] },
  {
    id: 'family',
    title: ['Kids & Family', '儿童与家庭'],
    slugs: [
      'turnmath',
      'minutesprout',
      'botsteps',
      'heardraw',
      'rulesprout',
      'tilltinker',
      'storyundo',
      'cluemend',
      'affixhop',
      'linelilt',
      'carttinker',
      'beatmend',
    ],
  },
];
export const appTasks: Record<string, Copy> = {
  samejob: ['Invoices', '开票'],
  gearproof: ['Equipment loans', '器材借还'],
  tmproof: ['T&M tickets', '工时材料工单'],
  pressrecipe: ['Heat press tests', '热压测试'],
  litterround: ['Puppy weights', '幼犬体重'],
  calvingpocket: ['Calf records', '产犊记录'],
  hybridloop: ['Workout timer', '训练计时'],
};
export const featured = [
  'samejob',
  'gearproof',
  'tmproof',
  'pressrecipe',
  'litterround',
  'calvingpocket',
].map((slug) => catalog.find((p) => p.slug === slug)!);
export const supportProducts = catalog.toSorted((a, b) =>
  a.name.localeCompare(b.name, 'en'),
);
// Public US listings checked against Apple's public pages/lookup endpoint.
// A US URL is not a claim of worldwide availability or a device purchase test.
export const listings: Record<
  string,
  {
    url: string;
    ios: number;
    verified: string;
    appId: number;
    storeName: string;
    version: string;
    source: string;
    priceRegion: string;
  }
> = {
  samejob: {
    url: 'https://apps.apple.com/us/app/invoice-maker-samejob/id6814700434',
    ios: 17,
    verified: '2026-12-26',
    appId: 6814700434,
    storeName: 'Invoice Maker: SameJob',
    version: '1.0',
    source: 'https://itunes.apple.com/lookup?id=6814700434&country=us',
    priceRegion: 'US; lookup confirms free download only, not IAP pricing',
  },
  gearproof: {
    url: 'https://apps.apple.com/us/app/gearproof-equipment-checkout/id6814847023',
    ios: 18,
    verified: '2026-12-26',
    appId: 6814847023,
    storeName: 'GearProof: Equipment Checkout',
    version: '1.0.1',
    source: 'https://itunes.apple.com/lookup?id=6814847023&country=us',
    priceRegion: 'US; lookup confirms free download only, not IAP pricing',
  },
  litterround: {
    url: 'https://apps.apple.com/us/app/litterround-puppy-tracker/id6814862263',
    ios: 18,
    verified: '2026-12-26',
    appId: 6814862263,
    storeName: 'LitterRound: Puppy Tracker',
    version: '1.0',
    source: 'https://itunes.apple.com/lookup?id=6814862263&country=us',
    priceRegion: 'US; lookup confirms free download only, not IAP pricing',
  },
  tmproof: {
    url: 'https://apps.apple.com/us/app/tmproof-t-m-tickets/id6814884804',
    ios: 18,
    verified: '2026-12-26',
    appId: 6814884804,
    storeName: 'TMProof: T&M Tickets',
    version: '1.0',
    source: 'https://itunes.apple.com/lookup?id=6814884804&country=us',
    priceRegion: 'US; lookup confirms free download only, not IAP pricing',
  },
  pressrecipe: {
    url: 'https://apps.apple.com/us/app/pressrecipe-heat-press-log/id6816618604',
    ios: 18,
    verified: '2026-12-26',
    appId: 6816618604,
    storeName: 'PressRecipe: Heat Press Log',
    version: '1.0.0',
    source: 'https://itunes.apple.com/lookup?id=6816618604&country=us',
    priceRegion: 'US; lookup confirms free download only, not IAP pricing',
  },
  calvingpocket: {
    url: 'https://apps.apple.com/us/app/calvingpocket-calf-records/id6815103146',
    ios: 18,
    verified: '2026-12-26',
    appId: 6815103146,
    storeName: 'CalvingPocket: Calf Records',
    version: '1.1',
    source: 'https://itunes.apple.com/lookup?id=6815103146&country=us',
    priceRegion: 'US; lookup confirms free download only, not IAP pricing',
  },
  hybridloop: {
    url: 'https://apps.apple.com/us/app/hybridloop-workout-timer/id6815237954',
    ios: 18,
    verified: '2026-12-26',
    appId: 6815237954,
    storeName: 'HybridLoop: Workout Timer',
    version: '1.0.2',
    source: 'https://itunes.apple.com/lookup?id=6815237954&country=us',
    priceRegion: 'US; lookup confirms free download only, not IAP pricing',
  },
};
// A missing verified link is not proof of an app's review or release status.
export const availability = (slug: string): Copy =>
  listings[slug]
    ? ['Available on the US App Store', '已在美国 App Store 上架']
    : ['Download link not yet available', '下载链接暂未提供'];
export const highlights: Record<
  string,
  { price: Copy; data: Copy; seo: Copy; fit?: Copy }
> = {
  hybridloop: {
    price: [
      '7-day full trial · US$19.99 lifetime · No subscription',
      '7 天完整试用 · 美区 US$19.99 终身买断 · 无订阅',
    ],
    data: [
      'Workout plans and results are stored on your iPhone, with optional private iCloud sync.',
      '训练计划和成绩保存在 iPhone 上，可选用私有 iCloud 同步。',
    ],
    seo: [
      'HybridLoop — Hybrid Workout Timer for iPhone',
      'HybridLoop — iPhone 混合训练计时器',
    ],
    fit: [
      'Use your own race splits to plan practice or bring a workout you already follow. Pin a favorite to get back to it quickly.',
      '从自己的比赛分段开始单练，也可用已有训练计划。把常练内容置顶，下次更快开始。',
    ],
  },
  tmproof: {
    fit: [
      'Choose it to document extra work and itemized labor, materials and equipment. A signed acknowledgment is not a payment guarantee or a replacement for a formal change order.',
      '适合记录额外工作以及人工、材料和设备明细。现场签认不保证付款，也不能代替正式变更单。',
    ],
    price: [
      '7-day full trial · $9.99 lifetime · No subscription',
      '7 天完整试用 · $9.99 终身买断 · 无订阅',
    ],
    data: [
      'Keep T&M tickets, photos and signatures on your device. Export a backup before moving phones.',
      '工时与材料工单、照片和签认保存在本机，换机前请导出备份。',
    ],
    seo: [
      'TMProof — Time and Materials Ticket App for Contractors',
      'TMProof — 额外工作的工时与材料工单',
    ],
  },
  calvingpocket: {
    fit: [
      'Choose it for offline birth records with dam and calf identifiers, including details completed later. It is not full herd management and does not track vaccination, photos or weight history.',
      '适合离线记录出生及母牛、犊牛标识，允许稍后补全细节。它不是完整牛群管理系统，不追踪疫苗、照片或体重历史。',
    ],
    price: [
      '7-day full trial · $19.99 lifetime · No subscription',
      '7 天完整试用 · $19.99 终身买断 · 无订阅',
    ],
    data: [
      'No herd setup. Save without a calf tag, then complete the same record later. Activate access before heading offline.',
      '无需牛群配置，没有耳标也能保存，再补齐同一条记录。离线出发前先激活访问权限。',
    ],
    seo: [
      'CalvingPocket — Offline Calving and Calf Record App',
      'CalvingPocket — 产犊与犊牛记录',
    ],
  },
  samejob: {
    fit: [
      'Choose it for repeat-customer invoices and estimates on iPhone. It is a document and payment-status workflow; do not treat a recorded payment status as proof of payment or automatic payment collection.',
      '适合在 iPhone 上为回头客开具发票与估价单。它用于文档与付款状态记录；已记录的状态不代表付款凭证或自动收款。',
    ],
    price: [
      '5 free invoices and estimates combined each month · Pro $29.99 lifetime, $1.49/month or $14.99/year',
      '每月免费确认合计 5 张发票和估价单 · Pro $29.99 终身、$1.49/月或 $14.99/年',
    ],
    data: [
      'No app account needed. Work locally, with optional private iCloud sync.',
      '无需 App 账号，可本地工作，也可使用私有 iCloud 同步。',
    ],
    seo: [
      'SameJob — Invoice App for Repeat Customers',
      'SameJob — 面向回头客的开票 App',
    ],
  },
  gearproof: {
    fit: [
      'Choose it for local equipment handoffs, partial returns and condition records. If automatic synchronization across team phones is required, this local-only workflow is not a fit.',
      '适合本机器材交接、部分归还与状况记录。如果必须自动同步团队多台手机，本地记录流程不适用。',
    ],
    price: [
      '7-day full trial · $19.99 lifetime · No subscription',
      '7 天完整试用 · $19.99 终身买断 · 无订阅',
    ],
    data: [
      'Records stay on this iPhone. Export a backup before moving devices; no automatic cloud sync.',
      '记录保存在这台 iPhone 上。换机前请导出备份；不支持自动云同步。',
    ],
    seo: [
      'GearProof — Equipment Checkout App for Small Teams',
      'GearProof — 小团队器材借出与归还记录',
    ],
  },
  litterround: {
    fit: [
      'Choose it for individual puppy identity, weight and care-round records. It records observations, not diagnosis, medication or feeding advice.',
      '适合记录幼犬个体、体重与护理轮次。它记录观察事实，不提供诊断、用药或喂养建议。',
    ],
    price: [
      '7-day full trial · $9.99 lifetime · No subscription',
      '7 天完整试用 · $9.99 终身买断 · 无订阅',
    ],
    data: [
      'Keep puppy care records on your device. Export a full backup before moving phones.',
      '幼犬护理记录保存在本机，换机前请导出完整备份。',
    ],
    seo: [
      'LitterRound — Puppy Weight and Care Record App',
      'LitterRound — 幼犬称重与护理记录',
    ],
  },
  pressrecipe: {
    fit: [
      'Choose it to record your own tests, sample settings and later wash observations. It does not recommend temperatures or guarantee material safety or results; follow equipment and material instructions.',
      '适合记录自己的测试、样品参数与后续水洗观察。它不推荐温度、不保证材料安全或结果；请遵循设备与材料说明。',
    ],
    price: [
      '7-day full trial · $9.99 lifetime · No subscription',
      '7 天完整试用 · $9.99 终身买断 · 无订阅',
    ],
    data: [
      'Save your tested settings on this iPhone, with optional private iCloud sync. Keep a full backup before moving devices.',
      '测试参数保存在这台 iPhone 上，可选私有 iCloud 同步。换机前请保留完整备份。',
    ],
    seo: [
      'PressRecipe — Heat Press Settings and Wash Test Log App',
      'PressRecipe — 热压参数与水洗测试记录',
    ],
  },
  turnmath: {
    price: [
      'Free Starter · $6.99 lifetime unlock · No subscription or timed trial',
      'Free Starter 免费基础版 · $6.99 终身解锁 · 无订阅或计时试用',
    ],
    data: [
      'No app account needed. Core games work offline; settings and anonymous session counts stay on the device.',
      '无需 App 账号，核心游戏可离线使用；设置和匿名会话计数保留在本机。',
    ],
    seo: [
      'TurnMath — Math Practice for Family Game Night',
      'TurnMath — 家庭桌游中的数学练习',
    ],
  },
};
