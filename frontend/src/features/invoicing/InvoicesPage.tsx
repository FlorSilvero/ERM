import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileText, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageSpinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useAuthStore } from "@/store/auth.store";
import { PERMISSIONS } from "@/lib/permissions";
import { formatCurrency, formatDate } from "@/lib/utils";
import { extractErrorMessage } from "@/lib/api-client";
import { toast } from "@/store/toast.store";
import type { Invoice } from "@/lib/types";
import { INVOICE_STATUS_META } from "@/features/sales/status";
import * as api from "./api";

export function InvoicesPage() {
  const currency = useAuthStore((s) => s.tenant?.currency ?? "USD");
  const canCancel = useAuthStore((s) => s.hasPermission(PERMISSIONS.INVOICING_CANCEL));
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["invoices", { page }],
    queryFn: () => api.listInvoices({ page, pageSize: 10 }),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.cancelInvoice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast({ title: "Factura anulada", variant: "success" });
      setCancelTarget(null);
    },
    onError: (error) => toast({ title: "No se pudo anular", description: extractErrorMessage(error), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Facturación</h1>
        <p className="text-sm text-muted-foreground">Facturas emitidas a partir de pedidos pagados o enviados</p>
      </div>

      {isLoading ? (
        <PageSpinner />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No hay facturas todavía"
          description="Generá una factura desde el detalle de un pedido pagado o enviado, en la sección Ventas."
        />
      ) : (
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Factura</TableHead>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-mono text-xs">{invoice.invoiceNumber}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {"orderNumber" in (invoice.order ?? {}) ? (invoice.order as { orderNumber: string }).orderNumber : "—"}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {invoice.customer?.firstName} {invoice.customer?.lastName}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(invoice.issueDate)}</TableCell>
                  <TableCell>
                    <Badge variant={INVOICE_STATUS_META[invoice.status].variant}>{INVOICE_STATUS_META[invoice.status].label}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(invoice.total, currency)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Descargar PDF"
                        onClick={() => api.downloadInvoicePdf(invoice.id, invoice.invoiceNumber)}
                      >
                        <Download className="size-4" />
                      </Button>
                      {canCancel && invoice.status !== "CANCELLED" && invoice.status !== "VOID" && (
                        <Button variant="ghost" size="icon" title="Anular" onClick={() => setCancelTarget(invoice)}>
                          <Ban className="size-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title={`¿Anular la factura ${cancelTarget?.invoiceNumber}?`}
        description="Esta acción no se puede deshacer."
        confirmLabel="Anular factura"
        loading={cancelMutation.isPending}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
      />
    </div>
  );
}
