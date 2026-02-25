'use client';

import { useState, useEffect } from 'react';
import AddChoreModal from '@/components/AddChoreModal';
import ManageUsersPanel from '@/components/ManageUsersPanel';
import { format } from 'date-fns';

interface Chore {
  id: number;
  title: string;
  description: string | null;
  assigned_user_id: number | null;
  start_date: string;
  end_date: string | null;
  active: number;
  assigned_display_name: string | null;
}

interface User {
  id: number;
  display_name: string;
}

export default function AdminPanel() {
  const [tab, setTab] = useState<'chores' | 'users'>('chores');
  const [chores, setChores] = useState<Chore[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddChore, setShowAddChore] = useState(false);
  const [editingChore, setEditingChore] = useState<Chore | null>(null);

  const fetchChores = async () => {
    setLoading(true);
    const [choresRes, usersRes] = await Promise.all([
      fetch('/api/chores'),
      fetch('/api/users?active=true'),
    ]);
    setChores(await choresRes.json());
    setUsers(await usersRes.json());
    setLoading(false);
  };

  useEffect(() => { fetchChores(); }, []);

  const toggleActive = async (chore: Chore) => {
    await fetch(`/api/chores/${chore.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !chore.active }),
    });
    fetchChores();
  };

  const handleDelete = async (chore: Chore) => {
    if (!confirm(`Delete chore "${chore.title}"? This cannot be undone.`)) return;
    await fetch(`/api/chores/${chore.id}`, { method: 'DELETE' });
    fetchChores();
  };

  const handleAssignChange = async (chore: Chore, userId: string) => {
    await fetch(`/api/chores/${chore.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assigned_user_id: userId ? Number(userId) : null }),
    });
    fetchChores();
  };

  return (
    <div>
      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setTab('chores')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === 'chores'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Chores
        </button>
        <button
          onClick={() => setTab('users')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === 'users'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Team Members
        </button>
      </div>

      {tab === 'chores' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">All Chores</h2>
            <button
              onClick={() => setShowAddChore(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
            >
              Add Chore
            </button>
          </div>

          {loading ? (
            <p className="text-gray-400 text-center py-8">Loading...</p>
          ) : (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Title</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Assigned to</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Start</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">End</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {chores.map((chore) => (
                    <tr key={chore.id} className={!chore.active ? 'opacity-50' : ''}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{chore.title}</p>
                        {chore.description && (
                          <p className="text-xs text-gray-400 mt-0.5">{chore.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={chore.assigned_user_id ?? ''}
                          onChange={(e) => handleAssignChange(chore, e.target.value)}
                          className="border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="">Unassigned</option>
                          {users.map((u) => (
                            <option key={u.id} value={u.id}>{u.display_name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {format(new Date(chore.start_date + 'T00:00:00'), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {chore.end_date
                          ? format(new Date(chore.end_date + 'T00:00:00'), 'MMM d, yyyy')
                          : <span className="text-gray-300">Ongoing</span>}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleActive(chore)}
                          className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            chore.active
                              ? 'bg-green-100 text-green-700 hover:bg-red-100 hover:text-red-700'
                              : 'bg-red-100 text-red-600 hover:bg-green-100 hover:text-green-700'
                          }`}
                        >
                          {chore.active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDelete(chore)}
                          className="text-gray-400 hover:text-red-600 transition-colors text-xs"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {chores.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-gray-400">
                        No chores yet. Click "Add Chore" to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'users' && <ManageUsersPanel />}

      {showAddChore && (
        <AddChoreModal
          onClose={() => setShowAddChore(false)}
          onCreated={fetchChores}
        />
      )}
    </div>
  );
}
