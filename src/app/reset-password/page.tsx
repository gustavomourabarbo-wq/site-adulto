"use client";

import { useState } from "react";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setMessage(data.message || data.error);
    if (data.devResetToken) setDevToken(data.devResetToken);
  }

  async function confirmReset(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    });
    const data = await res.json();
    setMessage(data.message || data.error);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-white/10 bg-[#111116] p-8">
        <h1 className="font-serif text-2xl font-semibold text-white">Recuperar Senha</h1>
        <form onSubmit={requestReset} className="mt-5 space-y-3">
          <input
            type="email"
            required
            placeholder="Seu e-mail cadastrado"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white"
          />
          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white"
          >
            Solicitar token de recuperação
          </button>
        </form>

        {devToken && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-xs text-amber-200">
            Token (ambiente dev): <code className="break-all">{devToken}</code>
          </div>
        )}

        <form onSubmit={confirmReset} className="mt-6 space-y-3 border-t border-white/10 pt-6">
          <input
            type="text"
            required
            placeholder="Cole o token recebido"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Nova senha (mín. 8 caracteres)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white"
          />
          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-white"
          >
            Redefinir senha
          </button>
        </form>

        {message && <p className="mt-4 text-xs text-zinc-300">{message}</p>}
      </div>
    </div>
  );
}
