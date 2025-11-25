import { mockLuggageItems } from '@/lib/data';
import type { LuggageItem } from '@/lib/data';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { QrCode, Weight, Ruler } from 'lucide-react';

const studentLuggage = mockLuggageItems.filter(item => item.ownerId === 'student1');

export default function StudentDashboardPage() {
  return (
    <div className="grid gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Your Luggage</h1>
        <p className="text-muted-foreground">Here is a list of all your registered items.</p>
      </div>

      {studentLuggage.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">You have not registered any luggage yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {studentLuggage.map((item) => (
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
                <div className="flex items-center gap-4 p-4 rounded-md bg-muted">
                    <QrCode className="h-10 w-10 text-muted-foreground" />
                    <div className="text-sm">
                        <p className="font-semibold">Unique ID</p>
                        <p className="font-mono text-primary">{item.id}</p>
                    </div>
                </div>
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
                <p className="text-sm text-muted-foreground">Registered on: {new Date(item.registrationDate).toLocaleDateString()}</p>
                 <p className="text-sm text-muted-foreground">Location: {item.storageLocation}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
