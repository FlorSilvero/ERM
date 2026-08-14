import type { CounterType, Prisma } from "@prisma/client";

/**
 * Atomically returns the next correlative number for a tenant + document type
 * (orders, invoices). Backed by a Postgres upsert with an increment, which
 * Postgres executes as a single atomic row operation, so concurrent order/invoice
 * creation for the same tenant never produces duplicate numbers.
 */
export async function nextSequenceNumber(
  tx: Prisma.TransactionClient,
  tenantId: string,
  type: CounterType,
  prefix: string,
): Promise<string> {
  const counter = await tx.counter.upsert({
    where: { tenantId_type: { tenantId, type } },
    create: { tenantId, type, lastValue: 1 },
    update: { lastValue: { increment: 1 } },
  });

  return `${prefix}-${String(counter.lastValue).padStart(6, "0")}`;
}
