import { prisma } from '../database/client';

/**
 * Generates a ticket reference formatted like: TKT-YYYYMMDD-XXXX
 * where XXXX is a sequential counter for that date
 */
export async function generateTicketReference(): Promise<string> {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const datePrefix = `TKT-${year}${month}${day}`;

  // Find the highest existing ticket reference for today
  const existingTickets = await prisma.ticket.findMany({
    where: {
      reference: {
        startsWith: datePrefix,
      },
    },
    select: {
      reference: true,
    },
    orderBy: {
      reference: 'desc',
    },
    take: 1,
  });

  let nextSequence = 1;
  if (existingTickets.length > 0) {
    const lastRef = existingTickets[0].reference;
    const parts = lastRef.split('-');
    if (parts.length === 3) {
      const parsedSeq = parseInt(parts[2], 10);
      if (!isNaN(parsedSeq)) {
        nextSequence = parsedSeq + 1;
      }
    }
  }

  const paddedSeq = String(nextSequence).padStart(4, '0');
  const candidateRef = `${datePrefix}-${paddedSeq}`;

  // Double check uniqueness
  const duplicate = await prisma.ticket.findUnique({
    where: { reference: candidateRef },
  });

  if (duplicate) {
    // If collision, add randomized suffix
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${datePrefix}-${randomSuffix}`;
  }

  return candidateRef;
}

