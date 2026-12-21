import type { StudioEpisode } from '../types/episode'
import scene01Img from '../assets/ep01/scene-01.jpg'
import scene02Img from '../assets/ep01/scene-02.jpg'
import scene03Img from '../assets/ep01/scene-03.jpg'
import scene04Img from '../assets/ep01/scene-04.jpg'
import scene05Img from '../assets/ep01/scene-05.jpg'
import scene06Img from '../assets/ep01/scene-06.jpg'
import scene07Img from '../assets/ep01/scene-07.jpg'
import scene08Img from '../assets/ep01/scene-08.jpg'

export const SAMPLE_SCENE_PREVIEWS = [
  scene01Img,
  scene02Img,
  scene03Img,
  scene04Img,
  scene05Img,
  scene06Img,
  scene07Img,
  scene08Img,
] as const

export const VISUAL_STYLE_GUIDE =
  'Warm, realistic Korean senior drama cinematography, 16:9 widescreen, natural late-afternoon golden light, subtle 35mm film grain, gentle emotional realism, no text, no watermark.'

export const SAMPLE_EPISODE_01: StudioEpisode = {
  schema_version: '1.0',
  id: 'ep01',
  title: '“순자야, 너 맞지?” 남편 삼 년 뒤 시장에서 다시 만난 첫사랑, 그가 내민 낡은 봉투',
  narration: `# 1장. 반으로 자르지 못한 무
남편을 보내고 세 번째 겨울이었다.
순자는 늘 가던 시장 모퉁이 채소 좌판에서 겨울 무를 하나 집어 들었다. [잠시 멈춤 1.5초]
혼자 먹는 밥상에 큰 무 하나는 늘 버거웠지만, 반으로 잘라 달라는 말이 삼 년째 입에 붙지 않았다.
손끝에 닿은 흙냄새가 유난히 차가웠던 오후였다.

# 2장. 동전을 막아 선 구두
“순자야, 너 맞지?” [잠시 멈춤 2초]
낮고 익숙한 목소리에 쥐고 있던 백 원짜리 동전 하나가 손을 빠져나갔다.
데구루루 굴러간 동전은 생선 가게 기둥 아래, 낡은 갈색 구두 코 앞에서 뚝 멈췄다.
고개를 든 순간, 순자의 숨이 잠시 멎었다. [잠시 멈춤 1.8초]
칠십을 바라보는 나이에도 눈매만은 그대로인 남자, 영호였다.
열아홉 여름에 마지막 인사도 못 하고 헤어졌던 첫사랑이었다.

# 3장. 파란 실 세 땀
“손 펴 봐. 이거 네 거다.”
동전을 주워 주는 줄 알았는데, 순자의 손바닥에 놓인 건 누렇게 바랜 낡은 봉투였다. [잠시 멈춤 2초]
순자는 봉투를 받자마자 굳어 버렸다.
찢어진 오른쪽 모서리를 파란 실로 세 땀, 투박하지만 정성껏 꿰맨 자국이 선명했다.
“우리 집 양반을… 어떻게 아세요?” [MID-ROLL: 시장 재회와 파란 실밥]
바늘귀를 못 찾는 남편 대신 저녁마다 제가 파란 실을 꿰어 주곤 했다.
영호는 대답 대신 순자의 장바구니에서 무거운 무를 조용히 받아 들었다.
“이거 무겁지. 국밥 한 그릇 먹고 가자. 얘기가 좀 길다.”

# 4장. 김이 서린 국밥집 창가
시장 골목 끝 오래된 국밥집은 겨울이면 유리창마다 뿌옇게 김이 서렸다. [잠시 멈춤 1.5초]
뜨끈한 뚝배기 두 그릇이 놓이자, 영호는 한참 만에 입을 열었다.
“오 년 전에 읍내 철물점에서 네 남편을 처음 만났어.”
가슴이 철렁 내려앉았다. 남편은 생전에 영호 이야기를 단 한 번도 꺼낸 적이 없었다. [잠시 멈춤 2초]
“내가 서울서 내려와 작은 목공소를 열었을 때, 문고리 사러 온 손님이 네 남편이었지. 지갑 사진 보고 내가 먼저 알아봤단다.”

# 5장. 열아홉 여름의 시골 정류장
영호는 숟가락을 내려놓고 창밖을 바라보았다.
“그해 여름, 내가 말도 없이 떠난 건 집안 빚 때문이었어. 돌아올 면목이 없어서 편지 한 장 못 부쳤지.” [잠시 멈춤 2.5초]
흙먼지 날리던 시골 정류장, 마지막 완행버스가 떠나던 오후가 순자의 눈앞에 어른거렸다.
원망했던 세월은 어느새 흘러, 두 사람 머리 위로 흰 서리가 내려앉아 있었다. [MID-ROLL: 열아홉 여름의 사연]

# 6장. 저녁 불빛 아래 파란 실
“네 남편이 병원에 들어가기 두 달 전쯤이었나, 어느 날 공방으로 찾아왔더군.” [잠시 멈춤 1.8초]
영호의 목소리가 가늘게 떨렸다.
“자기 떠나고 나면 순자가 혼자 겨울을 못 날 것 같다고… 낡은 봉투 하나를 내밀면서 꼭 삼 년 뒤에 전해 달라고 부탁하더라.”
그날 밤, 돋보기를 쓰고 서툰 손으로 찢어진 봉투 모서리를 꿰매던 남편의 뒷모습이 순자의 머릿속을 스쳤다. [잠시 멈춤 2.5초]

# 7장. 보리차 한 잔과 늦은 편지
집으로 돌아온 순자는 따뜻한 보리차를 한 잔 따라 두고 조심스레 봉투를 열었다. [잠시 멈춤 2초]
누런 편지지에는 남편 특유의 삐뚤빼뚤하지만 단정한 글씨가 가득했다.
“여보, 삼 년 동안 혼자 울 만큼 울었으면 이제는 조금 웃어도 돼. 시장 가서 무 하나 들고 낑낑대지 말고, 좋은 말벗이랑 따뜻한 국밥 한 그릇 나누며 살아.” [잠시 멈춤 3초]
순자의 안경 너머로 뜨거운 눈물 한 방울이 편지지 위로 떨어졌다.
평생을 묵묵히 곁을 지켜 준 남편의 마지막 배려가 겨울밤을 환하게 데워 주었다.

# 8장. 가로등 불빛 아래 함께 걷는 길
다음 주 장날, 눈발이 흩날리는 골목 어귀에서 영호가 천 가방을 들고 순자를 기다리고 있었다. [잠시 멈춤 1.5초]
“오늘은 무 반쪽만 사지 말고, 맛있는 배추도 한 포기 삽시다.”
순자는 자주색 목도리를 여미며 오래간만에 환하게 웃었다. [잠시 멈춤 2초]
인생의 두 번째 계절은, 생각보다 조용하고 따뜻한 얼굴로 우리 곁에 찾아온다.
오늘 이야기가 마음 한편을 따뜻하게 데워 드렸다면, 다음 저녁 이야기도 편히 함께해 주세요.`,
  scenes: [
    {
      id: 'scene-01',
      title: '반으로 자르지 못한 무',
      prompt:
        '겨울 오후 한국 재래시장 채소 좌판의 중경. 짧은 은빛 곱슬머리, 쑥색 누비 외투, 자주색 목도리를 한 예순여덟 순자가 겨울 무 한 개의 잔뿌리를 엄지로 만진다. 어두운 처마 밖에서 낮은 햇살이 무청 끝에 닿는다. 손과 얼굴이 같은 프레임에 남도록.',
      image: 'images/scene-01.png',
      previewUrl: scene01Img,
      ken_burns: 'zoom_in',
    },
    {
      id: 'scene-02',
      title: '동전을 막아 선 구두',
      prompt:
        '같은 재래시장 생선 가게 기둥 옆, 눈높이의 투숏. 오른쪽의 일흔 영호는 짙은 남색 작업 점퍼와 갈색 낡은 구두 차림, 한쪽 신발 앞에 동전이 멈췄다. 왼쪽의 은빛 곱슬머리 순자는 같은 쑥색 누비 외투와 자주색 목도리 차림으로 눈을 들어 그를 알아본다. 두 사람 사이에 좁은 빈 공간.',
      image: 'images/scene-02.png',
      previewUrl: scene02Img,
      ken_burns: 'static',
    },
    {
      id: 'scene-03',
      title: '파란 실 세 땀',
      prompt:
        '같은 시장의 같은 겨울 오후. 영호의 남색 점퍼 소매와 순자의 쑥색 누비 소매가 만나는 손 클로즈업. 낡은 누런 봉투의 찢긴 모서리를 파란 실 세 땀으로 꿰맸다. 순자의 엄지가 그 실밥 바로 앞에서 멈추고 무청은 화면 구석에서 흐릿하게 보인다. 봉투 겉면은 무지.',
      image: 'images/scene-03.png',
      previewUrl: scene03Img,
      ken_burns: 'zoom_in',
    },
    {
      id: 'scene-04',
      title: '김이 서린 국밥집 창가',
      prompt:
        '겨울 해 질 녘 오래된 한국 국밥집 실내. 성에와 김이 서린 유리창 너머 노란 가로등이 비치고, 낡은 나무 식탁 위에 김이 오르는 뚝배기 두 그릇을 사이에 두고 순자와 영호가 조용히 마주 앉아 이야기를 나눈다.',
      image: 'images/scene-04.png',
      previewUrl: scene04Img,
      ken_burns: 'zoom_out',
    },
    {
      id: 'scene-05',
      title: '열아홉 여름의 시골 정류장',
      prompt:
        '1970년대 한국 시골 논길 옆 낡은 나무 버스 정류장 회상 장면. 오후의 황금빛 햇살 속에서 소박한 여름옷을 입은 젊은 남녀가 말없이 서 있고, 흙먼지를 일으키며 구형 완행버스가 멀어진다. 따뜻한 필름 질감.',
      image: 'images/scene-05.png',
      previewUrl: scene05Img,
      ken_burns: 'zoom_out',
    },
    {
      id: 'scene-06',
      title: '저녁 불빛 아래 파란 실',
      prompt:
        '따뜻한 백열등이 켜진 오래된 한옥 거실 저녁. 낮은 나무 상 앞에서 예순다섯 순자가 돋보기를 쓴 남편을 위해 파란 실을 바늘귀에 정성스레 꿰어 주고, 남편은 미소 지으며 바라본다. 포근한 가정의 기억.',
      image: 'images/scene-06.png',
      previewUrl: scene06Img,
      ken_burns: 'zoom_in',
    },
    {
      id: 'scene-07',
      title: '보리차 한 잔과 늦은 편지',
      prompt:
        '겨울밤 조용한 안방 나무 식탁. 스탠드 조명 아래 김이 피어오르는 보리차 머그잔 옆에서 순자가 낡은 봉투에서 꺼낸 손편지를 읽으며 안경 너머로 잔잔한 감사와 그리움의 눈물을 흘린다.',
      image: 'images/scene-07.png',
      previewUrl: scene07Img,
      ken_burns: 'zoom_in',
    },
    {
      id: 'scene-08',
      title: '가로등 불빛 아래 함께 걷는 길',
      prompt:
        '눈발이 흩날리는 겨울 저녁, 따뜻한 가로등이 켜진 조용한 한국 주택가 골목길 와이드 샷. 쑥색 누비 외투와 자주색 목도리의 순자와 무가 담긴 천 가방을 든 남색 점퍼의 영호가 나란히 미소 지으며 걸어간다.',
      image: 'images/scene-08.png',
      previewUrl: scene08Img,
      ken_burns: 'zoom_out',
    },
  ],
  audio: {
    tts_provider: 'edge',
    voice: 'ko-KR-SunHiNeural',
    rate: '-8%',
    bgm_volume_db: -22,
  },
  subtitles: {
    font_family: 'Noto Sans KR',
    font_size: 58,
    max_lines: 2,
    high_contrast: true,
  },
  metadata: {
    titles: {
      A: '“순자야, 너 맞지?” 남편 보낸 지 3년, 시장에서 만난 첫사랑이 건넨 낡은 봉투',
      B: '남편을 보낸 지 삼 년, 첫사랑의 봉투 모서리에서 남편의 파란 실밥을 보았습니다',
    },
    description:
      '남편을 보내고 세 번째 겨울, 시장에서 겨울 무 하나를 고르던 순자 앞에 열아홉 여름의 첫사랑 영호가 나타납니다.\n그가 건넨 누런 봉투 모서리에는 낯익은 파란 실 세 땀이 남아 있었지요.\n\n세월이 흘러도 잊히지 않는 따뜻한 인연과, 떠난 이가 남긴 다정한 마지막 배려를 편안한 낭독과 큰 자막으로 들어보세요.\n\n💛 이야기가 마음에 남으셨다면 구독과 좋아요, 그리고 아래 [Super Thanks]로 다음 저녁 이야기를 응원해 주실 수 있습니다.',
    pinned_comment:
      '순자가 파란 실밥 세 땀을 보고 남편을 떠올린 것처럼, 여러분에게도 손끝의 작은 흔적으로 기억되는 소중한 사람이 있으신가요? 편한 만큼만 댓글로 나누어 주세요. 오늘도 따뜻한 저녁 보내시길 바랍니다. 💛 (Super Thanks로 보내주시는 응원은 다음 이야기를 만드는 큰 힘이 됩니다.)',
    tags: ['시니어라디오', '황혼로맨스', '오디오북', '중년감동사연', '잠들기전듣는이야기', '큰자막'],
    monetization: {
      adsense_region: 'US',
      super_thanks_enabled: true,
      affiliate_cta: 'none',
      iherb_url: 'https://www.iherb.com/?rcode=EXAMPLE',
    },
  },
}

/** Exact 3-scene Codex fixture from PR #6 (samples/ep01-demo/episode.json) for instant cross-agent verification */
export const CODEX_EP01_DEMO: StudioEpisode = {
  schema_version: '1.0',
  id: 'ep01-demo',
  title: '순자야, 너 맞지? 남편 삼 년 뒤 시장에서 다시 만난 첫사랑, 그가 내민 낡은 봉투',
  narration:
    '남편을 보내고 세 번째 겨울이었다. 순자는 늘 가던 시장에서 무를 하나 골랐다. 반으로 잘라 달라는 말이 아직도 입에 붙지 않았다. “순자야, 너 맞지?” 그 목소리에 동전 하나가 손을 빠져나갔다. 생선 가게 기둥 아래, 한쪽 신발 끝으로 동전을 막아 선 남자가 있었다. 영호였다. 열아홉 여름에 마지막 인사도 못 하고 헤어진 사람이었다. “손 펴 봐. 이거 네 거다.” 동전인 줄 알았는데 손바닥에 닿은 건 누렇게 바랜 봉투였다. 모서리를 파란 실로 세 땀 꿰맨 자국. 순자는 그 실을 알았다. 바늘귀를 못 찾는 남편 대신 제가 실을 꿰어 주던 저녁이 떠올랐다. “우리 집 양반을 어떻게 알아?” 영호는 대답 대신 무를 집어 들었다. “이거 무겁지. 국밥 한 그릇 먹고 가자. 얘기가 좀 길다.”',
  scenes: SAMPLE_EPISODE_01.scenes.slice(0, 3),
  audio: {
    tts_provider: 'edge',
    voice: 'ko-KR-SunHiNeural',
    rate: '-8%',
  },
  subtitles: {
    font_family: 'Noto Sans KR',
    font_size: 58,
    max_lines: 2,
    high_contrast: true,
  },
  metadata: {
    titles: {
      A: '“순자야, 너 맞지?” 시장에서 다시 만난 첫사랑이 건넨 낡은 봉투',
      B: '남편을 보낸 지 삼 년, 첫사랑의 봉투에서 남편의 바느질을 보았습니다',
    },
    description:
      '겨울 무 하나를 사러 간 순자가 옛사람을 만납니다. 그가 내민 봉투 모서리에는 낯익은 파란 실밥이 남아 있었지요. 이 영상은 창작 단편의 약 1분 분량 발췌입니다. 이야기가 마음에 남으셨다면 Super Thanks로 다음 이야기를 응원하실 수 있어요.',
    pinned_comment:
      '순자가 파란 실밥을 보고 떠올린 것처럼, 여러분에게도 손끝으로 기억하는 사람이 있나요? 편한 만큼만 들려주세요.',
    monetization: {
      adsense_region: 'US',
      super_thanks_enabled: true,
      affiliate_cta: 'none',
    },
  },
}
