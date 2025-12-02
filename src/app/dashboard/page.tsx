
'use client'

import { useRef, useMemo } from 'react';
import { LuggageItem } from '@/lib/data';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Weight, Ruler, Download, CalendarDays, AlertTriangle, PackageSearch } from 'lucide-react';
import QRCode from 'react-qr-code';
import { downloadQrCodeAsPdf } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { differenceInDays, addDays, parseISO, isPast, format } from 'date-fns';
import { useCollection, useFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import { useMemoFirebase } from '@/hooks/use-memo-firebase';
import { Skeleton } from '@/components/ui/skeleton';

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

export default function StudentDashboardPage() {
  const qrCodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const { user, db, loading: userLoading } = useFirebase();

  const studentLuggageQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, `users/${user.uid}/luggage`));
  }, [user, db]);

  const { data: studentLuggage, loading: luggageLoading } = useCollection<LuggageItem>(studentLuggageQuery);

  const handleDownload = (item: LuggageItem, index: number) => {
    const qrCodeElement = qrCodeRefs.current[index];
    if (qrCodeElement) {
      const svgElement = qrCodeElement.querySelector("svg");
      if (svgElement) {
        downloadQrCodeAsPdf(svgElement, item);
      }
    }
  };

  const luggageWithFines = useMemo(() => {
    if (!studentLuggage) return [];
    return studentLuggage.map(item => ({
      ...item,
      fineInfo: calculateFine(item),
    }));
  }, [studentLuggage]);

  const isLoading = userLoading || luggageLoading;
  
  if (isLoading) {
      return (
          <div className="grid gap-6">
             <div className="space-y-1">
                <Skeleton className="h-9 w-64" />
                <Skeleton className="h-5 w-80" />
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                    <Card key={i} className="flex flex-col">
                        <CardHeader><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-48 mt-1" /></CardHeader>
                        <CardContent className="flex-1 space-y-4">
                            <Skeleton className="h-32 w-full" />
                             <Skeleton className="h-8 w-full" />
                             <Skeleton className="h-8 w-full" />
                        </CardContent>
                         <CardFooter><Skeleton className="h-10 w-full" /></CardFooter>
                    </Card>
                ))}
            </div>
          </div>
      )
  }

  return (
    <div className="grid gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Your Luggage</h1>
        <p className="text-muted-foreground">Here is a list of all your registered items.</p>
      </div>

      {luggageWithFines.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center flex flex-col items-center justify-center min-h-[300px]">
            <PackageSearch className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold">No Luggage Found</h3>
            <p className="text-muted-foreground mt-1">You have not registered any luggage yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {luggageWithFines.map((item, index) => (
            <Card key={item.id} className="flex flex-col">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="font-headline text-xl mb-1">{item.id}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </div>
                  <Badge variant={item.status === 'Stored' ? 'default' : 'secondary'}>
                    {item.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-4">
                <div className="flex items-center justify-center p-4 rounded-md bg-muted">
                    <div className="p-2 bg-white rounded-md" ref={el => qrCodeRefs.current[index] = el}>
                        <QRCode value={item.id} size={96} />
                    </div>
                </div>
                
                {item.fineInfo.isOverdue && (
                    <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-3 text-destructive">
                        <div className="flex items-center gap-2">
                           <AlertTriangle className="h-5 w-5" />
                           <p className="font-bold">This item is overdue!</p>
                        </div>
                         <p className="text-sm mt-1">
                            A fine of <span className="font-bold">KES {item.fineInfo.fine.toFixed(2)}</span> is applicable for collection.
                        </p>
                    </div>
                )}
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                        <Weight className="h-5 w-5 text-muted-foreground" />
                        <span>{item.weight} kg</span>
                    </div>
                     <div className="flex items-center gap-2">
                        <Ruler className="h-5 w-5 text-muted-foreground" />
                        <span>{`${item.dimensions.length}x${item.dimensions.width}x${item.dimensions.height} cm`}</span>
                    </div>
                </div>
                 <div className="space-y-2 text-sm">
                    <p className="flex items-center gap-2 text-muted-foreground">
                        <CalendarDays className="h-5 w-5" />
                        <span>Registered on: {format(parseISO(item.registrationDate as string), "PPP")}</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                        <CalendarDays className="h-5 w-5" />
                        <span>Collection Deadline: <span className="font-semibold text-foreground">{item.collectionDeadline !== 'Not Set' ? format(parseISO(item.collectionDeadline as string), "PPP") : 'Not Set'}</span></span>
                    </p>
                    <p className="text-sm text-muted-foreground">Location: {item.storageLocation}</p>
                 </div>
              </CardContent>
              <CardFooter>
                  <Button variant="outline" className="w-full" onClick={() => handleDownload(item, index)}>
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF Tag
                  </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
