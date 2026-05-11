const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, ScanCommand } = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({ region: "eu-central-1" });
const ddbDocClient = DynamoDBDocumentClient.from(client);

async function getAllWords() {
    const data = await ddbDocClient.send(new ScanCommand({ TableName: "ImpostorWords" }));
    return data.Items;
}

module.exports = { getAllWords };