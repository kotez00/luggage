'use client';

import { useState } from 'react';
import { mockLuggageItems } from '@/lib/data';
import type { LuggageItem } from '@/lib/data';
import { differenceInMonths, parseISO, formatDistanceToNow } from 'date-fns';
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

const OVERDUE_MONTHS = 6;
const OVERDUE_FINE = 25; // This will be displayed as KES

export default function AdminPaymentsPage() {
  const [luggageList, setLuggageList] = useState<LuggageItem[]>(mockLuggageItems);
  const { toast } = useToast();

  const overdueItems = luggageList.filter(
    item => item.status === 'Stored' && differenceInMonths(new Date(), parseISO(item.registrationDate)) > OVERDUE_MONTHS
  );

  const handlePayment = (id: string) => {
    setLuggageList(prevList =>
      prevList.map(item =>
        item.id === id ? { ...item, status: 'Collected', collectionDate: new Date().toISOString().split('T')[0] } : item
      )
    );
    toast({
      title: 'Payment Cleared',
      description: `Fine for item ${id} has been cleared and it's marked as collected.`,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-3xl">Overdue Payments</CardTitle>
        <CardDescription>
          The following items have been in storage for over {OVERDUE_MONTHS} months and require a fine of KES {OVERDUE_FINE.toFixed(2)} to be collected.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {overdueItems.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">
            There are no overdue items at this time.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Time in Storage</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {overdueItems.map(item => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono">{item.id}</TableCell>
                  <TableCell className="max-w-[250px] truncate">{item.description}</TableCell>
                  <TableCell>{new Date(item.registrationDate).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge variant="destructive">
                      {formatDistanceToNow(parseISO(item.registrationDate))}
                    </Badge>
                  </TableCell>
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
                            This will clear the KES {OVERDUE_FINE.toFixed(2)} fine for luggage ID{' '}
                            <span className="font-mono font-bold">{item.id}</span> and mark it as "Collected". This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handlePayment(item.id)}>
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

    