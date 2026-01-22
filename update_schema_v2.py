import sqlite3
import os

DB_FILE = 'handy_made.db'

def update_schema():
    if not os.path.exists(DB_FILE):
        print(f"에러: {DB_FILE} 파일을 찾을 수 없습니다.")
        return

    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    try:
        print("컬럼 추가 시도: base_handicap_date...")
        cursor.execute('ALTER TABLE players ADD COLUMN base_handicap_date TEXT DEFAULT "2000-01-01"')
        conn.commit()
        print("성공적으로 컬럼이 추가되었습니다.")
    except sqlite3.OperationalError as e:
        if "duplicate column name" in str(e).lower():
            print("이미 컬럼이 존재합니다.")
        else:
            print(f"오류 발생: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    update_schema()
