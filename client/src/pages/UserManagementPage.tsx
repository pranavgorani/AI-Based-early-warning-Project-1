import React, { useEffect, useState } from 'react';
import { User } from '../types';
import {
  Users,
  Shield,
  MapPin,
  Search,
  Lock,
  RefreshCw,
  Info
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const UserManagementPage: React.FC = () => {
  const { user: currentUser, token } = useAuth();
  const isAuthenticated = Boolean(currentUser && token);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.getUsers();
      setUsers(list);
    } catch (err: any) {
      setError(
        err?.message ||
          'Directory access requires an authenticated Super Admin or District Administration session.'
      );
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchUsers();
    } else {
      setUsers([]);
      setError('Sign in with an elevated sandbox profile (Super Admin or District Administration) on the Login page to inspect the user directory.');
    }
  }, [isAuthenticated, currentUser?.role]);

  const filtered = users.filter(u => {
    const matchSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.district.toLowerCase().includes(searchTerm.toLowerCase());
    const matchRole = roleFilter === 'All' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-[#F5F8FC] min-h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14243A] font-display flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-white border border-[#DCE5EF] text-[#2563EB] shadow-sm">
              <Users className="w-5 h-5" />
            </span>
            Access Directory &amp; Role Matrix
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Server-verified RBAC accounts across Super Admin, District Administration, Field Official, and Citizen roles.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-white hover:bg-[#EEF4FA] text-[#14243A] border border-[#DCE5EF] text-xs font-semibold flex items-center gap-2 transition-colors shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 text-[#2563EB] ${loading ? 'animate-spin' : ''}`} />
          Refresh Directory
        </button>
      </div>

      {/* RBAC Enforcement Notice */}
      <div className="bg-[#EEF4FA] border border-[#DCE5EF] rounded-2xl p-4 flex items-start gap-3 text-xs text-[#64748B]">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#14243A]">Security Policy:</strong> User directories are protected by server-side Bearer token verification (`GET /api/users`). Client-side role switching has been disabled; accounts are research sandbox profiles or registered test accounts.
        </div>
      </div>

      {error ? (
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-8 text-center space-y-3 shadow-sm">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-600">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[#14243A] font-display">Protected Directory</h3>
          <p className="text-xs text-[#64748B] max-w-md mx-auto leading-relaxed">{error}</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, email, district..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-[#DCE5EF] rounded-xl py-2 pl-9 pr-3 text-xs text-[#14243A] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB] shadow-sm"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {['All', 'Super Admin', 'District Administration', 'Field Official', 'Citizen'].map(role => (
                <button
                  key={role}
                  onClick={() => setRoleFilter(role)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                    roleFilter === role
                      ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                      : 'bg-white text-[#64748B] hover:text-[#14243A] border-[#DCE5EF]'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#DCE5EF] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EEF4FA]/60 text-[#64748B] border-b border-[#DCE5EF]">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">User</th>
                    <th className="py-3.5 px-4 font-semibold">Verified Role</th>
                    <th className="py-3.5 px-4 font-semibold">Jurisdiction</th>
                    <th className="py-3.5 px-4 font-semibold">Profile Type</th>
                    <th className="py-3.5 px-4 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5EF] text-[#14243A]">
                  {filtered.map(u => (
                    <tr key={u.id} className="hover:bg-[#F5F8FC]">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#14243A]">{u.name}</p>
                        <p className="text-[11px] text-[#64748B] font-mono">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#2563EB] border border-blue-200">
                          <Shield className="w-3 h-3" /> {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="flex items-center gap-1 text-[#64748B]">
                          <MapPin className="w-3.5 h-3.5 text-[#089DAD]" /> {u.district}, {u.state}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#EEF4FA] border border-[#DCE5EF] text-[#14243A]">
                          {u.isDemoAccount ? 'Demo Sandbox' : 'Registered'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#64748B]">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#64748B]">
                        {loading ? 'Loading directory...' : 'No matching users found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
