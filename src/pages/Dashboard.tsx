import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Users, Calendar, FileText, DollarSign, ArrowUpRight, ArrowDownRight, Video } from 'lucide-react';

const Dashboard = () => {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const role = profile?.role || 'entrepreneur';
  const [meetingCount, setMeetingCount] = useState(0);
  const [docCount, setDocCount] = useState(0);
  const [txTotal, setTxTotal] = useState(0);

  useEffect(() => {
    if (!user) return;
    // Fetch real counts
    supabase.from('meetings').select('id', { count: 'exact', head: true }).or(`organizer_id.eq.${user.id},participant_id.eq.${user.id}`).then(({ count }) => setMeetingCount(count || 0));
    supabase.from('documents').select('id', { count: 'exact', head: true }).eq('uploaded_by', user.id).then(({ count }) => setDocCount(count || 0));
    supabase.from('transactions').select('amount').eq('user_id', user.id).eq('status', 'completed').eq('type', 'deposit').then(({ data }) => {
      setTxTotal(data?.reduce((s, t) => s + Number(t.amount), 0) || 0);
    });
  }, [user]);

  const stats = role === 'entrepreneur' ? [
    { label: 'Meetings Scheduled', value: String(meetingCount), icon: Calendar },
    { label: 'Documents Shared', value: String(docCount), icon: FileText },
    { label: 'Funding Raised', value: `$${txTotal.toLocaleString()}`, icon: DollarSign },
    { label: 'Total Investors Contacted', value: '—', icon: Users },
  ] : [
    { label: 'Active Investments', value: String(profile?.portfolio_size || 0), icon: DollarSign },
    { label: 'Upcoming Meetings', value: String(meetingCount), icon: Calendar },
    { label: 'Documents Pending', value: String(docCount), icon: FileText },
    { label: 'Startups Reviewed', value: '—', icon: TrendingUp },
  ];

  const quickActions = [
    { label: 'Schedule Meeting', icon: Calendar, color: 'bg-primary/10 text-primary', path: '/meetings' },
    { label: 'Start Video Call', icon: Video, color: 'bg-violet-500/10 text-violet-600', path: '/video' },
    { label: 'Upload Document', icon: FileText, color: 'bg-warning/10 text-warning', path: '/documents' },
    { label: 'Make Payment', icon: DollarSign, color: 'bg-success/10 text-success', path: '/payments' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Welcome back, {profile?.name?.split(' ')[0] || 'User'}! 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's what's happening with your {role === 'entrepreneur' ? 'startup' : 'portfolio'} today.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.label}</p>
                      <p className="text-2xl font-bold font-display mt-1">{stat.value}</p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
                      <Icon className="h-5 w-5 text-accent-foreground" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardHeader><CardTitle className="font-display text-lg">Quick Actions</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button key={action.label} onClick={() => navigate(action.path)}
                    className="flex flex-col items-center gap-2 rounded-xl border p-4 hover:bg-accent/50 transition-colors">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${action.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-medium text-foreground">{action.label}</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
