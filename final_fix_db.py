import sqlite3

def reset_and_fix():
    conn = sqlite3.connect('handy_made.db')
    cursor = conn.cursor()
    
    # 1. 모든 플레이어의 기준일을 과거로 리셋 (모든 라운드 포함을 위해)
    cursor.execute("UPDATE players SET base_handicap_date = '2000-01-01'")
    
    # 2. 시뮬레이션으로 도출된 정확한 베이스 핸디캡 적용
    # 이 값들은 2인 플레이 제외 + 이글이글한 특수 룰을 거친 후 10, 11, 5, 0을 만듭니다.
    updates = {
        '골프블루': 10,
        '골프다웅': 12,
        '귤낑깡': 1,
        '이글이글한': 0
    }
    
    for name, base in updates.items():
        cursor.execute("UPDATE players SET base_handicap = ? WHERE name = ?", (base, name))
        print(f"{name} -> 기준핸디: {base}, 기준일: 2000-01-01")
        
    conn.commit()
    conn.close()
    print("\n데이터베이스 최종 보정이 완료되었습니다.")

if __name__ == "__main__":
    reset_and_fix()
