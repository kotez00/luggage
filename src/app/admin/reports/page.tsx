'use client';

import { useState } from 'react';
import { mockLuggageItems } from '@/lib/data';
import type { LuggageItem } from '@/lib/data';
import { differenceInMonths, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, Coins } from 'lucide-react';

const now = new Date();
const OVERDUE_MONTHS = 6;

const luggageWithOverdue = mockLuggageItems.map(item => {
  const isOverdue = differenceInMonths(now, parseISO(item.registrationDate)) > OVERDUE_MONTHS;
  const fineApplicable = isOverdue && item.status === 'Stored';
  return { ...item, isOverdue, fineApplicable };
});

const allItems = luggageWithOverdue;
const unclaimedItems = luggageWithOverdue.filter(item => item.status === 'Stored');
const overdueItems = luggageWithOverdue.filter(item => item.isOverdue && item.status === 'Stored');
const collectedItems = luggageWithOverdue.filter(item => item.status === 'Collected');

type ReportTableProps = {
  items: typeof luggageWithOverdue;
};

function ReportTable({ items }: ReportTableProps) {
  if (items.length === 0) {
    return <div className="text-center p-8 text-muted-foreground">No items to display in this report.</div>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>ID</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Registered</TableHead>
          <TableHead>Collected</TableHead>
          <TableHead className="text-center">Flags</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map(item => (
          <TableRow key={item.id} className={item.fineApplicable ? 'bg-destructive/5' : ''}>
            <TableCell className="font-mono">{item.id}</TableCell>
            <TableCell className="max-w-[200px] truncate">{item.description}</TableCell>
            <TableCell>
              <Badge variant={item.status === 'Stored' ? 'default' : 'secondary'}>{item.status}</Badge>
            </TableCell>
            <TableCell>{new Date(item.registrationDate).toLocaleDateString()}</TableCell>
            <TableCell>{item.collectionDate ? new Date(item.collectionDate).toLocaleDateString() : 'N/A'}</TableCell>
            <TableCell className="text-center">
              <div className="flex items-center justify-center gap-2">
                {item.fineApplicable && (
                  <>
                    <Badge variant="destructive" className="items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Overdue
                    </Badge>
                    <Badge variant="outline" className="text-amber-600 border-amber-500 items-center gap-1">
                      <Coins className="h-3 w-3" />
                      Fine
                    </Badge>
                  </>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function AdminReportsPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-3xl">Luggage Reports</CardTitle>
        <CardDescription>Generate reports on luggage entries, storage status, and more.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="all">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
            <TabsTrigger value="all">All Items</TabsTrigger>
            <TabsTrigger value="unclaimed">Unclaimed</TabsTrigger>
            <TabsTrigger value="overdue">Overdue ({overdueItems.length})</TabsTrigger>
            <TabsTrigger value="collected">Collected</TabsTrigger>
          </TabsList>
          <TabsContent value="all">
            <ReportTable items={allItems} />
          </TabsContent>
          <TabsContent value="unclaimed">
            <ReportTable items={unclaimedItems} />
          </TabsContent>
          <TabsContent value="overdue">
            <ReportTable items={overdueItems} />
          </TabsContent>
          <TabsContent value="collected">
            <ReportTable items={collectedItems} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
