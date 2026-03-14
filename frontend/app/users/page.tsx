'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/components/AuthProvider';
import { User } from '@/lib/authService';
import { Trash2, ShieldCheck, UserPlus, X } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    name: '',
    password: '',
    role: 'STAF' as 'ADMIN' | 'SEKRE' | 'STAF',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [pendingRoleUpdate, setPendingRoleUpdate] = useState<{ userId: number, newRole: string } | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/users`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch users');
      const data = await response.json();
      setUsers(data.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error loading users');
    } finally {
      setLoading(false);
    }
  };

  const createUser = async () => {
    setFormError(null);
    setIsSubmitting(true);

    // Validation
    if (!formData.username || !formData.name || !formData.password) {
      setFormError('Semua field wajib diisi');
      setIsSubmitting(false);
      return;
    }

    if (formData.password.length < 6) {
      setFormError('Password minimal 6 karakter');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create user');
      }

      // Reset form and close modal
      setFormData({
        username: '',
        name: '',
        password: '',
        role: 'STAF',
      });
      setIsModalOpen(false);
      
      // Refresh user list
      fetchUsers();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to create user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateUserRole = (userId: number, newRole: string) => {
    setPendingRoleUpdate({ userId, newRole });
    setIsConfirmModalOpen(true);
  };

  const confirmUpdateRole = async () => {
    if (!pendingRoleUpdate) return;
    
    setIsSubmitting(true);
    const { userId, newRole } = pendingRoleUpdate;

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ role: newRole }),
      });

      if (!response.ok) throw new Error('Failed to update role');
      
      fetchUsers();
      setIsConfirmModalOpen(false);
      setPendingRoleUpdate(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update role');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteUser = async (userId: number) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Failed to delete user');
      
      fetchUsers();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'SEKRE': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'STAF': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-12 font-sans">
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-slate-900 text-white shadow-lg p-8">
           <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-white/10 backdrop-blur-sm rounded-lg">
                      <ShieldCheck className="w-6 h-6 text-emerald-400" />
                    </div>
                    <span className="px-3 py-1 bg-emerald-500/20 backdrop-blur-md rounded-full text-xs font-semibold border border-emerald-400/30 text-emerald-300">
                      Sistem Admin
                    </span>
                 </div>
                 <h1 className="text-3xl font-bold tracking-tight text-white">Manajemen Pengguna</h1>
                 <p className="text-slate-400 max-w-lg">Atur hak akses dan peran pengguna aplikasi Arsana.</p>
              </div>

              {/* Add User Button */}
              <button
                onClick={() => setIsModalOpen(true)}
                className="group flex items-center gap-3 px-6 py-3.5 bg-emerald-600 text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl hover:bg-emerald-700 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <UserPlus className="w-4 h-4 text-white" />
                </div>
                <span>Tambah Pengguna</span>
              </button>
           </div>
           
           {/* Decorative circles */}
           <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
           <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {loading ? (
             <div className="flex flex-col items-center justify-center py-20">
               <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
             </div>
          ) : error ? (
            <div className="p-8 text-center text-red-600 font-medium">
              {error}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 font-bold text-xs text-slate-500 uppercase tracking-wider">Pengguna</th>
                  <th className="px-6 py-4 font-bold text-xs text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-4 font-bold text-xs text-slate-500 uppercase tracking-wider">Terdaftar</th>
                  <th className="px-6 py-4 font-bold text-xs text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold border border-white shadow-sm">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                          <p className="text-xs text-slate-500">@{user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getRoleBadge(user.role || 'STAF')}`}>
                        {user.role || 'STAF'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                       <div className="flex items-center justify-end gap-2">
                        {user.id !== currentUser?.id && (
                          <>
                           {user.role === 'ADMIN' ? (
                             <span className="text-xs font-bold text-slate-500 px-2 py-1 bg-slate-100 rounded border border-slate-200 cursor-not-allowed" title="Tidak dapat mengubah role sesama Admin">
                               {user.role}
                             </span>
                           ) : (
                             <select
                               value={user.role || 'STAF'}
                               onChange={(e) => updateUserRole(user.id, e.target.value)}
                               className="text-xs border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:border-blue-500 text-slate-900"
                             >
                               <option value="ADMIN">ADMIN</option>
                               <option value="SEKRE">SEKRE</option>
                               <option value="STAF">STAF</option>
                             </select>
                           )}

                            <button
                              onClick={() => deleteUser(user.id)}
                              className={`p-1.5 rounded transition-colors ${
                                user.role === 'ADMIN' 
                                  ? 'text-slate-300 cursor-not-allowed' 
                                  : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                              }`}
                              title={user.role === 'ADMIN' ? "Tidak dapat menghapus sesama Admin" : "Hapus Pengguna"}
                              disabled={user.role === 'ADMIN'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {user.id === currentUser?.id && (
                           <span className="text-xs text-slate-400 italic">Akun Anda</span>
                        )}
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            {/* Modal Header */}
            <div className="bg-emerald-600 text-white p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold">Tambah Pengguna Baru</h2>
                </div>
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setFormError(null);
                    setFormData({ username: '', name: '', password: '', role: 'STAF' });
                  }}
                  className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 placeholder:text-slate-400"
                  placeholder="username"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Nama Lengkap <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 placeholder:text-slate-400"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 placeholder:text-slate-400"
                  placeholder="Minimal 6 karakter"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Role <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as 'ADMIN' | 'SEKRE' | 'STAF' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900"
                >
                  <option value="STAF">STAF - Hanya Baca</option>
                  <option value="SEKRE">SEKRE - Kelola Surat</option>
                  <option value="ADMIN">ADMIN - Akses Penuh</option>
                </select>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 bg-gray-50 flex gap-3 justify-end">
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setFormError(null);
                  setFormData({ username: '', name: '', password: '', role: 'STAF' });
                }}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={isSubmitting}
              >
                Batal
              </button>
              <button
                onClick={createUser}
                disabled={isSubmitting}
                className="px-6 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Membuat...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Tambah Pengguna</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Confirmation Modal */}
      {isConfirmModalOpen && pendingRoleUpdate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="p-6 text-center space-y-4">
              <div className="mx-auto w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Konfirmasi Perubahan Role</h3>
                <p className="text-sm text-slate-500 mt-2">
                  Apakah Anda yakin ingin mengubah role pengguna ini menjadi <span className="font-bold text-slate-900">{pendingRoleUpdate.newRole}</span>?
                </p>
              </div>
            </div>
            <div className="p-6 bg-gray-50 flex gap-3 justify-center">
              <button
                onClick={() => {
                  setIsConfirmModalOpen(false);
                  setPendingRoleUpdate(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={isSubmitting}
              >
                Batal
              </button>
              <button
                onClick={confirmUpdateRole}
                disabled={isSubmitting}
                className="px-6 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <span>Ya, Ubah</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
