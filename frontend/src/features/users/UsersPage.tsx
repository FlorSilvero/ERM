import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, UserCog, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageSpinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useAuthStore } from "@/store/auth.store";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { extractErrorMessage } from "@/lib/api-client";
import { toast } from "@/store/toast.store";
import type { Role } from "@/lib/types";
import * as api from "./api";
import { UserFormDialog } from "./UserFormDialog";
import { RoleFormDialog } from "./RoleFormDialog";

function TeamPanel() {
  const canManage = useAuthStore((s) => s.hasPermission(PERMISSIONS.USERS_MANAGE));
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ["users", { page }], queryFn: () => api.listUsers({ page, pageSize: 10 }) });

  return (
    <div className="flex flex-col gap-4">
      {canManage && (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="size-4" /> Nuevo usuario
          </Button>
        </div>
      )}

      {isLoading ? (
        <PageSpinner />
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={UserCog} title="No hay usuarios" />
      ) : (
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Alta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium text-foreground">
                    {u.firstName} {u.lastName}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{u.role.name}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.isActive ? "success" : "destructive"}>{u.isActive ? "Activo" : "Inactivo"}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />
        </div>
      )}

      <UserFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}

function RolesPanel() {
  const canManage = useAuthStore((s) => s.hasPermission(PERMISSIONS.ROLES_MANAGE));
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);

  const { data: roles, isLoading } = useQuery({ queryKey: ["roles"], queryFn: api.listRoles });

  const deleteMutation = useMutation({
    mutationFn: api.deleteRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      toast({ title: "Rol eliminado", variant: "success" });
      setDeleteTarget(null);
    },
    onError: (error) => toast({ title: "No se pudo eliminar", description: extractErrorMessage(error), variant: "destructive" }),
  });

  if (isLoading) return <PageSpinner />;

  return (
    <div className="flex flex-col gap-4">
      {canManage && (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="size-4" /> Nuevo rol
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {roles?.map((role) => (
          <div key={role.id} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                <p className="font-medium text-foreground">{role.name}</p>
                {role.isSystem && (
                  <Badge variant="outline" className="text-xs">
                    Sistema
                  </Badge>
                )}
              </div>
              {canManage && !role.isSystem && (
                <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(role)}>
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
            {role.description && <p className="mt-1 text-sm text-muted-foreground">{role.description}</p>}
            <p className="mt-2 text-xs text-muted-foreground">
              {role.permissions.length} permisos · {role.userCount} usuarios
            </p>
          </div>
        ))}
      </div>

      <RoleFormDialog open={formOpen} onOpenChange={setFormOpen} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`¿Eliminar el rol "${deleteTarget?.name}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}

export function UsersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Usuarios y roles</h1>
        <p className="text-sm text-muted-foreground">Gestioná el equipo y los permisos por rol</p>
      </div>

      <Tabs defaultValue="team">
        <TabsList>
          <TabsTrigger value="team">Equipo</TabsTrigger>
          <TabsTrigger value="roles">Roles y permisos</TabsTrigger>
        </TabsList>
        <TabsContent value="team">
          <TeamPanel />
        </TabsContent>
        <TabsContent value="roles">
          <RolesPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
