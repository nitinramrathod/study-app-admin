'use client';

import { useMemo, useState, type ReactNode } from 'react';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  getSearchText: (row: T) => string;
  getIsPublished?: (row: T) => boolean;
  loading?: boolean;
  emptyMessage?: string;
  searchPlaceholder?: string;
  defaultSortKey?: string;
  defaultLimit?: number;
}

type StatusFilter = 'ALL' | 'PUBLISHED' | 'UNPUBLISHED';

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  getSearchText,
  getIsPublished,
  loading = false,
  emptyMessage = 'No records found.',
  searchPlaceholder = 'Search...',
  defaultSortKey,
  defaultLimit = 10,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortKey, setSortKey] = useState<string>(defaultSortKey || '');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [limit, setLimit] = useState<number>(defaultLimit);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (getIsPublished && statusFilter !== 'ALL') {
        const pub = getIsPublished(row);
        if (statusFilter === 'PUBLISHED' && !pub) return false;
        if (statusFilter === 'UNPUBLISHED' && pub) return false;
      }
      if (q && !getSearchText(row).toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rows, search, statusFilter, getIsPublished, getSearchText]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filtered;
    const getter = col.sortValue;
    return [...filtered].sort((a, b) => {
      const va = getter(a);
      const vb = getter(b);
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });
  }, [filtered, columns, sortKey, sortDir]);

  const totalItems = sorted.length;
  const effectiveLimit = limit <= 0 ? Math.max(1, totalItems) : limit;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectiveLimit));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * effectiveLimit;
  const paginated = sorted.slice(startIdx, startIdx + effectiveLimit);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
      {/* Table Controls Bar: Search, Status Filter, Limit */}
      <div className="p-3 sm:p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 w-full sm:w-56 focus:outline-none focus:border-sky-500"
          />

          {getIsPublished && (
            <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-0.5">
              {(['ALL', 'PUBLISHED', 'UNPUBLISHED'] as StatusFilter[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                    statusFilter === st
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st === 'PUBLISHED' ? 'Published' : 'Unpublished'}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold">Rows:</span>
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-semibold"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={0}>All</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-950/70 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
            <tr>
              {columns.map((col) => {
                const sortable = Boolean(col.sortValue);
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    onClick={sortable ? () => toggleSort(col.key) : undefined}
                    className={`px-4 py-3 font-bold select-none ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    } ${sortable ? 'cursor-pointer hover:text-white' : ''}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      {sortable && (
                        <span className="text-[10px] text-slate-500">
                          {isSorted ? (sortDir === 'asc' ? '▲' : '▼') : '⇅'}
                        </span>
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-xs text-slate-400">
                  Loading records...
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-xs text-slate-400">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginated.map((row) => (
                <tr key={getRowKey(row)} className="hover:bg-slate-800/40 transition-colors">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 align-middle ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between text-xs text-slate-400">
        <span>
          {totalItems === 0
            ? 'Showing 0 of 0'
            : `Showing ${startIdx + 1}–${Math.min(startIdx + effectiveLimit, totalItems)} of ${totalItems}`}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-semibold"
          >
            Prev
          </button>
          <span className="font-semibold text-slate-300">
            Page {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-semibold"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
