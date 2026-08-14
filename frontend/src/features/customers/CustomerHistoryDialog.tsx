import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { PageSpinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuthStore } from "@/store/auth.store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ORDER_STATUS_META } from "@/features/sales/status";
import type { Customer } from "@/lib/types";
import * as api from "./api";

export function CustomerHistoryDialog({ customer, onOpenChange }: { customer: Customer | null; onOpenChange: (open: boolean) => void }) {
  const currency = useAuthStore((s) => s.tenant?.currency ?? "USD");
  const { data, isLoading } = useQuery({
    queryKey: ["customer-history", customer?.id],
    queryFn: () => api.getPurchaseHistory(customer!.id),
    enabled: Boolean(customer),
  });

  return (
    <Dialog open={Boolean(customer)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Historial de compras — {customer?.firstName} {customer?.lastName}
          </DialogTitle>
        </DialogHeader>

        {isLoading || !data ? (
          <PageSpinner />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex gap-6 rounded-md bg-muted/50 p-3 text-sm">
              <div>
                <p className="text-muted-foreground">Pedidos</p>
                <p className="font-semibold text-foreground">{data.totalOrders}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Total gastado</p>
                <p className="font-semibold text-foreground">{formatCurrency(data.totalSpent, currency)}</p>
              </div>
            </div>

            {data.orders.length === 0 ? (
              <EmptyState title="Este cliente todavía no tiene pedidos" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.orders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-mono text-xs">{o.orderNumber}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(o.createdAt)}</TableCell>
                      <TableCell>
                        <Badge variant={ORDER_STATUS_META[o.status].variant}>{ORDER_STATUS_META[o.status].label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(o.total, currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
