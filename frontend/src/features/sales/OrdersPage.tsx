import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageSpinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { useAuthStore } from "@/store/auth.store";
import { PERMISSIONS } from "@/lib/permissions";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";
import { ORDER_STATUS_META } from "./status";
import * as api from "./api";
import { NewOrderDialog } from "./NewOrderDialog";
import { OrderDetailDialog } from "./OrderDetailDialog";

const ALL = "__all__";

export function OrdersPage() {
  const currency = useAuthStore((s) => s.tenant?.currency ?? "USD");
  const canCreate = useAuthStore((s) => s.hasPermission(PERMISSIONS.SALES_ORDERS_CREATE));

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatus | typeof ALL>(ALL);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["orders", { page, status }],
    queryFn: () => api.listOrders({ page, pageSize: 10, status: status === ALL ? undefined : status }),
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Ventas</h1>
          <p className="text-sm text-muted-foreground">Pedidos y su estado</p>
        </div>
        {canCreate && (
          <Button size="sm" onClick={() => setNewOrderOpen(true)}>
            <Plus className="size-4" /> Nuevo pedido
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v as OrderStatus | typeof ALL);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos los estados</SelectItem>
            <SelectItem value="PENDING">Pendiente</SelectItem>
            <SelectItem value="PAID">Pagado</SelectItem>
            <SelectItem value="SHIPPED">Enviado</SelectItem>
            <SelectItem value="CANCELLED">Cancelado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <PageSpinner />
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="No hay pedidos" description="Creá tu primer pedido para empezar a vender." />
      ) : (
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((order) => (
                <TableRow key={order.id} className="cursor-pointer" onClick={() => setSelectedOrderId(order.id)}>
                  <TableCell className="font-mono text-xs">{order.orderNumber}</TableCell>
                  <TableCell className="font-medium text-foreground">
                    {order.customer?.firstName} {order.customer?.lastName}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                  <TableCell>
                    <Badge variant={ORDER_STATUS_META[order.status].variant}>{ORDER_STATUS_META[order.status].label}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(order.total, currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        </div>
      )}

      <NewOrderDialog open={newOrderOpen} onOpenChange={setNewOrderOpen} />
      <OrderDetailDialog orderId={selectedOrderId} onOpenChange={(o) => !o && setSelectedOrderId(null)} />
    </div>
  );
}
