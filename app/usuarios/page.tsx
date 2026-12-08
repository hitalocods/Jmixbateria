'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Edit,
  Trash2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import UserModal from '@/components/UserModal';
import POSModal from '@/components/POSModal';
import { User } from '@/lib/db';
import { AppShell } from '@/components/ui/AppShell';
import { Card, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { TableContainer, TableHead, TableBody, TableRow, Th, Td } from '@/components/ui/Table';

export default function UsuariosPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<User | null>(null);
  const [isPOSOpen, setIsPOSOpen] = useState(false);

  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const fetchSessionAndUsers = async (force = false) => {
    setErrorMsg('');
    try {
      const fetchOpts: RequestInit | undefined = force ? { cache: 'no-store' } : undefined;
      const [resMe, resUsers] = await Promise.all([
        fetch('/api/auth/me', fetchOpts),
        fetch('/api/usuarios', fetchOpts),
      ]);

      if (resMe.ok) {
        const dataMe = await resMe.json();
        setSessionUser(dataMe.user || dataMe);
      }

      if (resUsers.ok) {
        const dataUsers = await resUsers.json();
        if (Array.isArray(dataUsers)) setUsers(dataUsers);
        else if (Array.isArray(dataUsers.users)) setUsers(dataUsers.users);
      } else if (resUsers.status !== 401) {
        setErrorMsg('Não foi possível carregar a lista de funcionários.');
      }
    } catch (err) {
      console.error('Erro ao carregar usuários:', err);
      setErrorMsg('Falha de conexão ao carregar usuários.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchSessionAndUsers(false);
  }, []);

  const handleOpenCreate = () => {
    setUserToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setUserToEdit(user);
    setIsModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    setDeleting(true);
    setDeleteError('');

    try {
      const res = await fetch(`/api/usuarios?id=${userToDelete.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao excluir funcionário');

      setUserToDelete(null);
      await fetchSessionAndUsers(true);
    } catch (err: any) {
      setDeleteError(err.message || 'Erro ao excluir.');
    } finally {
      setDeleting(false);
    }
  };

  const isAdmin = sessionUser?.role === 'ADMIN';

  const filteredUsers = useMemo(() => {
    const safeUsers = Array.isArray(users) ? users : [];
    const term = searchTerm.toLowerCase();
    return safeUsers.filter(
      (u) =>
        (u.nome && u.nome.toLowerCase().includes(term)) ||
        (u.email && u.email.toLowerCase().includes(term)) ||
        (u.matricula && u.matricula.toLowerCase().includes(term))
    );
  }, [users, searchTerm]);

  return (
    <>
      <AppShell
        title="Equipe & Usuários"
        icon={<Users className="h-[18px] w-[18px]" strokeWidth={1.75} />}
        user={sessionUser}
        onOpenPOS={() => setIsPOSOpen(true)}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:max-w-sm">
            <Input
              placeholder="Buscar por nome, e-mail ou matrícula..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
            />
          </div>

          {isAdmin && (
            <Button variant="primary" onClick={handleOpenCreate}>
              <UserPlus className="h-4 w-4" strokeWidth={2} />
              <span>Novo funcionário</span>
            </Button>
          )}
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-[14px] border border-negative/30 bg-negative/10 px-4 py-3 text-xs text-negative">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <Card padding="lg" className="text-center space-y-2">
            <p className="text-sm font-medium text-ink">Nenhum usuário encontrado</p>
            <p className="text-xs text-ink-secondary">
              Cadastre colaboradores ou ajuste o termo de busca.
            </p>
          </Card>
        ) : (
          <>
            <TableContainer className="hidden md:block">
              <TableHead>
                <tr>
                  <Th>Nome</Th>
                  <Th>E-mail</Th>
                  <Th>Matrícula</Th>
                  <Th>Perfil</Th>
                  <Th>Status</Th>
                  {isAdmin && <Th className="text-right">Ações</Th>}
                </tr>
              </TableHead>
              <TableBody>
                {filteredUsers.map((u) => (
                  <TableRow key={u.id}>
                    <Td className="font-medium text-ink">{u.nome}</Td>
                    <Td className="text-ink-secondary">{u.email}</Td>
                    <Td className="text-ink-secondary tabular-nums">{u.matricula}</Td>
                    <Td>
                      <Badge variant={u.role === 'ADMIN' ? 'lime' : 'neutral'}>
                        {u.role === 'ADMIN' ? 'Administrador' : 'Funcionário'}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge variant={u.ativo !== false ? 'success' : 'danger'}>
                        {u.ativo !== false ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </Td>
                    {isAdmin && (
                      <Td className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(u)}
                            title="Editar"
                          >
                            <Edit className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                          {u.email?.toLowerCase() !== 'admin@jmixbaterias.com.br' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setDeleteError('');
                                setUserToDelete(u);
                              }}
                              title="Excluir"
                              className="hover:text-negative"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          )}
                        </div>
                      </Td>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </TableContainer>

            {/* Mobile / Tablet pequeno Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
              {filteredUsers.map((u) => (
                <Card key={u.id} padding="sm" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{u.nome}</p>
                      <p className="truncate text-xs text-ink-secondary">{u.email}</p>
                    </div>
                    <Badge variant={u.ativo !== false ? 'success' : 'danger'}>
                      {u.ativo !== false ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-line">
                    <div className="flex items-center gap-2">
                      <Badge variant={u.role === 'ADMIN' ? 'lime' : 'neutral'}>
                        {u.role === 'ADMIN' ? 'Admin' : 'Funcionário'}
                      </Badge>
                      <span className="text-xs text-ink-secondary">{u.matricula}</span>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <Button variant="secondary" size="sm" onClick={() => handleOpenEdit(u)}>
                          <Edit className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                        {u.email?.toLowerCase() !== 'admin@jmixbaterias.com.br' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setDeleteError('');
                              setUserToDelete(u);
                            }}
                            className="text-negative"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </AppShell>

      <UserModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        userToEdit={userToEdit}
        onSaved={() => void fetchSessionAndUsers(true)}
      />

      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[20px] border border-line bg-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-negative/10 text-negative">
                <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink">Excluir funcionário</h3>
                <p className="text-xs text-ink-secondary">Esta ação não pode ser desfeita.</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-ink-secondary">
              Tem certeza que deseja remover <strong className="text-ink">{userToDelete.nome}</strong> ({userToDelete.email})?
            </p>

            {deleteError && (
              <div className="rounded-[12px] border border-negative/30 bg-negative/10 p-3 text-xs text-negative">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setUserToDelete(null)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => void handleDeleteConfirm()}
                disabled={deleting}
              >
                {deleting ? 'Excluindo...' : 'Sim, excluir'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <POSModal
        isOpen={isPOSOpen}
        onClose={() => setIsPOSOpen(false)}
        usuario={sessionUser}
      />
    </>
  );
}
