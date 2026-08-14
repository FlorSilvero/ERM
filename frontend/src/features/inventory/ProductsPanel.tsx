import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, ArrowUpDown, Trash2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageSpinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useAuthStore } from "@/store/auth.store";
import { PERMISSIONS } from "@/lib/permissions";
import { formatCurrency } from "@/lib/utils";
import { extractErrorMessage } from "@/lib/api-client";
import { toast } from "@/store/toast.store";
import type { Product } from "@/lib/types";
import * as api from "./api";
import { ProductFormDialog } from "./ProductFormDialog";
import { StockMovementDialog } from "./StockMovementDialog";

export function ProductsPanel() {
  const currency = useAuthStore((s) => s.tenant?.currency ?? "USD");
  const canManage = useAuthStore((s) => s.hasPermission(PERMISSIONS.INVENTORY_PRODUCTS_MANAGE));
  const canAdjustStock = useAuthStore((s) => s.hasPermission(PERMISSIONS.INVENTORY_STOCK_ADJUST));
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [lowStock, setLowStock] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["products", { page, search, lowStock }],
    queryFn: () => api.listProducts({ page, pageSize: 10, search: search || undefined, lowStock: lowStock || undefined }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({ title: "Producto desactivado", variant: "success" });
      setDeleteTarget(null);
    },
    onError: (error) => toast({ title: "No se pudo eliminar", description: extractErrorMessage(error), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre o SKU..."
            className="pl-8"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={lowStock ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setLowStock((v) => !v);
              setPage(1);
            }}
          >
            Stock bajo
          </Button>
          {canManage && (
            <Button
              size="sm"
              onClick={() => {
                setEditingProduct(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> Nuevo producto
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <PageSpinner />
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={Package} title="No hay productos" description="Creá tu primer producto para empezar a vender." />
      ) : (
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Producto</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-mono text-xs">{product.sku}</TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground">{product.name}</p>
                    {!product.isActive && (
                      <Badge variant="secondary" className="mt-0.5">
                        Inactivo
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{product.category?.name ?? "—"}</TableCell>
                  <TableCell>{formatCurrency(product.price, currency)}</TableCell>
                  <TableCell>
                    <Badge variant={product.stock <= product.minStock ? "warning" : "secondary"}>
                      {product.stock} {product.unit}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {canAdjustStock && (
                        <Button variant="ghost" size="icon" onClick={() => setStockProduct(product)} title="Movimiento de stock">
                          <ArrowUpDown className="size-4" />
                        </Button>
                      )}
                      {canManage && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingProduct(product);
                              setFormOpen(true);
                            }}
                            title="Editar"
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(product)} title="Desactivar">
                            <Trash2 className="size-4" />
                          </Button>
                        </>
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

      <ProductFormDialog open={formOpen} onOpenChange={setFormOpen} product={editingProduct} />
      <StockMovementDialog open={Boolean(stockProduct)} onOpenChange={(o) => !o && setStockProduct(null)} product={stockProduct} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`¿Desactivar "${deleteTarget?.name}"?`}
        description="El producto dejará de estar disponible para nuevas ventas, pero se conserva su historial."
        confirmLabel="Desactivar"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
