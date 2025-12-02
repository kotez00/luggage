
'use client';

import { useState } from 'react';
import type { LuggageItem } from '@/lib/data';
import { differenceInDays, addDays, parseISO, isPast } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Coins, PackageCheck } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useCollection, useFirebase } from '@/firebase';
import { collectionGroup, query, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useMemoFirebase } from '@/hooks/use-memo-firebase';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

const LATE_FEE_GRACE_PERIOD_DAYS = 14;
const DAILY_LATE_FEE = 10; // KES

const calculateFine = (item: LuggageItem): { isOverdue: boolean, fine: number, daysOverdue: number } => {
    if (item.status !== 'Stored' || item.collectionDeadline === 'Not Set') return { isOverdue: false, fine: 0, daysOverdue: 0 };
    
    const deadline = parseISO(item.collectionDeadline as string);
    const fineStartDate = addDays(deadline, LATE_FEE_GRACE_PERIOD_DAYS);

    if (isPast(fineStartDate)) {
        const daysOverdue = differenceInDays(new Date(), fineStartDate);
        const fine = daysOverdue * DAILY_LATE_FEE;
        return { isOverdue: true, fine: Math.max(0, fine), daysOverdue };
    }
    
    return { isOverdue: false, fine: 0, daysOverdue: 0 };
};

export default function AdminPaymentsPage() {
  const { db } = useFirebase();
  const luggageQuery = useMemoFirebase(() => query(collectionGroup(db, 'luggage')), [db]);
  const { data: luggageList } = useCollection<LuggageItem>(luggageQuery);
  const { toast } = useToast();

  const overdueItems = (luggageList || [])
    .map(item => ({ item, fineInfo: calculateFine(item) }))
    .filter(({ fineInfo }) => fineInfo.isOverdue);

  const handlePayment = async (item: LuggageItem) => {
    const itemRef = doc(db, `users/${item.ownerId}/luggage`, item.id);
    const updatedData = {
        status: 'Collected',
        collectionDate: serverTimestamp(),
    };
    updateDoc(itemRef, updatedData).then(() => {
        toast({
            title: 'Payment Cleared',
            description: `Fine for item ${item.id} has been cleared and it's marked as collected.`,
        });
    }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: itemRef.path,
            operation: 'update',
            requestResourceData: updatedData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-3xl">Overdue Payments</CardTitle>
        <CardDescription>
           The following items were not collected by their deadline. A fine of KES {DAILY_LATE_FEE.toFixed(2)} per day is applied after a {LATE_FEE_GRACE_PERIOD_DAYS}-day grace period.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/30">
            <h3 className="font-bold text-green-900 dark:text-green-200">M-Pesa Payment Details</h3>
            <p className="text-sm text-green-800 dark:text-green-300">
                To clear fines, please use the following details:
            </p>
            <div className="mt-2 flex space-x-8">
                <div>
                    <p className="text-xs text-muted-foreground">Paybill Number</p>
                    <p className="font-mono font-bold">123456</p>
                </div>
                <div>
                    <p className="text-xs text-muted-foreground">Account Number</p>
                    <p className="font-mono font-bold">LUGGAGE</p>
                </div>
            </div>
        </div>
        {overdueItems.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">
            There are no overdue items at this time.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Admission No.</TableHead>
                <TableHead>Days Overdue</TableHead>
                <TableHead>Fine Amount</TableHead>
                <TableHead>Collection Deadline</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {overdueItems.map(({ item, fineInfo }) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono">{item.id}</TableCell>
                  <TableCell className="font-mono">{item.admissionNumber}</TableCell>
                  <TableCell>
                      <Badge variant="destructive">
                        {fineInfo.daysOverdue} day(s)
                      </Badge>
                  </TableCell>
                  <TableCell className="font-semibold">KES {fineInfo.fine.toFixed(2)}</TableCell>
                  <TableCell>{item.collectionDeadline !== 'Not Set' ? parseISO(item.collectionDeadline as string).toLocaleDateString() : 'Not Set'}</TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Coins className="mr-2 h-4 w-4" />
                          Clear Fine
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirm Payment and Collection</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will clear the KES {fineInfo.fine.toFixed(2)} fine for luggage ID{' '}
                            <span className="font-mono font-bold">{item.id}</span> and mark it as "Collected". This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handlePayment(item)}>
                            <PackageCheck className="mr-2 h-4 w-4" />
                            Proceed
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
