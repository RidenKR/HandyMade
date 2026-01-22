import sqlite3

def debug_handicap_api():
    conn = sqlite3.connect('handy_made.db')
    cursor = conn.cursor()
    
    # 플레이어 목록
    cursor.execute('SELECT * FROM players WHERE exclude_from_handicap = 0')
    players = [dict(zip([d[0] for d in cursor.description], row)) for row in cursor.fetchall()]
    
    # 라운드 목록
    cursor.execute('SELECT * FROM rounds ORDER BY play_date ASC, id ASC')
    rounds = [dict(zip([d[0] for d in cursor.description], row)) for row in cursor.fetchall()]
    
    stats = {}
    for p in players:
        stats[p['name']] = {
            'base': p['base_handicap'],
            'base_date': p['base_handicap_date'],
            'titleWins': 0,
            'nonTitleWins': 0,
            'current': p['base_handicap']
        }
        
    print(f"플레이어 베이스 정보:")
    for p, s in stats.items():
        print(f"  {p}: {s['base']} (기준일: {s['base_date']})")

    for round in rounds:
        r_id = round['id']
        r_date = round['play_date']
        r_course = round['course_name']
        r_manual = round['manual_winner']
        
        # 점수 (아싸데이빗 제외)
        cursor.execute("""
            SELECT s.* FROM scores s 
            JOIN players p ON s.player_name = p.name
            WHERE s.round_id = ? AND p.exclude_from_handicap = 0
        """, (r_id,))
        scores = [dict(zip([d[0] for d in cursor.description], row)) for row in cursor.fetchall()]
        
        if len(scores) < 3:
            print(f"\n{r_date} | {r_course} -> 인원 부족으로 스킵 ({len(scores)}인)")
            continue
            
        winners = []
        if r_manual:
            winners = [r_manual]
        else:
            adj_scores = []
            for s in scores:
                name = s['player_name']
                adj = s['score'] + stats[name]['current']
                adj_scores.append({'name': name, 'adj': adj})
            
            min_adj = min(a['adj'] for a in adj_scores)
            winners = [a['name'] for a in adj_scores if a['adj'] == min_adj]
            
        print(f"\n{r_date} | {r_course} ({len(scores)}인)")
        print(f"  우승자: {winners} {'(수동)' if r_manual else '(자동)'}")
        
        if '이글이글한' in winners:
            for p_name in stats:
                if p_name != '이글이글한' and p_name in [s['player_name'] for s in scores]:
                    stats[p_name]['current'] -= 1
                    print(f"  -> {p_name} 핸디 차감 (-1) -> {stats[p_name]['current']}")
        else:
            for w in winners:
                if r_date >= stats[w]['base_date']:
                    if len(scores) == 4:
                        stats[w]['titleWins'] += 1
                        stats[w]['current'] += 1
                        print(f"  -> {w} 정상 승리 (+1) -> {stats[w]['current']}")
                    elif len(scores) == 3:
                        stats[w]['nonTitleWins'] += 1
                        if stats[w]['nonTitleWins'] % 3 == 0:
                            stats[w]['current'] += 1
                            print(f"  -> {w} 논타 3회 보너스 (+1) -> {stats[w]['current']}")
                        else:
                            print(f"  -> {w} 논타 승리 (누적 {stats[w]['nonTitleWins']})")
                else:
                    print(f"  -> {w} 우승했으나 기준일({stats[w]['base_date']}) 이전이라 무시됨")

    print("\n[최종 통계 결과]")
    for p, s in stats.items():
        print(f"{p}: 현재 {s['current']}, 정상 {s['titleWins']}회, 논타 {s['nonTitleWins']}회")

    conn.close()

if __name__ == "__main__":
    debug_handicap_api()
