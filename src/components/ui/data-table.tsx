'use client';

/**
 * Reusable DataTable Component
 *
 * Features: sorting, filtering, search, pagination, loading/empty states
 * Built on @tanstack/react-table with shadcn/ui
 */

import * as React from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  type PaginationState,
} from '@tanstack/react-table';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FeatureState } from '@/components/ui/lottie-state';
import { cn } from '@/lib/utils';

// ============================================================================
// Types
// ============================================================================

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isLoading?: boolean;
  lottieData?: object;
  loadingTitle?: string;
  loadingDescription?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: {
    label: string;
    onClick: () => void;
  };
  searchPlaceholder?: string;
  searchColumn?: string;
  enableSearch?: boolean;
  enableColumnVisibility?: boolean;
  enablePagination?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  className?: string;
  // Server-side pagination
  serverSide?: boolean;
  totalCount?: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

// ============================================================================
// Sortable Header Helper
// ============================================================================

export function SortableHeader<TData>({
  column,
  children,
}: {
  column: { getIsSorted: () => false | 'asc' | 'desc'; toggleSorting: (desc?: boolean) => void };
  children: React.ReactNode;
}) {
  const sorted = column.getIsSorted();

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 data-[state=open]:bg-accent"
      onClick={() => column.toggleSorting(sorted === 'asc')}
    >
      {children}
      {sorted === 'asc' ? (
        <ArrowUp className="ml-2 h-4 w-4" />
      ) : sorted === 'desc' ? (
        <ArrowDown className="ml-2 h-4 w-4" />
      ) : (
        <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
      )}
    </Button>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  lottieData,
  loadingTitle,
  loadingDescription,
  emptyTitle = 'No results found',
  emptyDescription = 'Try adjusting your search or filters',
  emptyAction,
  searchPlaceholder = 'Search...',
  searchColumn,
  enableSearch = true,
  enableColumnVisibility = true,
  enablePagination = true,
  pageSize = 10,
  pageSizeOptions = [10, 20, 30, 50],
  className,
  serverSide = false,
  totalCount,
  currentPage = 1,
  onPageChange,
  onPageSizeChange,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: currentPage - 1,
    pageSize,
  });

  // Sync server-side pagination
  React.useEffect(() => {
    if (serverSide) {
      setPagination((prev) => ({ ...prev, pageIndex: currentPage - 1 }));
    }
  }, [currentPage, serverSide]);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      globalFilter: searchColumn ? undefined : globalFilter,
      pagination: serverSide ? { pageIndex: currentPage - 1, pageSize } : pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: searchColumn ? undefined : setGlobalFilter,
    onPaginationChange: serverSide
      ? undefined
      : setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: enablePagination ? getPaginationRowModel() : undefined,
    manualPagination: serverSide,
    pageCount: serverSide && totalCount ? Math.ceil(totalCount / pageSize) : undefined,
  });

  // Handle search
  const handleSearch = (value: string) => {
    if (searchColumn) {
      table.getColumn(searchColumn)?.setFilterValue(value);
    } else {
      setGlobalFilter(value);
    }
  };

  const searchValue = searchColumn
    ? (table.getColumn(searchColumn)?.getFilterValue() as string) ?? ''
    : globalFilter;

  // Pagination controls for server-side
  const handleServerPageChange = (newPage: number) => {
    onPageChange?.(newPage);
  };

  const handleServerPageSizeChange = (newSize: number) => {
    onPageSizeChange?.(newSize);
  };

  // Get page info
  const pageCount = serverSide
    ? Math.ceil((totalCount || 0) / pageSize)
    : table.getPageCount();
  const currentPageIndex = serverSide ? currentPage - 1 : table.getState().pagination.pageIndex;

  return (
    <div className={cn('space-y-4', className)}>
      {/* Toolbar */}
      {(enableSearch || enableColumnVisibility) && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {enableSearch && (
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-9 pr-9"
              />
              {searchValue && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 h-6 w-6 -translate-y-1/2"
                  onClick={() => handleSearch('')}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}

          {enableColumnVisibility && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="ml-auto">
                  <SlidersHorizontal className="mr-2 h-4 w-4" />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(!!value)}
                    >
                      {column.id.replace(/([A-Z])/g, ' $1').trim()}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      {/* Table with Loading/Empty States */}
      {lottieData ? (
        <FeatureState
          lottieData={lottieData}
          isLoading={isLoading}
          isEmpty={!isLoading && data.length === 0}
          loadingTitle={loadingTitle}
          loadingDescription={loadingDescription}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          emptyAction={emptyAction}
          size="md"
        >
          <TableContent table={table} columns={columns} />
        </FeatureState>
      ) : isLoading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <p className="text-lg font-medium">{emptyTitle}</p>
          <p className="text-sm text-muted-foreground">{emptyDescription}</p>
          {emptyAction && (
            <Button onClick={emptyAction.onClick} className="mt-4">
              {emptyAction.label}
            </Button>
          )}
        </div>
      ) : (
        <TableContent table={table} columns={columns} />
      )}

      {/* Pagination */}
      {enablePagination && data.length > 0 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {serverSide ? (
              <>
                Showing {currentPageIndex * pageSize + 1} to{' '}
                {Math.min((currentPageIndex + 1) * pageSize, totalCount || 0)} of {totalCount} results
              </>
            ) : (
              <>
                {table.getFilteredSelectedRowModel().rows.length > 0 && (
                  <>{table.getFilteredSelectedRowModel().rows.length} of{' '}</>
                )}
                {table.getFilteredRowModel().rows.length} results
              </>
            )}
          </p>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground hidden sm:inline">Rows per page</span>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => {
                  const newSize = Number(value);
                  if (serverSide) {
                    handleServerPageSizeChange(newSize);
                  } else {
                    table.setPageSize(newSize);
                  }
                }}
              >
                <SelectTrigger className="h-8 w-[70px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => serverSide ? handleServerPageChange(1) : table.setPageIndex(0)}
                disabled={serverSide ? currentPage === 1 : !table.getCanPreviousPage()}
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => serverSide ? handleServerPageChange(currentPage - 1) : table.previousPage()}
                disabled={serverSide ? currentPage === 1 : !table.getCanPreviousPage()}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm mx-2">
                {currentPageIndex + 1} / {pageCount || 1}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => serverSide ? handleServerPageChange(currentPage + 1) : table.nextPage()}
                disabled={serverSide ? currentPage >= pageCount : !table.getCanNextPage()}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => serverSide ? handleServerPageChange(pageCount) : table.setPageIndex(pageCount - 1)}
                disabled={serverSide ? currentPage >= pageCount : !table.getCanNextPage()}
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Table Content (Extracted for reuse)
// ============================================================================

function TableContent<TData>({
  table,
  columns,
}: {
  table: ReturnType<typeof useReactTable<TData>>;
  columns: ColumnDef<TData, unknown>[];
}) {
  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} className="bg-muted/50">
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() && 'selected'}
                className="hover:bg-muted/50"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                No results.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
