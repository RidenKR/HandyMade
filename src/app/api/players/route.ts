import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// 플레이어 목록 조회
export async function GET() {
    try {
        const db = await getDb();
        const players = await db.all('SELECT * FROM players ORDER BY name ASC');
        return NextResponse.json({ success: true, data: players });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

// 플레이어 설정 업데이트 (기준 핸디캡 및 기준일)
export async function PATCH(request: Request) {
    try {
        const { name, baseHandicap } = await request.json();
        const db = await getDb();

        const START_DATE = '2000-01-01'; // 시스템 시작일로 고정

        const result = await db.run(
            'UPDATE players SET base_handicap = ?, base_handicap_date = ? WHERE name = ?',
            [baseHandicap, START_DATE, name]
        );

        if (result.changes === 0) {
            return NextResponse.json({ success: false, error: '플레이어를 찾을 수 없습니다.' }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            message: `${name} 선수의 초기 기준 핸디캡이 ${baseHandicap}으로 설정되었습니다. (전체 기록에 적용됨)`
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
