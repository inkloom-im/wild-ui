import { directory, groups, type DirectoryEntry } from 'virtual:wild-directory';
import { catalog, searchCatalog } from './catalog';
import { guides } from './guides';
import { exportName } from './docs-snippet';

export type Item = DirectoryEntry;
export const components = directory.filter(item => item.kind === 'Component');
export const byExport = new Map(components.map(item => [item.name, item]));
export const specimens = new Map(catalog.map(spec => [exportName(spec), spec]));
export const isAI = (item: Item) => item.group.startsWith('AI ·');
export const componentPath = (item: Item) => '/docs/components/' + item.id;
export const guidePath = (id: string) => id === 'introduction' ? '/docs' : '/docs/' + id;

export const subcomponentParent: Record<string, string> = {
  AlertAction: 'Alert',
  AlertDescription: 'Alert',
  AlertIcon: 'Alert',
  AlertTitle: 'Alert',
  CardAction: 'Card',
  CardContent: 'Card',
  CardDescription: 'Card',
  CardFooter: 'Card',
  CardHeader: 'Card',
  CardTitle: 'Card',
  SelectContent: 'Select',
  SelectGroup: 'Select',
  SelectItem: 'Select',
  SelectItemText: 'Select',
  SelectLabel: 'Select',
  SelectRoot: 'Select',
  SelectSeparator: 'Select',
  SelectTrigger: 'Select',
  SelectValue: 'Select',
  TabsContent: 'Tabs',
  TabsList: 'Tabs',
  TabsTrigger: 'Tabs',
  FormField: 'Form',
  FormSection: 'Form',
  InputGroupAddon: 'InputGroup',
  AttachmentItem: 'Attachment',
  AttachmentPreview: 'Attachment',
  DataTableColumnSettings: 'DataTable',
};

export function getSubcomponents(parentName: string): Item[] {
  return components.filter(item => subcomponentParent[item.name] === parentName);
}

export function getDirectoryStats() {
  return {
    totalExports: directory.length,
    componentCount: components.length,
    agentComponentCount: components.filter(isAI).length,
  };
}

export const sections = groups.concat('其他组件').map((title, index) => ({
  title, id: 'group-' + index, items: components.filter(item => item.group === title),
})).filter(group => group.items.length);
export const guideLinks = guides.map(guide => ({ title: guide.title, href: guidePath(guide.id) }));
export const links = [
  ...guideLinks,
  { title: '组件目录', href: '/docs/components' },
  ...sections.flatMap(section => section.items.map(item => ({ title: item.name, href: componentPath(item) }))),
];

// Retain established aliases and exact-match ordering, then widen to package exports and guides.
export function findDocs(query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  const matches = searchCatalog(term).map(spec => byExport.get(exportName(spec))!);
  const extra = directory.filter(item => !matches.includes(item) && [item.name, item.id, item.en, item.zh, item.group].join(' ').toLowerCase().includes(term));
  const items = [...matches, ...extra].sort((a, b) =>
    Number(b.name === query || b.id === term) - Number(a.name === query || a.id === term));
  const entries = items.map(item => {
    const parent = subcomponentParent[item.name];
    const baseDetail = specimens.get(item.name)?.title ?? item.zh;
    return {
      title: item.name,
      detail: parent ? `${baseDetail} · 所属 ${parent}` : baseDetail,
      href: item.kind === 'Component' ? componentPath(item) : '/#/patterns/api/' + item.name,
    };
  });
  const pages = guides.filter(guide => [guide.title, guide.id, guide.summary].join(' ').toLowerCase().includes(term))
    .map(guide => ({ title: guide.title, detail: '文档', href: guidePath(guide.id) }));
  return [...pages, ...entries];
}
