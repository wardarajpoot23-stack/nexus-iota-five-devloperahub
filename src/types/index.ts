export type UserRole = 'entrepreneur' | 'investor';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  bio?: string;
  company?: string;
  location?: string;
  phone?: string;
  website?: string;
  // Entrepreneur specific
  startupName?: string;
  startupStage?: string;
  industry?: string;
  fundingGoal?: number;
  // Investor specific
  investmentRange?: string;
  portfolioSize?: number;
  interests?: string[];
  createdAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  organizerId: string;
  organizerName: string;
  participantId: string;
  participantName: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  type: 'video' | 'in-person';
  meetingLink?: string;
}

export interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;
  status: 'draft' | 'pending_signature' | 'signed' | 'archived';
  version: number;
  url: string;
  signatureUrl?: string;
}

export interface Transaction {
  id: string;
  type: 'deposit' | 'withdraw' | 'transfer';
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed';
  from?: string;
  to?: string;
  description: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}
