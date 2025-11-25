import Link from 'next/link';
import { ArrowRight, User, Shield } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/icons/logo';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-secondary/50">
      <header className="p-4 flex items-center gap-4">
        <Logo className="h-8 w-8 text-primary" />
        <h1 className="text-xl font-bold font-headline text-primary">Umma LuggageTrack</h1>
      </header>
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold font-headline tracking-tight mb-4">
              Secure &amp; Simple Luggage Management
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Welcome to Umma LuggageTrack. Choose your role to get started.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="hover:shadow-xl transition-shadow duration-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <User className="h-8 w-8 text-primary" />
                  <span className="text-2xl font-headline">Student Portal</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-6">
                  Register your luggage, view its status, and manage your items with ease.
                </p>
                <Button asChild className="w-full md:w-auto">
                  <Link href="/dashboard">
                    Go to Student Dashboard <ArrowRight className="ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
            <Card className="hover:shadow-xl transition-shadow duration-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Shield className="h-8 w-8 text-accent" />
                  <span className="text-2xl font-headline">Admin Portal</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-6">
                  Track luggage, monitor storage, and generate reports for the facility.
                </p>
                <Button asChild variant="outline" className="w-full md:w-auto border-accent text-accent hover:bg-accent/10 hover:text-accent">
                  <Link href="/admin/dashboard">
                    Go to Admin Dashboard <ArrowRight className="ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground">
        © {new Date().getFullYear()} Umma University. All rights reserved.
      </footer>
    </div>
  );
}
