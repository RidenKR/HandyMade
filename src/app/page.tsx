'use client';

import { useEffect, useState } from 'react';

interface PlayerStat {
  baseHandicap: number;
  titleWins: number;
  nonTitleWins: number;
  currentHandicap: number;
}

interface Round {
  id: number;
  playDate: string;
  courseName: string;
  scores: { playerName: string; score: number }[];
}

export default function Home() {
  const [handicaps, setHandicaps] = useState<Record<string, PlayerStat>>({});
  const [rounds, setRounds] = useState<Round[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [handiRes, roundRes] = await Promise.all([
          fetch('/api/handicaps'),
          fetch('/api/rounds')
        ]);
        const handiData = await handiRes.json();
        const roundData = await roundRes.json();

        if (handiData.success) setHandicaps(handiData.data);
        if (roundData.success) setRounds(roundData.data.slice(0, 10)); // 최근 10개만
      } catch (error) {
        console.error('데이터 로드 실패:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-[#0f172a] text-white">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#0f172a] text-slate-200 p-4 md:p-8 font-sans">
      <div className="max-w-md mx-auto space-y-8">
        {/* Header */}
        <header className="text-center py-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            HandyMade
          </h1>
          <p className="text-slate-400 text-sm mt-2">골프 핸디캡 관리 매니저</p>
        </header>

        {/* Handicaps Grid */}
        <section>
          <h2 className="text-lg font-semibold mb-4 px-1 flex justify-between items-center">
            실시간 핸디캡
            <span className="text-xs font-normal text-slate-500">정상/논타이틀 승리 반영</span>
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {Object.entries(handicaps).map(([name, stat]) => (
              <div key={name} className="bg-slate-800/50 backdrop-blur-md rounded-2xl p-4 border border-slate-700/50 hover:border-cyan-500/50 transition-all duration-300">
                <p className="text-xs text-slate-500 mb-1">{name}</p>
                <p className="text-2xl font-bold text-white">+{stat.currentHandicap}</p>
                <div className="flex justify-between mt-2 text-[10px] text-slate-400 border-t border-slate-700/50 pt-2">
                  <span>정상: {stat.titleWins}</span>
                  <span>논타: {stat.nonTitleWins}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Actions */}
        <section className="flex gap-2">
          <button className="flex-1 py-4 bg-gradient-to-br from-cyan-600 to-blue-700 rounded-2xl font-bold text-white shadow-lg active:scale-95 transition-transform">
            새 게임 등록
          </button>
        </section>

        {/* Recent Rounds */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold px-1">최근 라운드</h2>
          {rounds.map(round => (
            <div key={round.id} className="bg-slate-800/30 rounded-2xl p-4 border border-slate-700/30">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-slate-100">{round.courseName}</h3>
                  <p className="text-xs text-slate-500">{round.playDate}</p>
                </div>
                <span className="px-2 py-1 bg-slate-700 rounded text-[10px] text-slate-300">
                  {round.scores.length}인 플레이
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {round.scores.map(s => (
                  <div key={s.playerName} className="flex justify-between items-center bg-slate-900/50 p-2 rounded-lg">
                    <span className="text-xs text-slate-400">{s.playerName}</span>
                    <span className="text-sm font-semibold text-cyan-400">{s.score}타</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
