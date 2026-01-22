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

export async function POST(request: Request) {
    try {
        const db = await getDb();
        const { playDate, courseName, scores } = await request.json();

        if (!playDate || !courseName || !scores || !Array.isArray(scores)) {
            return NextResponse.json({ success: false, error: '필수 데이터가 누락되었습니다.' }, { status: 400 });
        }

        // 트랜잭션 시작
        await db.run('BEGIN TRANSACTION');

        try {
            // 1. 라운드 정보 삽입
            const roundResult = await db.run(
                'INSERT INTO rounds (play_date, course_name) VALUES (?, ?)',
                [playDate, courseName]
            );
            const roundId = roundResult.lastID;

            // 2. 플레이어별 점수 삽입
            for (const s of scores) {
                await db.run(
                    'INSERT INTO scores (round_id, player_name, score) VALUES (?, ?, ?)',
                    [roundId, s.playerName, s.score]
                );
            }

            await db.run('COMMIT');
            return NextResponse.json({ success: true, roundId });
        } catch (err: any) {
            await db.run('ROLLBACK');
            throw err;
        }
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const db = await getDb();
        const { searchParams } = new URL(request.url);
        const roundId = searchParams.get('roundId');

        if (!roundId) {
            return NextResponse.json({ success: false, error: 'roundId가 필요합니다.' }, { status: 400 });
        }

        // 트랜잭션 시작
        await db.run('BEGIN TRANSACTION');

        try {
            // 1. 해당 라운드의 점수 삭제
            await db.run('DELETE FROM scores WHERE round_id = ?', [roundId]);
            // 2. 라운드 정보 삭제
            await db.run('DELETE FROM rounds WHERE id = ?', [roundId]);

            await db.run('COMMIT');
            return NextResponse.json({ success: true, message: '라운드가 성공적으로 삭제되었습니다.' });
        } catch (err: any) {
            await db.run('ROLLBACK');
            throw err;
        }
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const db = await getDb();
        const { roundId, playerName } = await request.json();

        if (!roundId) {
            return NextResponse.json({ success: false, error: 'roundId가 필요합니다.' }, { status: 400 });
        }

        // manual_winner 업데이트 (null일 경우 자동 계산으로 복구 가능)
        await db.run('UPDATE rounds SET manual_winner = ? WHERE id = ?', [playerName || null, roundId]);

        return NextResponse.json({ success: true, message: '우승자가 수동으로 지정되었습니다.' });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
