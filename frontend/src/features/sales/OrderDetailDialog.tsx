import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageSpinner } from "@/components/ui/spinner";
import { useAuthStore } from "@/store/auth.store";
import { PERMISSIONS } from "@/lib/permissions";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { extractErrorMessage } from "@/lib/api-client";
import { toast } from "@/store/toast.store";
import type { OrderStatus } from "@/lib/types";
import { ORDER_STATUS_META } from "./status";
import * as api from "./api";
import * as invoicingApi from "@/features/invoicing/api";

const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }[]>> = {
  PENDING: [
    { status: "PAID", label: "Marcar como pagado" },
    { status: "CANCELLED", label: "Cancelar pedido" },
  ],
  PAID: [
    { status: "SHIPPED", label: "Marcar como enviado" },
    { status: "CANCELLED", label: "Cancelar pedido" },
  ],
};

export function OrderDetailDialog({ orderId, onOpenChange }: { orderId: string | null; onOpenChange: (open: boolean) => void }) {
  const currency = useAuthStore((s) => s.tenant?.currency ?? "USD");
  const canManageOrders = useAuthStore((s) => s.hasPermission(PERMISSIONS.SALES_ORDERS_MANAGE));
  const canInvoice = useAuthStore((s) => s.hasPermission(PERMISSIONS.INVOICING_CREATE));
  const queryClient = useQueryClient();

  // Fetched by id (not passed as a static prop) so the dialog reflects status/invoice
  // changes immediately after a mutation, instead of showing a stale snapshot.
  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => api.getOrder(orderId!),
    enabled: Boolean(orderId),
  });

  const statusMutation = useMutation({
    mutationFn: (status: OrderStatus) => api.updateOrderStatus(orderId!, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({ title: "Estado del pedido actualizado", variant: "success" });
    },
    onError: (error) => toast({ title: "No se pudo actualizar", description: extractErrorMessage(error), variant: "destructive" }),
  });

  const invoiceMutation = useMutation({
    mutationFn: () => invoicingApi.createInvoice(orderId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast({ title: "Factura generada", variant: "success" });
    },
    onError: (error) => toast({ title: "No se pudo facturar", description: extractErrorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open={Boolean(orderId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {isLoading || !order ? (
          <PageSpinner />
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center justify-between pr-6">
                <DialogTitle>Pedido {order.orderNumber}</DialogTitle>
                <Badge variant={ORDER_STATUS_META[order.status].variant}>{ORDER_STATUS_META[order.status].label}</Badge>
              </div>
            </DialogHeader>

            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Cliente</p>
                  <p className="font-medium text-foreground">
                    {order.customer?.firstName} {order.customer?.lastName}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Fecha</p>
                  <p className="font-medium text-foreground">{formatDateTime(order.createdAt)}</p>
                </div>
                {order.seller && (
                  <div>
                    <p className="text-muted-foreground">Vendedor</p>
                    <p className="font-medium text-foreground">
                      {order.seller.firstName} {order.seller.lastName}
                    </p>
                  </div>
                )}
                {order.notes && (
                  <div>
                    <p className="text-muted-foreground">Notas</p>
                    <p className="font-medium text-foreground">{order.notes}</p>
                  </div>
                )}
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Cant.</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.product?.name}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>{formatCurrency(item.unitPrice, currency)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.total, currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="ml-auto w-56 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(order.subtotal, currency)}</span>
                </div>
                {Number(order.discountAmount) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Descuento</span>
                    <span>-{formatCurrency(order.discountAmount, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Impuestos</span>
                  <span>{formatCurrency(order.taxAmount, currency)}</span>
                </div>
                <div className="flex justify-between text-base font-semibold text-foreground">
                  <span>Total</span>
                  <span>{formatCurrency(order.total, currency)}</span>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                {canManageOrders &&
                  NEXT_STATUS[order.status]?.map((next) => (
                    <Button
                      key={next.status}
                      variant={next.status === "CANCELLED" ? "outline" : "default"}
                      size="sm"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate(next.status)}
                    >
                      {next.label}
                    </Button>
                  ))}
                {order.invoice ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => invoicingApi.downloadInvoicePdf(order.invoice!.id, order.invoice!.invoiceNumber)}
                  >
                    <FileText className="size-4" /> Ver factura {order.invoice.invoiceNumber}
                  </Button>
                ) : (
                  canInvoice &&
                  (order.status === "PAID" || order.status === "SHIPPED") && (
                    <Button size="sm" disabled={invoiceMutation.isPending} onClick={() => invoiceMutation.mutate()}>
                      <FileText className="size-4" /> Generar factura
                    </Button>
                  )
                )}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
