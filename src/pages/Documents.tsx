import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Upload, Download, Eye, PenTool, Trash2, Search, Filter, Clock, User, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import SignaturePad from '@/components/SignaturePad';

interface DocRow {
  id: string; name: string; type: string; size: number; uploaded_by: string;
  status: string; version: number; storage_path: string | null;
  signature_data: string | null; created_at: string; updated_at: string;
}

const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
};

const statusColors: Record<string, string> = { draft: 'secondary', pending_signature: 'default', signed: 'default', archived: 'secondary' };

const Documents = () => {
  const { user } = useAuth();
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [search, setSearch] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DocRow | null>(null);
  const [signDoc, setSignDoc] = useState<DocRow | null>(null);
  const [signedPreview, setSignedPreview] = useState<{ doc: DocRow; sigUrl: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const fetchDocs = async () => {
    if (!user) return;
    const { data } = await supabase.from('documents').select('*').eq('uploaded_by', user.id).order('created_at', { ascending: false });
    if (data) setDocs(data);
  };

  useEffect(() => { fetchDocs(); }, [user]);

  const filteredDocs = docs.filter(d => d.name.toLowerCase().includes(search.toLowerCase()));

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !user) return;

    for (const file of Array.from(files)) {
      if (file.size > 20 * 1024 * 1024) {
        toast({ title: 'File too large', description: `${file.name} exceeds 20MB limit.`, variant: 'destructive' });
        continue;
      }

      // Upload to storage
      const filePath = `${user.id}/${crypto.randomUUID()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from('documents').upload(filePath, file);

      if (uploadError) {
        toast({ title: 'Upload failed', description: uploadError.message, variant: 'destructive' });
        continue;
      }

      // Save metadata to DB
      await supabase.from('documents').insert({
        name: file.name, type: file.type, size: file.size,
        uploaded_by: user.id, storage_path: filePath, status: 'draft', version: 1,
      });
    }

    toast({ title: 'Upload complete', description: `${files.length} file(s) uploaded.` });
    e.target.value = '';
    fetchDocs();
  };

  const handleSign = async (dataUrl: string) => {
    if (!signDoc) return;
    await supabase.from('documents').update({ status: 'signed', signature_data: dataUrl }).eq('id', signDoc.id);
    setSignedPreview({ doc: signDoc, sigUrl: dataUrl });
    setSignDoc(null);
    toast({ title: 'Document signed', description: `${signDoc.name} has been digitally signed.` });
    fetchDocs();
  };

  const handleDelete = async (id: string) => {
    const doc = docs.find(d => d.id === id);
    if (doc?.storage_path) {
      await supabase.storage.from('documents').remove([doc.storage_path]);
    }
    await supabase.from('documents').delete().eq('id', id);
    toast({ title: 'Document deleted' });
    fetchDocs();
  };

  const handleStatusChange = async (id: string, status: string) => {
    await supabase.from('documents').update({ status }).eq('id', id);
    toast({ title: `Document status changed to ${status.replace('_', ' ')}` });
    fetchDocs();
  };

  const handleDownload = async (doc: DocRow) => {
    if (!doc.storage_path) return;
    const { data } = await supabase.storage.from('documents').download(doc.storage_path);
    if (data) {
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url; a.download = doc.name; a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">Document Chamber</h1>
            <p className="text-muted-foreground">Upload, preview, sign, and manage your documents</p>
          </div>
          <div className="flex gap-2">
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleUpload} accept=".pdf,.doc,.docx,.xlsx,.pptx,.txt,.png,.jpg" />
            <Button onClick={() => fileInputRef.current?.click()}><Upload className="h-4 w-4" /> Upload</Button>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search documents..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Button variant="outline"><Filter className="h-4 w-4" /> Filter</Button>
        </div>

        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">All ({docs.length})</TabsTrigger>
            <TabsTrigger value="draft">Drafts</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="signed">Signed</TabsTrigger>
          </TabsList>

          {['all', 'draft', 'pending', 'signed'].map(tab => (
            <TabsContent key={tab} value={tab}>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredDocs
                  .filter(d => tab === 'all' || (tab === 'pending' ? d.status === 'pending_signature' : d.status === tab))
                  .map(doc => (
                    <Card key={doc.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent">
                            <FileText className="h-5 w-5 text-accent-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium truncate">{doc.name}</h4>
                            <p className="text-xs text-muted-foreground mt-0.5">{formatSize(doc.size)} · v{doc.version}</p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />{new Date(doc.created_at).toLocaleDateString()}
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <Badge variant={statusColors[doc.status] as any} className="text-xs capitalize">
                            {doc.status === 'signed' && <CheckCircle className="h-3 w-3 mr-1" />}
                            {doc.status.replace('_', ' ')}
                          </Badge>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setPreviewDoc(doc)} title="Preview"><Eye className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDownload(doc)} title="Download"><Download className="h-3.5 w-3.5" /></Button>
                            {doc.status === 'pending_signature' && (
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSignDoc(doc)} title="Sign"><PenTool className="h-3.5 w-3.5" /></Button>
                            )}
                            {doc.status === 'draft' && (
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleStatusChange(doc.id, 'pending_signature')} title="Send for Signature"><PenTool className="h-3.5 w-3.5 text-primary" /></Button>
                            )}
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(doc.id)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </div>
                        {doc.signature_data && (
                          <div className="mt-2 p-2 bg-muted rounded border">
                            <p className="text-xs text-muted-foreground mb-1">Signature:</p>
                            <img src={doc.signature_data} alt="Signature" className="h-10 object-contain" />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        <Dialog open={!!previewDoc} onOpenChange={() => setPreviewDoc(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle className="font-display">{previewDoc?.name}</DialogTitle></DialogHeader>
            <div className="bg-muted rounded-lg p-8 min-h-[400px] flex items-center justify-center">
              <div className="text-center">
                <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Document preview</p>
                <div className="mt-4 text-xs text-muted-foreground space-y-1">
                  <p><strong>Name:</strong> {previewDoc?.name}</p>
                  <p><strong>Size:</strong> {previewDoc ? formatSize(previewDoc.size) : ''}</p>
                  <p><strong>Version:</strong> {previewDoc?.version}</p>
                  <p><strong>Status:</strong> {previewDoc?.status.replace('_', ' ')}</p>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!signDoc} onOpenChange={() => setSignDoc(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle className="font-display">Sign Document</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">You are about to sign: <strong>{signDoc?.name}</strong></p>
            <SignaturePad onSign={handleSign} />
            <p className="text-xs text-muted-foreground">By signing, you agree to digitally sign this document.</p>
          </DialogContent>
        </Dialog>

        <Dialog open={!!signedPreview} onOpenChange={() => setSignedPreview(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle className="font-display">Document Signed Successfully</DialogTitle></DialogHeader>
            <div className="text-center space-y-3">
              <CheckCircle className="h-12 w-12 text-success mx-auto" />
              <p className="text-sm"><strong>{signedPreview?.doc.name}</strong> has been signed.</p>
              {signedPreview?.sigUrl && <img src={signedPreview.sigUrl} alt="Your signature" className="mx-auto h-16 border rounded p-2" />}
              <Button onClick={() => setSignedPreview(null)}>Done</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Documents;
