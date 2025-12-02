
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Trash2, UserPlus, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useCollection, useFirebase } from '@/firebase';
import { collection, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { useMemoFirebase } from '@/hooks/use-memo-firebase';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

type UserProfile = {
  uid: string;
  displayName: string;
  email: string;
  role: 'student' | 'admin';
};

export default function AdminUsersPage() {
  const { db, user: currentUser } = useFirebase();
  const usersQuery = useMemoFirebase(() => collection(db, 'users'), [db]);
  const { data: users, loading } = useCollection<UserProfile>(usersQuery);
  const { toast } = useToast();

  const handleRoleChange = async (user: UserProfile, newRole: 'student' | 'admin') => {
    if (user.uid === currentUser?.uid) {
      toast({
        variant: 'destructive',
        title: 'Action Forbidden',
        description: 'You cannot change your own role.',
      });
      return;
    }
    
    const userRef = doc(db, 'users', user.uid);
    const updatedData = { role: newRole };
    
    updateDoc(userRef, updatedData).then(() => {
        toast({
            title: 'Role Updated',
            description: `${user.displayName}'s role has been changed to ${newRole}.`,
        });
    }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: userRef.path,
            operation: 'update',
            requestResourceData: updatedData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    });
  };
  
  const handleDeleteUser = async (user: UserProfile) => {
    if (user.uid === currentUser?.uid) {
      toast({
        variant: 'destructive',
        title: 'Action Forbidden',
        description: 'You cannot delete your own account.',
      });
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    deleteDoc(userRef).then(() => {
        toast({
            title: 'User Deleted',
            description: `User ${user.displayName} has been removed from the system.`,
        });
    }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: userRef.path,
            operation: 'delete',
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center">
        <div>
          <CardTitle className="font-headline text-3xl">User Management</CardTitle>
          <CardDescription>View, manage roles, and remove users from the system.</CardDescription>
        </div>
        <Button disabled>
            <UserPlus className="mr-2 h-4 w-4" />
            Add New User
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center p-8 text-muted-foreground">Loading users...</div>
        ) : !users || users.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground border-2 border-dashed rounded-lg">
            <p>No users found.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Display Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>UID</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.uid}>
                  <TableCell className="font-medium">{user.displayName}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                      {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{user.uid}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleRoleChange(user, user.role === 'admin' ? 'student' : 'admin')}
                          disabled={user.uid === currentUser?.uid}
                        >
                            <Shield className="mr-2 h-4 w-4" />
                            Make {user.role === 'admin' ? 'Student' : 'Admin'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <div className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-destructive focus:text-destructive">
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    <span>Delete User</span>
                                </div>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action will permanently delete the user <span className="font-bold">{user.displayName}</span> and all associated data (like luggage). This cannot be undone.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteUser(user)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                    Yes, delete user
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
