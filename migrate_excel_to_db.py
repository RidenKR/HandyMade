import pandas as pd
import sqlite3
import os

# 설정
EXCEL_FILE = 'scorecard_summary.xlsx'
SHEET_NAME = '수기입력'
DB_FILE = 'handy_made.db'

def migrate():
    if not os.path.exists(EXCEL_FILE):
        print(f"에러: {EXCEL_FILE} 파일을 찾을 수 없습니다.")
        return

    print(f"'{SHEET_NAME}' 시트 읽는 중...")
    try:
        # 데이터 읽기
        df = pd.read_excel(EXCEL_FILE, sheet_name=SHEET_NAME)
    except Exception as e:
        print(f"에러: 엑셀 파일을 읽는 중 오류가 발생했습니다: {e}")
        return

    # 데이터 전처리
    # 날짜 컬럼을 datetime 형식으로 변환 (오류 데이터는 NaT로 처리)
    df['날짜'] = pd.to_datetime(df['날짜'], errors='coerce')
    
    # 플레이어 컬럼 추출 (날짜와 코스명 제외)
    players = [col for col in df.columns if col not in ['날짜', '코스명']]
    
    # 데이터베이스 연결
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    try:
        # 테이블 생성 (정규화된 구조)
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS rounds (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            play_date TEXT,
            course_name TEXT
        )
        ''')

        cursor.execute('''
        CREATE TABLE IF NOT EXISTS scores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            round_id INTEGER,
            player_name TEXT,
            score INTEGER,
            FOREIGN KEY (round_id) REFERENCES rounds (id)
        )
        ''')

        # 기존 데이터 삭제 (중복 방지 - 마이그레이션용)
        cursor.execute('DELETE FROM scores')
        cursor.execute('DELETE FROM rounds')

        print("데이터 마이그레이션 시작...")
        
        for _, row in df.iterrows():
            # 라운드 정보 삽입
            play_date = row['날짜'].strftime('%Y-%m-%d') if pd.notnull(row['날짜']) else None
            course_name = row['코스명']
            
            cursor.execute('''
            INSERT INTO rounds (play_date, course_name)
            VALUES (?, ?)
            ''', (play_date, course_name))
            
            round_id = cursor.lastrowid
            
            # 플레이어별 점수 삽입
            for player in players:
                score = row[player]
                # 점수가 숫자인 경우에만 삽입 (NaN 또는 비어있는 경우 제외)
                if pd.notnull(score):
                    try:
                        # 숫자가 아닌 값이 섞여 있을 수 있으므로 처리
                        score_int = int(float(score))
                        cursor.execute('''
                        INSERT INTO scores (round_id, player_name, score)
                        VALUES (?, ?, ?)
                        ''', (round_id, player, score_int))
                    except (ValueError, TypeError):
                        print(f"경고: {play_date} {course_name} - {player}의 점수 '{score}'를 처리할 수 없습니다.")

        conn.commit()
        print(f"마이그레이션 완료! {DB_FILE}에 저장되었습니다.")

    except Exception as e:
        print(f"데이터베이스 작업 중 오류 발생: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()
