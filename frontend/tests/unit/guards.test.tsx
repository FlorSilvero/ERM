import type { ReactElement } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { useAuthStore } from "@/store/auth.store";
import { RequireAuth, RequireGuest, RequirePermission } from "@/routes/guards";

function renderWithRouter(initialPath: string, element: ReactElement) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/protected" element={element} />
        <Route path="/login" element={<div>Pantalla de login</div>} />
        <Route path="/" element={<div>Pantalla principal</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RequireAuth", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, user: null, tenant: null, hydrated: false });
  });

  it("redirige a /login si no hay sesión", () => {
    renderWithRouter("/protected", (
      <RequireAuth>
        <div>Contenido protegido</div>
      </RequireAuth>
    ));
    expect(screen.getByText("Pantalla de login")).toBeInTheDocument();
    expect(screen.queryByText("Contenido protegido")).not.toBeInTheDocument();
  });

  it("muestra el contenido si hay una sesión activa", () => {
    useAuthStore.setState({ accessToken: "token123" });
    renderWithRouter("/protected", (
      <RequireAuth>
        <div>Contenido protegido</div>
      </RequireAuth>
    ));
    expect(screen.getByText("Contenido protegido")).toBeInTheDocument();
  });
});

describe("RequireGuest", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, user: null, tenant: null, hydrated: false });
  });

  it("muestra el contenido (ej. login) si no hay sesión", () => {
    renderWithRouter("/protected", (
      <RequireGuest>
        <div>Formulario de login</div>
      </RequireGuest>
    ));
    expect(screen.getByText("Formulario de login")).toBeInTheDocument();
  });

  it("redirige a / si ya hay una sesión activa", () => {
    useAuthStore.setState({ accessToken: "token123" });
    renderWithRouter("/protected", (
      <RequireGuest>
        <div>Formulario de login</div>
      </RequireGuest>
    ));
    expect(screen.getByText("Pantalla principal")).toBeInTheDocument();
    expect(screen.queryByText("Formulario de login")).not.toBeInTheDocument();
  });
});

describe("RequirePermission", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, user: null, tenant: null, hydrated: false });
  });

  it("muestra un mensaje de acceso denegado si falta el permiso", () => {
    render(
      <RequirePermission permission="users.manage">
        <div>Panel de usuarios</div>
      </RequirePermission>,
    );
    expect(screen.getByText(/No tenés permisos/i)).toBeInTheDocument();
    expect(screen.queryByText("Panel de usuarios")).not.toBeInTheDocument();
  });

  it("muestra el contenido si el usuario tiene el permiso", () => {
    useAuthStore.setState({
      accessToken: "token123",
      user: {
        id: "u1",
        tenantId: "t1",
        email: "a@a.com",
        firstName: "Ana",
        lastName: "Perez",
        role: { id: "r1", name: "Administrador" },
        permissions: ["users.manage"],
      },
    });
    render(
      <RequirePermission permission="users.manage">
        <div>Panel de usuarios</div>
      </RequirePermission>,
    );
    expect(screen.getByText("Panel de usuarios")).toBeInTheDocument();
  });
});
