import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageSpinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { formatDateTime } from "@/lib/utils";
import * as api from "./api";

const TYPE_LABEL: Record<string, { label: string; variant: "success" | "destructive" | "secondary" }> = {
  IN: { label: "Entrada", variant: "success" },
  OUT: { label: "Salida", variant: "destructive" },
  ADJUSTMENT: { label: "Ajuste", variant: "secondary" },
};

export function StockMovementsPanel() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ["stock-movements", { page }],
    queryFn: () => api.listStockMovements({ page, pageSize: 10 }),
  });

  if (isLoading) return <PageSpinner />;
  if (!data || data.items.length === 0) {
    return <EmptyState icon={History} title="Todavía no hay movimientos de stock" />;
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Producto</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Cantidad</TableHead>
            <TableHead>Motivo</TableHead>
            <TableHead>Usuario</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.items.map((m) => (
            <TableRow key={m.id}>
              <TableCell className="text-muted-foreground">{formatDateTime(m.createdAt)}</TableCell>
              <TableCell className="font-medium text-foreground">{m.product?.name}</TableCell>
              <TableCell>
                <Badge variant={TYPE_LABEL[m.type].variant}>{TYPE_LABEL[m.type].label}</Badge>
              </TableCell>
              <TableCell className={m.quantity < 0 ? "text-destructive" : "text-success"}>
                {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
              </TableCell>
              <TableCell className="text-muted-foreground">{m.reason ?? "—"}</TableCell>
              <TableCell className="text-muted-foreground">
                {m.user ? `${m.user.firstName} ${m.user.lastName}` : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination page={page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
    </div>
  );
}
