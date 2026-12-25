/**
 * 2027 손승주 WIN 객관식 노동법 「법필문 I」 검증 목차 및 샘플 연습 지문
 * 주의: 샘플 지문은 [샘플 연습 지문]으로 명확히 표기된 일반 학습용 문항이며,
 * 교재 PDF 원문을 인용하거나 복제한 것이 아닙니다.
 */
window.TOC_DATA = {
  labor1: {
    id: "labor1",
    shortLabel: "노동법 I",
    label: "노동법 I (법필문)",
    bookTitle: "2027 손승주 WIN 객관식 노동법 「법필문 I」",
    defaultOffset: 0,
    chapters: [
      {
        id: "l1-ch1",
        title: "Ch.1 총론",
        startPage: 7,
        themes: [
          { id: "l1-c1-t1", code: "Theme 1", title: "노동의 법원", page: 8 },
          { id: "l1-c1-t2", code: "Theme 2", title: "헌법상 근로권", page: 14 },
          { id: "l1-c1-t3", code: "Theme 3", title: "헌법상 근로 3권", page: 20 },
          { id: "l1-c1-t4", code: "Theme 4", title: "ILO", page: 28 },
          { id: "l1-c1-t5", code: "Theme 5", title: "노동법의 역사", page: 34 }
        ]
      },
      {
        id: "l1-ch2",
        title: "Ch.2 근로기준법 (p.43 / 법 p.44~)",
        startPage: 43,
        themes: [
          { id: "l1-c2-t1", code: "Theme 1", title: "목적과 적용범위", page: 88 },
          { id: "l1-c2-t2", code: "Theme 2", title: "근로자", page: 100 },
          { id: "l1-c2-t3", code: "Theme 3", title: "사용자", page: 104 },
          { id: "l1-c2-t4", code: "Theme 4", title: "기본원칙", page: 108 },
          { id: "l1-c2-t5", code: "Theme 5", title: "취업규칙", page: 120 },
          {
            id: "l1-c2-t6", code: "Theme 6", title: "근로계약", page: 134,
            children: [
              { id: "l1-c2-t6-1", code: "6-1", title: "개설", page: 134 },
              { id: "l1-c2-t6-2", code: "6-2", title: "채용내정", page: 148 },
              { id: "l1-c2-t6-3", code: "6-3", title: "시용", page: 150 }
            ]
          },
          {
            id: "l1-c2-t7", code: "Theme 7", title: "임금", page: 154,
            children: [
              { id: "l1-c2-t7-1", code: "7-1", title: "개설", page: 154 },
              { id: "l1-c2-t7-2", code: "7-2", title: "평균임금", page: 160 },
              { id: "l1-c2-t7-3", code: "7-3", title: "통상임금", page: 166 },
              { id: "l1-c2-t7-4", code: "7-4", title: "휴업수당", page: 172 },
              { id: "l1-c2-t7-5", code: "7-5", title: "도급사용 근로자", page: 176 },
              { id: "l1-c2-t7-6", code: "7-6", title: "임금지급", page: 176 },
              { id: "l1-c2-t7-7", code: "7-7", title: "도급사업·건설업 특례", page: 190 },
              { id: "l1-c2-t7-8", code: "7-8", title: "우선변제", page: 194 },
              { id: "l1-c2-t7-9", code: "7-9", title: "체불사업주 제한", page: 198 }
            ]
          },
          {
            id: "l1-c2-t8", code: "Theme 8", title: "근로시간", page: 204,
            children: [
              { id: "l1-c2-t8-1", code: "8-1", title: "개설", page: 204 },
              { id: "l1-c2-t8-2", code: "8-2", title: "연장·야간·휴일", page: 208 },
              { id: "l1-c2-t8-3", code: "8-3", title: "특례", page: 218 },
              { id: "l1-c2-t8-4", code: "8-4", title: "포괄임금제", page: 230 }
            ]
          },
          {
            id: "l1-c2-t9", code: "Theme 9", title: "휴식", page: 234,
            children: [
              { id: "l1-c2-t9-1", code: "9-1", title: "휴게", page: 234 },
              { id: "l1-c2-t9-2", code: "9-2", title: "휴일", page: 236 },
              { id: "l1-c2-t9-3", code: "9-3", title: "휴가", page: 238 }
            ]
          },
          { id: "l1-c2-t10", code: "Theme 10", title: "여성과 소년", page: 252 },
          {
            id: "l1-c2-t11", code: "Theme 11", title: "인사명령", page: 258,
            children: [
              { id: "l1-c2-t11-1", code: "11-1", title: "배치전환", page: 258 },
              { id: "l1-c2-t11-2", code: "11-2", title: "대기발령", page: 264 },
              { id: "l1-c2-t11-3", code: "11-3", title: "휴직", page: 268 },
              { id: "l1-c2-t11-4", code: "11-4", title: "전적", page: 270 },
              { id: "l1-c2-t11-5", code: "11-5", title: "전출", page: 272 }
            ]
          },
          { id: "l1-c2-t12", code: "Theme 12", title: "징계", page: 274 },
          {
            id: "l1-c2-t13", code: "Theme 13", title: "해고와 근로관계 종료", page: 284,
            children: [
              { id: "l1-c2-t13-1", code: "13-1", title: "해고", page: 284 },
              { id: "l1-c2-t13-2", code: "13-2", title: "실체적 제한", page: 284 },
              { id: "l1-c2-t13-3", code: "13-3", title: "절차적 제한", page: 296 },
              { id: "l1-c2-t13-4", code: "13-4", title: "시기적 제한", page: 304 },
              { id: "l1-c2-t13-5", code: "13-5", title: "부당해고 구제", page: 306 },
              { id: "l1-c2-t13-6", code: "13-6", title: "해고 이외 종료", page: 318 }
            ]
          },
          {
            id: "l1-c2-t14", code: "Theme 14", title: "사업변동", page: 322,
            children: [
              { id: "l1-c2-t14-1", code: "14-1", title: "합병", page: 322 },
              { id: "l1-c2-t14-2", code: "14-2", title: "영업양도", page: 324 },
              { id: "l1-c2-t14-3", code: "14-3", title: "사업위탁", page: 328 },
              { id: "l1-c2-t14-4", code: "14-4", title: "회사분할", page: 328 }
            ]
          },
          { id: "l1-c2-t15", code: "Theme 15", title: "재해보상", page: 330 },
          { id: "l1-c2-t16", code: "Theme 16", title: "부속 기숙사", page: 336 },
          { id: "l1-c2-t17", code: "Theme 17", title: "제재", page: 340 }
        ]
      },
      {
        id: "l1-ch3",
        title: "Ch.3 노동조합 및 노동관계조정법 (p.345 / 법 p.346~)",
        startPage: 345,
        themes: [
          { id: "l1-c3-t1", code: "Theme 1", title: "목적 및 적용범위", page: 382 },
          {
            id: "l1-c3-t2", code: "Theme 2", title: "노조 설립·운영", page: 382,
            children: [
              { id: "l1-c3-t2-1", code: "2-1", title: "설립", page: 382 },
              { id: "l1-c3-t2-2", code: "2-2", title: "운영", page: 400 },
              { id: "l1-c3-t2-3", code: "2-3", title: "근로시간면제", page: 418 },
              { id: "l1-c3-t2-4", code: "2-4", title: "내부통제권", page: 424 },
              { id: "l1-c3-t2-5", code: "2-5", title: "변동", page: 426 },
              { id: "l1-c3-t2-6", code: "2-6", title: "조합활동", page: 432 }
            ]
          },
          {
            id: "l1-c3-t3", code: "Theme 3", title: "단체교섭", page: 438,
            children: [
              { id: "l1-c3-t3-1", code: "3-1", title: "당사자", page: 438 },
              { id: "l1-c3-t3-2", code: "3-2", title: "담당자", page: 458 },
              { id: "l1-c3-t3-3", code: "3-3", title: "대상", page: 464 },
              { id: "l1-c3-t3-4", code: "3-4", title: "성실교섭의무", page: 468 }
            ]
          },
          {
            id: "l1-c3-t4", code: "Theme 4", title: "단체협약", page: 474,
            children: [
              { id: "l1-c3-t4-1", code: "4-1", title: "성질과 성립", page: 474 },
              { id: "l1-c3-t4-2", code: "4-2", title: "규범적 부분", page: 478 },
              { id: "l1-c3-t4-3", code: "4-3", title: "규범적 효력", page: 480 },
              { id: "l1-c3-t4-4", code: "4-4", title: "채무적 부분과 효력", page: 484 },
              { id: "l1-c3-t4-5", code: "4-5", title: "적용", page: 488 }
            ]
          }
        ]
      }
    ]
  },

  civil: {
    id: "civil",
    shortLabel: "민법",
    label: "민법",
    bookTitle: "민법 (기본서 연동용)",
    defaultOffset: 0,
    chapters: [
      {
        id: "cv-ch1",
        title: "Ch.1 민법총칙",
        startPage: 1,
        themes: [
          { id: "cv-c1-t1", code: "Theme 1", title: "법원과 신의성실의 원칙", page: 10 },
          { id: "cv-c1-t2", code: "Theme 2", title: "자연인과 법인", page: 40 },
          { id: "cv-c1-t3", code: "Theme 3", title: "법률행위와 의사표시", page: 90 },
          { id: "cv-c1-t4", code: "Theme 4", title: "대리·무효·취소·조건", page: 140 },
          { id: "cv-c1-t5", code: "Theme 5", title: "소멸시효", page: 190 }
        ]
      },
      {
        id: "cv-ch2",
        title: "Ch.2 채권총론",
        startPage: 220,
        themes: [
          { id: "cv-c2-t1", code: "Theme 1", title: "채권의 목적과 효력", page: 225 },
          { id: "cv-c2-t2", code: "Theme 2", title: "채무불이행과 손해배상", page: 260 },
          { id: "cv-c2-t3", code: "Theme 3", title: "책임재산의 보전", page: 300 },
          { id: "cv-c2-t4", code: "Theme 4", title: "수인의 채권자·채무자", page: 340 },
          { id: "cv-c2-t5", code: "Theme 5", title: "채권의 소멸", page: 380 }
        ]
      },
      {
        id: "cv-ch3",
        title: "Ch.3 채권각론",
        startPage: 410,
        themes: [
          { id: "cv-c3-t1", code: "Theme 1", title: "계약총론", page: 415 },
          { id: "cv-c3-t2", code: "Theme 2", title: "계약각론(매매·임대차·고용·도급 등)", page: 470 },
          { id: "cv-c3-t3", code: "Theme 3", title: "법정채권관계(사무관리·부당이득·불법행위)", page: 540 }
        ]
      }
    ]
  },

  social: {
    id: "social",
    shortLabel: "사회보험법",
    label: "사회보험법",
    bookTitle: "사회보험법 (기본서 연동용)",
    defaultOffset: 0,
    chapters: [
      {
        id: "sc-ch1",
        title: "Ch.1 사회보장기본법",
        startPage: 1,
        themes: [
          { id: "sc-c1-t1", code: "Theme 1", title: "총칙 및 기본이념", page: 5 },
          { id: "sc-c1-t2", code: "Theme 2", title: "사회보장기본계획과 위원회", page: 20 }
        ]
      },
      {
        id: "sc-ch2",
        title: "Ch.2 고용보험 및 산재보험법·징수법",
        startPage: 40,
        themes: [
          { id: "sc-c2-t1", code: "Theme 1", title: "고용보험법 총칙 및 피보험자", page: 45 },
          { id: "sc-c2-t2", code: "Theme 2", title: "실업급여 및 모성보호", page: 85 },
          { id: "sc-c2-t3", code: "Theme 3", title: "산재보험법 업무상 재해", page: 130 },
          { id: "sc-c2-t4", code: "Theme 4", title: "보험료징수법", page: 185 }
        ]
      },
      {
        id: "sc-ch3",
        title: "Ch.3 국민건강보험법·국민연금법",
        startPage: 220,
        themes: [
          { id: "sc-c3-t1", code: "Theme 1", title: "국민건강보험법", page: 225 },
          { id: "sc-c3-t2", code: "Theme 2", title: "국민연금법", page: 280 }
        ]
      }
    ]
  },

  mgmt: {
    id: "mgmt",
    shortLabel: "경영학개론",
    label: "경영학개론",
    bookTitle: "경영학개론 (기본서 연동용)",
    defaultOffset: 0,
    chapters: [
      {
        id: "mg-ch1",
        title: "Ch.1 경영학 일반 및 전략",
        startPage: 1,
        themes: [
          { id: "mg-c1-t1", code: "Theme 1", title: "경영학의 기초와 발전", page: 5 },
          { id: "mg-c1-t2", code: "Theme 2", title: "경영전략과 의사결정", page: 35 }
        ]
      },
      {
        id: "mg-ch2",
        title: "Ch.2 조직행동·인적자원관리",
        startPage: 70,
        themes: [
          { id: "mg-c2-t1", code: "Theme 1", title: "동기부여·리더십·집단역학", page: 75 },
          { id: "mg-c2-t2", code: "Theme 2", title: "조직구조와 조직문화", page: 115 },
          { id: "mg-c2-t3", code: "Theme 3", title: "확보·개발·평가·보상·유지관리", page: 150 }
        ]
      },
      {
        id: "mg-ch3",
        title: "Ch.3 마케팅·생산·재무·회계",
        startPage: 210,
        themes: [
          { id: "mg-c3-t1", code: "Theme 1", title: "마케팅 관리(STP·4P)", page: 215 },
          { id: "mg-c3-t2", code: "Theme 2", title: "생산운영관리", page: 265 },
          { id: "mg-c3-t3", code: "Theme 3", title: "재무관리 및 회계원리", page: 310 }
        ]
      }
    ]
  }
};

window.SEED_QUESTIONS = {
  labor1: [
    {
      id: "l1-s01",
      chapterId: "l1-ch1",
      themeId: "l1-c1-t1",
      page: 8,
      statement: "[샘플 연습 지문] 노동법의 법원 간에 충돌이 발생할 경우 상위법 우선의 원칙이 항상 예외 없이 적용되며, 근로자에게 유리한 하위 규범이라도 우선 적용될 수 없다.",
      answer: "X",
      explanation: "[샘플 해설] 노동법에서는 근로자 보호를 위해 유리한 조건 우선의 원칙이 논의됩니다. 다만 강행법규 위반 여부와 단체협약·취업규칙·근로계약 간 적용 관계를 구분해 학습해야 합니다.",
      tags: ["샘플", "법원"]
    },
    {
      id: "l1-s02",
      chapterId: "l1-ch1",
      themeId: "l1-c1-t2",
      page: 14,
      statement: "[샘플 연습 지문] 헌법상 근로의 권리는 근로의 기회에 대한 자유권적 성격뿐 아니라 국가에 대해 고용증진 등을 요구할 수 있는 사회권적 성격을 함께 가진다.",
      answer: "O",
      explanation: "[샘플 해설] 헌법 제32조의 근로의 권리는 일할 자리에 관한 권리와 일할 환경에 관한 권리를 포함하며, 자유권적·사회권적 성격을 아울러 논의합니다.",
      tags: ["샘플", "근로권"]
    },
    {
      id: "l1-s03",
      chapterId: "l1-ch1",
      themeId: "l1-c1-t3",
      page: 20,
      statement: "[샘플 연습 지문] 헌법상 근로 3권(단결권·단체교섭권·단체행동권)은 법률로도 어떠한 경우에도 제한할 수 없는 절대적 기본권이다.",
      answer: "X",
      explanation: "[샘플 해설] 근로 3권도 헌법 제37조 제2항에 따라 국가안전보장·질서유지·공공복리를 위하여 필요한 경우에 한해 법률로써 제한할 수 있으나, 본질적 내용은 침해할 수 없습니다.",
      tags: ["샘플", "근로3권"]
    },
    {
      id: "l1-s04",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t1",
      page: 88,
      statement: "[샘플 연습 지문] 근로기준법은 원칙적으로 상시 5명 이상의 근로자를 사용하는 모든 사업 또는 사업장에 전면 적용되며, 동거하는 친족만을 사용하는 사업장에는 적용되지 않는다.",
      answer: "O",
      explanation: "[샘플 해설] 근로기준법 제11조 제1항 본문 및 단서에 따른 기본 적용범위 원칙입니다. 4인 이하 사업장은 대통령령이 정하는 일부 규정만 적용됩니다.",
      tags: ["샘플", "적용범위"]
    },
    {
      id: "l1-s05",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t2",
      page: 100,
      statement: "[샘플 연습 지문] 근로기준법상 근로자에 해당하는지는 계약의 형식이 고용계약인지 도급·위임계약인지 여부만으로 결정한다.",
      answer: "X",
      explanation: "[샘플 해설] 판례는 계약의 형식이 아니라 실질에 있어 임금을 목적으로 종속적인 관계에서 사용자에게 근로를 제공하였는지에 따라 판단합니다.",
      tags: ["샘플", "근로자성"]
    },
    {
      id: "l1-s06",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t5",
      page: 120,
      statement: "[샘플 연습 지문] 사용자가 취업규칙을 근로자에게 불리하게 변경하는 경우에는 근로자 과반수로 조직된 노동조합이 없으면 근로자 과반수의 의견을 듣기만 하면 족하다.",
      answer: "X",
      explanation: "[샘플 해설] 불이익 변경 시에는 과반수 노조(없으면 근로자 과반수)의 '의견 청취'가 아니라 '동의'를 받아야 합니다(근로기준법 제94조 제1항 단서).",
      tags: ["샘플", "취업규칙"]
    },
    {
      id: "l1-s07",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t6-3",
      page: 150,
      statement: "[샘플 연습 지문] 시용기간 중인 근로자에 대한 본채용 거부는 유보된 해약권의 행사로서 해고에 해당하므로, 정식 근로자 해고와 동일하게 합리적 이유가 있어야 한다.",
      answer: "O",
      explanation: "[샘플 해설] 유보해약권의 행사는 정식 해고보다 다소 넓게 인정될 수 있으나, 객관적으로 합리적인 이유가 존재하고 사회통념상 상당하다고 인정되어야 합니다.",
      tags: ["샘플", "시용"]
    },
    {
      id: "l1-s08",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t7-3",
      page: 166,
      statement: "[샘플 연습 지문] 통상임금은 소정근로의 대가로 정기적·일률적으로 지급되는 임금으로, 실제 연장·야간·휴일근로를 하였는지 여부와는 구별되는 개념이다.",
      answer: "O",
      explanation: "[샘플 해설] 통상임금은 연장·야간·휴일근로수당 등의 산정 기초가 되는 사전적·정기적·일률적 임금 개념입니다(최신 대법원 전원합의체 법리 및 교재 본문 함께 확인).",
      tags: ["샘플", "통상임금"]
    },
    {
      id: "l1-s09",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t7-6",
      page: 176,
      statement: "[샘플 연습 지문] 임금은 법령이나 단체협약에 특별한 규정이 있는 경우를 제외하고는 통화로 직접 근로자에게 그 전액을 매월 1회 이상 일정한 날짜를 정하여 지급하여야 한다.",
      answer: "O",
      explanation: "[샘플 해설] 근로기준법 제43조의 임금지급 4대 원칙(통화불·직접불·전액불·정기불)을 정리한 기본 문항입니다.",
      tags: ["샘플", "임금지급"]
    },
    {
      id: "l1-s10",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t8-2",
      page: 208,
      statement: "[샘플 연습 지문] 사용자가 근로자에게 야간근로(오후 10시부터 다음 날 오전 6시 사이)를 시킨 경우에도 통상임금의 100분의 50 이상을 가산하여 지급하여야 한다.",
      answer: "O",
      explanation: "[샘플 해설] 근로기준법 제56조 제3항에 따라 야간근로에 대하여는 통상임금의 50% 이상을 가산 지급해야 합니다.",
      tags: ["샘플", "근로시간"]
    },
    {
      id: "l1-s11",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t9-1",
      page: 234,
      statement: "[샘플 연습 지문] 근로시간이 4시간인 경우에는 30분 이상, 8시간인 경우에는 1시간 이상의 휴게시간을 근로시간 도중에 주어야 한다.",
      answer: "O",
      explanation: "[샘플 해설] 근로기준법 제54조 제1항에 따라 근로시간 도중에 자유롭게 이용할 수 있는 휴게시간을 부여해야 합니다.",
      tags: ["샘플", "휴게"]
    },
    {
      id: "l1-s12",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t13-3",
      page: 296,
      statement: "[샘플 연습 지문] 사용자가 근로자를 해고하려면 해고사유와 해고시기를 서면으로 통지하여야 효력이 있으며, 구두나 전화 통보만으로는 원칙적으로 효력이 없다.",
      answer: "O",
      explanation: "[샘플 해설] 근로기준법 제27조에 따라 해고사유와 해고시기의 서면통지는 해고의 효력요건입니다.",
      tags: ["샘플", "해고절차"]
    },
    {
      id: "l1-s13",
      chapterId: "l1-ch2",
      themeId: "l1-c2-t13-4",
      page: 304,
      statement: "[샘플 연습 지문] 산전·산후의 여성이 법에 따라 휴업한 기간과 그 후 30일 동안은 사용자가 일시보상을 지급하더라도 해고할 수 없다.",
      answer: "O",
      explanation: "[샘플 해설] 근로기준법 제23조 제2항의 절대적 해고금지기간 중 일시보상 예외는 업무상 부상·질병 요양기간에 관한 것이며, 산전·산후휴업기간에는 적용되지 않습니다.",
      tags: ["샘플", "해고금지"]
    },
    {
      id: "l1-s14",
      chapterId: "l1-ch3",
      themeId: "l1-c3-t2-1",
      page: 382,
      statement: "[샘플 연습 지문] 노조법상 노동조합이 설립되려면 행정관청의 설립신고증을 교부받아야 하며, 이 신고증 교부가 없으면 어떠한 경우에도 헌법상 단결권의 주체가 될 수 없다.",
      answer: "X",
      explanation: "[샘플 해설] 법외노조는 노조법상 특정 보호나 조정신청 등은 제한되나, 헌법상 단결권과 근로3권의 주체성 자체가 전부 부정되는 것은 아닙니다.",
      tags: ["샘플", "노조설립"]
    },
    {
      id: "l1-s15",
      chapterId: "l1-ch3",
      themeId: "l1-c3-t3-4",
      page: 468,
      statement: "[샘플 연습 지문] 성실교섭의무는 상대방의 요구를 반드시 수락하여 단체협약을 체결해야 하는 결과의무까지 포함한다.",
      answer: "X",
      explanation: "[샘플 해설] 성실교섭의무는 성실한 자세로 교섭에 임해야 할 행위의무이지, 합의를 강제하는 결과의무는 아닙니다.",
      tags: ["샘플", "단체교섭"]
    },
    {
      id: "l1-s16",
      chapterId: "l1-ch3",
      themeId: "l1-c3-t4-3",
      page: 480,
      statement: "[샘플 연습 지문] 단체협약의 규범적 부분에 위반하는 취업규칙 또는 근로계약 부분은 원칙적으로 무효가 되며, 무효로 된 부분은 단체협약이 정한 기준에 따른다.",
      answer: "O",
      explanation: "[샘플 해설] 노조법 제33조 제1항·제2항의 강행적·보충적 효력에 관한 기본 원리입니다.",
      tags: ["샘플", "단체협약"]
    }
  ],
  civil: [
    {
      id: "cv-s01",
      chapterId: "cv-ch1",
      themeId: "cv-c1-t3",
      page: 90,
      statement: "[샘플 연습 지문] 비진의표시는 원칙적으로 표시된 대로 효력이 생기지만, 상대방이 표의자의 진의 아님을 알았거나 알 수 있었을 경우에는 무효가 된다.",
      answer: "O",
      explanation: "[샘플 해설] 민법 제107조 제1항 본문 및 단서에 따른 기본 규정입니다.",
      tags: ["샘플", "의사표시"]
    },
    {
      id: "cv-s02",
      chapterId: "cv-ch1",
      themeId: "cv-c1-t5",
      page: 190,
      statement: "[샘플 연습 지문] 소멸시효의 완성을 주장할 수 있는 자는 시효가 완성되면 이익을 받을 권리가 있으나, 소멸시효 기간은 법률행위로 연장하거나 가중할 수 없다.",
      answer: "O",
      explanation: "[샘플 해설] 민법 제184조 제2항에 따라 소멸시효는 법률행위에 의해 배제·연장 또는 가중할 수 없으나 단축 또는 경감은 가능합니다.",
      tags: ["샘플", "소멸시효"]
    }
  ],
  social: [
    {
      id: "sc-s01",
      chapterId: "sc-ch1",
      themeId: "sc-c1-t1",
      page: 5,
      statement: "[샘플 연습 지문] 사회보장기본법상 사회보장은 사회보험, 공공부조, 사회서비스로 구분된다.",
      answer: "O",
      explanation: "[샘플 해설] 사회보장기본법 제3조의 사회보장 3대 축 정의입니다.",
      tags: ["샘플", "사회보장기본법"]
    },
    {
      id: "sc-s02",
      chapterId: "sc-ch2",
      themeId: "sc-c2-t1",
      page: 45,
      statement: "[샘플 연습 지문] 고용보험법은 적용 제외 근로자를 제외하고는 원칙적으로 근로자를 사용하는 모든 사업 또는 사업장에 적용된다.",
      answer: "O",
      explanation: "[샘플 해설] 고용보험법 제8조에 따른 적용범위 원칙입니다.",
      tags: ["샘플", "고용보험법"]
    }
  ],
  mgmt: [
    {
      id: "mg-s01",
      chapterId: "mg-ch2",
      themeId: "mg-c2-t1",
      page: 75,
      statement: "[샘플 연습 지문] 허즈버그(Herzberg)의 2요인 이론에서 급여와 작업환경은 대표적인 동기요인에 해당한다.",
      answer: "X",
      explanation: "[샘플 해설] 급여·작업환경·감독 등은 불만을 예방하는 위생요인(Hygiene factor)이며, 성취감·인정·책임감 등이 동기요인(Motivator)입니다.",
      tags: ["샘플", "동기부여"]
    },
    {
      id: "mg-s02",
      chapterId: "mg-ch3",
      themeId: "mg-c3-t1",
      page: 215,
      statement: "[샘플 연습 지문] 마케팅 믹스의 4P는 제품(Product), 가격(Price), 유통(Place), 촉진(Promotion)으로 구성된다.",
      answer: "O",
      explanation: "[샘플 해설] 매카시(McCarthy)가 정립한 전통적 마케팅 4P 구성 요소입니다.",
      tags: ["샘플", "마케팅"]
    }
  ]
};
