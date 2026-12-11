import { useState } from 'react';
import { Pagination } from '../src';

export const pageLabels = {
  navigation: '列表分页', previous: '上一页', next: '下一页',
  page: (page: number) => `第 ${page} 页`,
  summary: (page: number, count: number) => `第 ${page} / ${count} 页`,
};

export function PaginationPreview({ disabled }: { disabled?: boolean }) {
  const [page, setPage] = useState(6);
  return <Pagination page={page} pageCount={12} onPageChange={setPage} labels={pageLabels} disabled={disabled} />;
}
