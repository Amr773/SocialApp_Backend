import type { Types } from "mongoose";
import type { EmailEnum } from "../../common/enums/email.enum.js";
import { client } from "./redis.connection.js";
class RedisService {
  blackListTokenKey({
    userId,
    tokenId,
  }: {
    userId: string | Types.ObjectId;
    tokenId: string;
  }) {
    return `blackListToken::${userId}::${tokenId}`;
  }

  getOTPKey({ email, emailType }: { email: string; emailType: EmailEnum }) {
    return `OTP::${email}::${emailType}`;
  }

  getOTPReqNoKey({
    email,
    emailType,
  }: {
    email: string;
    emailType: EmailEnum;
  }) {
    return `OTP::${email}::${emailType}::No`;
  }

  getOTPBlockedKey({
    email,
    emailType,
  }: {
    email: string;
    emailType: EmailEnum;
  }) {
    return `OTP::${email}::${emailType}::Blocked`;
  }

  getOTPBlockedKeyTimeout({
    email,
    emailType,
  }: {
    email: string;
    emailType: EmailEnum;
  }) {
    return `OTP::${email}::${emailType}::BlockedNo`;
  }

  getLoginAttemptsKey = ({ email }: { email: string }) =>
    `loginAttempts:${email}`;

  getLoginBlockedKey = ({ email }: { email: string }) =>
    `loginBlocked:${email}`;

  getTwoFALoginKey = ({ email }: { email: string }) => `twoFALogin:${email}`;

  async set({
    key,
    value,
    exType = "EX",
    exValue = 120,
  }: {
    key: string;
    value: string | number;
    exType?: "EX" | "PX" | "EXAT" | "PXAT";
    exValue?: number;
  }) {
    return await client.set(key, value, {
      expiration: { type: exType, value: Math.floor(exValue) },
    });
  }

  async incr(key: string) {
    return await client.incr(key);
  }
  async decr(key: string) {
    return await client.decr(key);
  }
  async get(key: string) {
    return await client.get(key);
  }

  async mget(keys: string[]) {
    return await client.mGet(keys);
  }
  async ttl(key: string) {
    return await client.ttl(key);
  }

  async exists(key: string) {
    return await client.exists(key);
  }

  async persist(key: string) {
    return await client.persist(key);
  }

  async remove(keys: string | string[]) {
    return await client.del(keys);
  }

  async update(key: string, value: string | number) {
    if (!(await this.exists(key))) {
      return 0;
    }

    await client.set(key, value);
    return 1;
  }
  async setExpire(key: string, seconds: number) {
    return await client.expire(key, Math.floor(seconds));
  }

  getFCMKey(userId: Types.ObjectId | string) {
    return `FCM::${userId}`;
  }

  async addFCMTokenToSet(userId: Types.ObjectId | string, fcmToken: string) {
    return await client.sAdd(this.getFCMKey(userId), fcmToken);
  }

  async getMembersFCMTokens(userId: Types.ObjectId | string) {
    return await client.sMembers(this.getFCMKey(userId));
  }

  getSocketIoKey(userId: Types.ObjectId | string) {
    return `SocketIoUserIds::${userId}`;
  }

  async addSocketIoIdSet(userId: Types.ObjectId | string, SocketId: string) {
    return await client.sAdd(this.getSocketIoKey(userId), SocketId);
  }

  async remvoeSocketId(userId: Types.ObjectId | string, SocketId: string) {
    return await client.sRem(this.getSocketIoKey(userId), SocketId);
  }

  async getMemberSocketIoIds(userId: Types.ObjectId | string) {
    return await client.sMembers(this.getSocketIoKey(userId));
  }
}

export default new RedisService();
