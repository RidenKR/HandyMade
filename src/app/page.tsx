'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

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
  const [roundWinners, setRoundWinners] = useState<Record<number, string[]>>({});
  const [roundHandicaps, setRoundHandicaps] = useState<Record<number, Record<string, { start: number, diff: number }>>>({});
  const [manualWinners, setManualWinners] = useState<Record<number, string | null>>({});
  const [rounds, setRounds] = useState<Round[]>([]);
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 새 게임 폼 상태
  const [formData, setFormData] = useState({
    playDate: new Date().toISOString().split('T')[0],
    courseName: '',
    scores: [] as { playerName: string, score: string }[]
  });

  const fetchData = async () => {
    try {
      const [handiRes, roundRes, playerRes] = await Promise.all([
        fetch('/api/handicaps'),
        fetch('/api/rounds'),
        fetch('/api/players')
      ]);
      const handiData = await handiRes.json();
      const roundData = await roundRes.json();
      const playerData = await playerRes.json();

      if (handiData.success) {
        setHandicaps(handiData.data.playerStats);
        setRoundWinners(handiData.data.roundWinners);
        setRoundHandicaps(handiData.data.roundHandicaps || {});
        setManualWinners(handiData.data.manualWinners);
      }
      if (roundData.success) setRounds(roundData.data.slice(0, 10));
      if (playerData.success) {
        setAllPlayers(playerData.data);
        setFormData(prev => ({
          ...prev,
          scores: playerData.data.map((p: any) => ({ playerName: p.name, score: '' }))
        }));
      }
    } catch (error) {
      console.error('데이터 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSelectWinner = async (roundId: number, playerName: string) => {
    try {
      const res = await fetch('/api/rounds', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roundId, playerName })
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      } else {
        alert('우승자 지정 실패: ' + data.error);
      }
    } catch (err) {
      alert('오류가 발생했습니다.');
    }
  };

  const handleDeleteRound = async (roundId: number) => {
    if (!confirm('이 라운드 기록을 정말 삭제하시겠습니까?\n삭제된 기록은 복구할 수 없으며 핸디캡이 재계산됩니다.')) return;

    try {
      const res = await fetch(`/api/rounds?roundId=${roundId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      } else {
        alert('삭제 실패: ' + data.error);
      }
    } catch (err) {
      alert('오류가 발생했습니다.');
    }
  };

  const handleAddGame = async (e: React.FormEvent) => {
    e.preventDefault();

    // 점수가 입력된 플레이어만 필터링
    const activeScores = formData.scores
      .filter(s => s.score !== '')
      .map(s => ({ playerName: s.playerName, score: parseInt(s.score) }));

    if (activeScores.length < 2) {
      alert('최소 2명 이상의 점수를 입력해야 합니다.');
      return;
    }

    try {
      const res = await fetch('/api/rounds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playDate: formData.playDate,
          courseName: formData.courseName,
          scores: activeScores
        })
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setFormData(prev => ({
          ...prev,
          courseName: '',
          scores: allPlayers.map((p: any) => ({ playerName: p.name, score: '' }))
        }));
        fetchData();
      } else {
        alert('등록 실패: ' + data.error);
      }
    } catch (err) {
      alert('오류가 발생했습니다.');
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-[#0f172a] text-white">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#020617] text-slate-100 p-4 md:p-8 font-sans">
      <div className="max-w-md mx-auto space-y-10 pb-12">
        {/* Header */}
        <header className="relative text-center py-8">
          <div className="absolute right-0 top-1/2 -translate-y-1/2">
            <Link href="/settings" className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5 inline-block">
              <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            </Link>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight title-gradient">
            HandyMade
          </h1>
          <p className="text-slate-400 text-sm mt-3 font-medium">실시간 골프 핸디캡 매니저</p>
        </header>

        {/* Handicaps Grid */}
        <section>
          <div className="flex justify-between items-end mb-5 px-1">
            <h2 className="text-xl font-bold text-white tracking-tight">플레이어 핸디캡</h2>
            <span className="text-[10px] uppercase font-bold text-cyan-500 bg-cyan-500/10 px-2 py-1 rounded">LIVE</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {Object.entries(handicaps).map(([name, stat]) => (
              <div key={name} className="glass rounded-2xl p-6 hover:border-cyan-500/30 transition-all duration-300">
                <p className="text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">{name}</p>
                <div className="flex items-baseline gap-1 mb-5">
                  <span className="text-3xl font-black text-white">+{stat.currentHandicap}</span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">HDCP</span>
                </div>
                <div className="flex gap-4 pt-4 border-t border-white/5">
                  <div className="flex-1">
                    <span className="block text-[9px] text-slate-500 font-bold uppercase mb-0.5">정상</span>
                    <span className="text-sm font-bold text-slate-300">{stat.titleWins}회</span>
                  </div>
                  <div className="flex-1 border-l border-white/5 pl-4">
                    <span className="block text-[9px] text-slate-500 font-bold uppercase mb-0.5">논타이틀</span>
                    <span className="text-sm font-bold text-slate-300">{stat.nonTitleWins}회</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Actions */}
        <section className="pt-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full py-4.5 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-bold text-white shadow-lg shadow-cyan-900/20 active:scale-[0.98] transition-all text-base tracking-tight"
          >
            새 게임 결과 등록
          </button>
        </section>

        {/* Recent Rounds */}
        <section className="space-y-6 pt-4">
          <div className="flex justify-between items-center px-1">
            <h2 className="text-xl font-bold text-white tracking-tight">최근 라운드 기록</h2>
            <button className="text-xs text-cyan-500 font-bold hover:underline">전체보기</button>
          </div>
          <div className="space-y-4">
            {rounds.map(round => {
              const winners = roundWinners[round.id] || [];
              const isManual = !!manualWinners[round.id];
              const hData = roundHandicaps[round.id] || {};
              return (
                <div key={round.id} className="bg-slate-900/40 rounded-2xl p-7 border border-white/5 hover:border-white/10 transition-all">
                  <div className="mb-6 flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-2">{round.courseName}</h3>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500">{round.playDate}</span>
                        <span className="px-2 py-0.5 bg-slate-800 rounded text-[10px] text-slate-400 font-bold">
                          {round.scores.filter((s: any) => s.playerName !== '아싸데이빗').length}인 플레이
                        </span>
                      </div>
                    </div>
                    {winners.length > 1 && !isManual && (
                      <span className="px-2 py-1 bg-amber-500/20 text-amber-500 text-[10px] font-bold rounded border border-amber-500/30 animate-pulse">
                        동점 발생 (지정 필요)
                      </span>
                    )}
                    <button
                      onClick={() => handleDeleteRound(round.id)}
                      className="p-1.5 text-slate-700 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
                      title="라운드 삭제"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {round.scores.map(s => {
                      const isWinner = winners.includes(s.playerName);
                      const playerH = hData[s.playerName];
                      return (
                        <button
                          key={s.playerName}
                          onClick={() => handleSelectWinner(round.id, s.playerName)}
                          disabled={s.playerName === '아싸데이빗'}
                          className={`
                            px-4 py-3 rounded-xl flex flex-col items-start border transition-all cursor-pointer gap-1
                            ${isWinner
                              ? 'bg-cyan-500/20 border-cyan-500/40'
                              : 'bg-white/5 border-white/5 hover:border-white/20'}
                            ${s.playerName === '아싸데이빗' ? 'opacity-40 grayscale pointer-events-none' : ''}
                          `}
                        >
                          <div className="w-full flex justify-between items-center">
                            <span className={`text-[10px] font-bold ${isWinner ? 'text-cyan-400' : 'text-slate-500'}`}>
                              {s.playerName}
                              {isWinner && <span className="ml-1 font-black italic">{isManual ? 'PICK' : 'WIN'}</span>}
                            </span>
                            <span className={`text-sm font-black ${isWinner ? 'text-white' : 'text-slate-300'}`}>{s.score}타</span>
                          </div>
                          {playerH && (
                            <div className="w-full flex justify-between items-baseline">
                              <span className="text-[9px] text-slate-600 font-bold uppercase">HANDICAP</span>
                              <span className={`text-xs font-black ${playerH.diff > 0 ? 'text-rose-500' : playerH.diff < 0 ? 'text-emerald-500' : 'text-slate-500'}`}>
                                {playerH.start}
                                {playerH.diff > 0 ? `+${playerH.diff}` : playerH.diff < 0 ? `${playerH.diff}` : ''}
                              </span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Input Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-slate-900 border border-white/10 w-full max-w-sm rounded-3xl p-8 space-y-6 shadow-2xl overflow-y-auto max-h-[90vh]">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">새 게임 등록</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
              </div>

              <form onSubmit={handleAddGame} className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">경기 날짜</label>
                    <input
                      type="date"
                      required
                      value={formData.playDate}
                      onChange={e => setFormData({ ...formData, playDate: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">코스명</label>
                    <input
                      type="text"
                      required
                      placeholder="예: 베어크리크-춘천"
                      value={formData.courseName}
                      onChange={e => setFormData({ ...formData, courseName: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">플레이어별 점수 (타수)</label>
                  <div className="grid grid-cols-1 gap-2">
                    {formData.scores.map((s, idx) => (
                      <div key={s.playerName} className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/5">
                        <span className="text-sm font-bold text-slate-300 w-24">{s.playerName}</span>
                        <input
                          type="number"
                          placeholder="0"
                          value={s.score}
                          onChange={e => {
                            const newScores = [...formData.scores];
                            newScores[idx].score = e.target.value;
                            setFormData({ ...formData, scores: newScores });
                          }}
                          className="flex-1 bg-transparent text-right font-black text-cyan-400 placeholder:text-slate-700 focus:outline-none"
                        />
                        <span className="text-[10px] font-bold text-slate-600">타</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-bold text-white shadow-xl shadow-cyan-900/20 transition-all"
                >
                  라운드 추가 완료
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Empty State Footer */}
        <footer className="text-center pt-8 border-t border-white/5">
          <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em]">Designed for RidenKR • HandyMade v1.0</p>
        </footer>
      </div>
    </main>
  );
}
