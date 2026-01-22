import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

/**
 * 핸디캡 계산 규칙 (requirements.md):
 * 1. 정상 게임 (4명 참여 - 아싸데이빗 제외): 1등 시 핸디캡 +1
 * 2. 논타이틀전 (3명 참여): 3회 1등 달성 시 핸디캡 +1
 * 3. 아싸데이빗: 핸디캡 계산에서 제외
 */

export async function GET() {
    try {
        const db = await getDb();

        // 1. 플레이어 목록 가져오기 (아싸데이빗 제외)
        const players = await db.all('SELECT * FROM players WHERE exclude_from_handicap = 0');

        // 2. 전체 라운드 결과 가져오기 (날짜순, 동일 날짜는 입력순/ID순)
        const rounds = await db.all('SELECT * FROM rounds ORDER BY play_date ASC, id ASC');

        // 플레이어별 승리 횟수 및 실시간 핸디캡 추적
        const playerStats: Record<string, {
            baseHandicap: number,
            titleWins: number,
            nonTitleWins: number,
            currentHandicap: number
        }> = {};

        players.forEach(p => {
            playerStats[p.name] = {
                baseHandicap: p.base_handicap,
                titleWins: 0,
                nonTitleWins: 0,
                currentHandicap: p.base_handicap
            };
        });

        const roundWinners: Record<number, string[]> = {};
        const roundHandicaps: Record<number, Record<string, { start: number, diff: number }>> = {};

        for (const round of rounds) {
            // 해당 라운드의 점수들 (아싸데이빗 제외)
            const scores = await db.all(`
                SELECT s.* FROM scores s 
                JOIN players p ON s.player_name = p.name
                WHERE s.round_id = ? AND p.exclude_from_handicap = 0
            `, [round.id]);

            // [수정] 2인 이하는 핸디캡 계산에서 아예 제외 (사용자 요청)
            if (scores.length < 3) continue;

            // 라운드 시작 시점의 핸디캡 기록
            roundHandicaps[round.id] = {};
            players.forEach(p => {
                roundHandicaps[round.id][p.name] = {
                    start: playerStats[p.name].currentHandicap,
                    diff: 0
                };
            });

            let winners: string[] = [];

            // [추가] 수동 우승자가 지정되어 있는지 확인
            if (round.manual_winner) {
                winners = [round.manual_winner];
            } else {
                // 수동 지정이 없으면 자동 계산 (타수 + 현재 핸디캡 = 조정 점수)
                const adjustedScores = scores.map(s => ({
                    playerName: s.player_name,
                    score: s.score,
                    adjusted: s.score + playerStats[s.player_name].currentHandicap
                }));

                const minAdjusted = Math.min(...adjustedScores.map(s => s.adjusted));
                winners = adjustedScores.filter(s => s.adjusted === minAdjusted).map(s => s.playerName);
            }

            roundWinners[round.id] = winners;

            roundWinners[round.id] = winners;

            // 1. 모든 우승자의 승리 횟수 업데이트 (기준일 확인)
            winners.forEach(w => {
                const stats = playerStats[w];
                const player = players.find(p => p.name === w);
                if (stats && player && round.play_date >= player.base_handicap_date) {
                    if (scores.length === 4) {
                        stats.titleWins += 1;
                    } else if (scores.length === 3) {
                        stats.nonTitleWins += 1;
                    }
                }
            });

            // 2. 핸디캡 변동 규칙 적용
            if (winners.includes('이글이글한')) {
                // '이글이글한' 선수가 우승한 경우: 본인 핸디 유지, 다른 모든 유효 참여자 -1
                players.forEach(p => {
                    const stats = playerStats[p.name];
                    if (stats && p.name !== '이글이글한' && scores.some(s => s.player_name === p.name)) {
                        stats.currentHandicap -= 1;
                        roundHandicaps[round.id][p.name].diff = -1;
                    }
                });
            } else {
                // 다른 플레이어가 우승한 경우: 기존 가산 규칙 적용
                winners.forEach(w => {
                    const stats = playerStats[w];
                    const player = players.find(p => p.name === w);
                    if (stats && player && round.play_date >= player.base_handicap_date) {
                        if (scores.length === 4) {
                            stats.currentHandicap += 1;
                            roundHandicaps[round.id][w].diff = 1;
                        } else if (scores.length === 3) {
                            // 논타이틀전은 3회 우승 시마다 +1
                            if (stats.nonTitleWins % 3 === 0) {
                                stats.currentHandicap += 1;
                                roundHandicaps[round.id][w].diff = 1;
                            }
                        }
                    }
                });
            }
        }

        return NextResponse.json({
            success: true,
            data: {
                playerStats,
                roundWinners,
                roundHandicaps,
                // UI에서 수동 지정 여부를 알 수 있도록 원본 라운드 정보 일부 포함
                manualWinners: Object.fromEntries(rounds.map(r => [r.id, r.manual_winner]))
            }
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
