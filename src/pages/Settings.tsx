import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Bell, Shield, Palette, Globe } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const SettingsPage = () => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState({
    email: true, meetings: true, documents: true, payments: true, marketing: false,
  });

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in max-w-3xl">
        <div>
          <h1 className="font-display text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your application preferences</p>
        </div>

        <Tabs defaultValue="notifications">
          <TabsList>
            <TabsTrigger value="notifications"><Bell className="h-3.5 w-3.5 mr-1" />Notifications</TabsTrigger>
            <TabsTrigger value="appearance"><Palette className="h-3.5 w-3.5 mr-1" />Appearance</TabsTrigger>
            <TabsTrigger value="security"><Shield className="h-3.5 w-3.5 mr-1" />Security</TabsTrigger>
          </TabsList>

          <TabsContent value="notifications">
            <Card>
              <CardHeader><CardTitle className="font-display">Notification Preferences</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(notifications).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium capitalize">{key} Notifications</p>
                      <p className="text-xs text-muted-foreground">Receive notifications about {key} updates</p>
                    </div>
                    <Switch checked={val} onCheckedChange={c => setNotifications(p => ({ ...p, [key]: c }))} />
                  </div>
                ))}
                <Button onClick={() => toast({ title: 'Settings saved' })}><Save className="h-4 w-4" /> Save</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance">
            <Card>
              <CardHeader><CardTitle className="font-display">Appearance</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div><p className="text-sm font-medium">Theme</p><p className="text-xs text-muted-foreground">Select your preferred theme</p></div>
                  <Select defaultValue="light"><SelectTrigger className="w-32"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="light">Light</SelectItem><SelectItem value="dark">Dark</SelectItem><SelectItem value="system">System</SelectItem></SelectContent></Select>
                </div>
                <div className="flex items-center justify-between">
                  <div><p className="text-sm font-medium">Language</p><p className="text-xs text-muted-foreground">Select your language</p></div>
                  <Select defaultValue="en"><SelectTrigger className="w-32"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="en">English</SelectItem><SelectItem value="es">Spanish</SelectItem><SelectItem value="fr">French</SelectItem></SelectContent></Select>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security">
            <Card>
              <CardHeader><CardTitle className="font-display">Security Settings</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-2 border-b">
                  <div><p className="text-sm font-medium">Session Timeout</p><p className="text-xs text-muted-foreground">Auto-logout after inactivity</p></div>
                  <Select defaultValue="30"><SelectTrigger className="w-32"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="15">15 min</SelectItem><SelectItem value="30">30 min</SelectItem><SelectItem value="60">1 hour</SelectItem></SelectContent></Select>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <div><p className="text-sm font-medium">Login Alerts</p><p className="text-xs text-muted-foreground">Get notified of new logins</p></div>
                  <Switch defaultChecked />
                </div>
                <Button onClick={() => toast({ title: 'Settings saved' })}><Save className="h-4 w-4" /> Save</Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;
