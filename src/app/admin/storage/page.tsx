'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Tag, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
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
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import mockLocations from '@/lib/storage-locations.json';

type StorageLocation = {
  id: string;
  name: string;
  status: 'Available' | 'Occupied' | 'Maintenance';
};

export default function AdminStoragePage() {
  const [locations, setLocations] = useState<StorageLocation[]>(mockLocations.storageLocations);
  const [isFormOpen, setFormOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<StorageLocation | null>(null);
  const [newLocationName, setNewLocationName] = useState('');
  const { toast } = useToast();

  const handleOpenForm = (location: StorageLocation | null) => {
    setEditingLocation(location);
    setNewLocationName(location ? location.name : '');
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setEditingLocation(null);
    setNewLocationName('');
    setFormOpen(false);
  };

  const handleSaveLocation = () => {
    if (!newLocationName.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Location name cannot be empty.' });
      return;
    }

    if (editingLocation) {
      // Edit existing location
      setLocations(locations.map(loc => loc.id === editingLocation.id ? { ...loc, name: newLocationName } : loc));
      toast({ title: 'Success', description: 'Location updated successfully.' });
    } else {
      // Add new location
      const newLocation: StorageLocation = {
        id: `loc-${Date.now()}`,
        name: newLocationName,
        status: 'Available',
      };
      setLocations([...locations, newLocation]);
      toast({ title: 'Success', description: 'New location added.' });
    }
    handleCloseForm();
  };

  const handleDeleteLocation = (id: string) => {
    const locationToDelete = locations.find(loc => loc.id === id);
    if (locationToDelete?.status === 'Occupied') {
        toast({
            variant: 'destructive',
            title: 'Action Forbidden',
            description: 'Cannot delete an occupied storage location.'
        });
        return;
    }
    
    setLocations(locations.filter(loc => loc.id !== id));
    toast({ title: 'Location Deleted', description: `Location ${locationToDelete?.name} has been removed.` });
  };
  
  const statusColors = {
    Available: 'bg-green-100 text-green-800 border-green-200',
    Occupied: 'bg-amber-100 text-amber-800 border-amber-200',
    Maintenance: 'bg-gray-100 text-gray-800 border-gray-200',
  };

  return (
    <>
      <div className="grid gap-8">
        <Card>
          <CardHeader className="flex flex-row justify-between items-center">
            <div>
              <CardTitle className="font-headline text-3xl">Storage Management</CardTitle>
              <CardDescription>View, add, edit, and remove storage locations in the facility.</CardDescription>
            </div>
            <Button onClick={() => handleOpenForm(null)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add New Location
            </Button>
          </CardHeader>
          <CardContent>
            {locations.length === 0 ? (
                 <div className="text-center p-8 text-muted-foreground border-2 border-dashed rounded-lg">
                    <p>No storage locations have been defined.</p>
                    <p className="text-sm">Click "Add New Location" to get started.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {locations.map(location => (
                    <div key={location.id} className="group relative rounded-lg border p-4 flex flex-col items-center justify-center space-y-2 transition-all hover:shadow-md">
                    <Tag className="w-8 h-8 text-muted-foreground" />
                    <p className="font-bold text-lg">{location.name}</p>
                     <Badge variant="outline" className={statusColors[location.status]}>
                        {location.status}
                    </Badge>
                    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenForm(location)}>
                            <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action will permanently delete the location "{location.name}". This cannot be undone. You cannot delete an occupied location.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteLocation(location.id)}>
                                    Delete
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                    </div>
                ))}
                </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLocation ? 'Edit Location' : 'Add New Location'}</DialogTitle>
            <DialogDescription>
              {editingLocation ? `Change the name for location ${editingLocation.name}.` : 'Create a new storage spot.'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              id="locationName"
              value={newLocationName}
              onChange={(e) => setNewLocationName(e.target.value)}
              placeholder="e.g., B2-05"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseForm}>Cancel</Button>
            <Button onClick={handleSaveLocation}>Save Location</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
