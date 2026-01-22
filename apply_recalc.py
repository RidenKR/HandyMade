import sqlite3

def update_bases():
    conn = sqlite3.connect('handy_made.db')
    cursor = conn.cursor()
    
    # 역산된 초기 베이스 핸디캡 (최종 10, 11, 5, 0을 위한 값)
    bases = {
        '골프블루': 7,
        '골프다웅': 7,
        '귤낑깡': 4,
        '이글이글한': 0
    }
    
    for name, base in bases.items():
        cursor.execute("UPDATE players SET base_handicap = ? WHERE name = ?", (base, name))
        print(f"{name} -> {base} 업데이트 완료")
        
    conn.commit()
    conn.close()

if __name__ == "__main__":
    update_bases()
