'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Lock, Mail, AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !senha) {
      setErrorMsg('Por favor, informe o e-mail e a senha.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Credenciais inválidas.');
      }

      router.push('/');
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao realizar login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-page p-4 text-ink">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md space-y-5">
        <Card padding="lg" className="space-y-6">
          <div className="text-center space-y-3">
            <div className="mx-auto relative h-14 w-14 overflow-hidden rounded-[16px] border border-line bg-subtle p-2">
              <Image
                src="/logo.png"
                alt="JMix Baterias 24h"
                fill
                sizes="56px"
                className="object-contain"
                priority
              />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-ink">JMix Baterias 24h</h1>
              <p className="text-xs text-ink-secondary mt-1">
                Acesso ao painel de estoque e balcão
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2.5 rounded-[12px] border border-negative/30 bg-negative/10 p-3 text-xs text-negative">
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="E-mail de acesso"
              type="email"
              placeholder="seuemail@jmixbaterias.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />}
              required
            />

            <Input
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" strokeWidth={1.75} />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                  title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              }
              required
            />

            <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full">
              <span>{loading ? 'Entrando...' : 'Entrar no sistema'}</span>
              {!loading && <ArrowRight className="h-4 w-4" strokeWidth={2} />}
            </Button>
          </form>
        </Card>

        <p className="text-center text-xs text-ink-secondary">
          JMix Baterias 24h · Sistema de gestão interno
        </p>
      </div>
    </div>
  );
}
