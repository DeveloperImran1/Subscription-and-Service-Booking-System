import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface TableSkeletonProps {
  columnsCount?: number;
  rowsCount?: number;
  columns?: number;
  rows?: number;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  columnsCount,
  rowsCount,
  columns,
  rows,
}) => {
  const finalColumns = columnsCount ?? columns ?? 5;
  const finalRows = rowsCount ?? rows ?? 5;

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
      <Table>
        <TableHeader>
          <TableRow>
            {Array.from({ length: finalColumns }).map((_, idx) => (
              <TableHead key={idx}>
                <Skeleton className="h-4 w-24" />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: finalRows }).map((_, rIdx) => (
            <TableRow key={rIdx}>
              {Array.from({ length: finalColumns }).map((_, cIdx) => (
                <TableCell key={cIdx}>
                  <Skeleton className="h-4 w-full max-w-[120px]" />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
