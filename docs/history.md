# 프로젝트 히스토리 - HandyMade

## 2026-01-19
- **엑셀 데이터 데이터베이스 마이그레이션 및 웹 앱 준비**
    - 목표: `scorecard_summary.xlsx`의 "수기입력" 시트 데이터를 SQLite로 마이그레이션하고, 향후 Vercel 배포 및 모바일 웹 앱으로 확장하기 위한 기반 마련.
    - 상태: 완료 (Done)
    - 상세: `migrate_excel_to_db.py`를 통해 `handy_made.db` 생성 및 데이터 이전 완료. 가로형 엑셀 데이터를 세로형 DB 구조로 정규화함. 모든 문서를 한글화하여 정리함.
- **HandyMade 모바일 웹 앱 구축 완료**
    - 목표: 핸디캡 계산 규칙(`docs/requirements.md`)을 반영한 Next.js 기반 웹 앱 구축.
    - 상태: 완료 (Done)
    - 상세: Next.js 15와 SQLite를 연동하여 실시간 핸디캡 대시보드 구현. 정상 게임(+1) 및 논타이틀전(3회당 +1) 로직 API 구현 완료. 모바일 최적화 UI 적용.
