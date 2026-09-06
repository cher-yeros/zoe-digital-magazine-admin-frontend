import React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import Skeleton, { SkeletonTable } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type PageSkeletonVariant = "table" | "grid" | "dashboard" | "form" | "list";

interface PageSkeletonProps {
  variant?: PageSkeletonVariant;
  className?: string;
  showHeader?: boolean;
  rows?: number;
  cards?: number;
}

const PageHeaderSkeleton = () => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div className="space-y-2">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    <Skeleton className="h-10 w-32" />
  </div>
);

const TableSkeleton = ({ rows = 6 }: { rows?: number }) => (
  <div className="space-y-4">
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </CardContent>
    </Card>
    <Card>
      <CardContent className="pt-6">
        <SkeletonTable rows={rows} columns={4} />
      </CardContent>
    </Card>
  </div>
);

const GridSkeleton = ({ cards = 6 }: { cards?: number }) => (
  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: cards }).map((_, index) => (
      <Card key={index}>
        <CardContent className="space-y-3 pt-6">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <div className="flex gap-2 pt-2">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-8 w-16" />
          </div>
        </CardContent>
      </Card>
    ))}
  </div>
);

const ListSkeleton = ({ rows = 5 }: { rows?: number }) => (
  <div className="space-y-4">
    {Array.from({ length: rows }).map((_, index) => (
      <Card key={index}>
        <CardContent className="flex items-start justify-between gap-4 p-6">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-5 w-20" />
            </div>
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-20" />
          </div>
        </CardContent>
      </Card>
    ))}
  </div>
);

const DashboardSkeleton = () => (
  <div className="space-y-6">
    <Skeleton className="h-36 w-full rounded-2xl" />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index}>
          <CardContent className="flex items-center justify-between pt-6">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
            <Skeleton className="h-10 w-10 rounded-lg" />
          </CardContent>
        </Card>
      ))}
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  </div>
);

const FormSkeleton = () => (
  <div className="space-y-6">
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-9 w-9" />
      <Skeleton className="h-9 w-32" />
      <Skeleton className="h-9 w-36" />
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardContent className="space-y-4 pt-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-4 pt-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    </div>
  </div>
);

const PageSkeleton: React.FC<PageSkeletonProps> = ({
  variant = "table",
  className,
  showHeader = true,
  rows = 6,
  cards = 6,
}) => {
  return (
    <div className={cn("space-y-6", className)}>
      {showHeader && variant !== "dashboard" && <PageHeaderSkeleton />}
      {variant === "table" && <TableSkeleton rows={rows} />}
      {variant === "grid" && <GridSkeleton cards={cards} />}
      {variant === "list" && <ListSkeleton rows={rows} />}
      {variant === "dashboard" && <DashboardSkeleton />}
      {variant === "form" && <FormSkeleton />}
    </div>
  );
};

export default PageSkeleton;
