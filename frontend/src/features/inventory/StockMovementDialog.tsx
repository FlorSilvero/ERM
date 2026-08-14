import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { extractErrorMessage } from "@/lib/api-client";
import { toast } from "@/store/toast.store";
import type { Product } from "@/lib/types";
import * as api from "./api";

const schema = z.object({
  type: z.enum(["IN", "OUT", "ADJUSTMENT"]),
  quantity: z.coerce.number().int().refine((v) => v !== 0, "Ingresá una cantidad"),
  reason: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface StockMovementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

export function StockMovementDialog({ open, onOpenChange, product }: StockMovementDialogProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { type: "IN", quantity: 1 } });

  const type = watch("type");

  const mutation = useMutation({
    mutationFn: (values: FormValues) => api.registerStockMovement(product!.id, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] });
      toast({ title: "Movimiento registrado", variant: "success" });
      reset({ type: "IN", quantity: 1, reason: "" });
      onOpenChange(false);
    },
    onError: (error) => {
      toast({ title: "No se pudo registrar el movimiento", description: extractErrorMessage(error), variant: "destructive" });
    },
  });

  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Movimiento de stock — {product.name}</DialogTitle>
          <DialogDescription>Stock actual: {product.stock} {product.unit}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Tipo de movimiento</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN">Entrada (+)</SelectItem>
                    <SelectItem value="OUT">Salida (-)</SelectItem>
                    <SelectItem value="ADJUSTMENT">Ajuste (+/-)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="quantity">
              Cantidad {type === "ADJUSTMENT" && "(usá negativo para restar)"}
            </Label>
            <Input id="quantity" type="number" {...register("quantity")} />
            {errors.quantity && <p className="text-xs text-destructive">{errors.quantity.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reason">Motivo (opcional)</Label>
            <Input id="reason" placeholder="Ej: recepción de mercadería, rotura, conteo físico..." {...register("reason")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || mutation.isPending}>
              Registrar movimiento
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
