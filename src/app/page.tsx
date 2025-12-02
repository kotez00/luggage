
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase } from '@/firebase/provider';
import { doc, getDoc } from 'firebase/firestore';
import { Logo } from '@/components/icons/logo';
import { Skeleton } from '@/components/ui/skeleton';

export default function Home() {
  const { user, loading, db } = useFirebase();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        const checkRole = async () => {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.role === 'admin') {
              router.push('/admin/dashboard');
            } else {
              router.push('/dashboard');
            }
          } else {
            // New user, default to student dashboard
            router.push('/dashboard');
          }
        };
        checkRole();
      } else {
        router.push('/login');
      }
    }
  }, [user, loading, router, db]);

  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-secondary/50">
      <div className="flex items-center gap-4">
        <Logo className="h-12 w-12 text-primary" />
        <h1 className="text-3xl font-bold font-headline text-primary">
          Umma LuggageTrack
        </h1>
      </div>
      <Skeleton className="h-4 w-[250px] mt-4" />
      <p className="text-muted-foreground mt-2">
        Loading your dashboard...
      </p>
    </div>
  );
}
