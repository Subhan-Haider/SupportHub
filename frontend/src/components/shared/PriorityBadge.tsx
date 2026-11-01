import React from 'react';
import { Badge } from '../ui/badge';

interface PriorityBadgeProps {
  priority: string;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  switch (priority) {
    case 'urgent':
      return <Badge variant="danger" className={`font-semibold animate-pulse ${className || ''}`}>Urgent</Badge>;
    case 'high':
      return <Badge variant="warning" className={className}>High</Badge>;
    case 'normal':
      return <Badge variant="info" className={className}>Normal</Badge>;
    case 'low':
      return <Badge variant="neutral" className={className}>Low</Badge>;
    default:
      return <Badge variant="default" className={className}>{priority}</Badge>;
  }
}

