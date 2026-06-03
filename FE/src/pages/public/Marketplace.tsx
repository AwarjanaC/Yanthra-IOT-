/* eslint-disable react-hooks/set-state-in-effect */
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import api from "../../lib/api";
import { useAuthStore } from "../../store/useAuthStore";

// ─── Types ────────────────────────────────────────────────────────────────────

type Product = {
  id: string;
  name: string;
  description: string;
  image: string | null;
  price: number;
  specifications: string | null;
  available: boolean;
  externalLink: string | null;
  createdAt: string;
};

type RequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
type PaymentPreference = "CASH" | "BANK_TRANSFER" | "ONLINE";

type PurchaseRequest = {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  paymentPreference: PaymentPreference;
  contactNumber: string;
  status: RequestStatus;
  note: string | null;
  createdAt: string;
  product: { id: string; name: string; image: string | null; price: number } | null;
  user?: { id: string; name: string | null; email: string } | null;
};

type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<RequestStatus, string> = {
  PENDING:   "bg-amber-500/20 text-amber-300",
  APPROVED:  "bg-emerald-500/20 text-emerald-300",
  REJECTED:  "bg-rose-500/20 text-rose-300",
  CANCELLED: "bg-slate-500/20 text-slate-400",
};

const PAYMENT_LABELS: Record<PaymentPreference, string> = {
  CASH: "Cash",
  BANK_TRANSFER: "Bank Transfer",
  ONLINE: "Online",
};

const EMPTY_PRODUCT_FORM = {
  name: "",
  description: "",
  price: "",
  specifications: "",
  available: true,
  externalLink: "",
  image: "",
};

const EMPTY_REQUEST_FORM = {
  quantity: 1,
  paymentPreference: "CASH" as PaymentPreference,
  contactNumber: "",
  note: "",
};

const PRODUCTS_PER_PAGE = 12;
const REQUESTS_PER_PAGE = 10;

function formatPrice(p: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(p);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({
  page,
  totalPages,
  total,
  limit,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onChange: (p: number) => void;
}) {
  if (totalPages <= 1 && total === 0) return null;

  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const range: (number | "...")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) range.push(i);
  } else {
    range.push(1);
    if (page > 3) range.push("...");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) range.push(i);
    if (page < totalPages - 2) range.push("...");
    range.push(totalPages);
  }

  return (
    <div className="flex flex-col items-center gap-3 pt-4">
      <p className="text-xs text-slate-500">
        Showing {from}–{to} of {total}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange(page - 1)}
            disabled={page === 1}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 transition hover:bg-white/10 disabled:opacity-30"
          >
            ←
          </button>
          {range.map((p, i) =>
            p === "..." ? (
              <span key={`e${i}`} className="px-2 text-slate-500">…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p as number)}
                className={`min-w-[2rem] rounded-xl px-3 py-1.5 text-sm font-semibold transition ${
                  p === page
                    ? "bg-brand-500 text-slate-900"
                    : "border border-white/10 text-slate-300 hover:bg-white/10"
                }`}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => onChange(page + 1)}
            disabled={page === totalPages}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 transition hover:bg-white/10 disabled:opacity-30"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}

// ─── ProductCard ──────────────────────────────────────────────────────────────

function ProductCard({
  product,
  isAdmin,
  isAuthenticated,
  onEdit,
  onDelete,
  deleting,
  onRequest,
}: {
  product: Product;
  isAdmin: boolean;
  isAuthenticated: boolean;
  onEdit: (p: Product) => void;
  onDelete: (id: string) => void;
  deleting: boolean;
  onRequest: (p: Product) => void;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-lg">
      {/* Image */}
      <div className="relative h-44 bg-brand-800/60">
        {product.image ? (
          <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1} className="h-14 w-14 text-brand-500/20">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
          </div>
        )}
        <span className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur ${product.available ? "bg-emerald-500/80 text-slate-900" : "bg-slate-600/80 text-slate-300"}`}>
          {product.available ? "Available" : "Unavailable"}
        </span>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-slate-100">{product.name}</p>
          <p className="shrink-0 font-bold text-brand-500">{formatPrice(product.price)}</p>
        </div>
        <p className="line-clamp-2 text-sm text-slate-400">{product.description}</p>
        {product.specifications && (
          <p className="line-clamp-2 text-xs text-slate-500">{product.specifications}</p>
        )}
        <div className="mt-auto flex flex-wrap gap-2 pt-3">
          {product.externalLink && (
            <a
              href={product.externalLink}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
            >
              View Online
            </a>
          )}
          {isAuthenticated && !isAdmin && product.available && (
            <button
              type="button"
              onClick={() => onRequest(product)}
              className="rounded-xl bg-brand-500 px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:brightness-110"
            >
              Request to Buy
            </button>
          )}
          {!isAuthenticated && product.available && (
            <span className="text-xs text-slate-500">Login to request</span>
          )}
        </div>
      </div>

      {/* Admin actions */}
      {isAdmin && (
        <div className="flex gap-2 border-t border-white/10 px-5 py-3">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(product.id)}
            disabled={deleting}
            className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── PurchaseRequestModal ─────────────────────────────────────────────────────

function PurchaseRequestModal({
  product,
  onClose,
  onSuccess,
}: {
  product: Product;
  onClose: () => void;
  onSuccess: (req: PurchaseRequest) => void;
}) {
  const [form, setForm] = useState({ ...EMPTY_REQUEST_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await api.post<PurchaseRequest>("/api/marketplace/requests", {
        productId: product.id,
        quantity: form.quantity,
        paymentPreference: form.paymentPreference,
        contactNumber: form.contactNumber,
        note: form.note || null,
      });
      onSuccess(res.data);
    } catch (err) {
      setError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Failed to submit request.") : "Failed to submit request.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-brand-900 p-8 shadow-2xl">
        <h2 className="mb-1 text-xl font-semibold text-slate-100">Request to Buy</h2>
        <p className="mb-6 text-sm text-slate-400">{product.name} — {formatPrice(product.price)}</p>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && <p className="text-sm text-rose-300">{error}</p>}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-200">Quantity <span className="text-rose-400">*</span></label>
              <input
                required
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-200">Payment <span className="text-rose-400">*</span></label>
              <select
                required
                value={form.paymentPreference}
                onChange={(e) => setForm((f) => ({ ...f, paymentPreference: e.target.value as PaymentPreference }))}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="ONLINE">Online</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-200">Contact Number <span className="text-rose-400">*</span></label>
            <input
              required
              type="tel"
              value={form.contactNumber}
              onChange={(e) => setForm((f) => ({ ...f, contactNumber: e.target.value }))}
              placeholder="+1 234 567 8900"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-200">Note</label>
            <textarea
              rows={3}
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Any additional details…"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-2xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60"
            >
              {saving ? "Submitting…" : "Submit Request"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type Tab = "products" | "my-requests" | "all-requests";

export default function Marketplace() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";
  const isAuthenticated = user !== null;

  // ── Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [productsPage, setProductsPage] = useState(1);
  const [productsTotalPages, setProductsTotalPages] = useState(1);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Admin product form
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_PRODUCT_FORM });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // ── Purchase request modal (user)
  const [requestProduct, setRequestProduct] = useState<Product | null>(null);

  // ── Requests state
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [requestsTotal, setRequestsTotal] = useState(0);
  const [requestsPage, setRequestsPage] = useState(1);
  const [requestsTotalPages, setRequestsTotalPages] = useState(1);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsStatusFilter, setRequestsStatusFilter] = useState<RequestStatus | "">("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // ── Tabs
  const [activeTab, setActiveTab] = useState<Tab>("products");

  // ── Debounce search → reset to page 1 on new query
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setProductsPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // ── Fetch products (server-side filter + pagination)
  useEffect(() => {
    setLoadingProducts(true);
    const params = new URLSearchParams({ page: String(productsPage), limit: String(PRODUCTS_PER_PAGE) });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (availableOnly) params.set("available", "true");

    api
      .get<PaginatedResponse<Product>>(`/api/marketplace/products?${params}`)
      .then((res) => {
        setProducts(res.data.data);
        setProductsTotal(res.data.total);
        setProductsTotalPages(res.data.totalPages);
      })
      .catch(() => setError("Failed to load products."))
      .finally(() => setLoadingProducts(false));
  }, [debouncedSearch, availableOnly, productsPage]);

  // ── Fetch requests (server-side filter + pagination)
  useEffect(() => {
    if (activeTab === "products" || !isAuthenticated) return;
    setLoadingRequests(true);
    const params = new URLSearchParams({ page: String(requestsPage), limit: String(REQUESTS_PER_PAGE) });
    if (requestsStatusFilter) params.set("status", requestsStatusFilter);

    api
      .get<PaginatedResponse<PurchaseRequest>>(`/api/marketplace/requests?${params}`)
      .then((res) => {
        setRequests(res.data.data);
        setRequestsTotal(res.data.total);
        setRequestsTotalPages(res.data.totalPages);
      })
      .catch(() => setError("Failed to load requests."))
      .finally(() => setLoadingRequests(false));
  }, [activeTab, isAuthenticated, requestsPage, requestsStatusFilter]);

  // ── Admin product form handlers
  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_PRODUCT_FORM });
    setFormError(null);
    setFormOpen(true);
    setActiveTab("products");
  }

  function openEdit(p: Product) {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description,
      price: String(p.price),
      specifications: p.specifications ?? "",
      available: p.available,
      externalLink: p.externalLink ?? "",
      image: p.image ?? "",
    });
    setFormError(null);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  }

  async function handleImageUpload(e: { target: HTMLInputElement }) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post<{ url: string }>("/api/upload/image", fd);
      setForm((f) => ({ ...f, image: res.data.url }));
    } catch (err) {
      setFormError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Image upload failed.") : "Image upload failed.");
    } finally {
      setUploadingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  }

  async function handleProductSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        specifications: form.specifications || null,
        available: form.available,
        externalLink: form.externalLink || null,
        image: form.image || null,
      };
      if (editingId) {
        const res = await api.put<Product>(`/api/marketplace/products/${editingId}`, payload);
        setProducts((prev) => prev.map((p) => (p.id === editingId ? res.data : p)));
      } else {
        const res = await api.post<Product>("/api/marketplace/products", payload);
        setProducts((prev) => [res.data, ...prev]);
        setProductsTotal((t) => t + 1);
      }
      closeForm();
    } catch (err) {
      setFormError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Failed to save.") : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await api.delete(`/api/marketplace/products/${id}`);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setProductsTotal((t) => t - 1);
    } catch {
      setError("Failed to delete product.");
    } finally {
      setDeletingId(null);
    }
  }

  // ── Request handlers
  function handleRequestSuccess(req: PurchaseRequest) {
    setRequestProduct(null);
    setRequests((prev) => [req, ...prev]);
    setRequestsTotal((t) => t + 1);
  }

  async function handleCancel(id: string) {
    setCancellingId(id);
    try {
      const res = await api.patch<PurchaseRequest>(`/api/marketplace/requests/${id}/cancel`);
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: res.data.status } : r)));
    } catch {
      setError("Failed to cancel request.");
    } finally {
      setCancellingId(null);
    }
  }

  async function handleStatusUpdate(id: string, status: "APPROVED" | "REJECTED") {
    setUpdatingId(id);
    try {
      const res = await api.put<PurchaseRequest>(`/api/marketplace/requests/${id}/status`, { status });
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: res.data.status } : r)));
    } catch {
      setError("Failed to update request.");
    } finally {
      setUpdatingId(null);
    }
  }

  // ── Tabs config
  const tabs: { id: Tab; label: string }[] = [
    { id: "products", label: "Products" },
    ...(isAuthenticated && !isAdmin ? [{ id: "my-requests" as Tab, label: "My Requests" }] : []),
    ...(isAdmin ? [{ id: "all-requests" as Tab, label: "Purchase Requests" }] : []),
  ];

  return (
    <>
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      {/* Header */}
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-slate-100">Marketplace</h1>
          <p className="text-slate-300">
            {isAdmin ? "Manage IoT hardware listings and purchase requests." : "Browse and request IoT hardware components."}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="shrink-0 rounded-2xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110"
          >
            + New Product
          </button>
        )}
      </header>

      {error && (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </p>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-px">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-t-xl px-5 py-2.5 text-sm font-semibold transition ${
              activeTab === t.id
                ? "border-b-2 border-brand-500 text-brand-500"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── PRODUCTS TAB ─────────────────────────────────────────────────── */}
      {activeTab === "products" && (
        <>
          {/* Admin form */}
          {isAdmin && formOpen && (
            <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
              <h2 className="mb-6 text-xl font-semibold text-slate-100">
                {editingId ? "Edit Product" : "New Product"}
              </h2>
              <form className="space-y-5" onSubmit={handleProductSubmit}>
                {formError && <p className="text-sm text-rose-300">{formError}</p>}
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-sm font-semibold text-slate-200">Product Name <span className="text-rose-400">*</span></label>
                    <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Arduino Uno R3" className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-sm font-semibold text-slate-200">Description <span className="text-rose-400">*</span></label>
                    <textarea required rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Brief product description" className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Price (USD) <span className="text-rose-400">*</span></label>
                    <input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} placeholder="0.00" className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
                  </div>
                  <div className="flex items-end space-y-2">
                    <div className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3">
                      <span className="text-sm font-semibold text-slate-200">Available</span>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, available: !f.available }))}
                        className={`relative h-6 w-11 rounded-full transition-colors ${form.available ? "bg-brand-500" : "bg-slate-600"}`}
                      >
                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${form.available ? "translate-x-5" : "translate-x-0.5"}`} />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-sm font-semibold text-slate-200">Specifications</label>
                    <textarea rows={2} value={form.specifications} onChange={(e) => setForm((f) => ({ ...f, specifications: e.target.value }))} placeholder="Voltage, dimensions, compatibility…" className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-sm font-semibold text-slate-200">External Purchase Link</label>
                    <input type="url" value={form.externalLink} onChange={(e) => setForm((f) => ({ ...f, externalLink: e.target.value }))} placeholder="https://..." className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
                  </div>

                  {/* Product image */}
                  <div className="space-y-3 sm:col-span-2">
                    <label className="text-sm font-semibold text-slate-200">Product Image</label>
                    {form.image ? (
                      <div className="relative">
                        <img src={form.image} alt="Product" className="h-36 w-full rounded-2xl object-cover" />
                        <button type="button" onClick={() => setForm((f) => ({ ...f, image: "" }))} className="absolute right-2 top-2 rounded-xl bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20">
                          Remove
                        </button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => imageInputRef.current?.click()} disabled={uploadingImage} className="flex items-center gap-2 rounded-2xl border border-dashed border-white/20 px-5 py-3 text-sm text-slate-400 transition hover:border-brand-500/50 hover:text-slate-200 disabled:opacity-50">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
                        {uploadingImage ? "Uploading…" : "Upload product image"}
                      </button>
                    )}
                    <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={saving || uploadingImage} className="rounded-2xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60">
                    {saving ? "Saving…" : editingId ? "Save Changes" : "Add Product"}
                  </button>
                  <button type="button" onClick={closeForm} className="rounded-2xl border border-white/10 px-6 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Search + filter */}
          <div className="flex flex-wrap gap-3">
            <div className="relative min-w-0 flex-1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products…"
                className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <button
              type="button"
              onClick={() => { setAvailableOnly((v) => !v); setProductsPage(1); }}
              className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${availableOnly ? "bg-brand-500 text-slate-900" : "border border-white/10 text-slate-300 hover:bg-white/10"}`}
            >
              Available Only
            </button>
          </div>

          {/* Product grid */}
          {loadingProducts ? (
            <p className="text-slate-400">Loading products…</p>
          ) : products.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-16 text-center">
              <p className="text-slate-400">{search ? `No products match "${search}".` : "No products listed yet."}</p>
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    isAdmin={isAdmin}
                    isAuthenticated={isAuthenticated}
                    onEdit={openEdit}
                    onDelete={handleDelete}
                    deleting={deletingId === p.id}
                    onRequest={setRequestProduct}
                  />
                ))}
              </div>
              <Pagination
                page={productsPage}
                totalPages={productsTotalPages}
                total={productsTotal}
                limit={PRODUCTS_PER_PAGE}
                onChange={setProductsPage}
              />
            </>
          )}
        </>
      )}

      {/* ── MY REQUESTS TAB (user) ────────────────────────────────────────── */}
      {activeTab === "my-requests" && !isAdmin && (
        <>
          {/* Status filter */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-semibold text-slate-400">Status</label>
            <select
              value={requestsStatusFilter}
              onChange={(e) => { setRequestsStatusFilter(e.target.value as RequestStatus | ""); setRequestsPage(1); }}
              className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {loadingRequests ? (
            <p className="text-slate-400">Loading requests…</p>
          ) : requests.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-16 text-center">
              <p className="text-slate-400">
                {requestsStatusFilter ? `No ${requestsStatusFilter.toLowerCase()} requests.` : "You haven't made any purchase requests yet."}
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3">
                {requests.map((r) => (
                  <div key={r.id} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                    {/* Product thumbnail */}
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-800/60">
                      {r.product?.image ? (
                        <img src={r.product.image} alt={r.product.name ?? ""} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-brand-500/30"><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4" /></svg>
                        </div>
                      )}
                    </div>
                    {/* Info */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-semibold text-slate-100">{r.product?.name ?? "Unknown product"}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>Qty: {r.quantity}</span>
                        <span>·</span>
                        <span>{PAYMENT_LABELS[r.paymentPreference]}</span>
                        <span>·</span>
                        <span>{formatDate(r.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[r.status]}`}>
                        {r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                      </span>
                      {r.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => handleCancel(r.id)}
                          disabled={cancellingId === r.id}
                          className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-50"
                        >
                          {cancellingId === r.id ? "…" : "Cancel"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <Pagination
                page={requestsPage}
                totalPages={requestsTotalPages}
                total={requestsTotal}
                limit={REQUESTS_PER_PAGE}
                onChange={setRequestsPage}
              />
            </>
          )}
        </>
      )}

      {/* ── ALL REQUESTS TAB (admin) ──────────────────────────────────────── */}
      {activeTab === "all-requests" && isAdmin && (
        <>
          {/* Status filter */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-semibold text-slate-400">Status</label>
            <select
              value={requestsStatusFilter}
              onChange={(e) => { setRequestsStatusFilter(e.target.value as RequestStatus | ""); setRequestsPage(1); }}
              className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {loadingRequests ? (
            <p className="text-slate-400">Loading requests…</p>
          ) : requests.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-16 text-center">
              <p className="text-slate-400">
                {requestsStatusFilter ? `No ${requestsStatusFilter.toLowerCase()} requests.` : "No purchase requests yet."}
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3">
                {requests.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-100">{r.product?.name ?? "Unknown product"}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>{r.user?.name ?? r.user?.email ?? "Unknown user"}</span>
                          <span>·</span>
                          <span>{r.user?.email}</span>
                          <span>·</span>
                          <span>{r.contactNumber}</span>
                        </div>
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[r.status]}`}>
                        {r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span>Qty: <span className="text-slate-300">{r.quantity}</span></span>
                      <span>Payment: <span className="text-slate-300">{PAYMENT_LABELS[r.paymentPreference]}</span></span>
                      {r.product && <span>Price: <span className="text-slate-300">{formatPrice(r.product.price)}</span></span>}
                      <span>{formatDate(r.createdAt)}</span>
                    </div>
                    {r.note && <p className="text-sm text-slate-400 italic">"{r.note}"</p>}
                    {r.status === "PENDING" && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(r.id, "APPROVED")}
                          disabled={updatingId === r.id}
                          className="rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/30 disabled:opacity-50"
                        >
                          {updatingId === r.id ? "…" : "Approve"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(r.id, "REJECTED")}
                          disabled={updatingId === r.id}
                          className="rounded-xl bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/30 disabled:opacity-50"
                        >
                          {updatingId === r.id ? "…" : "Reject"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <Pagination
                page={requestsPage}
                totalPages={requestsTotalPages}
                total={requestsTotal}
                limit={REQUESTS_PER_PAGE}
                onChange={setRequestsPage}
              />
            </>
          )}
        </>
      )}
    </section>

    {/* Purchase request modal */}
    {requestProduct && (
      <PurchaseRequestModal
        product={requestProduct}
        onClose={() => setRequestProduct(null)}
        onSuccess={handleRequestSuccess}
      />
    )}
    </>
  );
}
