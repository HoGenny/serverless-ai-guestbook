# 📮 university-cloudnative-final-project

클라우드 네이티브 수업 **기말 프로젝트**로 진행한 **AWS 서버리스(Serverless) 방명록 웹서비스**입니다.  
AWS 교재 8장 ‘마이크로 서비스 기반 웹서비스’ 실습을 기반으로 확장 구현했습니다.

---

## ✨ 주요 기능

- **방명록 작성/조회**
  - 이름(username)과 메시지(message)를 입력해 저장하고, 전체 목록을 조회할 수 있습니다.
- **좋아요 기능**
  - 각 방명록 메시지에 좋아요를 누르면 likes 값이 증가합니다.
- **AI 기반 부정 메시지 필터링**
  - 메시지 저장 시 **Amazon Comprehend**로 감정 분석을 수행하고, 부정(NEGATIVE)인 경우 숨김/보류 상태로 저장되도록 구성했습니다.
- **완전 서버리스 구성**
  - S3(정적 호스팅) → API Gateway → Lambda → DynamoDB (+ Comprehend)

---

## 🏗 아키텍처

![AWS Architecture](./docs/AWS_architecture.png)

---

## 📦 프로젝트 구조

```
📦university-cloudnative-final-project
 ┣ 📂docs
 ┃ ┗ 📜AWS_architecture.png
 ┣ 📂frontend
 ┃ ┗ 📜index.html
 ┗ 📂lambda
   ┣ 📂guestbook-like
   ┃ ┗ 📜index.mjs
   ┣ 📂guestbook-read
   ┃ ┗ 📜index.mjs
   ┗ 📂guestbook-write
     ┗ 📜index.mjs
```

---

## 🔌 API 구성 (API Gateway)

- `POST /messages` → `guestbook-write`
- `GET /messages` → `guestbook-read`
- `POST /messages/{id}/like` → `guestbook-like`

> 브라우저에서 호출되므로 **CORS 설정**이 필요합니다. (예: `Access-Control-Allow-Origin: *` 등)

---

## 🧠 데이터 모델 (DynamoDB)

- 테이블: `guestbook`
- 파티션 키: `messageId`

Lambda에서 저장하는 항목 예시(코드 기준):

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

- `status`
  - 기본: `approved`
  - Comprehend 감정 분석 결과가 `NEGATIVE`인 경우: `pending`(숨김/보류)

---

## ⚙️ Lambda 함수 역할

### `guestbook-write`
- 요청 본문(JSON)에서 `username`, `message`를 읽어옵니다.
- Amazon Comprehend로 감정 분석을 수행합니다. (`LanguageCode: "ko"`)
- 결과에 따라 `status`를 결정한 뒤 DynamoDB에 저장합니다. (PutItem)

### `guestbook-read`
- DynamoDB에서 `status = approved` 인 항목만 조회합니다. (Scan + FilterExpression)
- `createdAt` 기준으로 최신순 정렬 후 반환합니다.

### `guestbook-like`
- Path Parameter의 `{id}` 를 받아 해당 `messageId`의 `likes`를 1 증가시킵니다. (UpdateItem)

---

## 🚀 배포 흐름 (AWS)

아래 순서로 구성합니다.

1. **DynamoDB 테이블 생성**
   - 테이블: `guestbook`
   - 파티션 키: `messageId`

2. **IAM Role 생성 (Lambda 실행 권한)**
   - 예: DynamoDB 접근 권한, Lambda 기본 실행 권한, Comprehend 읽기 권한

3. **Lambda 함수 3개 생성**
   - 런타임: `Node.js 22.x`
   - 각 함수에 `/lambda/*/index.mjs` 코드 배포

4. **API Gateway에 라우트 연결**
   - `POST /messages` → write
   - `GET /messages` → read
   - `POST /messages/{id}/like` → like
   - CORS 설정

5. **S3 정적 웹 호스팅**
   - `/frontend/index.html` 업로드
   - `index.html` 내부의 API 엔드포인트를 본인 API Gateway Invoke URL로 설정

---

## 📝 참고

- 프론트엔드: `/frontend/index.html`
- 백엔드: `/lambda/*` (3개의 Lambda 함수로 분리)
- 아키텍처 다이어그램: `./docs/AWS_architecture.png`