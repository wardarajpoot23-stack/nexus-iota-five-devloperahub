import React from 'react';
import { getPasswordStrength } from '@/lib/validations';

const PasswordStrength: React.FC<{ password: string }> = ({ password }) => {
  if (!password) return null;
  const { score, label, color } = getPasswordStrength(password);
  const pct = Math.round((score / 6) * 100);

  return (
    <div className="space-y-1">
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">Password strength: <span className="font-medium">{label}</span></p>
    </div>
  );
};

export default PasswordStrength;
