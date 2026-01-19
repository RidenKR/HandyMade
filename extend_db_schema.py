import sqlite3
import os

DB_FILE = 'handy_made.db'

def extend_schema():
    if not os.path.exists(DB_FILE):
        print(f"에러: {DB_FILE} 파일을 찾을 수 없습니다. 마이그레이션을 먼저 실행하세요.")
        return

    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    try:
        print("스키마 확장 시작...")
        
        # 1. 플레이어 테이블 생성 (기본 핸디캡 포함)
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS players (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            base_handicap INTEGER DEFAULT 0,
            is_active INTEGER DEFAULT 1,
            exclude_from_handicap INTEGER DEFAULT 0
        )
        ''')

        # 2. 핸디캡 이력 테이블 생성
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS handicap_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            player_id INTEGER,
            round_id INTEGER,
            previous_handicap INTEGER,
            new_handicap INTEGER,
            reason TEXT,
            changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (player_id) REFERENCES players (id),
            FOREIGN KEY (round_id) REFERENCES rounds (id)
        )
        ''')

        # 3. 기존 데이터에서 플레이어 정보 추출 및 삽입
        cursor.execute("SELECT DISTINCT player_name FROM scores")
        players = cursor.fetchall()
        
        for (name,) in players:
            exclude = 1 if name == '아싸데이빗' else 0
            cursor.execute('''
            INSERT OR IGNORE INTO players (name, base_handicap, exclude_from_handicap)
            VALUES (?, ?, ?)
            ''', (name, 0, exclude))
        
        conn.commit()
        print("스키마 확장 및 플레이어 데이터 초기화 완료.")

    except Exception as e:
        print(f"오류 발생: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    extend_schema()
