# BotPick Stats

한국 서버 마스터 이상 개인·2인 랭크 통계입니다. [최신 검증본](https://github.com/qlxm0929/BotPick-Stats/releases/latest/download/stats.json) · [실행 이력](https://github.com/qlxm0929/BotPick-Stats/actions)

GitHub Actions가 6시간마다 수집을 시도합니다. 원문 형식이 바뀌거나 핵심 통계의 검증이 실패하면 이전 릴리스가 유지됩니다. 시간은 수집 완료 시각이며 원 사이트의 집계와 시차가 있을 수 있습니다.

- [OP.GG](https://op.gg/ko/lol/champions?position=adc&region=kr&tier=master_plus&type=ranked) 포지션별 전체 승률과 맞라인 및 아군 조합
- [LoLalytics](https://lolalytics.com/lol/jhin/build/?lane=bottom&region=kr&tier=master_plus) 동일 패치에서 확인 가능한 상대 서포터 통계
- 동일 쌍은 판수가 많은 쪽을 사용하며 조합의 승수는 승률과 판수에서 복원합니다. 합산한 전체 조합 승률을 제공하지 않습니다.

Node.js 22 이상에서 `node collect.cjs`로 생성합니다. 플레이어 계정 정보와 게임 세션은 수집하지 않습니다. Riot Games의 공식 제품이 아닙니다.

OP.GG의 전체 판수가 미확인일 때 같은 패치·챔피언·역할에 대한 LoLalytics 한국 마스터 이상 420 큐 기록을 별도로 제공합니다. 원 승률과 게임 평균 티어 기준 승률은 구분하며, 두 사이트의 표본을 합치지 않습니다.
