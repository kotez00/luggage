
'use client';

import React, { useEffect, useState } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import {
  FirestorePermissionError,
  type SecurityRuleContext,
} from '@/firebase/errors';
import { useFirebase } from '@/firebase';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from './ui/alert-dialog';
import { Badge } from './ui/badge';

export function FirebaseErrorListener() {
  const [error, setError] = useState<FirestorePermissionError | null>(null);
  const { user } = useFirebase();

  useEffect(() => {
    const handleError = (e: FirestorePermissionError) => {
      console.error(
        'Firestore Permission Error Caught by Listener:',
        e.message
      );
      setError(e);
    };

    errorEmitter.on('permission-error', handleError);
    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, []);

  const handleClose = () => {
    setError(null);
  };
  
  if (!error) {
    return null;
  }

  const context: SecurityRuleContext = error.context;
  const userAuth = user
    ? { uid: user.uid, token: user.toJSON() }
    : null;

  const deniedRequest = {
    auth: userAuth,
    method: context.operation,
    path: context.path,
    ...(context.requestResourceData && { resource: { data: context.requestResourceData } }),
  };

  const errorMessage = `FirestoreError: Missing or insufficient permissions: The following request was denied by Firestore Security Rules:\n${JSON.stringify(deniedRequest, null, 2)}`;


  return (
    <AlertDialog open={!!error} onOpenChange={(open) => !open && setError(null)}>
      <AlertDialogContent className="max-w-3xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive text-2xl">
            Firestore Security Rule Error
          </AlertDialogTitle>
          <AlertDialogDescription>
            Your request was blocked by Firestore security rules. Review the
            details below to debug your `firestore.rules` file.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="mt-4 space-y-4 text-sm bg-muted p-4 rounded-md overflow-auto max-h-[60vh]">
            <p className="font-bold">The following request was denied:</p>
            <div className="space-y-2">
                <div><Badge variant="outline">Operation</Badge> <Badge variant="secondary" className="font-mono">{context.operation.toUpperCase()}</Badge></div>
                <div><Badge variant="outline">Path</Badge> <code className="font-mono text-xs">{context.path}</code></div>
                {user ? (
                     <div><Badge variant="outline">Authenticated As</Badge> <code className="font-mono text-xs">{user.uid}</code></div>
                ) : (
                     <div><Badge variant="outline">Authenticated As</Badge> <Badge variant="destructive">Not Authenticated</Badge></div>
                )}
            </div>

            {context.requestResourceData && (
                <div>
                    <p className="font-bold mt-4">Request Data:</p>
                    <pre className="bg-background p-2 rounded-md text-xs">
                        <code>{JSON.stringify(context.requestResourceData, null, 2)}</code>
                    </pre>
                </div>
            )}
             <p className="font-bold mt-4">Full Contextual Error:</p>
             <pre className="bg-background p-2 rounded-md text-xs whitespace-pre-wrap"><code>{errorMessage}</code></pre>
        </div>
        <AlertDialogFooter>
          <AlertDialogAction onClick={handleClose}>
            Got it
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

    