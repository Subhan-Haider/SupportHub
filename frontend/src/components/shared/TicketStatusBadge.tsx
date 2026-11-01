import React from 'react';
import { Badge } from '../ui/badge';

interface TicketStatusBadgeProps {
  status: string;
  className?: string;
}

export function TicketStatusBadge({ status, className }: TicketStatusBadgeProps) {
  switch (status) {
    case 'new':
      return <Badge variant="info" className={className}>New</Badge>;
    case 'open':
      return <Badge variant="success" className={className}>Open</Badge>;
    case 'in_progress':
      return <Badge variant="default" className={`bg-purple-50 text-purple-700 border-purple-200 ${className || ''}`}>In Progress</Badge>;
    case 'waiting_customer':
      return <Badge variant="warning" className={className}>Waiting for Customer</Badge>;
    case 'waiting_team':
      return <Badge variant="info" className={className}>Waiting for Team</Badge>;
    case 'resolved':
      return <Badge variant="success" className={`bg-emerald-100 text-emerald-800 border-emerald-300 ${className || ''}`}>Resolved</Badge>;
    case 'closed':
      return <Badge variant="neutral" className={className}>Closed</Badge>;
    case 'archived':
      return <Badge variant="outline" className={className}>Archived</Badge>;
    default:
      return <Badge variant="default" className={className}>{status}</Badge>;
  }
}

