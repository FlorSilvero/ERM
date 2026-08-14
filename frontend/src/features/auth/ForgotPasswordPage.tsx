import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { extractErrorMessage } from "@/lib/api-client";
import { getLastTenantSlug } from "@/store/auth.store";
import * as authApi from "./api";

const schema = z.object({
  tenantSlug: z.string().min(1, "Ingresá el identificador de tu tienda"),
  email: z.string().email("Email inválido"),
});

type FormValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { tenantSlug: getLastTenantSlug() } });

  const onSubmit = async (values: FormValues) => {
    setLoading(true);
    try {
      const result = await authApi.forgotPassword(values);
      setSent(result.message);
    } catch (error) {
      setSent(extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <KeyRound className="size-5" />
          </div>
          <CardTitle className="text-lg text-foreground">Recuperar contraseña</CardTitle>
        </CardHeader>
        <CardContent>
          {sent ? (
            <p className="text-center text-sm text-muted-foreground">{sent}</p>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tenantSlug">Identificador de la tienda</Label>
                <Input id="tenantSlug" placeholder="mi-tienda" {...register("tenantSlug")} />
                {errors.tenantSlug && <p className="text-xs text-destructive">{errors.tenantSlug.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" {...register("email")} />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? "Enviando..." : "Enviar instrucciones"}
              </Button>
            </form>
          )}
          <p className="mt-4 text-center text-sm text-muted-foreground">
            <Link to="/login" className="text-primary hover:underline">
              Volver a ingresar
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
