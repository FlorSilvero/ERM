import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { useAuthStore } from "@/store/auth.store";
import { useToastStore } from "@/store/toast.store";
import { LoginPage } from "@/features/auth/LoginPage";
import { Toaster } from "@/components/ui/toaster";
import * as authApi from "@/features/auth/api";

vi.mock("@/features/auth/api");

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<div>Dashboard</div>} />
      </Routes>
      <Toaster />
    </MemoryRouter>,
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, user: null, tenant: null, hydrated: true });
    useToastStore.setState({ toasts: [] });
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("muestra errores de validación si se envía vacío", async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.click(screen.getByRole("button", { name: /ingresar/i }));

    expect(await screen.findByText(/ingresá el identificador/i)).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it("rechaza un email con formato inválido", async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText(/identificador de la tienda/i), "mi-tienda");
    await user.type(screen.getByLabelText(/^email$/i), "no-es-un-email");
    await user.type(screen.getByLabelText(/contraseña/i), "algo");
    await user.click(screen.getByRole("button", { name: /ingresar/i }));

    expect(await screen.findByText(/email inválido/i)).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it("hace login y navega al dashboard con credenciales válidas", async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValue({
      accessToken: "tok",
      user: {
        id: "u1",
        tenantId: "t1",
        email: "admin@demo.com",
        firstName: "Admin",
        lastName: "Demo",
        role: { id: "r1", name: "Administrador" },
        permissions: [],
      },
      tenant: { id: "t1", name: "Demo Store", slug: "demo" },
    });

    renderLoginPage();

    await user.type(screen.getByLabelText(/identificador de la tienda/i), "demo");
    await user.type(screen.getByLabelText(/^email$/i), "admin@demo.com");
    await user.type(screen.getByLabelText(/contraseña/i), "Admin123!");
    await user.click(screen.getByRole("button", { name: /ingresar/i }));

    await waitFor(() => expect(authApi.login).toHaveBeenCalledWith({
      tenantSlug: "demo",
      email: "admin@demo.com",
      password: "Admin123!",
    }));

    expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    expect(useAuthStore.getState().user?.email).toBe("admin@demo.com");
  });

  it("muestra un toast de error si el login falla", async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockRejectedValue(new Error("Credenciales inválidas"));

    renderLoginPage();

    await user.type(screen.getByLabelText(/identificador de la tienda/i), "demo");
    await user.type(screen.getByLabelText(/^email$/i), "admin@demo.com");
    await user.type(screen.getByLabelText(/contraseña/i), "wrong");
    await user.click(screen.getByRole("button", { name: /ingresar/i }));

    expect(await screen.findByText(/no se pudo iniciar sesión/i)).toBeInTheDocument();
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});
