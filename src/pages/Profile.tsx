import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { User, Mail, Phone, MapPin, Globe, Building2, Save, Camera, Shield, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { profileSchema } from '@/lib/validations';
import { supabase } from '@/integrations/supabase/client';

const Profile = () => {
  const { profile, updateProfile } = useAuth();
  const { toast } = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [show2FA, setShow2FA] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name || '',
    email: profile?.email || '',
    bio: profile?.bio || '',
    company: profile?.company || '',
    phone: profile?.phone || '',
    location: profile?.location || '',
    website: profile?.website || '',
    startup_name: profile?.startup_name || '',
    startup_stage: profile?.startup_stage || '',
    industry: profile?.industry || '',
    funding_goal: profile?.funding_goal?.toString() || '',
    investment_range: profile?.investment_range || '',
  });

  const handleSave = async () => {
    setErrors({});
    const result = profileSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(err => { if (err.path[0]) fieldErrors[err.path[0] as string] = err.message; });
      setErrors(fieldErrors);
      return;
    }
    try {
      await updateProfile({
        name: form.name, bio: form.bio, company: form.company,
        phone: form.phone, location: form.location, website: form.website,
        startup_name: form.startup_name, startup_stage: form.startup_stage,
        industry: form.industry, funding_goal: form.funding_goal ? parseFloat(form.funding_goal) : null,
        investment_range: form.investment_range,
      });
      toast({ title: 'Profile updated', description: 'Your changes have been saved.' });
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to update profile', variant: 'destructive' });
    }
  };

  const handlePasswordChange = async () => {
    // In a real app, we'd validate old password server-side
    toast({ title: 'Password change', description: 'Use the password reset flow via email for security.' });
  };

  const handle2FAVerify = () => {
    if (otpValue === '123456') {
      setIs2FAEnabled(true);
      setShow2FA(false);
      setOtpValue('');
      toast({ title: '2FA Enabled', description: 'Two-factor authentication is now active.' });
    } else {
      toast({ title: 'Invalid OTP', description: 'Please enter the correct code. (Hint: 123456)', variant: 'destructive' });
    }
  };

  const initials = profile?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in max-w-3xl">
        <div>
          <h1 className="font-display text-2xl font-bold">Profile</h1>
          <p className="text-muted-foreground">Manage your account information</p>
        </div>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-5">
              <div className="relative">
                <Avatar className="h-20 w-20">
                  <AvatarFallback className="bg-primary text-primary-foreground text-2xl">{initials}</AvatarFallback>
                </Avatar>
                <button className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>
              <div>
                <h2 className="font-display text-xl font-bold">{profile?.name}</h2>
                <p className="text-muted-foreground">{profile?.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className="capitalize">{profile?.role}</Badge>
                  {is2FAEnabled && <Badge variant="secondary" className="text-xs"><Shield className="h-3 w-3 mr-1" />2FA Enabled</Badge>}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="personal">
          <TabsList>
            <TabsTrigger value="personal">Personal Info</TabsTrigger>
            <TabsTrigger value="professional">{profile?.role === 'entrepreneur' ? 'Startup' : 'Investment'} Details</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="space-y-4">
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block"><User className="h-3.5 w-3.5 inline mr-1" />Full Name</label>
                    <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
                    {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block"><Mail className="h-3.5 w-3.5 inline mr-1" />Email</label>
                    <Input value={form.email} disabled className="opacity-60" />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block"><Phone className="h-3.5 w-3.5 inline mr-1" />Phone</label>
                    <Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block"><MapPin className="h-3.5 w-3.5 inline mr-1" />Location</label>
                    <Input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block"><Globe className="h-3.5 w-3.5 inline mr-1" />Website</label>
                    <Input value={form.website} onChange={e => setForm(p => ({ ...p, website: e.target.value }))} />
                    {errors.website && <p className="text-xs text-destructive mt-1">{errors.website}</p>}
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block"><Building2 className="h-3.5 w-3.5 inline mr-1" />Company</label>
                    <Input value={form.company} onChange={e => setForm(p => ({ ...p, company: e.target.value }))} />
                  </div>
                </div>
                <div><label className="text-sm font-medium mb-1.5 block">Bio</label><Textarea value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))} rows={3} /></div>
                <Button onClick={handleSave}><Save className="h-4 w-4" /> Save Changes</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="professional" className="space-y-4">
            <Card>
              <CardContent className="p-6 space-y-4">
                {profile?.role === 'entrepreneur' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label className="text-sm font-medium mb-1.5 block">Startup Name</label><Input value={form.startup_name} onChange={e => setForm(p => ({ ...p, startup_name: e.target.value }))} /></div>
                    <div><label className="text-sm font-medium mb-1.5 block">Stage</label><Input value={form.startup_stage} onChange={e => setForm(p => ({ ...p, startup_stage: e.target.value }))} placeholder="e.g., Seed, Series A" /></div>
                    <div><label className="text-sm font-medium mb-1.5 block">Industry</label><Input value={form.industry} onChange={e => setForm(p => ({ ...p, industry: e.target.value }))} /></div>
                    <div><label className="text-sm font-medium mb-1.5 block">Funding Goal ($)</label><Input type="number" value={form.funding_goal} onChange={e => setForm(p => ({ ...p, funding_goal: e.target.value }))} /></div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label className="text-sm font-medium mb-1.5 block">Investment Range</label><Input value={form.investment_range} onChange={e => setForm(p => ({ ...p, investment_range: e.target.value }))} placeholder="e.g., $100K - $2M" /></div>
                    <div><label className="text-sm font-medium mb-1.5 block">Portfolio Size</label><Input type="number" value={profile?.portfolio_size || ''} readOnly /></div>
                  </div>
                )}
                <Button onClick={handleSave}><Save className="h-4 w-4" /> Save Changes</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="font-display">Change Password</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">Password changes are handled securely through Lovable Cloud's auth system.</p>
                <Button onClick={handlePasswordChange}><Save className="h-4 w-4" /> Request Password Reset</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="font-display">Two-Factor Authentication</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">Add an extra layer of security to your account by enabling 2FA.</p>
                {is2FAEnabled ? (
                  <div className="flex items-center gap-2 text-sm text-success">
                    <CheckCircle className="h-4 w-4" /> Two-factor authentication is enabled
                  </div>
                ) : (
                  <Button variant="outline" onClick={() => {
                    setShow2FA(true);
                    toast({ title: 'OTP Sent', description: 'A mock OTP has been sent. Use code: 123456' });
                  }}>
                    <Shield className="h-4 w-4" /> Enable 2FA
                  </Button>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={show2FA} onOpenChange={setShow2FA}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle className="font-display">Enter Verification Code</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">We sent a 6-digit code to your email. Enter it below to enable 2FA.</p>
            <div className="flex justify-center py-4">
              <InputOTP maxLength={6} value={otpValue} onChange={setOtpValue}>
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </div>
            <p className="text-xs text-muted-foreground text-center">Mock code: <strong>123456</strong></p>
            <Button onClick={handle2FAVerify} className="w-full" disabled={otpValue.length !== 6}>Verify & Enable 2FA</Button>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
