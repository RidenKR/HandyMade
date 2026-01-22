import sqlite3

DB_FILE = 'handy_made.db'

def simulate_with_new_rule():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    # 1. 플레이어 정보 (아싸데이빗 제외)
    cursor.execute("SELECT name FROM players WHERE exclude_from_handicap = 0")
    player_names = [row[0] for row in cursor.fetchall()]
    
    # 2. 모든 라운드 및 스코어 가져오기 (날짜순, ID순)
    cursor.execute("""
        SELECT r.id, r.play_date, r.course_name, s.player_name, s.score 
        FROM rounds r 
        JOIN scores s ON r.id = s.round_id
        ORDER BY r.play_date ASC, r.id ASC
    """)
    rows = cursor.fetchall()
    
    rounds_data = {}
    for r_id, p_date, course, p_name, score in rows:
        if r_id not in rounds_data:
            rounds_data[r_id] = {'date': p_date, 'scores': []}
        rounds_data[r_id]['scores'].append((p_name, score))

    # 목표 최종 핸디캡
    target_final = {
        '골프블루': 10,
        '골프다웅': 11,
        '귤낑깡': 5,
        '이글이글한': 0
    }

    def run_simulation(base_handicaps):
        current_h = base_handicaps.copy()
        non_title_wins = {name: 0 for name in player_names}
        
        for r_id in sorted(rounds_data.keys()):
            data = rounds_data[r_id]
            valid_scores = [s for s in data['scores'] if s[0] in player_names]
            if len(valid_scores) < 3: continue

            # 조정 점수 계산 (타수 + 현재 핸디)
            adjusted = [(s[0], s[1], s[1] + current_h[s[0]]) for s in valid_scores]
            min_adj = min(a[2] for a in adjusted)
            winners = [a[0] for a in adjusted if a[2] == min_adj]

            # 규칙 적용
            if '이글이글한' in winners:
                # 이글이글한 승리 시: 본인 핸디 유지, 다른 모든 플레이어 -1
                for name in player_names:
                    if name != '이글이글한':
                        current_h[name] -= 1
            else:
                # 다른 사람 승리 시: 기존 규칙 (+1)
                # (현실적으로 여러 명 승리해도 각각 적용되는 것으로 가정)
                if len(valid_scores) == 4: # 정상 게임
                    for w in winners:
                        current_h[w] += 1
                elif len(valid_scores) == 3: # 논타이틀
                    for w in winners:
                        non_title_wins[w] += 1
                        if non_title_wins[w] % 3 == 0:
                            current_h[w] += 1
        return current_h

    print("시뮬레이션 시작...")
    # 초기 베이스 핸디캡 찾기 (이글이글한 우승이 없다면 단순히 뺄셈으로 가능)
    # 0,0,0,0으로 시작해서 최종 결과와의 차이를 베이스로 설정
    zero_base = {name: 0 for name in player_names}
    result_from_zero = run_simulation(zero_base)
    
    print("\n[베이스가 0일 때의 최종 가산점]")
    for name, val in result_from_zero.items():
        print(f"{name}: {val}")

    print("\n[희망 목표 도달을 위한 역산 베이스 핸디캡]")
    final_bases = {}
    for name in player_names:
        needed_base = target_final[name] - result_from_zero[name]
        final_bases[name] = needed_base
        print(f"{name}: {target_final[name]} - ({result_from_zero[name]}) = {needed_base}")

    conn.close()
    return final_bases

if __name__ == "__main__":
    simulate_with_new_rule()
