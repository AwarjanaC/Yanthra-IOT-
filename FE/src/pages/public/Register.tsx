import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import api from "../../lib/api";
import { useAuthStore } from "../../store/useAuthStore";

const registerSchema = z.object({
  name: z.string().min(2, "Full name must be at least 2 characters."),
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function Register() {
  const [apiError, setApiError] = useState<string | null>(null);
  const setUser = useAuthStore((state) => state.setUser);
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: "onBlur",
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError(null);
    try {
      const response = await api.post("/auth/register", values);
      setUser(response.data);
      navigate("/tutorials");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setApiError(error.response?.data?.error ?? "Registration failed.");
      } else {
        setApiError("Registration failed.");
      }
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold text-slate-100">Register</h1>
        <p className="text-slate-300">
          Create your account to join communities and request hardware.
        </p>
      </header>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl shadow-slate-950/40 backdrop-blur">
          <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
            {apiError ? (
              <p className="text-sm text-rose-200">{apiError}</p>
            ) : null}
            <div className="space-y-2">
              <label
                className="text-sm font-semibold text-slate-100"
                htmlFor="register-name"
              >
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                placeholder="Your name"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-rose-200">{errors.name.message}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <label
                className="text-sm font-semibold text-slate-100"
                htmlFor="register-email"
              >
                Email
              </label>
              <input
                id="register-email"
                type="email"
                placeholder="you@yanthra.com"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-xs text-rose-200">{errors.email.message}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <label
                className="text-sm font-semibold text-slate-100"
                htmlFor="register-password"
              >
                Password
              </label>
              <input
                id="register-password"
                type="password"
                placeholder="Create a password"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              {errors.password ? (
                <p className="text-xs text-rose-200">
                  {errors.password.message}
                </p>
              ) : null}
            </div>
            <button
              type="submit"
              className="w-full rounded-2xl bg-brand-500 px-4 py-3 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isSubmitting}
            >
              Create account
            </button>
          </form>
        </div>
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-brand-800/70 via-brand-700/60 to-brand-900/80 p-8">
          <h2 className="text-2xl font-semibold text-slate-100">Get started</h2>
          <p className="mt-3 text-slate-200/80">
            Join Yanthra to access tutorials, track progress, and request
            hardware for your next build.
          </p>
          <div className="mt-6 space-y-3 text-sm text-slate-200/80">
            <p>Already have an account? Sign in to continue.</p>
            <p>Community access unlocks after your first login.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
