
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Tag } from 'lucide-react';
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
import { useCollection, useFirebase } from '@/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { useMemoFirebase } from '@/hooks/use-memo-firebase';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

type StorageLocation = {
  id: string;
  name: string;
  status: 'Available' | 'Occupied' | 'Maintenance';
};

export default function AdminStoragePage() {
  const { db } = useFirebase();
  const locationsQuery = useMemoFirebase(() => collection(db, 'storage_locations'), [db]);
  const { data: locations, loading } = useCollection<StorageLocation>(locationsQuery);
  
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

  const handleSaveLocation = async () => {
    if (!newLocationName.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Location name cannot be empty.' });
      return;
    }

    if (editingLocation) {
      // Edit existing location
      const locRef = doc(db, 'storage_locations', editingLocation.id);
      const updatedData = { name: newLocationName };
      updateDoc(locRef, updatedData).then(() => {
        toast({ title: 'Success', description: 'Location updated successfully.' });
      }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: locRef.path,
            operation: 'update',
            requestResourceData: updatedData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
      });

    } else {
      // Add new location
      const newLocationData = { name: newLocationName, status: 'Available' };
      const collRef = collection(db, 'storage_locations');
      addDoc(collRef, newLocationData).then(() => {
        toast({ title: 'Success', description: 'New location added.' });
      }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: collRef.path,
            operation: 'create',
            requestResourceData: newLocationData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
      });
    }
    handleCloseForm();
  };

  const handleDeleteLocation = async (location: StorageLocation) => {
    if (location.status === 'Occupied') {
        toast({
            variant: 'destructive',
            title: 'Action Forbidden',
            description: 'Cannot delete an occupied storage location.'
        });
        return;
    }
    
    const locRef = doc(db, 'storage_locations', location.id);
    deleteDoc(locRef).then(() => {
        toast({ title: 'Location Deleted', description: `Location ${location.name} has been removed.` });
    }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: locRef.path,
            operation: 'delete',
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    });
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
            {loading ? (
                <div className="text-center p-8 text-muted-foreground">Loading locations...</div>
            ) : !locations || locations.length === 0 ? (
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
                                <AlertDialogAction onClick={() => handleDeleteLocation(location)}>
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

    