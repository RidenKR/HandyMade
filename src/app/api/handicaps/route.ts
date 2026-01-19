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

        // 2. 전체 라운드 결과 가져오기
        const rounds = await db.all('SELECT * FROM rounds ORDER BY play_date ASC');

        // 플레이어별 승리 횟수 추적
        const playerStats: Record<string, { baseHandicap: number, titleWins: number, nonTitleWins: number, currentHandicap: number }> = {};

        players.forEach(p => {
            playerStats[p.name] = {
                baseHandicap: p.base_handicap,
                titleWins: 0,
                nonTitleWins: 0,
                currentHandicap: p.base_handicap
            };
        });

        for (const round of rounds) {
            // 해당 라운드의 점수들 (아싸데이빗 제외)
            const scores = await db.all(`
        SELECT s.* FROM scores s 
        JOIN players p ON s.player_name = p.name
        WHERE s.round_id = ? AND p.exclude_from_handicap = 0
      `, [round.id]);

            if (scores.length === 0) continue;

            // 1등 찾기 (최저타)
            const minScore = Math.min(...scores.map(s => s.score));
            const winners = scores.filter(s => s.score === minScore);

            // 공동 1등은 일단 모두 승리로 처리하거나 특정 규칙이 없다면 제외할 수 있음 (여기서는 승률로 처리)
            if (scores.length === 4) {
                // 정상 게임
                winners.forEach(w => {
                    if (playerStats[w.player_name]) {
                        playerStats[w.player_name].titleWins += 1;
                        playerStats[w.player_name].currentHandicap += 1;
                    }
                });
            } else if (scores.length === 3) {
                // 논타이틀전
                winners.forEach(w => {
                    if (playerStats[w.player_name]) {
                        playerStats[w.player_name].nonTitleWins += 1;
                        // 3회 1등마다 핸디캡 +1
                        if (playerStats[w.player_name].nonTitleWins % 3 === 0) {
                            playerStats[w.player_name].currentHandicap += 1;
                        }
                    }
                });
            }
        }

        return NextResponse.json({
            success: true,
            data: playerStats
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
