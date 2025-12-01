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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

const formSchema = z.object({
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  weight: z.coerce.number().min(0.1, 'Weight must be a positive number.'),
  length: z.coerce.number().min(1, 'Length must be a positive number.'),
  width: z.coerce.number().min(1, 'Width must be a positive number.'),
  height: z.coerce.number().min(1, 'Height must be a positive number.'),
  storageLocation: z.string().regex(/^[A-Z][0-9]-[0-9]{2}$/, 'Invalid location format (e.g., A1-01).'),
  collectionDeadline: z.date({
    required_error: "A collection deadline is required.",
  }),
});

export default function RegisterLuggagePage() {
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [generatedItem, setGeneratedItem] = useState<Partial<LuggageItem> | null>(null);
  const qrCodeRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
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

  function onSubmit(values: z.infer<typeof formSchema>) {
    const newId = `UMMA-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const newItem: Partial<LuggageItem> = {
      id: newId,
      description: values.description,
      registrationDate: new Date().toISOString().split('T')[0],
      collectionDeadline: format(values.collectionDeadline, 'yyyy-MM-dd'),
    };
    setGeneratedItem(newItem);
    setDialogOpen(true);
    form.reset();
    toast({
      title: 'Success!',
      description: 'Your luggage has been registered.',
      variant: 'default',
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

               <FormField
                control={form.control}
                name="collectionDeadline"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Collection Deadline</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-[240px] pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date < new Date() || date < new Date("1900-01-01")
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormDescription>
                      The date by which luggage should be collected to avoid fines.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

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

              <Button type="submit" size="lg">Register Item</Button>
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
