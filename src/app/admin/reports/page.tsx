
'use client';

import { useState } from 'react';
import type { LuggageItem } from '@/lib/data';
import { differenceInMonths, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, Coins, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { downloadReportAsPdf, downloadReportAsCsv } from '@/lib/utils';
import { useCollection, useFirebase } from '@/firebase';
import { collectionGroup, query } from 'firebase/firestore';
import { useMemoFirebase } from '@/hooks/use-memo-firebase';

const now = new Date();
const OVERDUE_MONTHS = 6;

type EnrichedLuggageItem = LuggageItem & { isOverdue: boolean; fineApplicable: boolean };

type ReportTableProps = {
  items: EnrichedLuggageItem[];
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
            <TableCell>{parseISO(item.registrationDate as string).toLocaleDateString()}</TableCell>
            <TableCell>{item.collectionDate ? parseISO(item.collectionDate as string).toLocaleDateString() : 'N/A'}</TableCell>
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
  const [activeTab, setActiveTab] = useState('all');
  const { db } = useFirebase();
  const luggageQuery = useMemoFirebase(() => query(collectionGroup(db, 'luggage')), [db]);
  const { data: luggageList, loading } = useCollection<LuggageItem>(luggageQuery);

  const luggageWithOverdue = (luggageList || []).map(item => {
    const isOverdue = differenceInMonths(now, parseISO(item.registrationDate as string)) > OVERDUE_MONTHS;
    const fineApplicable = isOverdue && item.status === 'Stored';
    return { ...item, isOverdue, fineApplicable };
  });

  const allItems = luggageWithOverdue;
  const unclaimedItems = luggageWithOverdue.filter(item => item.status === 'Stored');
  const overdueItems = luggageWithOverdue.filter(item => item.isOverdue && item.status === 'Stored');
  const collectedItems = luggageWithOverdue.filter(item => item.status === 'Collected');

  const reportData: { [key: string]: { title: string, items: EnrichedLuggageItem[] } } = {
    all: { title: 'All Items', items: allItems },
    unclaimed: { title: 'Unclaimed', items: unclaimedItems },
    overdue: { title: 'Overdue', items: overdueItems },
    collected: { title: 'Collected', items: collectedItems },
  };

  const handleDownloadPdf = () => {
    const { items, title } = reportData[activeTab];
    downloadReportAsPdf(items, title);
  };
  
  const handleDownloadCsv = () => {
    const { items, title } = reportData[activeTab];
    downloadReportAsCsv(items, title);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center">
        <div>
            <CardTitle className="font-headline text-3xl">Luggage Reports</CardTitle>
            <CardDescription>Generate reports on luggage entries, storage status, and more.</CardDescription>
        </div>
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline">
                    <Download className="mr-2 h-4 w-4" />
                    Download Report
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleDownloadPdf}>
                    <FileText className="mr-2 h-4 w-4" />
                    Download as PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleDownloadCsv}>
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Download as CSV
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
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
