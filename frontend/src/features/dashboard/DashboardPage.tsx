import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DollarSign, ShoppingBag, Users, AlertTriangle, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageSpinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { useAuthStore } from "@/store/auth.store";
import { formatCurrency } from "@/lib/utils";
import { PERMISSIONS } from "@/lib/permissions";
import { toast } from "@/store/toast.store";
import * as api from "./api";

export function DashboardPage() {
  const currency = useAuthStore((s) => s.tenant?.currency ?? "USD");
  const canExport = useAuthStore((s) => s.hasPermission(PERMISSIONS.REPORTS_EXPORT));

  // Aggregates data touched by many other mutations across the app (orders, customers,
  // invoices, expenses) — rather than invalidating this from every one of them, just
  // always treat it as stale so it re-fetches whenever the dashboard is (re)visited.
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: api.fetchDashboard,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const handleExport = async (format: "csv" | "xlsx") => {
    try {
      const blob = await api.exportSales({ format });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ventas.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({ title: "No se pudo exportar el reporte", variant: "destructive" });
    }
  };

  if (isLoading || !data) return <PageSpinner />;

  const kpis = [
    { label: "Ventas del mes", value: formatCurrency(data.salesThisMonth, currency), icon: DollarSign },
    { label: "Pedidos del mes", value: data.ordersThisMonth, icon: ShoppingBag },
    { label: "Clientes activos", value: data.totalCustomers, icon: Users },
    { label: "Productos con stock bajo", value: data.lowStockCount, icon: AlertTriangle, warn: data.lowStockCount > 0 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Resumen general de tu negocio</p>
        </div>
        {canExport && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExport("csv")}>
              <Download className="size-4" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport("xlsx")}>
              <Download className="size-4" /> Excel
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-0">
              <CardTitle>{kpi.label}</CardTitle>
              <kpi.icon className={`size-4 ${kpi.warn ? "text-warning" : "text-muted-foreground"}`} />
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-semibold ${kpi.warn ? "text-warning" : "text-foreground"}`}>{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Ingresos vs. gastos (últimos 6 meses)</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.revenueVsExpenses}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value), currency)}
                  contentStyle={{ borderRadius: 8, borderColor: "hsl(var(--border))", fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name="Ingresos" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Gastos" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Productos más vendidos (mes)</CardTitle>
          </CardHeader>
          <CardContent>
            {data.topProducts.length === 0 ? (
              <EmptyState title="Todavía no hay ventas este mes" />
            ) : (
              <ul className="flex flex-col gap-3">
                {data.topProducts.map((p, idx) => (
                  <li key={p.productId} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.quantitySold} unidades</p>
                      </div>
                    </div>
                    <span className="text-sm font-medium text-foreground">{formatCurrency(p.revenue, currency)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
