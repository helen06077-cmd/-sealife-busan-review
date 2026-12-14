/* 어데GO 앱 v104에서 2026-12-14에 그대로 뽑은 값. 손으로 고치지 않는다.
   조건: 연인 · 부산역 도착 · one = 2026-12-20 당일 중구 / two = 2026-12-20~21, 1일차 중구 · 2일차 해운대구. 이동 시간은 추정이다.
   TRIPS[일정][언어]: 결과 화면이 쓰는 값(앱 resultModel())
   DETAIL[일정][언어][날]: 앱의 '이날 자세히 보기' 화면에서 따로 읽은 값. 둘을 견주려고 일부러 따로 둔다
   MOVES[언어]: 앱이 쓰는 이동 수단 이름 */
window.TRIPS = {
 "one": {
  "ko": {
   "title": "부산 당일 여행",
   "dateText": "12/20 (일)",
   "who": "💑 연인",
   "days": [
    {
     "no": 1,
     "gu": "중구",
     "dateText": "12/20 (일)",
     "count": 7,
     "stops": [
      {
       "idx": 0,
       "t": "10:00",
       "kind": "spot",
       "label": "관광",
       "icon": "📍",
       "name": "부산민주공원",
       "q": "부산민주공원"
      },
      {
       "idx": 1,
       "t": "11:30",
       "kind": "meal",
       "label": "점심",
       "icon": "🍽️",
       "name": "켄짱카레 본점",
       "q": "켄짱카레 본점"
      },
      {
       "idx": 2,
       "t": "12:40",
       "kind": "spot",
       "label": "관광",
       "icon": "📍",
       "name": "부산영화체험박물관",
       "q": "부산영화체험박물관"
      },
      {
       "idx": 3,
       "t": "14:20",
       "kind": "cafe",
       "label": "카페",
       "icon": "☕",
       "name": "바우노바커피",
       "q": "바우노바커피"
      },
      {
       "idx": 4,
       "t": "15:10",
       "kind": "spot",
       "label": "관광",
       "icon": "📍",
       "name": "부산북항마리나",
       "q": "부산북항마리나"
      },
      {
       "idx": 5,
       "t": "18:00",
       "kind": "meal",
       "label": "저녁",
       "icon": "🍽️",
       "name": "이정태본참치",
       "q": "이정태본참치"
      },
      {
       "idx": 6,
       "t": "19:30",
       "kind": "spot",
       "label": "야간",
       "icon": "📍",
       "name": "부산타워(다이아몬드타워) 전망대",
       "q": "다이아몬드타워"
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "bus",
       "min": 24
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 3,
       "toIdx": 4,
       "mode": "taxi",
       "min": 9
      },
      {
       "fromIdx": 4,
       "toIdx": 5,
       "mode": "walk",
       "min": 15
      },
      {
       "fromIdx": 5,
       "toIdx": 6,
       "mode": "walk",
       "min": 10
      }
     ],
     "arrive": {
      "icon": "🚄",
      "name": "부산역 도착",
      "leg": {
       "mode": "bus",
       "min": 20
      }
     },
     "back": {
      "icon": "🚄",
      "name": "부산역으로",
      "leg": {
       "mode": "bus",
       "min": 18
      },
      "replace": false
     },
     "sum": {
      "start": "10:00",
      "end": "19:30",
      "move": 68,
      "walks": 4,
      "walkMin": 35,
      "walkMax": 15,
      "walkLevel": 2
     }
    }
   ]
  },
  "en": {
   "title": "Your Busan day trip",
   "dateText": "Sun 12/20",
   "who": "💑 Couple",
   "days": [
    {
     "no": 1,
     "gu": "Jung-gu",
     "dateText": "Sun 12/20",
     "count": 7,
     "stops": [
      {
       "idx": 0,
       "t": "10:00",
       "kind": "spot",
       "label": "Sight",
       "icon": "📍",
       "name": "Busan Democracy Park",
       "q": "부산민주공원"
      },
      {
       "idx": 1,
       "t": "11:30",
       "kind": "meal",
       "label": "Lunch",
       "icon": "🍽️",
       "name": "켄짱카레 본점",
       "q": "켄짱카레 본점"
      },
      {
       "idx": 2,
       "t": "12:40",
       "kind": "spot",
       "label": "Sight",
       "icon": "📍",
       "name": "Busan Museum of Movies",
       "q": "부산영화체험박물관"
      },
      {
       "idx": 3,
       "t": "14:20",
       "kind": "cafe",
       "label": "Cafe",
       "icon": "☕",
       "name": "Baunova Coffee",
       "q": "바우노바커피"
      },
      {
       "idx": 4,
       "t": "15:10",
       "kind": "spot",
       "label": "Sight",
       "icon": "📍",
       "name": "Busan North Port Marina",
       "q": "부산북항마리나"
      },
      {
       "idx": 5,
       "t": "18:00",
       "kind": "meal",
       "label": "Dinner",
       "icon": "🍽️",
       "name": "Lee Jeong-tae Tuna",
       "q": "이정태본참치"
      },
      {
       "idx": 6,
       "t": "19:30",
       "kind": "spot",
       "label": "Night",
       "icon": "📍",
       "name": "Busan Tower (Diamond Tower) Observatory",
       "q": "다이아몬드타워"
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "bus",
       "min": 24
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 3,
       "toIdx": 4,
       "mode": "taxi",
       "min": 9
      },
      {
       "fromIdx": 4,
       "toIdx": 5,
       "mode": "walk",
       "min": 15
      },
      {
       "fromIdx": 5,
       "toIdx": 6,
       "mode": "walk",
       "min": 10
      }
     ],
     "arrive": {
      "icon": "🚄",
      "name": "Arrive: Busan Station",
      "leg": {
       "mode": "bus",
       "min": 20
      }
     },
     "back": {
      "icon": "🚄",
      "name": "Back to Busan Station",
      "leg": {
       "mode": "bus",
       "min": 18
      },
      "replace": false
     },
     "sum": {
      "start": "10:00",
      "end": "19:30",
      "move": 68,
      "walks": 4,
      "walkMin": 35,
      "walkMax": 15,
      "walkLevel": 2
     }
    }
   ]
  },
  "zh": {
   "title": "釜山一日游",
   "dateText": "12/20（周日）",
   "who": "💑 情侣",
   "days": [
    {
     "no": 1,
     "gu": "中区",
     "dateText": "12/20（周日）",
     "count": 7,
     "stops": [
      {
       "idx": 0,
       "t": "10:00",
       "kind": "spot",
       "label": "景点",
       "icon": "📍",
       "name": "釜山民主公园",
       "q": "부산민주공원"
      },
      {
       "idx": 1,
       "t": "11:30",
       "kind": "meal",
       "label": "午餐",
       "icon": "🍽️",
       "name": "Kenjjang咖喱 总店",
       "q": "켄짱카레 본점"
      },
      {
       "idx": 2,
       "t": "12:40",
       "kind": "spot",
       "label": "景点",
       "icon": "📍",
       "name": "釜山电影体验博物馆",
       "q": "부산영화체험박물관"
      },
      {
       "idx": 3,
       "t": "14:20",
       "kind": "cafe",
       "label": "咖啡店",
       "icon": "☕",
       "name": "Baunova Coffee",
       "q": "바우노바커피"
      },
      {
       "idx": 4,
       "t": "15:10",
       "kind": "spot",
       "label": "景点",
       "icon": "📍",
       "name": "釜山北港游艇码头",
       "q": "부산북항마리나"
      },
      {
       "idx": 5,
       "t": "18:00",
       "kind": "meal",
       "label": "晚餐",
       "icon": "🍽️",
       "name": "李正泰金枪鱼",
       "q": "이정태본참치"
      },
      {
       "idx": 6,
       "t": "19:30",
       "kind": "spot",
       "label": "夜间",
       "icon": "📍",
       "name": "釜山塔（钻石塔）观景台",
       "q": "다이아몬드타워"
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "bus",
       "min": 24
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 3,
       "toIdx": 4,
       "mode": "taxi",
       "min": 9
      },
      {
       "fromIdx": 4,
       "toIdx": 5,
       "mode": "walk",
       "min": 15
      },
      {
       "fromIdx": 5,
       "toIdx": 6,
       "mode": "walk",
       "min": 10
      }
     ],
     "arrive": {
      "icon": "🚄",
      "name": "抵达釜山站",
      "leg": {
       "mode": "bus",
       "min": 20
      }
     },
     "back": {
      "icon": "🚄",
      "name": "前往釜山站",
      "leg": {
       "mode": "bus",
       "min": 18
      },
      "replace": false
     },
     "sum": {
      "start": "10:00",
      "end": "19:30",
      "move": 68,
      "walks": 4,
      "walkMin": 35,
      "walkMax": 15,
      "walkLevel": 2
     }
    }
   ]
  },
  "ja": {
   "title": "釜山日帰り旅",
   "dateText": "12/20(日)",
   "who": "💑 カップル",
   "days": [
    {
     "no": 1,
     "gu": "中区",
     "dateText": "12/20(日)",
     "count": 7,
     "stops": [
      {
       "idx": 0,
       "t": "10:00",
       "kind": "spot",
       "label": "名所",
       "icon": "📍",
       "name": "釜山民主公園",
       "q": "부산민주공원"
      },
      {
       "idx": 1,
       "t": "11:30",
       "kind": "meal",
       "label": "昼食",
       "icon": "🍽️",
       "name": "ケンちゃんカレー 本店",
       "q": "켄짱카레 본점"
      },
      {
       "idx": 2,
       "t": "12:40",
       "kind": "spot",
       "label": "名所",
       "icon": "📍",
       "name": "釜山映画体験博物館",
       "q": "부산영화체험박물관"
      },
      {
       "idx": 3,
       "t": "14:20",
       "kind": "cafe",
       "label": "カフェ",
       "icon": "☕",
       "name": "Baunova Coffee",
       "q": "바우노바커피"
      },
      {
       "idx": 4,
       "t": "15:10",
       "kind": "spot",
       "label": "名所",
       "icon": "📍",
       "name": "釜山北港マリーナ",
       "q": "부산북항마리나"
      },
      {
       "idx": 5,
       "t": "18:00",
       "kind": "meal",
       "label": "夕食",
       "icon": "🍽️",
       "name": "イ・ジョンテ本マグロ",
       "q": "이정태본참치"
      },
      {
       "idx": 6,
       "t": "19:30",
       "kind": "spot",
       "label": "夜",
       "icon": "📍",
       "name": "釜山タワー（ダイヤモンドタワー）展望台",
       "q": "다이아몬드타워"
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "bus",
       "min": 24
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 3,
       "toIdx": 4,
       "mode": "taxi",
       "min": 9
      },
      {
       "fromIdx": 4,
       "toIdx": 5,
       "mode": "walk",
       "min": 15
      },
      {
       "fromIdx": 5,
       "toIdx": 6,
       "mode": "walk",
       "min": 10
      }
     ],
     "arrive": {
      "icon": "🚄",
      "name": "釜山駅に到着",
      "leg": {
       "mode": "bus",
       "min": 20
      }
     },
     "back": {
      "icon": "🚄",
      "name": "釜山駅へ",
      "leg": {
       "mode": "bus",
       "min": 18
      },
      "replace": false
     },
     "sum": {
      "start": "10:00",
      "end": "19:30",
      "move": 68,
      "walks": 4,
      "walkMin": 35,
      "walkMax": 15,
      "walkLevel": 2
     }
    }
   ]
  }
 },
 "two": {
  "ko": {
   "title": "부산 1박 2일",
   "dateText": "12/20 (일) → 12/21 (월)",
   "who": "💑 연인",
   "days": [
    {
     "no": 1,
     "gu": "중구",
     "dateText": "12/20 (일)",
     "count": 7,
     "stops": [
      {
       "idx": 0,
       "t": "11:00",
       "kind": "spot",
       "label": "관광",
       "icon": "📍",
       "name": "부산민주공원",
       "q": "부산민주공원"
      },
      {
       "idx": 1,
       "t": "12:20",
       "kind": "meal",
       "label": "점심",
       "icon": "🍽️",
       "name": "켄짱카레 본점",
       "q": "켄짱카레 본점"
      },
      {
       "idx": 2,
       "t": "13:40",
       "kind": "spot",
       "label": "관광",
       "icon": "📍",
       "name": "부산영화체험박물관",
       "q": "부산영화체험박물관"
      },
      {
       "idx": 3,
       "t": "15:10",
       "kind": "cafe",
       "label": "카페",
       "icon": "☕",
       "name": "바우노바커피",
       "q": "바우노바커피"
      },
      {
       "idx": 4,
       "t": "16:10",
       "kind": "spot",
       "label": "관광",
       "icon": "📍",
       "name": "부산북항마리나",
       "q": "부산북항마리나"
      },
      {
       "idx": 5,
       "t": "18:00",
       "kind": "meal",
       "label": "저녁",
       "icon": "🍽️",
       "name": "이정태본참치",
       "q": "이정태본참치"
      },
      {
       "idx": 6,
       "t": "19:30",
       "kind": "spot",
       "label": "야간",
       "icon": "📍",
       "name": "부산타워(다이아몬드타워) 전망대",
       "q": "다이아몬드타워"
      },
      {
       "idx": 7,
       "t": "21:30",
       "kind": "stay",
       "label": "숙소",
       "icon": "🛏️",
       "name": "남포동·광복동 권역",
       "q": null
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "bus",
       "min": 24
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 3,
       "toIdx": 4,
       "mode": "taxi",
       "min": 9
      },
      {
       "fromIdx": 4,
       "toIdx": 5,
       "mode": "walk",
       "min": 15
      },
      {
       "fromIdx": 5,
       "toIdx": 6,
       "mode": "walk",
       "min": 10
      }
     ],
     "arrive": {
      "icon": "🚄",
      "name": "부산역 도착",
      "leg": {
       "mode": "bus",
       "min": 20
      }
     },
     "back": null,
     "sum": {
      "start": "11:00",
      "end": "21:30",
      "move": 68,
      "walks": 4,
      "walkMin": 35,
      "walkMax": 15,
      "walkLevel": 2
     }
    },
    {
     "no": 2,
     "gu": "해운대구",
     "dateText": "12/21 (월)",
     "count": 4,
     "stops": [
      {
       "idx": 0,
       "t": "10:00",
       "kind": "spot",
       "label": "관광",
       "icon": "📍",
       "name": "영화의전당",
       "q": "영화의전당"
      },
      {
       "idx": 1,
       "t": "12:20",
       "kind": "meal",
       "label": "점심",
       "icon": "🍽️",
       "name": "소촌갈비찜 해운대해리단길점",
       "q": "소촌갈비찜 해운대해리단길점"
      },
      {
       "idx": 2,
       "t": "13:40",
       "kind": "spot",
       "label": "관광",
       "icon": "📍",
       "name": "SEA LIFE 부산아쿠아리움",
       "q": "SEA LIFE 부산아쿠아리움"
      },
      {
       "idx": 3,
       "t": "15:50",
       "kind": "cafe",
       "label": "카페",
       "icon": "☕",
       "name": "은쏨",
       "q": "은쏨"
      },
      {
       "idx": 4,
       "t": "16:40",
       "kind": "stay",
       "label": "귀가",
       "icon": "🛏️",
       "name": "부산역·김해공항·사상터미널 방향으로 이동",
       "q": null
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "subway",
       "min": 22
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 10
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 12
      }
     ],
     "arrive": null,
     "back": {
      "icon": "🚄",
      "name": "부산역으로",
      "leg": {
       "mode": "subway",
       "min": 55
      },
      "replace": true
     },
     "sum": {
      "start": "10:00",
      "end": "16:40",
      "move": 44,
      "walks": 2,
      "walkMin": 22,
      "walkMax": 12,
      "walkLevel": 1
     }
    }
   ]
  },
  "en": {
   "title": "Your 2-day Busan trip",
   "dateText": "Sun 12/20 → Mon 12/21",
   "who": "💑 Couple",
   "days": [
    {
     "no": 1,
     "gu": "Jung-gu",
     "dateText": "Sun 12/20",
     "count": 7,
     "stops": [
      {
       "idx": 0,
       "t": "11:00",
       "kind": "spot",
       "label": "Sight",
       "icon": "📍",
       "name": "Busan Democracy Park",
       "q": "부산민주공원"
      },
      {
       "idx": 1,
       "t": "12:20",
       "kind": "meal",
       "label": "Lunch",
       "icon": "🍽️",
       "name": "켄짱카레 본점",
       "q": "켄짱카레 본점"
      },
      {
       "idx": 2,
       "t": "13:40",
       "kind": "spot",
       "label": "Sight",
       "icon": "📍",
       "name": "Busan Museum of Movies",
       "q": "부산영화체험박물관"
      },
      {
       "idx": 3,
       "t": "15:10",
       "kind": "cafe",
       "label": "Cafe",
       "icon": "☕",
       "name": "Baunova Coffee",
       "q": "바우노바커피"
      },
      {
       "idx": 4,
       "t": "16:10",
       "kind": "spot",
       "label": "Sight",
       "icon": "📍",
       "name": "Busan North Port Marina",
       "q": "부산북항마리나"
      },
      {
       "idx": 5,
       "t": "18:00",
       "kind": "meal",
       "label": "Dinner",
       "icon": "🍽️",
       "name": "Lee Jeong-tae Tuna",
       "q": "이정태본참치"
      },
      {
       "idx": 6,
       "t": "19:30",
       "kind": "spot",
       "label": "Night",
       "icon": "📍",
       "name": "Busan Tower (Diamond Tower) Observatory",
       "q": "다이아몬드타워"
      },
      {
       "idx": 7,
       "t": "21:30",
       "kind": "stay",
       "label": "Stay",
       "icon": "🛏️",
       "name": "Nampo-dong & Gwangbok-dong area",
       "q": null
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "bus",
       "min": 24
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 3,
       "toIdx": 4,
       "mode": "taxi",
       "min": 9
      },
      {
       "fromIdx": 4,
       "toIdx": 5,
       "mode": "walk",
       "min": 15
      },
      {
       "fromIdx": 5,
       "toIdx": 6,
       "mode": "walk",
       "min": 10
      }
     ],
     "arrive": {
      "icon": "🚄",
      "name": "Arrive: Busan Station",
      "leg": {
       "mode": "bus",
       "min": 20
      }
     },
     "back": null,
     "sum": {
      "start": "11:00",
      "end": "21:30",
      "move": 68,
      "walks": 4,
      "walkMin": 35,
      "walkMax": 15,
      "walkLevel": 2
     }
    },
    {
     "no": 2,
     "gu": "Haeundae-gu",
     "dateText": "Mon 12/21",
     "count": 4,
     "stops": [
      {
       "idx": 0,
       "t": "10:00",
       "kind": "spot",
       "label": "Sight",
       "icon": "📍",
       "name": "Busan Cinema Center",
       "q": "영화의전당"
      },
      {
       "idx": 1,
       "t": "12:20",
       "kind": "meal",
       "label": "Lunch",
       "icon": "🍽️",
       "name": "Sochon Galbijjim (Haeridan-gil)",
       "q": "소촌갈비찜 해운대해리단길점"
      },
      {
       "idx": 2,
       "t": "13:40",
       "kind": "spot",
       "label": "Sight",
       "icon": "📍",
       "name": "SEA LIFE Busan Aquarium",
       "q": "SEA LIFE 부산아쿠아리움"
      },
      {
       "idx": 3,
       "t": "15:50",
       "kind": "cafe",
       "label": "Cafe",
       "icon": "☕",
       "name": "Eunssom",
       "q": "은쏨"
      },
      {
       "idx": 4,
       "t": "16:40",
       "kind": "stay",
       "label": "Return",
       "icon": "🛏️",
       "name": "Head to Busan Station, Gimhae Airport or Sasang Terminal",
       "q": null
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "subway",
       "min": 22
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 10
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 12
      }
     ],
     "arrive": null,
     "back": {
      "icon": "🚄",
      "name": "Back to Busan Station",
      "leg": {
       "mode": "subway",
       "min": 55
      },
      "replace": true
     },
     "sum": {
      "start": "10:00",
      "end": "16:40",
      "move": 44,
      "walks": 2,
      "walkMin": 22,
      "walkMax": 12,
      "walkLevel": 1
     }
    }
   ]
  },
  "zh": {
   "title": "釜山1晚2天",
   "dateText": "12/20（周日） → 12/21（周一）",
   "who": "💑 情侣",
   "days": [
    {
     "no": 1,
     "gu": "中区",
     "dateText": "12/20（周日）",
     "count": 7,
     "stops": [
      {
       "idx": 0,
       "t": "11:00",
       "kind": "spot",
       "label": "景点",
       "icon": "📍",
       "name": "釜山民主公园",
       "q": "부산민주공원"
      },
      {
       "idx": 1,
       "t": "12:20",
       "kind": "meal",
       "label": "午餐",
       "icon": "🍽️",
       "name": "Kenjjang咖喱 总店",
       "q": "켄짱카레 본점"
      },
      {
       "idx": 2,
       "t": "13:40",
       "kind": "spot",
       "label": "景点",
       "icon": "📍",
       "name": "釜山电影体验博物馆",
       "q": "부산영화체험박물관"
      },
      {
       "idx": 3,
       "t": "15:10",
       "kind": "cafe",
       "label": "咖啡店",
       "icon": "☕",
       "name": "Baunova Coffee",
       "q": "바우노바커피"
      },
      {
       "idx": 4,
       "t": "16:10",
       "kind": "spot",
       "label": "景点",
       "icon": "📍",
       "name": "釜山北港游艇码头",
       "q": "부산북항마리나"
      },
      {
       "idx": 5,
       "t": "18:00",
       "kind": "meal",
       "label": "晚餐",
       "icon": "🍽️",
       "name": "李正泰金枪鱼",
       "q": "이정태본참치"
      },
      {
       "idx": 6,
       "t": "19:30",
       "kind": "spot",
       "label": "夜间",
       "icon": "📍",
       "name": "釜山塔（钻石塔）观景台",
       "q": "다이아몬드타워"
      },
      {
       "idx": 7,
       "t": "21:30",
       "kind": "stay",
       "label": "住宿",
       "icon": "🛏️",
       "name": "南浦洞·光复洞一带",
       "q": null
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "bus",
       "min": 24
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 3,
       "toIdx": 4,
       "mode": "taxi",
       "min": 9
      },
      {
       "fromIdx": 4,
       "toIdx": 5,
       "mode": "walk",
       "min": 15
      },
      {
       "fromIdx": 5,
       "toIdx": 6,
       "mode": "walk",
       "min": 10
      }
     ],
     "arrive": {
      "icon": "🚄",
      "name": "抵达釜山站",
      "leg": {
       "mode": "bus",
       "min": 20
      }
     },
     "back": null,
     "sum": {
      "start": "11:00",
      "end": "21:30",
      "move": 68,
      "walks": 4,
      "walkMin": 35,
      "walkMax": 15,
      "walkLevel": 2
     }
    },
    {
     "no": 2,
     "gu": "海云台区",
     "dateText": "12/21（周一）",
     "count": 4,
     "stops": [
      {
       "idx": 0,
       "t": "10:00",
       "kind": "spot",
       "label": "景点",
       "icon": "📍",
       "name": "电影殿堂",
       "q": "영화의전당"
      },
      {
       "idx": 1,
       "t": "12:20",
       "kind": "meal",
       "label": "午餐",
       "icon": "🍽️",
       "name": "小村炖排骨 海云台海里团路店",
       "q": "소촌갈비찜 해운대해리단길점"
      },
      {
       "idx": 2,
       "t": "13:40",
       "kind": "spot",
       "label": "景点",
       "icon": "📍",
       "name": "SEA LIFE 釜山水族馆",
       "q": "SEA LIFE 부산아쿠아리움"
      },
      {
       "idx": 3,
       "t": "15:50",
       "kind": "cafe",
       "label": "咖啡店",
       "icon": "☕",
       "name": "恩松",
       "q": "은쏨"
      },
      {
       "idx": 4,
       "t": "16:40",
       "kind": "stay",
       "label": "返程",
       "icon": "🛏️",
       "name": "前往釜山站·金海机场·沙上客运站",
       "q": null
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "subway",
       "min": 22
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 10
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 12
      }
     ],
     "arrive": null,
     "back": {
      "icon": "🚄",
      "name": "前往釜山站",
      "leg": {
       "mode": "subway",
       "min": 55
      },
      "replace": true
     },
     "sum": {
      "start": "10:00",
      "end": "16:40",
      "move": 44,
      "walks": 2,
      "walkMin": 22,
      "walkMax": 12,
      "walkLevel": 1
     }
    }
   ]
  },
  "ja": {
   "title": "釜山1泊2日",
   "dateText": "12/20(日) → 12/21(月)",
   "who": "💑 カップル",
   "days": [
    {
     "no": 1,
     "gu": "中区",
     "dateText": "12/20(日)",
     "count": 7,
     "stops": [
      {
       "idx": 0,
       "t": "11:00",
       "kind": "spot",
       "label": "名所",
       "icon": "📍",
       "name": "釜山民主公園",
       "q": "부산민주공원"
      },
      {
       "idx": 1,
       "t": "12:20",
       "kind": "meal",
       "label": "昼食",
       "icon": "🍽️",
       "name": "ケンちゃんカレー 本店",
       "q": "켄짱카레 본점"
      },
      {
       "idx": 2,
       "t": "13:40",
       "kind": "spot",
       "label": "名所",
       "icon": "📍",
       "name": "釜山映画体験博物館",
       "q": "부산영화체험박물관"
      },
      {
       "idx": 3,
       "t": "15:10",
       "kind": "cafe",
       "label": "カフェ",
       "icon": "☕",
       "name": "Baunova Coffee",
       "q": "바우노바커피"
      },
      {
       "idx": 4,
       "t": "16:10",
       "kind": "spot",
       "label": "名所",
       "icon": "📍",
       "name": "釜山北港マリーナ",
       "q": "부산북항마리나"
      },
      {
       "idx": 5,
       "t": "18:00",
       "kind": "meal",
       "label": "夕食",
       "icon": "🍽️",
       "name": "イ・ジョンテ本マグロ",
       "q": "이정태본참치"
      },
      {
       "idx": 6,
       "t": "19:30",
       "kind": "spot",
       "label": "夜",
       "icon": "📍",
       "name": "釜山タワー（ダイヤモンドタワー）展望台",
       "q": "다이아몬드타워"
      },
      {
       "idx": 7,
       "t": "21:30",
       "kind": "stay",
       "label": "宿泊",
       "icon": "🛏️",
       "name": "南浦洞・光復洞一帯",
       "q": null
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "bus",
       "min": 24
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 5
      },
      {
       "fromIdx": 3,
       "toIdx": 4,
       "mode": "taxi",
       "min": 9
      },
      {
       "fromIdx": 4,
       "toIdx": 5,
       "mode": "walk",
       "min": 15
      },
      {
       "fromIdx": 5,
       "toIdx": 6,
       "mode": "walk",
       "min": 10
      }
     ],
     "arrive": {
      "icon": "🚄",
      "name": "釜山駅に到着",
      "leg": {
       "mode": "bus",
       "min": 20
      }
     },
     "back": null,
     "sum": {
      "start": "11:00",
      "end": "21:30",
      "move": 68,
      "walks": 4,
      "walkMin": 35,
      "walkMax": 15,
      "walkLevel": 2
     }
    },
    {
     "no": 2,
     "gu": "海雲台区",
     "dateText": "12/21(月)",
     "count": 4,
     "stops": [
      {
       "idx": 0,
       "t": "10:00",
       "kind": "spot",
       "label": "名所",
       "icon": "📍",
       "name": "映画の殿堂",
       "q": "영화의전당"
      },
      {
       "idx": 1,
       "t": "12:20",
       "kind": "meal",
       "label": "昼食",
       "icon": "🍽️",
       "name": "ソチョン カルビチム 海雲台ヘリダンギル店",
       "q": "소촌갈비찜 해운대해리단길점"
      },
      {
       "idx": 2,
       "t": "13:40",
       "kind": "spot",
       "label": "名所",
       "icon": "📍",
       "name": "SEA LIFE釜山アクアリウム",
       "q": "SEA LIFE 부산아쿠아리움"
      },
      {
       "idx": 3,
       "t": "15:50",
       "kind": "cafe",
       "label": "カフェ",
       "icon": "☕",
       "name": "ウンッソム",
       "q": "은쏨"
      },
      {
       "idx": 4,
       "t": "16:40",
       "kind": "stay",
       "label": "帰路",
       "icon": "🛏️",
       "name": "釜山駅・金海空港・沙上ターミナル方面へ移動",
       "q": null
      }
     ],
     "legs": [
      {
       "fromIdx": 0,
       "toIdx": 1,
       "mode": "subway",
       "min": 22
      },
      {
       "fromIdx": 1,
       "toIdx": 2,
       "mode": "walk",
       "min": 10
      },
      {
       "fromIdx": 2,
       "toIdx": 3,
       "mode": "walk",
       "min": 12
      }
     ],
     "arrive": null,
     "back": {
      "icon": "🚄",
      "name": "釜山駅へ",
      "leg": {
       "mode": "subway",
       "min": 55
      },
      "replace": true
     },
     "sum": {
      "start": "10:00",
      "end": "16:40",
      "move": 44,
      "walks": 2,
      "walkMin": 22,
      "walkMax": 12,
      "walkLevel": 1
     }
    }
   ]
  }
 }
};
window.DETAIL = {
 "one": {
  "ko": [
   [
    {
     "time": "",
     "name": "부산역 도착",
     "kind": "",
     "leg": "버스 20분",
     "mode": "bus",
     "how": "걸어서 1분 → 🚌 43번 부산역 → 부산터널위 → 걸어서 9분"
    },
    {
     "time": "10:00",
     "name": "부산민주공원",
     "kind": "📍 관광",
     "leg": "버스 24분",
     "mode": "bus",
     "how": "걸어서 8분 → 🚌 43번 금호아파트 → 중구청.메리놀병원 → 걸어서 6분"
    },
    {
     "time": "11:30",
     "name": "켄짱카레 본점",
     "kind": "🍽️ 점심",
     "leg": "도보 5분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "12:40",
     "name": "부산영화체험박물관",
     "kind": "📍 관광",
     "leg": "도보 5분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "14:20",
     "name": "바우노바커피",
     "kind": "☕ 카페",
     "leg": "택시 9분",
     "mode": "taxi",
     "how": "걸으면 21분이라 짧은 택시가 편해요"
    },
    {
     "time": "15:10",
     "name": "부산북항마리나",
     "kind": "📍 관광",
     "leg": "도보 15분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "18:00",
     "name": "이정태본참치",
     "kind": "🍽️ 저녁",
     "leg": "도보 10분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "19:30",
     "name": "부산타워(다이아몬드타워) 전망대",
     "kind": "📍 야간",
     "leg": "버스 18분",
     "mode": "bus",
     "how": "걸어서 6분 → 🚌 81번 백산기념관.영화체험박물관 → 부산역 → 걸어서 1분"
    },
    {
     "time": "",
     "name": "부산역으로",
     "kind": "",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ]
  ],
  "en": [
   [
    {
     "time": "",
     "name": "Arrive: Busan Station",
     "kind": "",
     "leg": "Bus 20 min",
     "mode": "bus",
     "how": "1 min walk → 🚌 Bus 43 Busan Station (No. 03719) → Above Busan Tunnel (No. 01010) → 9 min walk"
    },
    {
     "time": "10:00",
     "name": "Busan Democracy Park",
     "kind": "📍 Sight",
     "leg": "Bus 24 min",
     "mode": "bus",
     "how": "8 min walk → 🚌 Bus 43 Geumho Apartments (No. 01014) → Jung-gu Office / Maryknoll Hospital (No. 01022) → 6 min walk"
    },
    {
     "time": "11:30",
     "name": "켄짱카레 본점",
     "kind": "🍽️ Lunch",
     "leg": "Walk 5 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "12:40",
     "name": "Busan Museum of Movies",
     "kind": "📍 Sight",
     "leg": "Walk 5 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "14:20",
     "name": "Baunova Coffee",
     "kind": "☕ Cafe",
     "leg": "Taxi 9 min",
     "mode": "taxi",
     "how": "It is a 21-min walk, so a short taxi ride is easier"
    },
    {
     "time": "15:10",
     "name": "Busan North Port Marina",
     "kind": "📍 Sight",
     "leg": "Walk 15 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "18:00",
     "name": "Lee Jeong-tae Tuna",
     "kind": "🍽️ Dinner",
     "leg": "Walk 10 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "19:30",
     "name": "Busan Tower (Diamond Tower) Observatory",
     "kind": "📍 Night",
     "leg": "Bus 18 min",
     "mode": "bus",
     "how": "6 min walk → 🚌 Bus 81 Baeksan Memorial Hall / Busan Museum of Movies (No. 01048) → Busan Station (No. 03720) → 1 min walk"
    },
    {
     "time": "",
     "name": "Back to Busan Station",
     "kind": "",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ]
  ],
  "zh": [
   [
    {
     "time": "",
     "name": "抵达釜山站",
     "kind": "",
     "leg": "公交 20分钟",
     "mode": "bus",
     "how": "步行1分钟 → 🚌 43路 釜山站 (No. 03719) → 釜山隧道上方 (No. 01010) → 步行9分钟"
    },
    {
     "time": "10:00",
     "name": "釜山民主公园",
     "kind": "📍 景点",
     "leg": "公交 24分钟",
     "mode": "bus",
     "how": "步行8分钟 → 🚌 43路 Geumho 公寓 (No. 01014) → 中区政府 / Maryknoll 医院 (No. 01022) → 步行6分钟"
    },
    {
     "time": "11:30",
     "name": "Kenjjang咖喱 总店",
     "kind": "🍽️ 午餐",
     "leg": "步行 5分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "12:40",
     "name": "釜山电影体验博物馆",
     "kind": "📍 景点",
     "leg": "步行 5分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "14:20",
     "name": "Baunova Coffee",
     "kind": "☕ 咖啡店",
     "leg": "出租车 9分钟",
     "mode": "taxi",
     "how": "步行要21分钟，短程出租车更方便"
    },
    {
     "time": "15:10",
     "name": "釜山北港游艇码头",
     "kind": "📍 景点",
     "leg": "步行 15分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "18:00",
     "name": "李正泰金枪鱼",
     "kind": "🍽️ 晚餐",
     "leg": "步行 10分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "19:30",
     "name": "釜山塔（钻石塔）观景台",
     "kind": "📍 夜间",
     "leg": "公交 18分钟",
     "mode": "bus",
     "how": "步行6分钟 → 🚌 81路 白山纪念馆 / 电影体验博物馆 (No. 01048) → 釜山站 (No. 03720) → 步行1分钟"
    },
    {
     "time": "",
     "name": "前往釜山站",
     "kind": "",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ]
  ],
  "ja": [
   [
    {
     "time": "",
     "name": "釜山駅に到着",
     "kind": "",
     "leg": "バス 20分",
     "mode": "bus",
     "how": "徒歩1分 → 🚌 43番 釜山駅 (No. 03719) → 釜山トンネル上 (No. 01010) → 徒歩9分"
    },
    {
     "time": "10:00",
     "name": "釜山民主公園",
     "kind": "📍 名所",
     "leg": "バス 24分",
     "mode": "bus",
     "how": "徒歩8分 → 🚌 43番 Geumho アパート (No. 01014) → 中区庁 / メリノール病院 (No. 01022) → 徒歩6分"
    },
    {
     "time": "11:30",
     "name": "ケンちゃんカレー 本店",
     "kind": "🍽️ 昼食",
     "leg": "徒歩 5分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "12:40",
     "name": "釜山映画体験博物館",
     "kind": "📍 名所",
     "leg": "徒歩 5分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "14:20",
     "name": "Baunova Coffee",
     "kind": "☕ カフェ",
     "leg": "タクシー 9分",
     "mode": "taxi",
     "how": "歩くと21分なので、短いタクシーが楽です"
    },
    {
     "time": "15:10",
     "name": "釜山北港マリーナ",
     "kind": "📍 名所",
     "leg": "徒歩 15分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "18:00",
     "name": "イ・ジョンテ本マグロ",
     "kind": "🍽️ 夕食",
     "leg": "徒歩 10分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "19:30",
     "name": "釜山タワー（ダイヤモンドタワー）展望台",
     "kind": "📍 夜",
     "leg": "バス 18分",
     "mode": "bus",
     "how": "徒歩6分 → 🚌 81番 白山記念館 / 映画体験博物館 (No. 01048) → 釜山駅 (No. 03720) → 徒歩1分"
    },
    {
     "time": "",
     "name": "釜山駅へ",
     "kind": "",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ]
  ]
 },
 "two": {
  "ko": [
   [
    {
     "time": "",
     "name": "부산역 도착",
     "kind": "",
     "leg": "버스 20분",
     "mode": "bus",
     "how": "걸어서 1분 → 🚌 43번 부산역 → 부산터널위 → 걸어서 9분"
    },
    {
     "time": "11:00",
     "name": "부산민주공원",
     "kind": "📍 관광",
     "leg": "버스 24분",
     "mode": "bus",
     "how": "걸어서 8분 → 🚌 43번 금호아파트 → 중구청.메리놀병원 → 걸어서 6분"
    },
    {
     "time": "12:20",
     "name": "켄짱카레 본점",
     "kind": "🍽️ 점심",
     "leg": "도보 5분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "13:40",
     "name": "부산영화체험박물관",
     "kind": "📍 관광",
     "leg": "도보 5분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "15:10",
     "name": "바우노바커피",
     "kind": "☕ 카페",
     "leg": "택시 9분",
     "mode": "taxi",
     "how": "걸으면 21분이라 짧은 택시가 편해요"
    },
    {
     "time": "16:10",
     "name": "부산북항마리나",
     "kind": "📍 관광",
     "leg": "도보 15분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "18:00",
     "name": "이정태본참치",
     "kind": "🍽️ 저녁",
     "leg": "도보 10분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "19:30",
     "name": "부산타워(다이아몬드타워) 전망대",
     "kind": "📍 야간",
     "leg": "",
     "mode": "",
     "how": ""
    },
    {
     "time": "21:30",
     "name": "남포동·광복동 권역",
     "kind": "🛏️ 숙소",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ],
   [
    {
     "time": "10:00",
     "name": "영화의전당",
     "kind": "📍 관광",
     "leg": "지하철 22분",
     "mode": "subway",
     "how": "걸어서 10분 → 🚇 2호선 센텀시티역 → 해운대역 → 걸어서 2분"
    },
    {
     "time": "12:20",
     "name": "소촌갈비찜 해운대해리단길점",
     "kind": "🍽️ 점심",
     "leg": "도보 10분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "13:40",
     "name": "SEA LIFE 부산아쿠아리움",
     "kind": "📍 관광",
     "leg": "도보 12분",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "15:50",
     "name": "은쏨",
     "kind": "☕ 카페",
     "leg": "지하철 55분",
     "mode": "subway",
     "how": ""
    },
    {
     "time": "16:40",
     "name": "부산역으로",
     "kind": "🛏️ 귀가",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ]
  ],
  "en": [
   [
    {
     "time": "",
     "name": "Arrive: Busan Station",
     "kind": "",
     "leg": "Bus 20 min",
     "mode": "bus",
     "how": "1 min walk → 🚌 Bus 43 Busan Station (No. 03719) → Above Busan Tunnel (No. 01010) → 9 min walk"
    },
    {
     "time": "11:00",
     "name": "Busan Democracy Park",
     "kind": "📍 Sight",
     "leg": "Bus 24 min",
     "mode": "bus",
     "how": "8 min walk → 🚌 Bus 43 Geumho Apartments (No. 01014) → Jung-gu Office / Maryknoll Hospital (No. 01022) → 6 min walk"
    },
    {
     "time": "12:20",
     "name": "켄짱카레 본점",
     "kind": "🍽️ Lunch",
     "leg": "Walk 5 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "13:40",
     "name": "Busan Museum of Movies",
     "kind": "📍 Sight",
     "leg": "Walk 5 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "15:10",
     "name": "Baunova Coffee",
     "kind": "☕ Cafe",
     "leg": "Taxi 9 min",
     "mode": "taxi",
     "how": "It is a 21-min walk, so a short taxi ride is easier"
    },
    {
     "time": "16:10",
     "name": "Busan North Port Marina",
     "kind": "📍 Sight",
     "leg": "Walk 15 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "18:00",
     "name": "Lee Jeong-tae Tuna",
     "kind": "🍽️ Dinner",
     "leg": "Walk 10 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "19:30",
     "name": "Busan Tower (Diamond Tower) Observatory",
     "kind": "📍 Night",
     "leg": "",
     "mode": "",
     "how": ""
    },
    {
     "time": "21:30",
     "name": "Nampo-dong & Gwangbok-dong area",
     "kind": "🛏️ Stay",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ],
   [
    {
     "time": "10:00",
     "name": "Busan Cinema Center",
     "kind": "📍 Sight",
     "leg": "Subway 22 min",
     "mode": "subway",
     "how": "10 min walk → 🚇 Line 2 Centum City Stn. (No. 206) → Haeundae Stn. (No. 203) → 2 min walk"
    },
    {
     "time": "12:20",
     "name": "Sochon Galbijjim (Haeridan-gil)",
     "kind": "🍽️ Lunch",
     "leg": "Walk 10 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "13:40",
     "name": "SEA LIFE Busan Aquarium",
     "kind": "📍 Sight",
     "leg": "Walk 12 min",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "15:50",
     "name": "Eunssom",
     "kind": "☕ Cafe",
     "leg": "Subway 55 min",
     "mode": "subway",
     "how": ""
    },
    {
     "time": "16:40",
     "name": "Back to Busan Station",
     "kind": "🛏️ Return",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ]
  ],
  "zh": [
   [
    {
     "time": "",
     "name": "抵达釜山站",
     "kind": "",
     "leg": "公交 20分钟",
     "mode": "bus",
     "how": "步行1分钟 → 🚌 43路 釜山站 (No. 03719) → 釜山隧道上方 (No. 01010) → 步行9分钟"
    },
    {
     "time": "11:00",
     "name": "釜山民主公园",
     "kind": "📍 景点",
     "leg": "公交 24分钟",
     "mode": "bus",
     "how": "步行8分钟 → 🚌 43路 Geumho 公寓 (No. 01014) → 中区政府 / Maryknoll 医院 (No. 01022) → 步行6分钟"
    },
    {
     "time": "12:20",
     "name": "Kenjjang咖喱 总店",
     "kind": "🍽️ 午餐",
     "leg": "步行 5分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "13:40",
     "name": "釜山电影体验博物馆",
     "kind": "📍 景点",
     "leg": "步行 5分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "15:10",
     "name": "Baunova Coffee",
     "kind": "☕ 咖啡店",
     "leg": "出租车 9分钟",
     "mode": "taxi",
     "how": "步行要21分钟，短程出租车更方便"
    },
    {
     "time": "16:10",
     "name": "釜山北港游艇码头",
     "kind": "📍 景点",
     "leg": "步行 15分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "18:00",
     "name": "李正泰金枪鱼",
     "kind": "🍽️ 晚餐",
     "leg": "步行 10分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "19:30",
     "name": "釜山塔（钻石塔）观景台",
     "kind": "📍 夜间",
     "leg": "",
     "mode": "",
     "how": ""
    },
    {
     "time": "21:30",
     "name": "南浦洞·光复洞一带",
     "kind": "🛏️ 住宿",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ],
   [
    {
     "time": "10:00",
     "name": "电影殿堂",
     "kind": "📍 景点",
     "leg": "地铁 22分钟",
     "mode": "subway",
     "how": "步行10分钟 → 🚇 2号线 Centum City站 (No. 206) → 海云台站 (No. 203) → 步行2分钟"
    },
    {
     "time": "12:20",
     "name": "小村炖排骨 海云台海里团路店",
     "kind": "🍽️ 午餐",
     "leg": "步行 10分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "13:40",
     "name": "SEA LIFE 釜山水族馆",
     "kind": "📍 景点",
     "leg": "步行 12分钟",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "15:50",
     "name": "恩松",
     "kind": "☕ 咖啡店",
     "leg": "地铁 55分钟",
     "mode": "subway",
     "how": ""
    },
    {
     "time": "16:40",
     "name": "前往釜山站",
     "kind": "🛏️ 返程",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ]
  ],
  "ja": [
   [
    {
     "time": "",
     "name": "釜山駅に到着",
     "kind": "",
     "leg": "バス 20分",
     "mode": "bus",
     "how": "徒歩1分 → 🚌 43番 釜山駅 (No. 03719) → 釜山トンネル上 (No. 01010) → 徒歩9分"
    },
    {
     "time": "11:00",
     "name": "釜山民主公園",
     "kind": "📍 名所",
     "leg": "バス 24分",
     "mode": "bus",
     "how": "徒歩8分 → 🚌 43番 Geumho アパート (No. 01014) → 中区庁 / メリノール病院 (No. 01022) → 徒歩6分"
    },
    {
     "time": "12:20",
     "name": "ケンちゃんカレー 本店",
     "kind": "🍽️ 昼食",
     "leg": "徒歩 5分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "13:40",
     "name": "釜山映画体験博物館",
     "kind": "📍 名所",
     "leg": "徒歩 5分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "15:10",
     "name": "Baunova Coffee",
     "kind": "☕ カフェ",
     "leg": "タクシー 9分",
     "mode": "taxi",
     "how": "歩くと21分なので、短いタクシーが楽です"
    },
    {
     "time": "16:10",
     "name": "釜山北港マリーナ",
     "kind": "📍 名所",
     "leg": "徒歩 15分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "18:00",
     "name": "イ・ジョンテ本マグロ",
     "kind": "🍽️ 夕食",
     "leg": "徒歩 10分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "19:30",
     "name": "釜山タワー（ダイヤモンドタワー）展望台",
     "kind": "📍 夜",
     "leg": "",
     "mode": "",
     "how": ""
    },
    {
     "time": "21:30",
     "name": "南浦洞・光復洞一帯",
     "kind": "🛏️ 宿泊",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ],
   [
    {
     "time": "10:00",
     "name": "映画の殿堂",
     "kind": "📍 名所",
     "leg": "地下鉄 22分",
     "mode": "subway",
     "how": "徒歩10分 → 🚇 2号線 Centum City駅 (No. 206) → 海雲台駅 (No. 203) → 徒歩2分"
    },
    {
     "time": "12:20",
     "name": "ソチョン カルビチム 海雲台ヘリダンギル店",
     "kind": "🍽️ 昼食",
     "leg": "徒歩 10分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "13:40",
     "name": "SEA LIFE釜山アクアリウム",
     "kind": "📍 名所",
     "leg": "徒歩 12分",
     "mode": "walk",
     "how": ""
    },
    {
     "time": "15:50",
     "name": "ウンッソム",
     "kind": "☕ カフェ",
     "leg": "地下鉄 55分",
     "mode": "subway",
     "how": ""
    },
    {
     "time": "16:40",
     "name": "釜山駅へ",
     "kind": "🛏️ 帰路",
     "leg": "",
     "mode": "",
     "how": ""
    }
   ]
  ]
 }
};
window.MOVES = {
 "ko": {
  "subway": "지하철",
  "bus": "버스",
  "taxi": "택시",
  "stx": "지하철+택시",
  "mix": "버스+지하철",
  "car": "택시·자차",
  "train": "해변열차",
  "walk": "도보"
 },
 "en": {
  "subway": "Subway",
  "bus": "Bus",
  "taxi": "Taxi",
  "stx": "Subway + taxi",
  "mix": "Bus + subway",
  "car": "Taxi or car",
  "train": "Beach train",
  "walk": "Walk"
 },
 "zh": {
  "subway": "地铁",
  "bus": "公交",
  "taxi": "出租车",
  "stx": "地铁+出租车",
  "mix": "公交+地铁",
  "car": "出租车·自驾",
  "train": "海边列车",
  "walk": "步行"
 },
 "ja": {
  "subway": "地下鉄",
  "bus": "バス",
  "taxi": "タクシー",
  "stx": "地下鉄+タクシー",
  "mix": "バス+地下鉄",
  "car": "タクシー・車",
  "train": "海辺列車",
  "walk": "徒歩"
 }
};
