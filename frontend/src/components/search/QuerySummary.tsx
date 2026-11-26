import type { SearchQueryInfo } from '@/types/api';

interface QuerySummaryProps {
  query: SearchQueryInfo;
}

export function QuerySummary({ query }: QuerySummaryProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-400">
      {query.has_image && <span className="font-medium text-clay-600 dark:text-clay-400">IMAGE</span>}
      {query.text && <span>« {query.text} »</span>}
      {query.category && <span>· {query.category}</span>}
      <span>· top {query.top_k}</span>
      <span>· seuil {(query.min_score * 100).toFixed(0)}%</span>
    </div>
  );
}
