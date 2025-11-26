'use client';

import { useState, useEffect, useRef } from 'react';
import { mockLuggageItems } from '@/lib/data';
import type { LuggageItem } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, PackageCheck, QrCode } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Html5QrcodeScanner, type Html5QrcodeError, type Html5QrcodeResult } from 'html5-qrcode';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

const TOTAL_CAPACITY = 100;
const QR_SCANNER_ID = "qr-scanner-region";

export default function AdminDashboardPage() {
  const [luggageList, setLuggageList] = useState<LuggageItem[]>(mockLuggageItems);
  const [searchTerm, setSearchTerm] = useState('');
  const [isScannerOpen, setScannerOpen] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const { toast } = useToast();

  const storedItemsCount = luggageList.filter(item => item.status === 'Stored').length;
  const capacityPercentage = (storedItemsCount / TOTAL_CAPACITY) * 100;

  useEffect(() => {
    let scanner: Html5QrcodeScanner | null = null;
  
    if (isScannerOpen) {
      const startScanner = async () => {
        try {
          // Check and request camera permission
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          setHasCameraPermission(true);
          // We don't need to keep the stream, html5-qrcode will handle it.
          // We stop it to avoid the camera light staying on before the scanner starts.
          stream.getTracks().forEach(track => track.stop());

          // Wait for the dialog and DOM to be ready
          setTimeout(() => {
            if (document.getElementById(QR_SCANNER_ID)) {
              scanner = new Html5QrcodeScanner(
                QR_SCANNER_ID,
                { fps: 10, qrbox: { width: 250, height: 250 } },
                false
              );
              scannerRef.current = scanner;
        
              const onScanSuccess = (decodedText: string, result: Html5QrcodeResult) => {
                handleCollection(decodedText);
                setScannerOpen(false);
              };
              
              const onScanFailure = (error: Html5QrcodeError) => {
                // This will be called frequently, so we can ignore it or log warnings if needed.
                // console.warn(`Code scan error = ${error}`);
              };
        
              scanner.render(onScanSuccess, onScanFailure);
            }
          }, 300); // A small delay to ensure the dialog is rendered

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


  const handleCollection = (id: string) => {
    const itemExists = luggageList.some(item => item.id === id && item.status === 'Stored');
    
    if (itemExists) {
        setLuggageList(prevList =>
          prevList.map(item =>
            item.id === id ? { ...item, status: 'Collected', collectionDate: new Date().toISOString().split('T')[0] } : item
          )
        );
        toast({
          title: 'Luggage Collected',
          description: `Item ${id} has been marked as collected.`,
        });
    } else {
         toast({
          variant: 'destructive',
          title: 'Scan Failed',
          description: `Luggage ID "${id}" not found or already collected.`,
        });
    }
  };

  const filteredLuggage = luggageList.filter(item =>
    item.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
              <CardDescription>Find an item by ID or scan a QR code to mark for collection.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex w-full items-center space-x-2">
                <Input
                  type="text"
                  placeholder="e.g., UMMA-A5B2C"
                  className="flex-1"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <Button variant="outline" size="icon" aria-label="Search" onClick={() => {}}>
                  <Search className="h-4 w-4" />
                </Button>
                <Button size="icon" aria-label="Scan QR Code" onClick={() => setScannerOpen(true)}>
                  <QrCode className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Luggage Overview</CardTitle>
            <CardDescription>A list of all registered luggage items.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLuggage.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono">{item.id}</TableCell>
                    <TableCell className="max-w-xs truncate">{item.description}</TableCell>
                    <TableCell>{item.storageLocation}</TableCell>
                    <TableCell>
                      <Badge variant={item.status === 'Stored' ? 'default' : 'secondary'}>
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(item.registrationDate).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      {item.status === 'Stored' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCollection(item.id)}
                        >
                          <PackageCheck className="mr-2 h-4 w-4" />
                          Verify Collection
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
             {filteredLuggage.length === 0 && (
               <div className="text-center p-8 text-muted-foreground">
                 No luggage found for "{searchTerm}".
               </div>
             )}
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
    </>
  );
}
