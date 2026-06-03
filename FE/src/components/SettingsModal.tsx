import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import api from "../lib/api";
import { useAuthStore } from "../store/useAuthStore";

type Props = { onClose: () => void };

export default function SettingsModal({ onClose }: Props) {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [name, setName] = useState(user?.name ?? "");
  const [nameLoading, setNameLoading] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleNameSave(e: React.FormEvent) {
    e.preventDefault();
    setNameError(null);
    setNameSuccess(false);
    if (!name.trim()) { setNameError("Name cannot be empty."); return; }
    setNameLoading(true);
    try {
      const res = await api.patch<{ id: string; email: string; name: string | null; role: "ADMIN" | "USER" }>("/api/me", { name });
      setUser(res.data);
      setNameSuccess(true);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setNameError(msg ?? "Failed to update name.");
    } finally {
      setNameLoading(false);
    }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(false);
    if (!currentPassword) { setPwError("Enter your current password."); return; }
    if (newPassword.length < 8) { setPwError("New password must be at least 8 characters."); return; }
    if (newPassword !== confirmPassword) { setPwError("Passwords do not match."); return; }
    setPwLoading(true);
    try {
      await api.patch("/api/me", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwSuccess(true);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setPwError(msg ?? "Failed to update password.");
    } finally {
      setPwLoading(false);
    }
  }

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-brand-900 p-6 shadow-2xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-100">Account Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-slate-100"
            aria-label="Close"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Email (read-only) */}
        <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Email</p>
          <p className="mt-0.5 text-sm text-slate-300">{user?.email}</p>
        </div>

        {/* Update name */}
        <form onSubmit={handleNameSave} className="mb-6 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Display Name</p>
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setNameSuccess(false); setNameError(null); }}
            placeholder="Your name"
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/30"
          />
          {nameError && <p className="text-xs text-rose-400">{nameError}</p>}
          {nameSuccess && <p className="text-xs text-emerald-400">Name updated successfully.</p>}
          <button
            type="submit"
            disabled={nameLoading}
            className="w-full rounded-2xl bg-brand-500 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-brand-400 disabled:opacity-50"
          >
            {nameLoading ? "Saving…" : "Save Name"}
          </button>
        </form>

        <div className="mb-6 border-t border-white/10" />

        {/* Change password */}
        <form onSubmit={handlePasswordSave} className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Change Password</p>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => { setCurrentPassword(e.target.value); setPwSuccess(false); setPwError(null); }}
            placeholder="Current password"
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/30"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => { setNewPassword(e.target.value); setPwSuccess(false); setPwError(null); }}
            placeholder="New password (min 8 chars)"
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/30"
          />
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => { setConfirmPassword(e.target.value); setPwSuccess(false); setPwError(null); }}
            placeholder="Confirm new password"
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/30"
          />
          {pwError && <p className="text-xs text-rose-400">{pwError}</p>}
          {pwSuccess && <p className="text-xs text-emerald-400">Password changed successfully.</p>}
          <button
            type="submit"
            disabled={pwLoading}
            className="w-full rounded-2xl bg-brand-500 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-brand-400 disabled:opacity-50"
          >
            {pwLoading ? "Saving…" : "Change Password"}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}
