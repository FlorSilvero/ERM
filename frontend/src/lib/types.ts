export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "CANCELLED";
export type InvoiceStatus = "DRAFT" | "ISSUED" | "FISCAL_PENDING" | "FISCAL_ISSUED" | "CANCELLED" | "VOID";
export type StockMovementType = "IN" | "OUT" | "ADJUSTMENT";

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  parentId?: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  taxId?: string | null;
  isActive: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string | null;
  categoryId?: string | null;
  category?: Category | null;
  supplierId?: string | null;
  supplier?: Supplier | null;
  price: string;
  cost: string;
  stock: number;
  minStock: number;
  unit: string;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  product?: { id: string; name: string; sku: string };
  type: StockMovementType;
  quantity: number;
  reason?: string | null;
  createdAt: string;
  user?: { id: string; firstName: string; lastName: string };
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  taxId?: string | null;
  notes?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  product?: { id: string; name: string; sku: string };
  quantity: number;
  unitPrice: string;
  discount: string;
  taxRate: string;
  total: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customer?: Customer;
  seller?: { id: string; firstName: string; lastName: string };
  status: OrderStatus;
  subtotal: string;
  taxAmount: string;
  discountAmount: string;
  total: string;
  notes?: string | null;
  items: OrderItem[];
  invoice?: Invoice | null;
  createdAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderId: string;
  order?: { orderNumber: string } | Order;
  customerId: string;
  customer?: Customer;
  issueDate: string;
  dueDate?: string | null;
  subtotal: string;
  taxAmount: string;
  discountAmount: string;
  total: string;
  status: InvoiceStatus;
  pdfUrl?: string | null;
  createdAt: string;
}

export interface DashboardData {
  salesThisMonth: number;
  ordersThisMonth: number;
  lowStockCount: number;
  totalCustomers: number;
  topProducts: { productId: string; name: string; sku: string; quantitySold: number; revenue: number }[];
  revenueVsExpenses: { month: string; revenue: number; expenses: number }[];
}

export interface Role {
  id: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
}

export interface Permission {
  id: string;
  code: string;
  module: string;
  description?: string | null;
}

export interface TeamUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  role: { id: string; name: string };
}

export interface TenantSettings {
  id: string;
  name: string;
  slug: string;
  currency: string;
  taxRate: string;
  invoicePrefix: string;
  orderPrefix: string;
  logoUrl?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  taxId?: string | null;
}
