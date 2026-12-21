# 1화 데모: 파란 실 세 땀

순자와 영호의 재회 장면을 위해 쓴 약 1분짜리 창작 낭독 발췌입니다.
영상의 실제 길이는 선택한 목소리와 낭독 속도에 따라 달라집니다.

- `episode.json`: 이야기 제목, 한국어 낭독문, 인물·소품을 연결하는 장면 프롬프트 3개,
  A/B 제목, Super Thanks 안내를 담은 설명문, 고정 댓글.
- `images/scene-01.png` ~ `scene-03.png`: 각각 1920×1080인 무료 오프라인
  스토리보드 카드. 실제 촬영·AI 장면 사진이 아니라 편집 순서 확인용입니다.
- 이미지 경로는 JSON 파일을 기준으로 합니다. 고정 초 단위 타이밍을 두지 않아
  렌더러가 실제 음성 길이에 맞춰 장면을 배치할 수 있습니다.

저장소 루트에서 다음 명령으로 API 키 없이 별도 폴더에 다시 만들 수 있습니다.

```sh
python -m pip install -r pipeline/images/requirements.txt
python -m pipeline.images samples/ep01-demo/episode.json --output-dir build/ep01
```

CLI 또는 Studio는 같은 `episode.json`을 사용할 수 있게 구성했습니다.
공유 스키마와 Studio 연동은 #3 머지 후 별도로 확인해야 합니다.
