import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ServerPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isLoading?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  toolbar?: ReactNode;
  emptyMessage?: string;
  serverPagination?: ServerPaginationProps;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  toolbar,
  emptyMessage = 'No records found.',
  serverPagination,
}: DataTableProps<TData, TValue>) {
  const [localFilter, setLocalFilter] = useState('');

  const isControlledSearch = onSearchChange !== undefined;
  const effectiveSearch = isControlledSearch ? (searchValue ?? '') : localFilter;

  const table = useReactTable({
    data,
    columns,
    state: isControlledSearch ? undefined : { globalFilter: localFilter },
    onGlobalFilterChange: isControlledSearch ? undefined : setLocalFilter,
    getCoreRowModel: getCoreRowModel(),
    ...(isControlledSearch ? {} : { getFilteredRowModel: getFilteredRowModel() }),
    ...(serverPagination ? {} : { getPaginationRowModel: getPaginationRowModel() }),
  });

  const handleSearchInput = (value: string) => {
    if (isControlledSearch) {
      onSearchChange(value);
    } else {
      setLocalFilter(value);
    }
  };

  const currentPage = serverPagination ? serverPagination.page : table.getState().pagination.pageIndex + 1;
  const totalPages = serverPagination ? Math.max(1, serverPagination.totalPages) : Math.max(1, table.getPageCount());

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={effectiveSearch}
            onChange={(e) => handleSearchInput(e.target.value)}
            className="pl-8 bg-card"
          />
        </div>
        {toolbar && <div className="flex items-center gap-2">{toolbar}</div>}
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`}>
                  {columns.map((_, colIdx) => (
                    <TableCell key={`skeleton-cell-${colIdx}`}>
                      <div className="h-4 w-full animate-pulse rounded bg-muted" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Page {currentPage} of {totalPages}
          {serverPagination ? ` (${serverPagination.total} total)` : ''}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={serverPagination ? currentPage <= 1 : !table.getCanPreviousPage()}
            onClick={() =>
              serverPagination
                ? serverPagination.onPageChange(currentPage - 1)
                : table.previousPage()
            }
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={serverPagination ? currentPage >= totalPages : !table.getCanNextPage()}
            onClick={() =>
              serverPagination
                ? serverPagination.onPageChange(currentPage + 1)
                : table.nextPage()
            }
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
