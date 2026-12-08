'use client';

import React, { useState, useEffect } from 'react';
import { X, UserPlus, AlertCircle } from 'lucide-react';
import { User, Role } from '@/lib/db';
import { Button } from './ui/Button';
import { Input, Select } from './ui/Input';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  userToEdit?: User | null;
  onSaved: () => void;
}

export default function UserModal({
  isOpen,
  onClose,
  userToEdit,
  onSaved,
}: UserModalProps) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [matricula, setMatricula] = useState('');
  const [senha, setSenha] = useState('');
  const [role, setRole] = useState<Role>('FUNCIONARIO');
  const [ativo, setAtivo] = useState<boolean>(true);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (userToEdit) {
      setNome(userToEdit.nome || '');
      setEmail(userToEdit.email || '');
      setMatricula(userToEdit.matricula || '');
      setSenha('');
      setRole(userToEdit.role || 'FUNCIONARIO');
      setAtivo(userToEdit.ativo !== false);
    } else {
      setNome('');
      setEmail('');
      setMatricula('');
      setSenha('123456');
      setRole('FUNCIONARIO');
      setAtivo(true);
    }
    setErrorMsg('');
  }, [userToEdit, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome || !email || !matricula) {
      setErrorMsg('Preencha o Nome, E-mail e a Matrícula/Código do funcionário.');
      return;
    }

    if (!userToEdit && (!senha || senha.length < 4)) {
      setErrorMsg('Informe uma senha válida com pelo menos 4 caracteres.');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      const payload: any = {
        id: userToEdit?.id,
        nome,
        email,
        matricula,
        role,
        ativo,
      };

      if (senha && senha.trim().length > 0) {
        payload.senha = senha;
      }

      const url = '/api/usuarios';
      const method = userToEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar funcionário');

      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro inesperado.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-md overflow-hidden rounded-[20px] border border-line bg-card p-6 text-ink shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-limebrand-soft text-limebrand-fg dark:text-limebrand">
              <UserPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                {userToEdit ? 'Editar funcionário' : 'Novo funcionário'}
              </h2>
              <p className="text-xs text-ink-secondary">
                Configure os acessos ao sistema de vendas.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-[12px] border border-negative/30 bg-negative/10 p-3 text-xs text-negative">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nome completo *"
            placeholder="Ex: Carlos Eduardo (Balcão)"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
          />

          <Input
            label="E-mail *"
            type="email"
            placeholder="nome@jmixbaterias.com.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Matrícula *"
              placeholder="FUN003"
              value={matricula}
              onChange={(e) => setMatricula(e.target.value)}
              required
            />

            <Select
              label="Perfil"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              <option value="FUNCIONARIO">Funcionário</option>
              <option value="ADMIN">Administrador</option>
            </Select>
          </div>

          <Input
            label={userToEdit ? 'Nova senha (deixe vazio para manter)' : 'Senha inicial *'}
            type="password"
            placeholder="••••••"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required={!userToEdit}
          />

          <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-[#9BE564]"
            />
            <span>Conta ativa para login</span>
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Salvando...' : userToEdit ? 'Salvar alterações' : 'Criar funcionário'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
