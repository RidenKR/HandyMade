import sqlite3
from datetime import datetime

DB_FILE = 'handy_made.db'

def analyze_handicaps():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    # 1. 플레이어 정보 (아싸데이빗 제외)
    cursor.execute("SELECT name, base_handicap, base_handicap_date FROM players WHERE exclude_from_handicap = 0")
    players = {row[0]: {'base': row[1], 'base_date': row[2]} for row in cursor.fetchall()}
    
    # 2. 모든 라운드 및 스코어 가져오기
    cursor.execute("""
        SELECT r.id, r.play_date, r.course_name, s.player_name, s.score 
        FROM rounds r 
        JOIN scores s ON r.id = s.round_id
        ORDER BY r.play_date ASC
    """)
    rows = cursor.fetchall()
    
    rounds = {}
    for r_id, p_date, course, p_name, score in rows:
        if r_id not in rounds:
            rounds[r_id] = {'date': p_date, 'course': course, 'scores': []}
        rounds[r_id]['scores'].append((p_name, score))

    # 승리 통계
    stats = {name: {'normal_wins': 0, 'non_title_wins': 0} for name in players}

    print(f"{'날짜':<12} {'코스':<15} {'참가자수':<5} {'우승자':<10} {'타수':<5} {'유형':<10}")
    print("-" * 70)

    for r_id, data in rounds.items():
        # 아싸데이빗 제외한 유효 참가자 점수만 필터링
        valid_scores = [s for s in data['scores'] if s[0] in players]
        count = len(valid_scores)
        
        if count < 3:
            continue
            
        min_score = min(s[1] for s in valid_scores)
        winners = [s[0] for s in valid_scores if s[1] == min_score]
        
        game_type = "정상" if count == 4 else "논타이틀"
        
        for w in winners:
            if game_type == "정상":
                stats[w]['normal_wins'] += 1
            else:
                stats[w]['non_title_wins'] += 1
                
        winner_str = ", ".join(winners)
        print(f"{data['date']:<12} {data['course']:<15} {count:<8} {winner_str:<10} {min_score:<5} {game_type:<10}")

    print("\n[플레이어별 집계 결과]")
    print(f"{'이름':<10} {'정상승':<8} {'논타승':<8} {'현재DB기준핸디':<10}")
    for name, s in stats.items():
        # 현재 계산 방식: 정상승*1 + floor(논타승/3)*1
        calc_bonus = s['normal_wins'] + (s['non_title_wins'] // 3)
        print(f"{name:<10} {s['normal_wins']:<10} {s['non_title_wins']:<10} {players[name]['base'] + calc_bonus}")

    # 역산 제안
    target_handicaps = {
        '골프블루': 11,
        '골프다웅': 12,
        '귤낑깡': 6,
        '이글이글한': 0
    }
    
    print("\n[희망 핸디캡 도달을 위한 기준 핸디 역산]")
    print(f"{'이름':<10} {'희망핸디':<8} {'총가산점':<8} {'필요한기준핸디':<10}")
    for name, target in target_handicaps.items():
        if name in stats:
            bonus = stats[name]['normal_wins'] + (stats[name]['non_title_wins'] // 3)
            needed_base = target - bonus
            print(f"{name:<10} {target:<12} {bonus:<10} {needed_base:<10}")

    conn.close()

if __name__ == "__main__":
    analyze_handicaps()
