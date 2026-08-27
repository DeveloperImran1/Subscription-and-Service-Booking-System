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

interface TableSkeletonProps {
  columnsCount?: number;
  rowsCount?: number;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  columnsCount = 5,
  rowsCount = 5,
}) => {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
      <Table>
        <TableHeader>
          <TableRow>
            {Array.from({ length: columnsCount }).map((_, idx) => (
              <TableHead key={idx}>
                <Skeleton className="h-4 w-24" />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rowsCount }).map((_, rIdx) => (
            <TableRow key={rIdx}>
              {Array.from({ length: columnsCount }).map((_, cIdx) => (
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
