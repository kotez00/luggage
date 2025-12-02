
'use client'

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { seedBackendData } from '@/lib/seed';
import { AlertCircle, Database } from 'lucide-react';

const DAILY_LATE_FEE = 10;
const LATE_FEE_GRACE_PERIOD_DAYS = 14;

export default function AdminSettingsPage() {
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSeeding, setIsSeeding] = useState(false);

    const handleSaveChanges = () => {
        setIsSubmitting(true);
        // Simulate API call
        setTimeout(() => {
            toast({
                title: 'Settings Saved',
                description: 'Your changes have been saved successfully.',
            });
            setIsSubmitting(false);
        }, 1000);
    };

    const handleSeedData = async () => {
        setIsSeeding(true);
        const result = await seedBackendData();
        if (result.success) {
            toast({
                title: 'Database Seeded',
                description: 'Mock luggage and storage locations have been added.',
            });
        } else {
            toast({
                variant: 'destructive',
                title: 'Seeding Failed',
                description: result.message,
            });
        }
        setIsSeeding(false);
    };

    return (
        <div className="grid gap-6">
            <div className="space-y-1">
                <h1 className="text-3xl font-bold font-headline tracking-tight">System Settings</h1>
                <p className="text-muted-foreground">Manage system-wide settings and configurations.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Fine Policy</CardTitle>
                    <CardDescription>Configure the rules for overdue luggage fines. These are currently read-only.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <Label htmlFor="daily-fine">Daily Late Fee (KES)</Label>
                            <p className="text-sm text-muted-foreground">The amount charged per day for overdue items.</p>
                        </div>
                        <Input id="daily-fine" type="number" readOnly value={DAILY_LATE_FEE} className="w-24" />
                    </div>
                     <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <Label htmlFor="grace-period">Grace Period (Days)</Label>
                            <p className="text-sm text-muted-foreground">Days after the deadline before fines apply.</p>
                        </div>
                        <Input id="grace-period" type="number" readOnly value={LATE_FEE_GRACE_PERIOD_DAYS} className="w-24" />
                    </div>
                </CardContent>
                <CardFooter className="border-t px-6 py-4">
                    <p className="text-xs text-muted-foreground">To change these values, please contact system support.</p>
                </CardFooter>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle>Developer Actions</CardTitle>
                    <CardDescription>Actions for development and testing purposes.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 p-4 dark:bg-amber-950/50 dark:border-amber-800">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-300">
                                <Database className="h-5 w-5" />
                                <span>Seed Database</span>
                            </div>
                            <p className="text-sm text-amber-800 dark:text-amber-400">Populate the database with mock luggage and storage locations for testing.</p>
                        </div>
                        <Button variant="outline" onClick={handleSeedData} disabled={isSeeding}>
                            {isSeeding ? 'Seeding...' : 'Seed Data'}
                        </Button>
                    </div>
                </CardContent>
                 <CardFooter className="border-t px-6 py-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <AlertCircle className="h-4 w-4" />
                        <span>Use this feature with caution as it will add new documents to your database.</span>
                    </div>
                </CardFooter>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Notifications</CardTitle>
                    <CardDescription>Manage automated email notifications for students.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                     <div className="flex items-center justify-between space-x-4 rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <Label className="text-base">Deadline Reminders</Label>
                            <p className="text-sm text-muted-foreground">
                                Send an email to students a week before their collection deadline.
                            </p>
                        </div>
                        <Switch id="deadline-reminders" />
                    </div>
                    <div className="flex items-center justify-between space-x-4 rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <Label className="text-base">Overdue Alerts</Label>
                            <p className="text-sm text-muted-foreground">
                                Notify students as soon as their luggage becomes overdue.
                            </p>
                        </div>
                         <Switch id="overdue-alerts" />
                    </div>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle>My Profile</CardTitle>
                    <CardDescription>Manage your personal account details.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="first-name">First Name</Label>
                            <Input id="first-name" defaultValue="Admin" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="last-name">Last Name</Label>
                            <Input id="last-name" defaultValue="User" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" defaultValue="admin@umma.ac.ke" />
                    </div>
                     <Separator />
                    <div className="space-y-2">
                        <Label htmlFor="current-password">Current Password</Label>
                        <Input id="current-password" type="password" />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="new-password">New Password</Label>
                        <Input id="new-password" type="password" />
                    </div>
                </CardContent>
                 <CardFooter className="border-t px-6 py-4">
                    <Button onClick={handleSaveChanges} disabled={isSubmitting}>
                        {isSubmitting ? 'Saving...' : 'Save Changes'}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
