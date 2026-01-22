import sqlite3
import pandas as pd

def run_detailed_simulation(base_h):
    conn = sqlite3.connect('handy_made.db')
    
    # 플레이어 정보
    players = pd.read_sql("SELECT name FROM players WHERE exclude_from_handicap = 0", conn)['name'].tolist()
    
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
        if len(valid_scores) < 3: continue
            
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
        
        game_type = "정상" if len(valid_scores) == 4 else "논타"
        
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
            for p in players:
                if p != '이글이글한':
                    current_h[p] -= 1
        else:
            if game_type == "정상":
                for w in winners:
                    current_h[w] += 1
            else: # 논타
                for w in winners:
                    non_title_wins[w] += 1
                    if non_title_wins[w] % 3 == 0:
                        current_h[w] += 1
    
    conn.close()
    return current_h, history

def find_best_base():
    target = {'골프블루': 10, '골프다웅': 11, '귤낑깡': 5, '이글이글한': 0}
    players = list(target.keys())
    
    # 단순 역산은 비선형성 때문에 틀릴 수 있으므로, 0부터 시작해서 목표와의 차이만큼 보정하며 반복 (간이 최적화)
    best_base = {'골프블루': 7, '골프다웅': 7, '귤낑깡': 4, '이글이글한': 0}
    
    for i in range(5): # 몇 번 반복하여 수렴 확인
        final_h, _ = run_detailed_simulation(best_base)
        print(f"시도 {i+1} 결과: {final_h}")
        diff = {p: target[p] - final_h[p] for p in players}
        if all(d == 0 for d in diff.values()):
            print("목표 도달!")
            break
        for p in players:
            best_base[p] += diff[p]
            
    return best_base, _

if __name__ == "__main__":
    final_base, _ = find_best_base()
    print("\n[최종 필요한 베이스 핸디캡]")
    for p, b in final_base.items():
        print(f"{p}: {b}")
        
    _, detail_history = run_detailed_simulation(final_base)
    print("\n[상세 시뮬레이션 히스토리]")
    for h in detail_history:
        print(f"\n{h['date']} | {h['course']} ({h['type']})")
        print(f"  게임 전 핸디: {h['pre_h']}")
        for d in h['details']:
            win_mark = "★" if d['name'] in h['winners'] else "  "
            print(f"  {win_mark} {d['name']:<10}: {d['score']} + {d['handi']} = {d['adj']}")
