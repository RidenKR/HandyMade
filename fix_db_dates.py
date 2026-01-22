import sqlite3

DB_FILE = 'handy_made.db'

def fix_data():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    try:
        # 1. 2026년 12월 -> 2025년 12월로 수정
        print("날짜 수정 중: 2026-12-* -> 2025-12-*")
        cursor.execute("UPDATE rounds SET play_date = REPLACE(play_date, '2026-12', '2025-12') WHERE play_date LIKE '2026-12%'")
        print(f"수정된 라운드 수: {cursor.rowcount}")

        # 2. 동일 날짜 내 순서 확인 (단순 조회)
        print("\n동일 날짜 내 라운드 순서 확인 (ID순):")
        cursor.execute("""
            SELECT play_date, id, course_name 
            FROM rounds 
            WHERE play_date IN (
                SELECT play_date FROM rounds GROUP BY play_date HAVING COUNT(*) > 1
            )
            ORDER BY play_date ASC, id ASC
        """)
        rows = cursor.fetchall()
        for row in rows:
            print(f"날짜: {row[0]}, ID: {row[1]}, 코스: {row[2]}")

        conn.commit()
        print("\n데이터베이스 수정 및 정제가 완료되었습니다.")
    except Exception as e:
        print(f"오류 발생: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    fix_data()
