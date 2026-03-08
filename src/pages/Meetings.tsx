import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Calendar, Plus, Clock, Video, MapPin, Check, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { meetingSchema } from '@/lib/validations';

interface MeetingRow {
  id: string; title: string; description: string | null; date: string;
  start_time: string; end_time: string; organizer_id: string;
  participant_id: string | null; participant_name: string | null;
  status: string; type: string; meeting_link: string | null;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const Meetings = () => {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState<MeetingRow[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showNewMeeting, setShowNewMeeting] = useState(false);
  const [newMeeting, setNewMeeting] = useState({ title: '', description: '', date: '', startTime: '', endTime: '', participant: '', type: 'video' as 'video' | 'in-person' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const fetchMeetings = async () => {
    if (!user) return;
    const { data } = await supabase.from('meetings').select('*').or(`organizer_id.eq.${user.id},participant_id.eq.${user.id}`).order('date', { ascending: true });
    if (data) setMeetings(data);
  };

  useEffect(() => { fetchMeetings(); }, [user]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

  const getMeetingsForDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return meetings.filter(m => m.date === dateStr);
  };

  const handleCreateMeeting = async () => {
    if (!user) return;
    setErrors({});
    const result = meetingSchema.safeParse(newMeeting);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(err => { if (err.path[0]) fieldErrors[err.path[0] as string] = err.message; });
      setErrors(fieldErrors);
      return;
    }
    // Conflict detection
    const conflict = meetings.find(m =>
      m.date === newMeeting.date && m.status !== 'rejected' && m.status !== 'cancelled' &&
      ((newMeeting.startTime >= m.start_time && newMeeting.startTime < m.end_time) ||
       (newMeeting.endTime > m.start_time && newMeeting.endTime <= m.end_time))
    );
    if (conflict) {
      toast({ title: 'Conflict', description: `Time conflicts with "${conflict.title}"`, variant: 'destructive' });
      return;
    }

    const { error } = await supabase.from('meetings').insert({
      title: newMeeting.title,
      description: newMeeting.description || null,
      date: newMeeting.date,
      start_time: newMeeting.startTime,
      end_time: newMeeting.endTime,
      organizer_id: user.id,
      participant_name: newMeeting.participant || 'Guest',
      type: newMeeting.type,
      meeting_link: newMeeting.type === 'video' ? `https://meet.nexus/${crypto.randomUUID().slice(0, 8)}` : null,
      status: 'pending',
    });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    setShowNewMeeting(false);
    setNewMeeting({ title: '', description: '', date: '', startTime: '', endTime: '', participant: '', type: 'video' });
    setErrors({});
    toast({ title: 'Meeting created', description: 'Invitation sent to participant.' });
    fetchMeetings();
  };

  const updateMeetingStatus = async (id: string, status: string) => {
    await supabase.from('meetings').update({ status }).eq('id', id);
    toast({ title: `Meeting ${status}` });
    fetchMeetings();
  };

  const filteredMeetings = selectedDate ? meetings.filter(m => m.date === selectedDate) : meetings;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">Meeting Scheduler</h1>
            <p className="text-muted-foreground">Schedule and manage your meetings</p>
          </div>
          <Dialog open={showNewMeeting} onOpenChange={o => { setShowNewMeeting(o); if (!o) setErrors({}); }}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Meeting</Button></DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle className="font-display">Schedule New Meeting</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Title *</label>
                  <Input value={newMeeting.title} onChange={e => setNewMeeting(p => ({ ...p, title: e.target.value }))} placeholder="Meeting title" />
                  {errors.title && <p className="text-xs text-destructive mt-1">{errors.title}</p>}
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Description</label>
                  <Textarea value={newMeeting.description} onChange={e => setNewMeeting(p => ({ ...p, description: e.target.value }))} placeholder="Meeting description" rows={2} />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Participant</label>
                  <Input value={newMeeting.participant} onChange={e => setNewMeeting(p => ({ ...p, participant: e.target.value }))} placeholder="Participant name" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Date *</label>
                  <Input type="date" value={newMeeting.date} onChange={e => setNewMeeting(p => ({ ...p, date: e.target.value }))} />
                  {errors.date && <p className="text-xs text-destructive mt-1">{errors.date}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Start *</label>
                    <Input type="time" value={newMeeting.startTime} onChange={e => setNewMeeting(p => ({ ...p, startTime: e.target.value }))} />
                    {errors.startTime && <p className="text-xs text-destructive mt-1">{errors.startTime}</p>}
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">End *</label>
                    <Input type="time" value={newMeeting.endTime} onChange={e => setNewMeeting(p => ({ ...p, endTime: e.target.value }))} />
                    {errors.endTime && <p className="text-xs text-destructive mt-1">{errors.endTime}</p>}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Type</label>
                  <Select value={newMeeting.type} onValueChange={v => setNewMeeting(p => ({ ...p, type: v as 'video' | 'in-person' }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video">Video Call</SelectItem>
                      <SelectItem value="in-person">In Person</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleCreateMeeting} className="w-full">Create Meeting</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="font-display">{MONTHS[month]} {year}</CardTitle>
              <div className="flex gap-1">
                <Button variant="outline" size="icon" onClick={() => setCurrentDate(new Date(year, month - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={() => setCurrentDate(new Date(year, month + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1">
                {DAYS.map(d => <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">{d}</div>)}
                {calendarDays.map((day, i) => {
                  if (day === null) return <div key={`empty-${i}`} />;
                  const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const dayMeetings = getMeetingsForDay(day);
                  const isSelected = selectedDate === dateStr;
                  const today = new Date();
                  const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                  return (
                    <button key={day} onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                      className={`relative h-12 sm:h-16 rounded-lg text-sm transition-colors ${isSelected ? 'bg-primary text-primary-foreground' : isToday ? 'bg-accent text-accent-foreground font-bold' : 'hover:bg-accent/50'}`}>
                      {day}
                      {dayMeetings.length > 0 && (
                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                          {dayMeetings.slice(0, 3).map((_, j) => <div key={j} className={`h-1 w-1 rounded-full ${isSelected ? 'bg-primary-foreground' : 'bg-primary'}`} />)}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="font-display text-lg">{selectedDate ? `Meetings on ${selectedDate}` : 'All Meetings'}</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {filteredMeetings.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No meetings found</p>
                ) : filteredMeetings.map(m => (
                  <div key={m.id} className="rounded-lg border p-3 space-y-2">
                    <div className="flex items-start justify-between">
                      <h4 className="text-sm font-medium">{m.title}</h4>
                      <Badge variant={m.status === 'accepted' ? 'default' : m.status === 'pending' ? 'secondary' : 'destructive'} className="text-xs">{m.status}</Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{m.date}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{m.start_time}–{m.end_time}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      {m.type === 'video' ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                      {m.type === 'video' ? 'Video Call' : 'In Person'} · with {m.participant_name || 'TBD'}
                    </div>
                    {m.status === 'pending' && (
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => updateMeetingStatus(m.id, 'accepted')}><Check className="h-3 w-3" /> Accept</Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs text-destructive" onClick={() => updateMeetingStatus(m.id, 'rejected')}><X className="h-3 w-3" /> Reject</Button>
                      </div>
                    )}
                    {m.status === 'accepted' && m.type === 'video' && m.meeting_link && (
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => window.open(m.meeting_link!, '_blank')}><Video className="h-3 w-3" /> Join Call</Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Meetings;
