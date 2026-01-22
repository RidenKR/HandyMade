import sqlite3

def update_schema_v3():
    conn = sqlite3.connect('handy_made.db')
    cursor = conn.cursor()
    
    try:
        print("rounds 테이블에 manual_winner 컬럼 추가 시도...")
        cursor.execute("ALTER TABLE rounds ADD COLUMN manual_winner TEXT")
        conn.commit()
        print("성공적으로 추가되었습니다.")
    except sqlite3.OperationalError as e:
        if "duplicate column name" in str(e).lower():
            print("이미 manual_winner 컬럼이 존재합니다.")
        else:
            print(f"오류 발생: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    update_schema_v3()
