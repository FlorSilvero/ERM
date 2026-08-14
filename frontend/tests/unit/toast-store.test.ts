import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast, useToastStore } from "@/store/toast.store";

describe("toast.store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useToastStore.setState({ toasts: [] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("agrega un toast con un id generado", () => {
    toast({ title: "Producto creado", variant: "success" });
    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(1);
    expect(toasts[0].title).toBe("Producto creado");
    expect(toasts[0].id).toBeTruthy();
  });

  it("dismiss quita el toast por id", () => {
    toast({ title: "Uno" });
    const id = useToastStore.getState().toasts[0].id;
    useToastStore.getState().dismiss(id);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it("se auto-descarta pasados ~4.5 segundos", () => {
    toast({ title: "Se va solo" });
    expect(useToastStore.getState().toasts).toHaveLength(1);
    vi.advanceTimersByTime(4600);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it("permite apilar varios toasts a la vez", () => {
    toast({ title: "Uno" });
    toast({ title: "Dos" });
    expect(useToastStore.getState().toasts).toHaveLength(2);
  });
});
