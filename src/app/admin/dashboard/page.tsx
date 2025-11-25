'use client';

import { useState } from 'react';
import { mockLuggageItems } from '@/lib/data';
import type { LuggageItem } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, PackageCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const TOTAL_CAPACITY = 100;

export default function AdminDashboardPage() {
  const [luggageList, setLuggageList] = useState<LuggageItem[]>(mockLuggageItems);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  const storedItemsCount = luggageList.filter(item => item.status === 'Stored').length;
  const capacityPercentage = (storedItemsCount / TOTAL_CAPACITY) * 100;

  const handleCollection = (id: string) => {
    setLuggageList(prevList =>
      prevList.map(item =>
        item.id === id ? { ...item, status: 'Collected', collectionDate: new Date().toISOString().split('T')[0] } : item
      )
    );
    toast({
      title: 'Luggage Collected',
      description: `Item ${id} has been marked as collected.`,
    });
  };

  const filteredLuggage = luggageList.filter(item =>
    item.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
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
            <CardTitle className="font-headline text-2xl">Track Luggage</CardTitle>
            <CardDescription>Enter a unique ID to find a specific luggage item.</CardDescription>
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
              <Button type="submit" size="icon" aria-label="Search">
                <Search className="h-4 w-4" />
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
  );
}
