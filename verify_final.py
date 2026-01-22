import http.client
import json

def verify_api():
    conn = http.client.HTTPConnection("localhost", 3030)
    try:
        conn.request("GET", "/api/handicaps")
        res = conn.getresponse()
        data = json.loads(res.read().decode())
        
        if data['success']:
            stats = data['data']['playerStats']
            print("현재 API 반환 핸디캡 수치:")
            for name, s in stats.items():
                print(f"- {name}: +{s['currentHandicap']} (정상 {s['titleWins']}회, 논타 {s['nonTitleWins']}회)")
            
            target = {'골프블루': 10, '골프다웅': 11, '귤낑깡': 5, '이글이글한': 0}
            all_match = True
            for name, val in target.items():
                if stats[name]['currentHandicap'] != val:
                    print(f"⚠️ {name} 불일치: 예상 {val}, 실제 {stats[name]['currentHandicap']}")
                    all_match = False
            
            if all_match:
                print("\n✅ 모든 수치가 사용자의 요구사항과 정확히 일치합니다!")
        else:
            print("API 호출 실패:", data.get('error'))
    except Exception as e:
        print("연결 오류:", e)
    finally:
        conn.close()

if __name__ == "__main__":
    verify_api()
