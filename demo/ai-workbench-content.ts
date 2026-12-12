import type { FileTreeNode } from '../src';
import type { ReviewChange } from './ai-workbench-document';

export type SampleFile = {
  id: string;
  name: string;
  changes: readonly ReviewChange[];
};

export const sampleFiles: readonly SampleFile[] = [
  {
    id: 'release',
    name: '上线说明.md',
    changes: [
      { id: 'opening', title: '交代发布内容', before: '新版本已经上线，欢迎体验。', after: '新版审阅台已上线。你可以引用稿件、预览改动，并逐条采纳。' },
      { id: 'next', title: '写清下一步', before: '有问题可以联系我们。', after: '体验后请在反馈里附上稿件名称和对应段落，方便复现。' },
    ],
  },
  {
    id: 'motion',
    name: '交互约定.md',
    changes: [
      { id: 'press', title: '说明按压反馈', before: '重要按钮可以增加一些动效。', after: '重要按钮按下时压缩底沿，松手时短促回弹。' },
      { id: 'focus', title: '补齐焦点衔接', before: '键盘可以完成主要操作。', after: '拆封后聚焦校对画布。采纳差异后，焦点留在当前操作键。' },
    ],
  },
  {
    id: 'delivery',
    name: '交付清单.md',
    changes: [
      { id: 'package', title: '列明交付内容', before: '交付包包含所需资料。', after: '交付包包含审阅稿、原稿和逐条变更记录。' },
      { id: 'check', title: '明确验收动作', before: '交付前安排检查。', after: '交付前打开审阅稿，逐项核对改动和随附来源。' },
    ],
  },
];

export const sampleTree: readonly FileTreeNode[] = [{
  id: 'drafts',
  label: '示例稿件',
  kind: 'folder',
  children: sampleFiles.map(file => ({ id: file.id, label: file.name, kind: 'file' })),
}];
