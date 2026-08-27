"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Edit,
  Eye,
  Loader2,
  MoreHorizontal,
  Trash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableSkeleton } from "./TableSkeleton";

export interface Column<T = any> {
  header: string;
  accessor: keyof T | ((row: T) => React.ReactNode);
  className?: string;
  sortKey?: string;
}

export interface ManagementTableProps<T = any> {
  data: T[];
  columns: Column<T>[];
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  getRowKey?: (row: T) => string;
  emptyMessage?: string;
  isRefreshing?: boolean;
  isLoading?: boolean;
  searchKey?: string;
}

export function ManagementTable<T extends Record<string, any> = any>({
  data = [],
  columns = [],
  onView,
  onEdit,
  onDelete,
  getRowKey,
  emptyMessage = "No records found.",
  isRefreshing = false,
  isLoading = false,
}: ManagementTableProps<T>) {
  const hasActions = onView || onEdit || onDelete;
  const [currentSortBy, setCurrentSortBy] = useState<string>("");
  const [currentSortOrder, setCurrentSortOrder] = useState<"asc" | "desc">("desc");

  const handleSort = (sortKey: string) => {
    if (currentSortBy === sortKey) {
      setCurrentSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setCurrentSortBy(sortKey);
      setCurrentSortOrder("desc");
    }
  };

  const getSortIcon = (sortKey?: string) => {
    if (!sortKey) return null;
    if (currentSortBy !== sortKey) {
      return <ArrowUpDown className="ml-1.5 h-3.5 w-3.5 text-slate-400" />;
    }
    return currentSortOrder === "asc" ? (
      <ArrowUp className="ml-1.5 h-3.5 w-3.5 text-blue-600 font-bold" />
    ) : (
      <ArrowDown className="ml-1.5 h-3.5 w-3.5 text-blue-600 font-bold" />
    );
  };

  const defaultGetRowKey = (item: any) =>
    item?.id || item?.key || item?._id || String(Math.random());

  const resolveKey = getRowKey || defaultGetRowKey;

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <TableSkeleton columns={columns.length + (hasActions ? 1 : 0)} rows={5} />
      </div>
    );
  }

  // Sort data if currentSortBy is set
  const sortedData = [...data].sort((a, b) => {
    if (!currentSortBy) return 0;
    const aVal = a[currentSortBy];
    const bVal = b[currentSortBy];
    if (aVal === bVal) return 0;
    if (aVal === undefined || aVal === null) return 1;
    if (bVal === undefined || bVal === null) return -1;
    const comparison = aVal > bVal ? 1 : -1;
    return currentSortOrder === "asc" ? comparison : -comparison;
  });

  return (
    <div className="relative rounded-xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
      {isRefreshing && (
        <div className="absolute inset-0 bg-white/60 backdrop-blur-xs flex items-center justify-center z-20">
          <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-full text-xs font-semibold shadow-lg">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            <span>Updating table...</span>
          </div>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column, colIndex) => (
              <TableHead key={colIndex} className={column.className}>
                {column.sortKey ? (
                  <button
                    type="button"
                    onClick={() => handleSort(column.sortKey!)}
                    className="flex items-center hover:text-slate-900 transition-colors font-semibold select-none cursor-pointer"
                  >
                    <span>{column.header}</span>
                    {getSortIcon(column.sortKey)}
                  </button>
                ) : (
                  <span>{column.header}</span>
                )}
              </TableHead>
            ))}
            {hasActions && <TableHead className="w-[70px] text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>

        <TableBody>
          {sortedData.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length + (hasActions ? 1 : 0)}
                className="text-center py-12 text-slate-400 text-sm font-medium"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            sortedData.map((item) => (
              <TableRow key={resolveKey(item)} className="hover:bg-slate-50/75 transition-colors">
                {columns.map((col, idx) => (
                  <TableCell key={idx} className={col.className}>
                    {typeof col.accessor === "function"
                      ? col.accessor(item)
                      : String(item[col.accessor] ?? "—")}
                  </TableCell>
                ))}
                {hasActions && (
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-slate-900">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {onView && (
                          <DropdownMenuItem onClick={() => onView(item)}>
                            <Eye className="mr-2 h-4 w-4 text-slate-500" />
                            View Details
                          </DropdownMenuItem>
                        )}
                        {onEdit && (
                          <DropdownMenuItem onClick={() => onEdit(item)}>
                            <Edit className="mr-2 h-4 w-4 text-blue-500" />
                            Edit Record
                          </DropdownMenuItem>
                        )}
                        {onDelete && (
                          <DropdownMenuItem
                            onClick={() => onDelete(item)}
                            className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                          >
                            <Trash className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export default ManagementTable;
