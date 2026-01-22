import sqlite3

def get_detailed_report():
    conn = sqlite3.connect('handy_made.db')
    cursor = conn.cursor()

    # 1. 플레이어 정보 (아싸데이빗 제외)
    cursor.execute("SELECT name FROM players WHERE exclude_from_handicap = 0")
    valid_players = [row[0] for row in cursor.fetchall()]
    
    # 2. 모든 라운드 및 스코어 가져오기 (가장 최근이 먼저 나오도록 역순)
    cursor.execute("""
        SELECT r.id, r.play_date, r.course_name, s.player_name, s.score 
        FROM rounds r 
        JOIN scores s ON r.id = s.round_id
        ORDER BY r.play_date DESC, r.id DESC
    """)
    rows = cursor.fetchall()
    
    rounds = {}
    for r_id, p_date, course, p_name, score in rows:
        if r_id not in rounds:
            rounds[r_id] = {'date': p_date, 'course': course, 'scores': []}
        rounds[r_id]['scores'].append((p_name, score))

    report = []
    report.append(f"{'날짜':<12} | {'코스':<18} | {'인원':<4} | {'우승자 (타수)':<15} | {'유형'}")
    report.append("-" * 70)

    for r_id in sorted(rounds.keys(), reverse=True):
        data = rounds[r_id]
        # 유효 참가자만 필터링
        valid_scores = [s for s in data['scores'] if s[0] in valid_players]
        count = len(valid_scores)
        
        if count < 3: continue
            
        min_score = min(s[1] for s in valid_scores)
        winners = [f"{s[0]}({s[1]})" for s in valid_scores if s[1] == min_score]
        
        game_type = "정상(+1)" if count == 4 else "논타(3회시+1)"
        winner_str = ", ".join(winners)
        
        report.append(f"{data['date']:<12} | {data['course']:<18} | {count:<4} | {winner_str:<15} | {game_type}")

    with open('win_report.txt', 'w', encoding='utf-8') as f:
        f.write("\n".join(report))

    conn.close()

if __name__ == "__main__":
    get_detailed_report()
