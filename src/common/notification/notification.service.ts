import admin from "firebase-admin";
import { readFileSync } from "node:fs";
import path from "node:path";
import { FIREBASE_SERVICE_ACCOUNT_PATH } from "../../config/config.service.js";

class NotificationService {
  private _serviceAccount = JSON.parse(
    readFileSync(
      path.resolve(process.cwd(), FIREBASE_SERVICE_ACCOUNT_PATH),
      "utf-8",
    ),
  );

  private _client: admin.app.App;

  constructor() {
    this._client = admin.initializeApp({
      credential: admin.credential.cert(this._serviceAccount),
    });
  }

  async sendNotification({
    token,
    data,
  }: {
    token: string;
    data: { title: string; body: string };
  }) {
    return await this._client.messaging().send({ token, data });
  }

  async sendNotifications({
    tokens,
    data,
  }: {
    tokens: string[];
    data: { title: string; body: string };
  }) {
    await Promise.all(
      tokens.map((token) => {
        return this.sendNotification({ token, data });
      }),
    );
  }
}


export default new NotificationService();
