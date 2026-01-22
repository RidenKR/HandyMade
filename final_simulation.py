import sqlite3
import pandas as pd

def run_detailed_simulation(base_h):
    conn = sqlite3.connect('handy_made.db')
    
    # 플레이어 정보 (아싸데이빗 제외)
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM players WHERE exclude_from_handicap = 0")
    players = [row[0] for row in cursor.fetchall()]
    
    # 라운드 및 스코어 (ID순 정렬 - 입력순/시간순)
    query = """
        SELECT r.id, r.play_date, r.course_name, s.player_name, s.score 
        FROM rounds r 
        JOIN scores s ON r.id = s.round_id
        ORDER BY r.play_date ASC, r.id ASC
    """
    df = pd.read_sql(query, conn)
    
    current_h = base_h.copy()
    non_title_wins = {p: 0 for p in players}
    history = []

    for r_id in df['id'].unique():
        r_scores = df[df['id'] == r_id]
        r_meta = r_scores.iloc[0]
        
        valid_scores = r_scores[r_scores['player_name'].isin(players)]
        player_count = len(valid_scores)
        
        # [수정된 규칙] 2인 이하는 핸디캡 계산에서 완전히 제외 (사용자 요청)
        if player_count < 3: 
            continue
            
        # 게임 전 핸디캡 복사
        pre_h = current_h.copy()
        
        # 조정 점수 계산 (타수 + 현재 핸디)
        adjusted = []
        for _, row in valid_scores.iterrows():
            name = row['player_name']
            score = row['score']
            adj = score + current_h[name]
            adjusted.append({'name': name, 'score': score, 'handi': current_h[name], 'adj': adj})
            
        min_adj = min(a['adj'] for a in adjusted)
        winners = [a['name'] for a in adjusted if a['adj'] == min_adj]
        
        game_type = "정상" if player_count == 4 else "논타"
        
        # 기록용
        round_info = {
            'date': r_meta['play_date'],
            'course': r_meta['course_name'],
            'type': game_type,
            'pre_h': pre_h,
            'winners': winners,
            'details': adjusted
        }
        history.append(round_info)

        # 규칙 적용 (핸디캡 업데이트)
        if '이글이글한' in winners:
            # [특수 규칙] '이글이글한' 우승 시: 본인 핸디 유지, 다른 모든 유효 플레이어 -1
            for p in players:
                if p != '이글이글한' and p in [a['name'] for a in adjusted]: # 해당 게임 참여자 중
                    current_h[p] -= 1
        else:
            if game_type == "정상":
                # 정상 게임 (4인): 우승자 +1
                for w in winners:
                    current_h[w] += 1
            else: 
                # 논타이틀 (3인): 우승자 3회당 +1
                for w in winners:
                    non_title_wins[w] += 1
                    if non_title_wins[w] % 3 == 0:
                        current_h[w] += 1
    
    conn.close()
    return current_h, history

def find_best_base():
    # 사용자 희망 최종 수치
    target = {'골프블루': 10, '골프다웅': 11, '귤낑깡': 5, '이글이글한': 0}
    players = list(target.keys())
    
    # 0부터 시작해서 목표와의 차이만큼 보충
    best_base = {p: 0 for p in players}
    
    print("최적의 베이스 핸디캡 탐색 중...")
    for i in range(10):
        final_h, history = run_detailed_simulation(best_base)
        diff = {p: target[p] - final_h[p] for p in players}
        
        if all(d == 0 for d in diff.values()):
            print(f"매칭 성공! (반복 횟수: {i+1})")
            break
            
        for p in players:
            best_base[p] += diff[p]
            
    return best_base, history

if __name__ == "__main__":
    final_base, history = find_best_base()
    
    print("\n[설정해야 할 초기 베이스 핸디캡]")
    for p, b in final_base.items():
        print(f"{p}: {b}")
        
    print("\n[상세 시뮬레이션 히스토리 검증]")
    for h in history:
        print(f"\n{h['date']} | {h['course']} ({h['type']})")
        print(f"  게임 전: {h['pre_h']}")
        for d in h['details']:
            mark = "★" if d['name'] in h['winners'] else "  "
            print(f"  {mark} {d['name']:<10}: {d['score']:>3} + {d['handi']:>2} = {d['adj']:>3}")
        
    final_h, _ = run_detailed_simulation(final_base)
    print("\n[최종 도달 핸디캡 확인]")
    print(final_h)
