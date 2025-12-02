
'use client';

import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import QRCode from "react-qr-code";
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, Download, Calendar as CalendarIcon } from 'lucide-react';
import { downloadQrCodeAsPdf } from '@/lib/utils';
import type { LuggageItem } from '@/lib/data';
import { useFirebase } from '@/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';


const formSchema = z.object({
  admissionNumber: z.string().min(1, 'Admission number is required.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  weight: z.coerce.number().min(0.1, 'Weight must be a positive number.'),
  length: z.coerce.number().min(1, 'Length must be a positive number.'),
  width: z.coerce.number().min(1, 'Width must be a positive number.'),
  height: z.coerce.number().min(1, 'Height must be a positive number.'),
  storageLocation: z.string().regex(/^[A-Z][0-9]-[0-9]{2}$/, 'Invalid location format (e.g., A1-01).'),
});

export default function RegisterLuggagePage() {
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [generatedItem, setGeneratedItem] = useState<Partial<LuggageItem> | null>(null);
  const qrCodeRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { user, db } = useFirebase();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      admissionNumber: '',
      description: '',
      weight: 0,
      length: 0,
      width: 0,
      height: 0,
      storageLocation: '',
    },
  });

  const handleDownload = () => {
    if (qrCodeRef.current && generatedItem) {
        const svgElement = qrCodeRef.current.querySelector("svg");
        if (svgElement) {
            downloadQrCodeAsPdf(svgElement, generatedItem);
        }
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Not Authenticated',
        description: 'You must be logged in to register luggage.',
      });
      return;
    }

    const newItemData = {
      ownerId: user.uid,
      admissionNumber: values.admissionNumber,
      description: values.description,
      weight: values.weight,
      dimensions: {
        length: values.length,
        width: values.width,
        height: values.height,
      },
      storageLocation: values.storageLocation,
      status: 'Stored' as const,
      registrationDate: serverTimestamp(),
      collectionDeadline: 'Not Set',
      collectionDate: null,
    };
    
    const luggageCollectionRef = collection(db, `users/${user.uid}/luggage`);
    addDoc(luggageCollectionRef, newItemData).then((docRef) => {
        const finalItem: Partial<LuggageItem> = {
            id: docRef.id,
            ...newItemData,
            registrationDate: new Date().toISOString()
        };

        setGeneratedItem(finalItem);
        setDialogOpen(true);
        form.reset();
        toast({
            title: 'Success!',
            description: 'Your luggage has been registered.',
            variant: 'default',
        });
    }).catch(async (serverError) => {
         const permissionError = new FirestorePermissionError({
            path: luggageCollectionRef.path,
            operation: 'create',
            requestResourceData: newItemData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    });
  }

  return (
    <>
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Register New Luggage</CardTitle>
          <CardDescription>Fill out the form below to register your luggage for storage.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField
                control={form.control}
                name="admissionNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Admission Number</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., C026-01-0857/2021" {...field} />
                    </FormControl>
                    <FormDescription>Enter your full admission number.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., Large blue suitcase with a red ribbon." {...field} />
                    </FormControl>
                    <FormDescription>Provide a brief but clear description of your item.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid md:grid-cols-2 gap-8">
                <FormField
                  control={form.control}
                  name="weight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weight (kg)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.1" placeholder="22.5" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="storageLocation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Storage Location</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. A1-01" {...field} />
                      </FormControl>
                       <FormDescription>Label for easy access.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div>
                <FormLabel>Dimensions (cm)</FormLabel>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
                   <FormField
                    control={form.control}
                    name="length"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-normal text-muted-foreground">Length</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="75" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="width"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-normal text-muted-foreground">Width</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="50" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="height"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-normal text-muted-foreground">Height</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="30" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Registering...' : 'Register Item'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-headline text-2xl"><CheckCircle className="text-green-500"/>Registration Successful!</DialogTitle>
            <DialogDescription>
              Your luggage has been registered. Download the PDF tag and keep it safe for collection.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center space-y-4 py-4">
            {generatedItem?.id && (
              <div className="p-4 bg-white rounded-lg" ref={qrCodeRef}>
                <QRCode value={generatedItem.id} size={128} />
              </div>
            )}
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Your Unique Luggage ID</p>
              <p className="text-2xl font-bold font-mono tracking-widest text-primary">{generatedItem?.id}</p>
            </div>
          </div>
          <DialogFooter className="sm:justify-between sm:flex-row-reverse">
             <Button onClick={() => setDialogOpen(false)}>Close</Button>
             <Button variant="outline" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

    