import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
    try {
        const db = await getDb();

        // 라운드 정보와 해당 라운드의 모든 플레이어 점수를 JOIN하여 가져옴
        const rows = await db.all(`
      SELECT r.id, r.play_date, r.course_name, s.player_name, s.score 
      FROM rounds r
      LEFT JOIN scores s ON r.id = s.round_id
      ORDER BY r.play_date DESC, r.id DESC
    `);

        // 데이터 구조화 (라운드별로 그룹화)
        const rounds: any[] = [];
        const roundMap = new Map();

        rows.forEach(row => {
            if (!roundMap.has(row.id)) {
                const roundObj = {
                    id: row.id,
                    playDate: row.play_date,
                    courseName: row.course_name,
                    scores: []
                };
                roundMap.set(row.id, roundObj);
                rounds.push(roundObj);
            }

            if (row.player_name) {
                roundMap.get(row.id).scores.push({
                    playerName: row.player_name,
                    score: row.score
                });
            }
        });

        return NextResponse.json({ success: true, data: rounds });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
