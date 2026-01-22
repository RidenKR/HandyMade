'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Player {
    id: number;
    name: string;
    base_handicap: number;
    base_handicap_date: string;
}

export default function Settings() {
    const [players, setPlayers] = useState<Player[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        async function fetchPlayers() {
            try {
                const res = await fetch('/api/players');
                const data = await res.json();
                if (data.success) {
                    setPlayers(data.data);
                }
            } catch (error) {
                console.error('플레이어 로드 실패:', error);
            } finally {
                setLoading(false);
            }
        }
        fetchPlayers();
    }, []);

    const handleHandicapChange = async (name: string, newHandicap: number) => {
        setUpdating(name);
        try {
            const res = await fetch('/api/players', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, baseHandicap: newHandicap })
            });
            const data = await res.json();
            if (data.success) {
                setPlayers(prev => prev.map(p => p.name === name ? { ...p, base_handicap: newHandicap, base_handicap_date: '2000-01-01' } : p));
                alert(`${name} 선수의 초기 핸디캡이 ${newHandicap}으로 설정되었습니다. 이제 모든 경기가 이 기준으로 재계산됩니다.`);
            } else {
                alert('업데이트 실패: ' + data.error);
            }
        } catch (error) {
            alert('네트워크 오류가 발생했습니다.');
        } finally {
            setUpdating(null);
        }
    };

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen bg-[#020617] text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
        </div>
    );

    return (
        <main className="min-h-screen bg-[#020617] text-slate-100 p-4 md:p-8 font-sans">
            <div className="max-w-md mx-auto space-y-8 pb-12">
                {/* Header */}
                <header className="flex items-center gap-4 py-6 border-b border-white/5">
                    <Link href="/" className="p-2 hover:bg-white/5 rounded-full transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                    </Link>
                    <h1 className="text-2xl font-bold">시스템 설정</h1>
                </header>

                {/* Player List Section */}
                <section className="space-y-6">
                    <div className="px-1">
                        <h2 className="text-lg font-bold text-white mb-2">초기 핸디캡 설정</h2>
                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-4">
                            <p className="text-xs text-amber-500/90 leading-relaxed font-medium">
                                * 여기에서 설정하는 핸디캡은 **첫 게임(12/17) 이전의 상태**입니다.<br />
                                * 저장 즉시 지금까지 기록된 모든 라운드를 이 기준으로 다시 계산하여 현재 핸디캡을 산출합니다.<br />
                                * 12/17 경기(2인)는 규칙에 따라 계산에서 제외되며, 실질적으로 12/20 경기부터 조정이 시작됩니다.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {players.filter(p => p.name !== '아싸데이빗').map(player => (
                            <div key={player.id} className="glass rounded-2xl p-6 space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-lg">{player.name}</span>
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest bg-slate-800/50 px-2 py-1 rounded">
                                        INITIAL HDCP
                                    </span>
                                </div>

                                <div className="flex items-center gap-3">
                                    <div className="flex-1 flex items-center gap-2 bg-slate-900/50 rounded-xl px-4 py-3 border border-white/5">
                                        <span className="text-xs text-slate-500 font-bold">기초 핸디:</span>
                                        <input
                                            type="number"
                                            defaultValue={player.base_handicap}
                                            className="bg-transparent text-white font-black text-xl w-full text-right outline-none"
                                            id={`handi-${player.name}`}
                                        />
                                    </div>
                                    <button
                                        onClick={() => {
                                            const input = document.getElementById(`handi-${player.name}`) as HTMLInputElement;
                                            handleHandicapChange(player.name, parseInt(input.value));
                                        }}
                                        disabled={updating === player.name}
                                        className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold px-6 py-4 rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-cyan-900/20"
                                    >
                                        {updating === player.name ? '...' : '저장'}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Footer info */}
                <footer className="text-center pt-12">
                    <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest leading-loose">
                        핸디캡 계산 규칙: 4인 정상 게임(+1) / 3인 논타이틀전(3회 우승 시 +1)<br />
                        * 우승자 판별: [타수 + 현재 핸디] 최저점자<br />
                        * 특수: 이글이글한 우승 시 타인 -1 차감
                    </p>
                </footer>
            </div>
        </main>
    );
}
