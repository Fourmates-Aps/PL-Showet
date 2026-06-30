'use client';

import { ContentTable } from '@/features/products/components/product-tables';
import type { ColumnDef } from '@tanstack/react-table';
import type { NotificationLog } from '@/lib/notifications';

interface NotificationsListingWrapperProps {
  data: NotificationLog[];
  totalItems: number;
  columns: ColumnDef<NotificationLog, unknown>[];
}

export default function NotificationsListingWrapper({
  data,
  totalItems,
  columns
}: NotificationsListingWrapperProps) {
  return (
    <ContentTable
      data={data}
      totalItems={totalItems}
      columns={columns}
      scrollable={false}
    />
  );
}


