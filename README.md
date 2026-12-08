<picture><source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.webp" /><img src="docs/cover-light.webp" width="100%" alt="Serverless AI 방명록: Amazon Comprehend로 글의 감정을 분석해 부정적인 글은 게시를 보류하는 방명록. 글 작성 → 감정 분석 → 게시 또는 보류" /></picture>

**서버 없이 AWS 관리형 서비스만으로 만든 방명록입니다.**

> 2025.11 ~ 2025.12 · 개인 프로젝트 · 클라우드 네이티브 수업 기말 프로젝트

AWS 교재 8장 '마이크로 서비스 기반 웹서비스' 실습을 바탕으로 기능을 넓혀 구현했습니다. 글을 저장할 때 Amazon Comprehend로 감정을 분석해, 부정적인 글은 바로 게시하지 않고 보류합니다. 아키텍처 설계부터 Lambda, API Gateway, DynamoDB, S3 구성까지 직접 했습니다.

## 주요 기능

- **방명록 작성과 조회:** 이름과 메시지를 입력해 저장하고 전체 목록을 볼 수 있습니다.
- **좋아요:** 메시지마다 좋아요를 누르면 `likes` 값이 1씩 늘어납니다.
- **부정적인 글 걸러 내기:** 저장할 때 Comprehend 감정 분석 결과가 `NEGATIVE`면 `pending` 상태로 저장해 목록에 보이지 않게 합니다.
- **완전 서버리스:** S3 정적 호스팅 → API Gateway → Lambda → DynamoDB (+ Comprehend)로만 구성했습니다.

## 기술 스택

| 구분 | 사용 기술 |
| :--- | :--- |
| 프론트엔드 | HTML, JavaScript (S3 정적 웹 호스팅) |
| API | Amazon API Gateway |
| 백엔드 | AWS Lambda (Node.js 22.x) |
| 데이터베이스 | Amazon DynamoDB |
| AI | Amazon Comprehend (감정 분석) |

## 아키텍처

![AWS 아키텍처](docs/AWS_architecture.png)

## 배포 방법

1. **DynamoDB 테이블 만들기:** 테이블 이름 `guestbook`, 파티션 키 `messageId`
2. **Lambda 실행용 IAM 역할 만들기:** DynamoDB 접근, Lambda 기본 실행, Comprehend 읽기 권한
3. **Lambda 함수 3개 만들기:** 런타임 `Node.js 22.x`로 만들고 `lambda/*/index.mjs` 코드를 배포합니다.
4. **API Gateway 라우트 연결:** 아래 API 표대로 연결하고 CORS를 설정합니다.
5. **S3 정적 웹 호스팅:** `frontend/index.html`의 API 주소를 내 API Gateway Invoke URL로 바꾼 뒤 업로드합니다.

## 폴더 구조

```text
serverless-ai-guestbook/
├── docs/
│   └── AWS_architecture.png
├── frontend/
│   └── index.html
└── lambda/
    ├── guestbook-like/index.mjs
    ├── guestbook-read/index.mjs
    └── guestbook-write/index.mjs
```

## API

| 메서드 | 경로 | Lambda | 하는 일 |
| :--- | :--- | :--- | :--- |
| `POST` | `/messages` | `guestbook-write` | `username`, `message`를 받아 Comprehend(`LanguageCode: "ko"`)로 감정을 분석하고 `status`를 정해 저장 (PutItem) |
| `GET` | `/messages` | `guestbook-read` | `status = approved`인 글만 조회해 `createdAt` 최신순으로 반환 (Scan + FilterExpression) |
| `POST` | `/messages/{id}/like` | `guestbook-like` | 해당 `messageId`의 `likes`를 1 늘림 (UpdateItem) |

브라우저에서 직접 호출하므로 API Gateway에 CORS 설정이 필요합니다.

## 데이터 모델

DynamoDB `guestbook` 테이블에 아래 형식으로 저장합니다.

```json
{
  "messageId": "uuid",
  "username": "홍길동",
  "message": "안녕하세요",
  "status": "approved",
  "likes": 0,
  "createdAt": "2025-11-18T00:00:00.000Z"
}
```

`status`는 기본값이 `approved`이고, 감정 분석 결과가 `NEGATIVE`면 `pending`(보류)이 됩니다.
