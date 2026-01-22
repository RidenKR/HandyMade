import sqlite3

def update_bases():
    conn = sqlite3.connect('handy_made.db')
    cursor = conn.cursor()
    
    # 2인 플레이 제외, 이글이글한 룰 등을 모두 반영하여 10, 11, 5, 0을 만들기 위한 베이스 값
    bases = {
        '골프블루': 10,
        '골프다웅': 12,
        '귤낑깡': 1,
        '이글이글한': 0
    }
    
    for name, base in bases.items():
        cursor.execute("UPDATE players SET base_handicap = ? WHERE name = ?", (base, name))
        print(f"{name} -> {base} 업데이트 완료")
        
    conn.commit()
    conn.close()

if __name__ == "__main__":
    update_bases()
