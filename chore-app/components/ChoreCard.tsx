'use client';

import { ChoreWithCompletion } from '@/lib/db';

interface Props {
  chore: ChoreWithCompletion;
  date: string;
  isOverdue?: boolean;
  onToggle: (choreId: number, date: string) => void;
  loading?: boolean;
}

export default function ChoreCard({ chore, date, isOverdue, onToggle, loading }: Props) {
  const isDone = !!chore.completed_at;

  return (
    <div
      className={`
        flex items-center gap-4 p-4 rounded-lg border transition-all
        ${isDone ? 'bg-gray-50 border-gray-200 opacity-60' : ''}
        ${isOverdue && !isDone ? 'bg-red-50 border-red-200' : ''}
        ${!isDone && !isOverdue ? 'bg-white border-gray-200 hover:border-blue-300' : ''}
      `}
    >
      <button
        onClick={() => onToggle(chore.id, date)}
        disabled={loading}
        className={`
          flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors
          ${isDone ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 hover:border-green-400'}
          ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        title={isDone ? 'Mark as undone' : 'Mark as done'}
      >
        {isDone && (
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <p className={`font-medium text-gray-900 ${isDone ? 'line-through text-gray-400' : ''}`}>
          {chore.title}
        </p>
        {chore.description && (
          <p className="text-sm text-gray-500 mt-0.5 truncate">{chore.description}</p>
        )}
      </div>

      <div className="flex-shrink-0 text-right">
        {chore.assigned_display_name ? (
          <span className="text-sm text-gray-500">{chore.assigned_display_name}</span>
        ) : (
          <span className="text-sm text-gray-400 italic">Unassigned</span>
        )}
        {isDone && chore.completed_by_display_name && (
          <p className="text-xs text-green-600 mt-0.5">
            Done by {chore.completed_by_display_name}
          </p>
        )}
        {isOverdue && !isDone && (
          <span className="text-xs text-red-500 font-medium mt-0.5 block">Overdue</span>
        )}
      </div>
    </div>
  );
}
