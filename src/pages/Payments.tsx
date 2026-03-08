import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { DollarSign, ArrowUpRight, ArrowDownRight, Send, Download, TrendingUp, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { transactionSchema } from '@/lib/validations';

interface TxRow {
  id: string; user_id: string; type: string; amount: number; currency: string;
  status: string; from_party: string | null; to_party: string | null;
  description: string | null; created_at: string;
}

const Payments = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<TxRow[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [newTx, setNewTx] = useState({ type: 'deposit', amount: '', description: '', to: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const fetchTx = async () => {
    if (!user) return;
    const { data } = await supabase.from('transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (data) setTransactions(data);
  };

  useEffect(() => { fetchTx(); }, [user]);

  const balance = transactions.filter(t => t.status === 'completed').reduce((sum, t) => sum + (t.type === 'deposit' ? t.amount : -t.amount), 0);
  const pending = transactions.filter(t => t.status === 'pending').reduce((s, t) => s + t.amount, 0);

  const handleCreate = async () => {
    if (!user) return;
    setErrors({});
    const result = transactionSchema.safeParse(newTx);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(err => { if (err.path[0]) fieldErrors[err.path[0] as string] = err.message; });
      setErrors(fieldErrors);
      return;
    }

    const { data: inserted, error } = await supabase.from('transactions').insert({
      user_id: user.id, type: newTx.type, amount: parseFloat(newTx.amount),
      currency: 'USD', status: 'pending', description: newTx.description,
      to_party: newTx.to || null,
    }).select().single();

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    // Simulate auto-complete after 3s
    if (inserted) {
      setTimeout(async () => {
        await supabase.from('transactions').update({ status: 'completed' }).eq('id', inserted.id);
        fetchTx();
      }, 3000);
    }

    setShowNew(false);
    setNewTx({ type: 'deposit', amount: '', description: '', to: '' });
    setErrors({});
    toast({ title: 'Transaction created', description: 'Processing... will complete shortly (sandbox).' });
    fetchTx();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold">Payments</h1>
            <p className="text-muted-foreground">Manage your financial transactions (Sandbox)</p>
          </div>
          <Dialog open={showNew} onOpenChange={o => { setShowNew(o); if (!o) setErrors({}); }}>
            <DialogTrigger asChild><Button><DollarSign className="h-4 w-4" /> New Transaction</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle className="font-display">New Transaction</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Type</label>
                  <Select value={newTx.type} onValueChange={v => setNewTx(p => ({ ...p, type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deposit">Deposit</SelectItem>
                      <SelectItem value="withdraw">Withdraw</SelectItem>
                      <SelectItem value="transfer">Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Amount ($)</label>
                  <Input type="number" value={newTx.amount} onChange={e => setNewTx(p => ({ ...p, amount: e.target.value }))} placeholder="0.00" />
                  {errors.amount && <p className="text-xs text-destructive mt-1">{errors.amount}</p>}
                </div>
                {newTx.type === 'transfer' && (
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Recipient</label>
                    <Input value={newTx.to} onChange={e => setNewTx(p => ({ ...p, to: e.target.value }))} placeholder="Recipient name" />
                    {errors.to && <p className="text-xs text-destructive mt-1">{errors.to}</p>}
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Description</label>
                  <Input value={newTx.description} onChange={e => setNewTx(p => ({ ...p, description: e.target.value }))} placeholder="Transaction description" />
                  {errors.description && <p className="text-xs text-destructive mt-1">{errors.description}</p>}
                </div>
                <Button onClick={handleCreate} className="w-full">Process Transaction</Button>
                <p className="text-xs text-muted-foreground text-center">⚠️ Sandbox mode — no real money involved. In production, integrates with Stripe/PayPal.</p>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Available Balance</p><p className="text-2xl font-bold font-display mt-1">${balance.toLocaleString()}</p></div><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent"><DollarSign className="h-5 w-5 text-accent-foreground" /></div></div></CardContent></Card>
          <Card><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Pending</p><p className="text-2xl font-bold font-display mt-1">${pending.toLocaleString()}</p></div><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10"><Clock className="h-5 w-5 text-warning" /></div></div></CardContent></Card>
          <Card><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Total Transactions</p><p className="text-2xl font-bold font-display mt-1">{transactions.length}</p></div><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent"><TrendingUp className="h-5 w-5 text-accent-foreground" /></div></div></CardContent></Card>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => { setNewTx(p => ({ ...p, type: 'deposit' })); setShowNew(true); }}><Download className="h-5 w-5" /><span className="text-xs">Deposit</span></Button>
          <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => { setNewTx(p => ({ ...p, type: 'withdraw' })); setShowNew(true); }}><ArrowUpRight className="h-5 w-5" /><span className="text-xs">Withdraw</span></Button>
          <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => { setNewTx(p => ({ ...p, type: 'transfer' })); setShowNew(true); }}><Send className="h-5 w-5" /><span className="text-xs">Transfer</span></Button>
        </div>

        <Card>
          <CardHeader><CardTitle className="font-display">Transaction History</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {transactions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No transactions yet</p>
              ) : transactions.map(tx => (
                <div key={tx.id} className="flex items-center gap-3 py-3 border-b last:border-0">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tx.type === 'deposit' ? 'bg-success/10' : tx.type === 'withdraw' ? 'bg-destructive/10' : 'bg-primary/10'}`}>
                    {tx.type === 'deposit' ? <ArrowDownRight className="h-5 w-5 text-success" /> : tx.type === 'withdraw' ? <ArrowUpRight className="h-5 w-5 text-destructive" /> : <Send className="h-5 w-5 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{tx.description || 'Transaction'}</p>
                    <p className="text-xs text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()} · {new Date(tx.created_at).toLocaleTimeString()}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${tx.type === 'deposit' ? 'text-success' : 'text-foreground'}`}>{tx.type === 'deposit' ? '+' : '-'}${tx.amount.toLocaleString()}</p>
                    <Badge variant={tx.status === 'completed' ? 'default' : tx.status === 'pending' ? 'secondary' : 'destructive'} className="text-xs">{tx.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Payments;
