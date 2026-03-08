import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Video, Phone, PhoneOff, Mic, MicOff, Monitor, MonitorOff, MessageSquare, Users, Settings } from 'lucide-react';

const RECENT_CALLS = [
  { id: '1', name: 'James Wilson', date: '2026-03-05', duration: '45 min', type: 'video' as const },
  { id: '2', name: 'Alex Johnson', date: '2026-03-03', duration: '30 min', type: 'video' as const },
  { id: '3', name: 'Maria Garcia', date: '2026-03-01', duration: '1h 15 min', type: 'audio' as const },
];

const VideoCall = () => {
  const [inCall, setInCall] = useState(false);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [screenShare, setScreenShare] = useState(false);
  const [meetingCode, setMeetingCode] = useState('');

  const startCall = () => setInCall(true);
  const endCall = () => { setInCall(false); setMuted(false); setVideoOff(false); setScreenShare(false); };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl font-bold">Video Conferencing</h1>
          <p className="text-muted-foreground">Connect face-to-face with investors and entrepreneurs</p>
        </div>

        {inCall ? (
          /* Active Call View */
          <Card className="overflow-hidden">
            <div className="relative bg-foreground/95 aspect-video rounded-t-lg flex items-center justify-center">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-primary/20">
                  <Video className="h-12 w-12 text-primary-foreground/70" />
                </div>
                <p className="text-primary-foreground text-lg font-medium">Connected</p>
                <p className="text-primary-foreground/60 text-sm">James Wilson</p>
                <p className="text-primary-foreground/40 text-xs mt-1">00:12:34</p>
              </div>
              {/* Self view */}
              <div className="absolute bottom-4 right-4 w-40 h-28 bg-foreground/80 rounded-lg border border-primary-foreground/20 flex items-center justify-center">
                {videoOff ? (
                  <MonitorOff className="h-6 w-6 text-primary-foreground/50" />
                ) : (
                  <p className="text-primary-foreground/50 text-xs">Your camera</p>
                )}
              </div>
            </div>
            {/* Controls */}
            <div className="flex items-center justify-center gap-3 p-4 bg-card">
              <Button variant={muted ? 'destructive' : 'outline'} size="icon" onClick={() => setMuted(!muted)} className="h-12 w-12 rounded-full">
                {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </Button>
              <Button variant={videoOff ? 'destructive' : 'outline'} size="icon" onClick={() => setVideoOff(!videoOff)} className="h-12 w-12 rounded-full">
                {videoOff ? <MonitorOff className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
              </Button>
              <Button variant={screenShare ? 'default' : 'outline'} size="icon" onClick={() => setScreenShare(!screenShare)} className="h-12 w-12 rounded-full">
                <Monitor className="h-5 w-5" />
              </Button>
              <Button variant="outline" size="icon" className="h-12 w-12 rounded-full">
                <MessageSquare className="h-5 w-5" />
              </Button>
              <Button variant="outline" size="icon" className="h-12 w-12 rounded-full">
                <Users className="h-5 w-5" />
              </Button>
              <Button variant="outline" size="icon" className="h-12 w-12 rounded-full">
                <Settings className="h-5 w-5" />
              </Button>
              <Button variant="destructive" size="icon" onClick={endCall} className="h-12 w-12 rounded-full">
                <PhoneOff className="h-5 w-5" />
              </Button>
            </div>
          </Card>
        ) : (
          /* Pre-call View */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-display">Start a New Call</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-center aspect-video bg-muted rounded-lg">
                  <div className="text-center">
                    <Video className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm">Camera preview</p>
                  </div>
                </div>
                <Button onClick={startCall} className="w-full" size="lg">
                  <Video className="h-5 w-5" /> Start Instant Meeting
                </Button>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">or join</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Input placeholder="Enter meeting code" value={meetingCode} onChange={e => setMeetingCode(e.target.value)} />
                  <Button variant="outline" onClick={startCall} disabled={!meetingCode}>
                    <Phone className="h-4 w-4" /> Join
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-display">Recent Calls</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {RECENT_CALLS.map(call => (
                    <div key={call.id} className="flex items-center gap-3 rounded-lg border p-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent">
                        {call.type === 'video' ? <Video className="h-5 w-5 text-accent-foreground" /> : <Phone className="h-5 w-5 text-accent-foreground" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{call.name}</p>
                        <p className="text-xs text-muted-foreground">{call.date} · {call.duration}</p>
                      </div>
                      <Badge variant="secondary" className="text-xs">{call.type}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default VideoCall;
