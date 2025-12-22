// guestbook-write/index.mjs
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { ComprehendClient, DetectSentimentCommand } from '@aws-sdk/client-comprehend';
import { randomUUID } from 'crypto';

const ddbClient = new DynamoDBClient({ region: 'ap-northeast-2' });
const ddb = DynamoDBDocumentClient.from(ddbClient);
const comprehend = new ComprehendClient({ region: 'ap-northeast-2' });
const TABLE_NAME = 'guestbook';

export const handler = async (event) => {
  let body;
  try {
    // 요청 본문(body) 파싱
    body = JSON.parse(event.body || '{}');
    const { username, message } = body;
    if (!username || !message) {
      return { statusCode: 400, body: JSON.stringify('이름과 메시지가 필요합니다.') };
    }

    // AI(Comprehend)로 감정 분석
    const sentimentResult = await comprehend.send(new DetectSentimentCommand({
      Text: message,
      LanguageCode: 'ko' // 한국어 감정 분석
    }));

    // 분석 결과에 따라 상태 결정
    let status = 'approved'; // 기본값 승인
    if (sentimentResult.Sentiment === 'NEGATIVE') {
      status = 'pending'; // '부정적'이면 대기 상태로
    }

    // DynamoDB에 저장할 항목 준비
    const newItem = {
      messageId: randomUUID(), // 고유한 메시지 ID 생성
      username: username.trim(),
      message: message.trim(),
      status: status,
      likes: 0, // '좋아요' 카운트 0으로 초기화
      createdAt: new Date().toISOString() // 생성 시간 기록
    };

    // DynamoDB에 쓰기
    await ddb.send(new PutCommand({
      TableName: TABLE_NAME,
      Item: newItem
    }));
    return { statusCode: 200, body: JSON.stringify(newItem) };

  } catch (e) {
    console.error("Critical Error:", e);
    return { statusCode: 500, body: JSON.stringify(`서버 에러: ${e.message}`) };
  }
};