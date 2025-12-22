// guestbook-read/index.mjs
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

const ddbClient = new DynamoDBClient({ region: 'ap-northeast-2' });
const ddb = DynamoDBDocumentClient.from(ddbClient);
const TABLE_NAME = 'guestbook';

export const handler = async (event) => {
  try {
    // DynamoDB에서 Scan 명령 준비
    const result = await ddb.send(new ScanCommand({
      TableName: TABLE_NAME,
      // status' 속성이 'approved'인 항목만 가져옴
      FilterExpression: "#s = :status", // #s는 
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":status": "approved" }
    }));

    // 날짜순으로 정렬 (최신글이 위로 오도록)
    const sortedItems = result.Items.sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );

    return { 
      statusCode: 200, 
      headers: { 
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(sortedItems)
    };

  } catch (e) {
    console.error("Error:", e);
    return { statusCode: 500, body: JSON.stringify(`서버 에러: ${e.message}`) };
  }
};