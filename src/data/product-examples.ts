// A task can start later in the gallery. Keep the catalog and full gallery order intact.
import { productGalleries } from './screenshots';

type Text = readonly [string, string];
interface Example {
  lead: string;
  title: Text;
  scenario: Text;
  steps: readonly [string, string, string][];
}
const examples: Partial<Record<string, Example>> = {
  calvingpocket: {
    lead: 'preview-02-save-without-a-tag',
    title: ['No ear tag in the field?', '在现场还没有耳标？'],
    scenario: [
      'Activate access before leaving cell range. Save the dam ID and calf’s sex now. When you have the tag, edit that calf instead of adding a second birth.',
      '在有网络时先激活使用权限。现场记下母牛编号和犊牛性别，拿到耳标后直接补到原记录，避免重复登记。',
    ],
    steps: [
      ['growth-02-quick-entry', 'Enter the birth', '登记出生信息'],
      ['growth-03-untagged', 'Find the untagged calf', '找到未戴耳标的犊牛'],
      ['growth-04-tag-later', 'Add the tag later', '在原记录补上耳标'],
    ],
  },
  samejob: {
    lead: 'preview-03-reuse-an-invoice',
    title: ['Same house, different price?', '又去同一家，这次怎么改价？'],
    scenario: [
      'For a return cleaning visit, choose Invoice Again. Keep the customer details, adjust the work and price for today, then check the new PDF before sharing.',
      '再次上门保洁时，点 Invoice Again 沿用客户资料，按这次的服务内容修改价格，核对新发票 PDF 后再分享。',
    ],
    steps: [
      ['01-repeat-invoices', 'Find Invoice Again', '找到 Invoice Again'],
      ['02-reuse-job-details', 'Review the new job', '核对本次服务明细'],
      ['03-preview-pdf', 'Check the invoice PDF', '预览新发票 PDF'],
    ],
  },
  gearproof: {
    lead: 'preview-03-check-every-return',
    title: ['Three batteries out. Two back.', '借走三块电池，归还两块'],
    scenario: [
      'Check the camera kit against one borrower’s original list. Mark two batteries as returned. The third stays on the list. Note damage separately.',
      '对照借用人的相机套装清单，只登记已归还的两块电池，剩下一块继续待还。有损坏时另行备注。',
    ],
    steps: [
      ['growth-01-whole-kit', 'Check out the kit', '借出整套器材'],
      [
        'growth-03-two-of-three-batteries',
        'Return two batteries',
        '登记归还两块电池',
      ],
      ['growth-04-damage-note', 'Note any damage', '单独记录损坏'],
    ],
  },
  litterround: {
    lead: 'preview-02-weigh-the-litter',
    title: ['Interrupted mid-round?', '称重到一半被打断了？'],
    scenario: [
      'Resume the round, check which puppies are still waiting and compare the next weight with that puppy’s own history.',
      '继续本轮，先看哪些幼犬还没称重，再对照每只幼犬自己的历史记录查看体重变化。',
    ],
    steps: [
      ['01-litter-board', 'Open the litter', '查看整窝幼犬'],
      ['02-weight-round', 'Check who is left', '检查待称重名单'],
      ['03-puppy-history', 'Review one puppy’s weights', '查看单只幼犬的体重'],
    ],
  },
  tmproof: {
    lead: 'preview-02-capture-a-signature',
    title: ['Extra work before you leave?', '离场前还有追加工作？'],
    scenario: [
      'Record the extra hours and materials. Ask for a signature on site or finish unsigned, then review the ticket PDF.',
      '先记下追加工时和材料。可在现场请对方签字，也可保留未签字状态，再核对工单 PDF。',
    ],
    steps: [
      ['store-01-ticket', 'Record the extra work', '记录追加工作'],
      ['store-02-signature', 'See the signature screen', '查看签字页'],
      ['store-03-pdf', 'Review the ticket PDF', '核对工单 PDF'],
    ],
  },
  pressrecipe: {
    lead: 'preview-02-log-each-press-test',
    title: ['Did the print survive the wash?', '洗过之后印花还好吗？'],
    scenario: [
      'Save a press test with its settings and photo. Add the wash result to that test so you can decide which setup to repeat.',
      '把每次热压的参数和照片一起保存。洗后把结果补到同一次测试，再决定下次沿用哪组参数。',
    ],
    steps: [
      ['02-save-every-real-test', 'Log the press test', '记录热压测试'],
      ['03-proven-settings', 'Check the settings', '核对测试参数'],
      ['04-wash-results', 'Add a wash result', '补充洗后结果'],
    ],
  },
  hybridloop: {
    lead: 'hl12-03-practice',
    title: ['Can you repeat that carry?', '同一段负重行走能否更快？'],
    scenario: [
      'Pick the carry from your race results. Practice 200 m, then compare timed tests with the same target, setup and timing method.',
      '从比赛成绩中选出负重行走，练习 200 米。再用相同目标、设置和计时方式复测，对比两次成绩。',
    ],
    steps: [
      ['hl12-02-race-photo', 'Review the race splits', '查看比赛分段'],
      ['hl12-03-practice', 'Practice the carry', '练习负重行走'],
      ['hl12-04-retest', 'Compare timed tests', '对比复测成绩'],
    ],
  },
};

export function productExample(slug: string) {
  const entry = examples[slug];
  if (!entry) return;
  const shots = productGalleries[slug];
  const lead = shots.find((s) => s.file === entry.lead);
  if (
    !lead ||
    entry.steps.some(([file]) => !shots.some((s) => s.file === file))
  )
    throw new Error('Missing example screenshot for ' + slug);
  return { ...entry, lead };
}
