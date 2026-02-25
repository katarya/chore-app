'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, addDays, subDays, isToday, isBefore, startOfDay } from 'date-fns';
import ChoreCard from './ChoreCard';
import { ChoreWithCompletion } from '@/lib/db';

export default function DailyView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [chores, setChores] = useState<ChoreWithCompletion[]>([]);
  const [overdueChores, setOverdueChores] = useState<{ date: string; chore: ChoreWithCompletion }[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const dateStr = format(currentDate, 'yyyy-MM-dd');

  const fetchChores = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/chores?date=${dateStr}`);
      const data = await res.json();
      setChores(data);
    } finally {
      setLoading(false);
    }
  }, [dateStr]);

  const fetchOverdue = useCallback(async () => {
    if (!isToday(currentDate)) {
      setOverdueChores([]);
      return;
    }
    const results: { date: string; chore: ChoreWithCompletion }[] = [];
    const today = startOfDay(new Date());

    for (let i = 1; i <= 7; i++) {
      const pastDate = subDays(today, i);
      const pastStr = format(pastDate, 'yyyy-MM-dd');
      const res = await fetch(`/api/chores?date=${pastStr}`);
      const dayChores: ChoreWithCompletion[] = await res.json();
      const missed = dayChores.filter((c) => !c.completed_at);
      missed.forEach((c) => results.push({ date: pastStr, chore: c }));
    }
    setOverdueChores(results);
  }, [currentDate]);

  useEffect(() => {
    fetchChores();
    fetchOverdue();
  }, [fetchChores, fetchOverdue]);

  const handleToggle = async (choreId: number, date: string) => {
    const key = `${choreId}-${date}`;
    setTogglingId(key);
    try {
      await fetch(`/api/chores/${choreId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date }),
      });
      // Refetch both
      await fetchChores();
      if (isToday(currentDate)) await fetchOverdue();
    } finally {
      setTogglingId(null);
    }
  };

  const pendingChores = chores.filter((c) => !c.completed_at);
  const doneChores = chores.filter((c) => c.completed_at);
  const isPast = isBefore(startOfDay(currentDate), startOfDay(new Date()));

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Date navigation */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={() => setCurrentDate((d) => subDays(d, 1))}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">
            {isToday(currentDate) ? 'Today' : format(currentDate, 'EEEE')}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{format(currentDate, 'MMMM d, yyyy')}</p>
        </div>

        <button
          onClick={() => setCurrentDate((d) => addDays(d, 1))}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Jump to today */}
      {!isToday(currentDate) && (
        <div className="text-center mb-4">
          <button
            onClick={() => setCurrentDate(new Date())}
            className="text-sm text-blue-600 hover:underline"
          >
            Jump to today
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : (
        <>
          {/* Overdue section — only on today's view */}
          {isToday(currentDate) && overdueChores.length > 0 && (
            <section className="mb-8">
              <h2 className="text-sm font-semibold text-red-600 uppercase tracking-wide mb-3">
                Overdue ({overdueChores.length})
              </h2>
              <div className="space-y-2">
                {overdueChores.map(({ date, chore }) => (
                  <div key={`${chore.id}-${date}`}>
                    <p className="text-xs text-gray-400 mb-1 ml-1">{format(new Date(date + 'T00:00:00'), 'MMM d')}</p>
                    <ChoreCard
                      chore={chore}
                      date={date}
                      isOverdue
                      onToggle={handleToggle}
                      loading={togglingId === `${chore.id}-${date}`}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Today's pending */}
          <section className="mb-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              {isPast ? 'Chores' : 'Pending'}
              {pendingChores.length > 0 && ` (${pendingChores.length})`}
            </h2>
            {pendingChores.length === 0 ? (
              <p className="text-gray-400 text-center py-8">
                {doneChores.length > 0 ? 'All chores completed!' : 'No chores for this day.'}
              </p>
            ) : (
              <div className="space-y-2">
                {pendingChores.map((chore) => (
                  <ChoreCard
                    key={chore.id}
                    chore={chore}
                    date={dateStr}
                    onToggle={handleToggle}
                    loading={togglingId === `${chore.id}-${dateStr}`}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Done chores */}
          {doneChores.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Completed ({doneChores.length})
              </h2>
              <div className="space-y-2">
                {doneChores.map((chore) => (
                  <ChoreCard
                    key={chore.id}
                    chore={chore}
                    date={dateStr}
                    onToggle={handleToggle}
                    loading={togglingId === `${chore.id}-${dateStr}`}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
