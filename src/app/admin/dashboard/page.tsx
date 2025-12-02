
'use client';

import { useState, useEffect, useRef } from 'react';
import type { LuggageItem } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, PackageCheck, QrCode, CreditCard, AlertCircle, Download, FileText, PieChart as PieChartIcon, BarChart3, Calendar as CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Html5QrcodeScanner, type Html5QrcodeError, type Html5QrcodeResult } from 'html5-qrcode';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { differenceInDays, addDays, parseISO, isPast, format, subMonths } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import QRCode from 'react-qr-code';
import { downloadQrCodeAsPdf } from '@/lib/utils';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Pie, PieChart, Cell } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from '@/components/ui/chart';
import { Calendar } from '@/components/ui/calendar';
import { useCollection, useFirebase } from '@/firebase';
import { collectionGroup, query, doc, updateDoc, serverTimestamp, getDocs, where } from 'firebase/firestore';
import { useMemoFirebase } from '@/hooks/use-memo-firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

const TOTAL_CAPACITY = 100;
const QR_SCANNER_ID = "qr-scanner-region";
const LATE_FEE_GRACE_PERIOD_DAYS = 14;
const DAILY_LATE_FEE = 10; // KES

export default function AdminDashboardPage() {
  const { db, loading: userLoading } = useFirebase();
  const luggageQuery = useMemoFirebase(() => query(collectionGroup(db, 'luggage')), [db]);
  const { data: luggageList, loading: luggageLoading } = useCollection<LuggageItem>(luggageQuery);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [isScannerOpen, setScannerOpen] = useState(false);
  const [isPaymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [itemForPayment, setItemForPayment] = useState<LuggageItem | null>(null);
  const [isQrDialogOpen, setQrDialogOpen] = useState(false);
  const [itemForQrCode, setItemForQrCode] = useState<LuggageItem | null>(null);
  const [isDeadlineDialogOpen, setDeadlineDialogOpen] = useState(false);
  const [itemForDeadline, setItemForDeadline] = useState<LuggageItem | null>(null);
  const [selectedDeadline, setSelectedDeadline] = useState<Date | undefined>(undefined);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const qrCodeRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const storedItemsCount = luggageList ? luggageList.filter(item => item.status === 'Stored').length : 0;
  const capacityPercentage = (storedItemsCount / TOTAL_CAPACITY) * 100;

  useEffect(() => {
    let scanner: Html5QrcodeScanner | null = null;
  
    if (isScannerOpen) {
      const startScanner = async () => {
        try {
          const devices = await Html5QrcodeScanner.getCameras();
          if (devices && devices.length) {
            setHasCameraPermission(true);
          } else {
            setHasCameraPermission(false);
            return;
          }
          
          setTimeout(() => {
            if (document.getElementById(QR_SCANNER_ID)) {
              scanner = new Html5QrcodeScanner(
                QR_SCANNER_ID,
                { fps: 10, qrbox: { width: 250, height: 250 } },
                false
              );
              scannerRef.current = scanner;
        
              const onScanSuccess = (decodedText: string, result: Html5QrcodeResult) => {
                scanner?.clear();
                setScannerOpen(false);
                handleScan(decodedText);
              };
              
              const onScanFailure = (error: Html5QrcodeError) => {
                // Ignore failures
              };
        
              scanner.render(onScanSuccess, onScanFailure);
            }
          }, 300);

        } catch (error) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
        }
      };
  
      startScanner();
    }
  
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(err => console.error("Failed to clear scanner", err));
        scannerRef.current = null;
      }
    };
  }, [isScannerOpen]);
  
  const calculateFine = (item: LuggageItem): { isOverdue: boolean, fine: number } => {
    if (item.collectionDeadline === 'Not Set') {
        return { isOverdue: false, fine: 0 };
    }
    const deadline = parseISO(item.collectionDeadline as string);
    const fineStartDate = addDays(deadline, LATE_FEE_GRACE_PERIOD_DAYS);

    if (isPast(fineStartDate)) {
        const daysOverdue = differenceInDays(new Date(), fineStartDate);
        const fine = daysOverdue * DAILY_LATE_FEE;
        return { isOverdue: true, fine: Math.max(0, fine) };
    }
    
    return { isOverdue: false, fine: 0 };
  };

  const handleScan = async (id: string) => {
    if (!luggageList) return;

    const item = luggageList.find(item => item.id === id && item.status === 'Stored');

    if (!item) {
      toast({
        variant: 'destructive',
        title: 'Scan Failed',
        description: `Luggage ID "${id}" not found or already collected.`,
      });
      return;
    }
    
    const { isOverdue } = calculateFine(item);

    if (isOverdue) {
      setItemForPayment(item);
      setPaymentDialogOpen(true);
    } else {
      await markAsCollected(item);
    }
  };
  
  const findItemAndMarkAsCollected = async (id: string) => {
     if (!luggageList) return;
     const item = luggageList.find(item => item.id === id);
     if (item) {
       await markAsCollected(item);
     }
  }

  const markAsCollected = async (item: LuggageItem) => {
    const itemRef = doc(db, `users/${item.ownerId}/luggage`, item.id);
    const updatedData = {
      status: 'Collected',
      collectionDate: serverTimestamp(),
    };
    
    updateDoc(itemRef, updatedData).then(() => {
        toast({
            title: 'Luggage Collected',
            description: `Item ${item.id} has been marked as collected.`,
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
  
  const handlePaymentConfirmation = async () => {
    if (itemForPayment) {
      await markAsCollected(itemForPayment);
    }
    setPaymentDialogOpen(false);
    setItemForPayment(null);
  };
  
  const handleGenerateQr = (item: LuggageItem) => {
    setItemForQrCode(item);
    setQrDialogOpen(true);
  };

  const handleDownload = () => {
    if (qrCodeRef.current && itemForQrCode) {
      const svgElement = qrCodeRef.current.querySelector("svg");
      if (svgElement) {
        downloadQrCodeAsPdf(svgElement, itemForQrCode);
      }
    }
  };

  const handleOpenDeadlineDialog = (item: LuggageItem) => {
    setItemForDeadline(item);
    setSelectedDeadline(item.collectionDeadline !== 'Not Set' ? parseISO(item.collectionDeadline as string) : new Date());
    setDeadlineDialogOpen(true);
  };

  const handleSaveDeadline = async () => {
    if (itemForDeadline && selectedDeadline) {
      const itemRef = doc(db, `users/${itemForDeadline.ownerId}/luggage`, itemForDeadline.id);
      const updatedData = { collectionDeadline: selectedDeadline };
      
      updateDoc(itemRef, updatedData).then(() => {
          toast({
              title: 'Deadline Updated',
              description: `Collection deadline for item ${itemForDeadline.id} set to ${format(selectedDeadline, 'PPP')}.`,
          });
      }).catch(async (serverError) => {
          const permissionError = new FirestorePermissionError({
              path: itemRef.path,
              operation: 'update',
              requestResourceData: updatedData,
          } satisfies SecurityRuleContext);
          errorEmitter.emit('permission-error', permissionError);
      });
    }
    setDeadlineDialogOpen(false);
    setItemForDeadline(null);
  };
  
  const fineInfo = itemForPayment ? calculateFine(itemForPayment) : null;


  const filteredLuggage = (luggageList || [])
    .filter(item => {
      if (activeTab === 'all') return true;
      if (activeTab === 'stored') return item.status === 'Stored';
      if (activeTab === 'collected') return item.status === 'Collected';
      return true;
    })
    .filter(item =>
      item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.admissionNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.storageLocation.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const statusData = [
      { name: 'Stored', value: storedItemsCount, fill: 'hsl(var(--chart-1))' },
      { name: 'Collected', value: luggageList ? luggageList.length - storedItemsCount: 0, fill: 'hsl(var(--chart-2))' },
  ];

  const monthlyData = Array.from({ length: 6 }).map((_, i) => {
    const monthDate = subMonths(new Date(), i);
    return {
      month: format(monthDate, 'MMM'),
      year: format(monthDate, 'yyyy'),
      registrations: 0,
    };
  }).reverse();

  if (luggageList) {
    luggageList.forEach(item => {
        const regDate = parseISO(item.registrationDate as string);
        const regMonth = format(regDate, 'MMM');
        const regYear = format(regDate, 'yyyy');
        const monthEntry = monthlyData.find(d => d.month === regMonth && d.year === regYear);
        if (monthEntry) {
        monthEntry.registrations++;
        }
    });
  }
  
  const statusChartConfig = {
      value: { label: 'Items' },
      Stored: { label: 'Stored', color: 'hsl(var(--chart-1))' },
      Collected: { label: 'Collected', color: 'hsl(var(--chart-2))' },
  };

  const monthlyChartConfig = {
      registrations: { label: 'Registrations', color: 'hsl(var(--chart-1))' },
  };
  
  if (userLoading || luggageLoading) {
      return <div className="grid gap-8">
         <div className="grid md:grid-cols-2 gap-8">
            <Card><CardHeader><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-64 mt-2" /></CardHeader><CardContent><Skeleton className="h-12 w-full" /></CardContent></Card>
            <Card><CardHeader><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-64 mt-2" /></CardHeader><CardContent><Skeleton className="h-12 w-full" /></CardContent></Card>
         </div>
         <div className="grid md:grid-cols-2 gap-8">
            <Card><CardHeader><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-64 mt-2" /></CardHeader><CardContent><Skeleton className="h-64 w-full" /></CardContent></Card>
            <Card><CardHeader><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-64 mt-2" /></CardHeader><CardContent><Skeleton className="h-64 w-full" /></CardContent></Card>
         </div>
         <Card><CardHeader><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-64 mt-2" /></CardHeader><CardContent><Skeleton className="h-48 w-full" /></CardContent></Card>
      </div>
  }

  return (
    <>
      <div className="grid gap-8">
        <div className="grid md:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline text-2xl">Storage Capacity</CardTitle>
              <CardDescription>Currently monitoring {TOTAL_CAPACITY} total slots.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Progress value={capacityPercentage} aria-label={`${capacityPercentage}% full`} />
                <div className="flex justify-between font-medium">
                  <span>{storedItemsCount} / {TOTAL_CAPACITY} Used</span>
                  <span className={capacityPercentage > 90 ? 'text-destructive' : 'text-primary'}>
                    {capacityPercentage.toFixed(1)}% Full
                  </span>
                </div>
                {capacityPercentage > 90 && (
                   <p className="text-sm text-destructive font-semibold">Alert: Storage is nearing full capacity!</p>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-headline text-2xl">Track & Collect</CardTitle>
              <CardDescription>Find an item by ID, admission number, or scan a QR code.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex w-full items-center space-x-2">
                <Input
                  type="text"
                  placeholder="e.g., UMMA-A5B2C or C026-01-0857/2021"
                  className="flex-1"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search luggage"
                />
                <Button variant="outline" size="icon" aria-label="Search">
                  <Search className="h-4 w-4" />
                </Button>
                <Button size="icon" aria-label="Scan QR Code" onClick={() => setScannerOpen(true)}>
                  <QrCode className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline text-2xl flex items-center gap-2"><PieChartIcon className="h-6 w-6"/> Luggage Status Breakdown</CardTitle>
              <CardDescription>A real-time overview of all luggage items by their current status.</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={statusChartConfig} className="min-h-[200px] w-full">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                    <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                    </Pie>
                     <ChartLegend content={<ChartLegendContent />} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-headline text-2xl flex items-center gap-2"><BarChart3 className="h-6 w-6"/> Monthly Registrations</CardTitle>
              <CardDescription>Number of new luggage items registered over the last 6 months.</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={monthlyChartConfig} className="min-h-[200px] w-full">
                 <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={monthlyData} margin={{ top: 20, right: 20, left: -10, bottom: 0 }}>
                      <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                      <YAxis tickLine={false} axisLine={false} tickMargin={8} allowDecimals={false} />
                       <ChartTooltip
                          cursor={false}
                          content={<ChartTooltipContent indicator="dot" />}
                        />
                      <Bar dataKey="registrations" radius={8} fill="var(--color-registrations)" />
                    </BarChart>
                  </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Luggage Overview</CardTitle>
            <CardDescription>A list of all registered luggage items.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="all">All Items</TabsTrigger>
                <TabsTrigger value="stored">Stored</TabsTrigger>
                <TabsTrigger value="collected">Collected</TabsTrigger>
              </TabsList>
              <TabsContent value="all">
                 <LuggageTable items={filteredLuggage} onCollect={findItemAndMarkAsCollected} onGenerateQr={handleGenerateQr} onSetDeadline={handleOpenDeadlineDialog} />
              </TabsContent>
              <TabsContent value="stored">
                <LuggageTable items={filteredLuggage} onCollect={findItemAndMarkAsCollected} onGenerateQr={handleGenerateQr} onSetDeadline={handleOpenDeadlineDialog} />
              </TabsContent>
              <TabsContent value="collected">
                <LuggageTable items={filteredLuggage} onCollect={findItemAndMarkAsCollected} onGenerateQr={handleGenerateQr} onSetDeadline={handleOpenDeadlineDialog} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isScannerOpen} onOpenChange={setScannerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Scan Luggage QR Code</DialogTitle>
            <DialogDescription>
              Position the QR code inside the frame to scan it.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 min-h-[300px]">
            {hasCameraPermission === false && (
              <Alert variant="destructive">
                <AlertTitle>Camera Access Denied</AlertTitle>
                <AlertDescription>
                  Please enable camera permissions in your browser settings to use the scanner.
                </AlertDescription>
              </Alert>
            )}
             {hasCameraPermission === null && (
               <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">Requesting camera access...</p>
               </div>
            )}
            <div id={QR_SCANNER_ID} className={hasCameraPermission ? '' : 'hidden'} />
          </div>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isPaymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="text-destructive h-6 w-6" />
              Payment Required: Overdue Item
            </DialogTitle>
            <DialogDescription>
               This item is overdue. A fine of KES {DAILY_LATE_FEE} per day is required for collection, starting 2 weeks after the collection deadline.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="flex justify-between items-center rounded-md border p-4">
              <span className="text-muted-foreground">Luggage ID</span>
              <span className="font-mono font-bold">{itemForPayment?.id}</span>
            </div>
            <div className="flex justify-between items-center rounded-md border p-4">
              <span className="text-muted-foreground">Fine Amount</span>
              <span className="text-lg font-bold text-destructive">KES {fineInfo?.fine.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
               <Button onClick={() => handlePaymentConfirmation()}>
                <CreditCard className="mr-2 h-4 w-4" />
                Pay with M-Pesa
              </Button>
               <Button onClick={() => handlePaymentConfirmation()}>
                <CreditCard className="mr-2 h-4 w-4" />
                Pay with Airtel Money
              </Button>
               <Button onClick={() => handlePaymentConfirmation()}>
                <CreditCard className="mr-2 h-4 w-4" />
                Pay with Pesalink
              </Button>
            </div>
            <p className="text-xs text-center text-muted-foreground">This is a simulated payment screen.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setPaymentDialogOpen(false); setItemForPayment(null); }}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isQrDialogOpen} onOpenChange={setQrDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-headline text-2xl">Luggage QR Code</DialogTitle>
            <DialogDescription>
              Download the PDF tag for item <span className="font-mono">{itemForQrCode?.id}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center space-y-4 py-4">
            {itemForQrCode?.id && (
              <div className="p-4 bg-white rounded-lg" ref={qrCodeRef}>
                <QRCode value={itemForQrCode.id} size={128} />
              </div>
            )}
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Your Unique Luggage ID</p>
              <p className="text-2xl font-bold font-mono tracking-widest text-primary">{itemForQrCode?.id}</p>
            </div>
          </div>
          <DialogFooter className="sm:justify-between sm:flex-row-reverse">
             <Button onClick={() => setQrDialogOpen(false)}>Close</Button>
             <Button variant="outline" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download PDF Tag
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeadlineDialogOpen} onOpenChange={setDeadlineDialogOpen}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Set Collection Deadline</DialogTitle>
            <DialogDescription>
              Select a date for item <span className="font-mono">{itemForDeadline?.id}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 flex justify-center">
             <Calendar
                mode="single"
                selected={selectedDeadline}
                onSelect={setSelectedDeadline}
                initialFocus
                />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeadlineDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveDeadline}>Save Deadline</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

type LuggageTableProps = {
  items: LuggageItem[];
  onCollect: (id: string) => void;
  onGenerateQr: (item: LuggageItem) => void;
  onSetDeadline: (item: LuggageItem) => void;
};

function LuggageTable({ items, onCollect, onGenerateQr, onSetDeadline }: LuggageTableProps) {
  if (items.length === 0) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No luggage to display in this view.
      </div>
    );
  }
  
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>ID</TableHead>
          <TableHead>Admission No.</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Registered</TableHead>
          <TableHead>Deadline</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map(item => (
          <TableRow key={item.id}>
            <TableCell className="font-mono">{item.id}</TableCell>
            <TableCell className="font-mono">{item.admissionNumber}</TableCell>
            <TableCell className="max-w-xs truncate">{item.description}</TableCell>
            <TableCell>
              <Badge variant={item.status === 'Stored' ? 'default' : 'secondary'}>
                {item.status}
              </Badge>
            </TableCell>
            <TableCell>{format(parseISO(item.registrationDate as string), "PPP")}</TableCell>
            <TableCell>
                {item.collectionDeadline !== 'Not Set' 
                    ? format(parseISO(item.collectionDeadline as string), "PPP")
                    : <Badge variant="outline">Not Set</Badge>
                }
            </TableCell>
            <TableCell className="text-right">
              {item.status === 'Stored' && (
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onGenerateQr(item)}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Tag
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSetDeadline(item)}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    Deadline
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onCollect(item.id)}
                  >
                    <PackageCheck className="mr-2 h-4 w-4" />
                    Verify
                  </Button>
                </div>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

    