import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { extractErrorMessage } from "@/lib/api-client";
import { toast } from "@/store/toast.store";
import * as api from "./api";

const schema = z.object({ name: z.string().min(1, "Requerido"), description: z.string().optional() });
type FormValues = z.infer<typeof schema>;

const MODULE_LABELS: Record<string, string> = {
  users: "Usuarios",
  inventory: "Inventario",
  customers: "Clientes",
  sales: "Ventas",
  invoicing: "Facturación",
  reports: "Reportes",
  settings: "Configuración",
};

export function RoleFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data: permissions = [] } = useQuery({
    queryKey: ["permissions-catalog"],
    queryFn: api.listPermissionsCatalog,
    enabled: open,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const grouped = permissions.reduce<Record<string, typeof permissions>>((acc, p) => {
    (acc[p.module] ??= []).push(p);
    return acc;
  }, {});

  const toggle = (code: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const mutation = useMutation({
    mutationFn: (values: FormValues) => api.createRole({ ...values, permissionCodes: Array.from(selected) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      toast({ title: "Rol creado", variant: "success" });
      reset();
      setSelected(new Set());
      onOpenChange(false);
    },
    onError: (error) => toast({ title: "No se pudo crear el rol", description: extractErrorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Nuevo rol</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Nombre del rol</Label>
            <Input id="name" placeholder="Ej: Cajero" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description">Descripción</Label>
            <Input id="description" {...register("description")} />
          </div>

          <div className="flex flex-col gap-3 max-h-72 overflow-y-auto rounded-md border border-border p-3">
            {Object.entries(grouped).map(([module, perms]) => (
              <div key={module}>
                <p className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">
                  {MODULE_LABELS[module] ?? module}
                </p>
                <div className="flex flex-col gap-1.5">
                  {perms.map((p) => (
                    <label key={p.code} className="flex items-center gap-2 text-sm text-foreground">
                      <Checkbox checked={selected.has(p.code)} onCheckedChange={() => toggle(p.code)} />
                      {p.description}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || mutation.isPending}>
              Crear rol
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
