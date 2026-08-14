import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSpinner } from "@/components/ui/spinner";
import { useAuthStore } from "@/store/auth.store";
import { PERMISSIONS } from "@/lib/permissions";
import { extractErrorMessage } from "@/lib/api-client";
import { toast } from "@/store/toast.store";
import * as api from "./api";

const schema = z.object({
  name: z.string().min(2, "Requerido"),
  currency: z.string().length(3, "Usá el código de 3 letras (USD, ARS, EUR...)"),
  taxRate: z.coerce.number().min(0).max(100),
  invoicePrefix: z.string().min(1).max(10),
  orderPrefix: z.string().min(1).max(10),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  taxId: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function SettingsPage() {
  const canManage = useAuthStore((s) => s.hasPermission(PERMISSIONS.SETTINGS_MANAGE));
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ["settings"], queryFn: api.getSettings });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (data) {
      reset({
        name: data.name,
        currency: data.currency,
        taxRate: Number(data.taxRate),
        invoicePrefix: data.invoicePrefix,
        orderPrefix: data.orderPrefix,
        address: data.address ?? "",
        phone: data.phone ?? "",
        email: data.email ?? "",
        taxId: data.taxId ?? "",
      });
    }
  }, [data, reset]);

  const mutation = useMutation({
    mutationFn: api.updateSettings,
    onSuccess: (updated) => {
      queryClient.setQueryData(["settings"], updated);
      toast({ title: "Configuración actualizada", variant: "success" });
    },
    onError: (error) => toast({ title: "No se pudo guardar", description: extractErrorMessage(error), variant: "destructive" }),
  });

  if (isLoading || !data) return <PageSpinner />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Configuración</h1>
        <p className="text-sm text-muted-foreground">Datos de la empresa, moneda e impuestos</p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-foreground">Datos de la empresa</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="flex flex-col gap-4">
            <fieldset disabled={!canManage} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="name">Nombre de la empresa</Label>
                <Input id="name" {...register("name")} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="currency">Moneda</Label>
                  <Input id="currency" maxLength={3} {...register("currency")} />
                  {errors.currency && <p className="text-xs text-destructive">{errors.currency.message}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="taxRate">Impuesto (%)</Label>
                  <Input id="taxRate" type="number" step="0.01" {...register("taxRate")} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="taxId">CUIT / RUC / NIT</Label>
                  <Input id="taxId" {...register("taxId")} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="orderPrefix">Prefijo de pedidos</Label>
                  <Input id="orderPrefix" {...register("orderPrefix")} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="invoicePrefix">Prefijo de facturas</Label>
                  <Input id="invoicePrefix" {...register("invoicePrefix")} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" {...register("email")} />
                  {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="phone">Teléfono</Label>
                  <Input id="phone" {...register("phone")} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="address">Dirección</Label>
                <Input id="address" {...register("address")} />
              </div>

              {canManage && (
                <Button type="submit" className="w-fit" disabled={mutation.isPending}>
                  Guardar cambios
                </Button>
              )}
            </fieldset>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
