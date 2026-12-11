# Quantfolio Lab

6개 자산(KOSPI200·S&P500·NASDAQ100·미국 10년 국채·금·현금)의 비중과 리밸런싱 주기를 바꿔 가며, 자산배분에 따라 장기 수익과 손실 위험이 어떻게 달라지는지 비교하는 백테스트 도구입니다.
2006~2025년 월별 수익률로 CAGR·변동성·샤프지수·MDD·칼마비율을 계산하고, 과거 VaR/CVaR(95%·99%)와 5,000개 경로 몬테카를로(10년)로 손실 확률을 확인합니다. 배당 재투자 ON/OFF에 따른 차이도 따로 비교합니다.
수익률 데이터는 실제 지수 흐름을 본뜬 교육용 근사치이며, 실제 투자 성과나 투자 권유가 아닙니다.
로컬 실행: `npm install` 후 `npm run dev` (테스트 `npm test`, 정적 빌드 `npm run build` → `dist/`). 설정을 서버에 저장하려면 `pip install -r requirements.txt` 후 `uvicorn main:app --app-dir backend --port 8000`을 함께 띄우면 됩니다. 정적 배포본은 설정을 브라우저에만 저장합니다.
데모: https://hoya1203.github.io/quantfolio-lab/
