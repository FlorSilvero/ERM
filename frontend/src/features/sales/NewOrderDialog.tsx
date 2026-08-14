import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuthStore } from "@/store/auth.store";
import { formatCurrency } from "@/lib/utils";
import { extractErrorMessage } from "@/lib/api-client";
import { toast } from "@/store/toast.store";
import * as customersApi from "@/features/customers/api";
import * as inventoryApi from "@/features/inventory/api";
import * as api from "./api";

interface LineItem {
  productId: string;
  quantity: number;
  discount: number;
}

interface NewOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewOrderDialog({ open, onOpenChange }: NewOrderDialogProps) {
  const queryClient = useQueryClient();
  const currency = useAuthStore((s) => s.tenant?.currency ?? "USD");
  const taxRate = 0; // preview only; the server applies the tenant's configured tax rate

  const [customerId, setCustomerId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([{ productId: "", quantity: 1, discount: 0 }]);
  const [error, setError] = useState<string | null>(null);

  const { data: customers } = useQuery({
    queryKey: ["customers", "all"],
    queryFn: () => customersApi.listCustomers({ page: 1, pageSize: 100 }),
    enabled: open,
  });
  const { data: products } = useQuery({
    queryKey: ["products", "all"],
    queryFn: () => inventoryApi.listProducts({ page: 1, pageSize: 100 }),
    enabled: open,
  });

  const productById = new Map((products?.items ?? []).map((p) => [p.id, p]));

  const mutation = useMutation({
    mutationFn: api.createOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({ title: "Pedido creado", variant: "success" });
      resetForm();
      onOpenChange(false);
    },
    onError: (err) => {
      setError(extractErrorMessage(err));
    },
  });

  function resetForm() {
    setCustomerId("");
    setNotes("");
    setItems([{ productId: "", quantity: 1, discount: 0 }]);
    setError(null);
  }

  function updateItem(index: number, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const validItems = items.filter((it) => it.productId && it.quantity > 0);
  const subtotal = validItems.reduce((sum, it) => {
    const product = productById.get(it.productId);
    if (!product) return sum;
    return sum + (Number(product.price) * it.quantity - it.discount);
  }, 0);

  const handleSubmit = () => {
    setError(null);
    if (!customerId) return setError("Elegí un cliente");
    if (validItems.length === 0) return setError("Agregá al menos un producto");

    mutation.mutate({
      customerId,
      notes: notes || undefined,
      items: validItems.map((it) => ({ productId: it.productId, quantity: it.quantity, discount: it.discount })),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) resetForm();
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nuevo pedido</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Cliente</Label>
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger>
                <SelectValue placeholder="Elegí un cliente" />
              </SelectTrigger>
              <SelectContent>
                {customers?.items.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.firstName} {c.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>Productos</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setItems((prev) => [...prev, { productId: "", quantity: 1, discount: 0 }])}
              >
                <Plus className="size-4" /> Agregar línea
              </Button>
            </div>

            {items.map((item, index) => {
              const product = productById.get(item.productId);
              return (
                <div key={index} className="flex items-end gap-2 rounded-md border border-border p-2">
                  <div className="flex-1">
                    <Label className="text-xs text-muted-foreground">Producto</Label>
                    <Select value={item.productId} onValueChange={(v) => updateItem(index, { productId: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Elegí un producto" />
                      </SelectTrigger>
                      <SelectContent>
                        {products?.items.map((p) => (
                          <SelectItem key={p.id} value={p.id} disabled={p.stock <= 0}>
                            {p.name} — {formatCurrency(p.price, currency)} ({p.stock} disp.)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-20">
                    <Label className="text-xs text-muted-foreground">Cant.</Label>
                    <Input
                      type="number"
                      min={1}
                      max={product?.stock}
                      value={item.quantity}
                      onChange={(e) => updateItem(index, { quantity: Number(e.target.value) })}
                    />
                  </div>
                  <div className="w-24">
                    <Label className="text-xs text-muted-foreground">Desc.</Label>
                    <Input
                      type="number"
                      min={0}
                      value={item.discount}
                      onChange={(e) => updateItem(index, { discount: Number(e.target.value) })}
                    />
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)} disabled={items.length === 1}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="notes">Notas (opcional)</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex items-center justify-between rounded-md bg-muted/50 p-3 text-sm">
            <span className="text-muted-foreground">Subtotal estimado (antes de impuestos)</span>
            <span className="font-semibold text-foreground">{formatCurrency(subtotal, currency)}</span>
          </div>
          {taxRate === 0 && (
            <p className="text-xs text-muted-foreground">
              Los impuestos y el total final se calculan con la configuración de tu tienda al confirmar el pedido.
            </p>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={mutation.isPending}>
            Crear pedido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
