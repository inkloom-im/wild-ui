import { useState } from 'react';
import { Pagination } from '../src';

export const pageLabels = {
  navigation: '列表分页', previous: '上一页', next: '下一页',
  page: (page: number) => `第 ${page} 页`,
  summary: (page: number, count: number) => `第 ${page} / ${count} 页`,
  total: (count: number) => `共 ${count.toLocaleString('zh-CN')} 条`,
  pageSize: '每页条数', jumpInput: '跳转页码', jump: '跳转',
  invalidPage: (count: number) => `请输入 1 到 ${count} 之间的整数`,
};

export function PaginationPreview({ disabled }: { disabled?: boolean }) {
  const [page, setPage] = useState(6);
  const [size, setSize] = useState(20);
  return <Pagination page={page} total={237} pageSize={size} showQuickJumper
    onPageSizeChange={(next, target) => { setSize(next); setPage(target); }}
    onPageChange={setPage} labels={pageLabels} disabled={disabled} />;
}
