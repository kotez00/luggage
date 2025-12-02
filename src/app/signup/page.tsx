
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { setDoc, doc, serverTimestamp, getDoc } from 'firebase/firestore';
import { useFirebase } from '@/firebase/provider';
import { Button } from '@/components/ui/button';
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

const formSchema = z
  .object({
    firstName: z.string().min(1, 'First name is required.'),
    lastName: z.string().min(1, 'Last name is required.'),
    email: z.string().email('Invalid email address.'),
    password: z.string().min(6, 'Password must be at least 6 characters.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ['confirmPassword'],
  });

export default function SignUpPage() {
  const { auth, db } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });
  
  const handleSuccessfulLogin = async (user: any, displayName?: string) => {
    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);
    let userRole = 'student'; // Default role

    if (userDoc.exists()) {
      userRole = userDoc.data()?.role || 'student';
    } else {
        // This is a new user, create their profile document
        userRole = user.email === 'admin@umma.ac.ke' ? 'admin' : 'student';
        await setDoc(userDocRef, {
            uid: user.uid,
            email: user.email,
            displayName: displayName || user.displayName,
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
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        values.email,
        values.password,
      );
      const user = userCredential.user;
      
      const userRole = values.email === 'admin@umma.ac.ke' ? 'admin' : 'student';
      const displayName = `${values.firstName} ${values.lastName}`;

      await updateProfile(user, { displayName });

      const userDocRef = doc(db, 'users', user.uid);
      const newUserDoc = {
          uid: user.uid,
          email: user.email,
          displayName: displayName,
          role: userRole,
      };

      await setDoc(userDocRef, newUserDoc);

      if (userRole === 'admin') {
         const adminSessionRef = doc(db, 'admin_sessions', `${user.uid}-${Date.now()}`);
         const newSessionData = {
          adminId: user.uid,
          loginTime: serverTimestamp(),
         };
         await setDoc(adminSessionRef, newSessionData);
      }

      toast({
        title: 'Account Created',
        description: 'You have been successfully signed up.',
      });
      
      if (userRole === 'admin') {
        router.push('/admin/dashboard');
      } else {
        router.push('/dashboard');
      }

    } catch (error: any) {
       if (error.code === 'auth/email-already-in-use') {
        toast({
          title: 'Account Exists',
          description: 'An account with this email already exists. Please sign in instead.',
          variant: 'destructive',
        });
         router.push('/login');
      } else {
        toast({
          variant: 'destructive',
          title: 'Sign Up Failed',
          description: error.message,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await handleSuccessfulLogin(result.user, result.user.displayName);
    } catch (error: any) {
      if (error.code === 'auth/account-exists-with-different-credential') {
         toast({
          variant: 'destructive',
          title: 'Sign-up Failed',
          description: 'An account with this email already exists using a different sign-in method.',
        });
      } else {
        toast({
            variant: 'destructive',
            title: 'Sign-up Failed',
            description: error.message || 'An unexpected error occurred during Google sign-up.',
        });
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-100 via-purple-100 to-pink-100 dark:from-blue-950 dark:via-purple-950 dark:to-pink-950">
      <div className="w-full max-w-md p-8 space-y-6 bg-white/40 dark:bg-black/40 backdrop-blur-lg border border-white/30 dark:border-black/30 rounded-lg shadow-2xl">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <Logo className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold font-headline text-primary">
              Umma LuggageTrack
            </h1>
          </Link>
          <h2 className="text-2xl font-bold font-headline">Create an Account</h2>
          <p className="text-muted-foreground">
            Sign up to start tracking your luggage.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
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
                    <Input type="password" placeholder="********" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="********" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>
        </Form>

        <Separator />

        <div className="space-y-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={handleGoogleSignIn}
          >
            Sign Up with Google
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-primary">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
