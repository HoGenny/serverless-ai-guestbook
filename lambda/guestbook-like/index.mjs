// guestbook-like/index.mjs
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const ddbClient = new DynamoDBClient({ region: 'ap-northeast-2' });
const ddb = DynamoDBDocumentClient.from(ddbClient);
const TABLE_NAME = 'guestbook';

export const handler = async (event) => {
  try {
    // URL 경로에서 '좋아요' 누를 메시지 ID 추출
    const messageId = event.pathParameters.id; 

    if (!messageId) {
      return { statusCode: 400, body: JSON.stringify('messageId가 없습니다.') };
    }

    // UpdateCommand
    const result = await ddb.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { messageId },
      UpdateExpression: "SET likes = likes + :inc", 
      ExpressionAttributeValues: { ":inc": 1 },
      ReturnValues: "UPDATED_NEW"
    }));

    return { 
      statusCode: 200, 
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify(result.Attributes) // 새 'likes' 카운트 반환
    };

  } catch (e) {
    console.error("Error:", e);
    return { statusCode: 500, body: JSON.stringify(`서버 에러: ${e.message}`) };
  }
};