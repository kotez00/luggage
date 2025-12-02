
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useFirebase } from '@/firebase/provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/icons/logo';
import { Separator } from '@/components/ui/separator';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

const formSchema = z.object({
  email: z.string().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export default function LoginPage() {
  const { auth, db } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleSuccessfulLogin = async (user: any) => {
    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);
    let userRole = 'student'; // Default role

    if (userDoc.exists()) {
      userRole = userDoc.data()?.role || 'student';
    } else {
        // If user logs in with Google for the first time, create their profile
        userRole = user.email === 'admin@umma.ac.ke' ? 'admin' : 'student';
        await setDoc(userDocRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            role: userRole,
        });
    }

    if (userRole === 'admin') {
      const adminSessionRef = doc(db, 'admin_sessions', `${user.uid}-${Date.now()}`);
      const newSessionData = {
          adminId: user.uid,
          loginTime: serverTimestamp(),
      };
      setDoc(adminSessionRef, newSessionData).then(() => {
          router.push('/admin/dashboard');
      }).catch(async (serverError) => {
          const permissionError = new FirestorePermissionError({
              path: adminSessionRef.path,
              operation: 'create',
              requestResourceData: newSessionData,
          } satisfies SecurityRuleContext);
          errorEmitter.emit('permission-error', permissionError);
      });
    } else {
      router.push('/dashboard');
    }
     toast({
        title: 'Login Successful',
        description: 'Redirecting you to the dashboard.',
      });
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
      await handleSuccessfulLogin(userCredential.user);
    } catch (error: any) {
       let description = 'An unexpected error occurred. Please try again.';
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        description = 'Invalid email or password. Please check your credentials and try again.';
      } else {
        description = error.message;
      }
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: description,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await handleSuccessfulLogin(result.user);
    } catch (error: any) {
      if (error.code === 'auth/account-exists-with-different-credential') {
         toast({
          variant: 'destructive',
          title: 'Login Failed',
          description: 'An account with this email already exists. Please sign in with the original method.',
        });
      } else {
        toast({
            variant: 'destructive',
            title: 'Login Failed',
            description: error.message || 'An unexpected error occurred during Google sign-in.',
        });
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-100 via-purple-100 to-pink-100 dark:from-blue-950 dark:via-purple-950 dark:to-pink-950 p-4">
      <Card className="w-full max-w-lg bg-white/40 dark:bg-black/40 backdrop-blur-lg border-white/30 dark:border-black/30 shadow-2xl">
        <CardHeader className="text-center">
            <div className="flex flex-col items-center gap-2 justify-center mb-4">
                <Logo className="h-20 w-20 text-primary" />
                <h1 className="text-3xl font-bold font-headline text-primary">
                Umma LuggageTrack
                </h1>
            </div>
          <CardTitle className="font-headline text-3xl">Welcome Back</CardTitle>
          <CardDescription>
            Sign in to access your student or admin dashboard.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                        <Input
                        type="email"
                        placeholder="student@umma.ac.ke"
                        {...field}
                        />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <Button type="submit" className="w-full !mt-6" size="lg" disabled={isSubmitting}>
                {isSubmitting ? 'Signing In...' : 'Sign In'}
                </Button>
            </form>
            </Form>
            
            <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">
                    Or continue with
                    </span>
                </div>
            </div>

            <Button
                variant="outline"
                className="w-full"
                size="lg"
                onClick={handleGoogleSignIn}
            >
                Sign In with Google
            </Button>
        </CardContent>
        <CardFooter className="justify-center">
             <p className="text-center text-sm text-muted-foreground">
                Don't have an account?{' '}
                <Link href="/signup" className="font-medium text-primary hover:underline">
                Sign up
                </Link>
            </p>
        </CardFooter>
      </Card>
    </div>
  );
}
