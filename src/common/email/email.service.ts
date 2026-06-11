import redisService from "../../DB/Redis/redis.service.js";
import type { EmailEnum } from "../enums/email.enum.js";
import { BadRequestException } from "../exceptions/domin.exception.js";
import { generateOTP } from "../OTP/otp.js";
import { hashOperation } from "../security/hash.js";
import sendEmail from "./email.config.js";

class EmailService {
  private _redisMethod = redisService;

  constructor() {}

  async sendEmailOtp({
    email,
    emailType,
    subject,
  }: {
    email: string;
    emailType: EmailEnum;
    subject: string;
  }) {
    const prevOtpTTL = await this._redisMethod.ttl(
      this._redisMethod.getOTPKey({ email, emailType }),
    );

    if (prevOtpTTL > 0) {
      throw new BadRequestException(
        `Current OTP valid for ${prevOtpTTL} seconds `,
      );
    }

    const isBlocked = await this._redisMethod.exists(
      this._redisMethod.getOTPBlockedKey({
        email,
        emailType,
      }),
    );

    if (isBlocked) {
      throw new BadRequestException(`Please Try again later`);
    }

    const reqNo = await this._redisMethod.get(
      this._redisMethod.getOTPReqNoKey({
        email,
        emailType,
      }),
    );

    if (Number(reqNo) == 5) {
      await this._redisMethod.set({
        key: this._redisMethod.getOTPBlockedKey({
          email,
          emailType,
        }),
        value: 1,
        exValue: 60 * 10,
      });

      await this._redisMethod.remove(
        this._redisMethod.getOTPReqNoKey({ email, emailType }),
      );

      throw new BadRequestException(
        `You exceeded the maxmium OTP resend attempts`,
      );
    }

    const otp = generateOTP();
    await sendEmail({
      to: email,
      subject,
      html: `<h1>Your OTP ${otp}</h1>`,
    });

    await this._redisMethod.set({
      key: this._redisMethod.getOTPKey({ email, emailType }),
      value: await hashOperation({ plainText: String(otp) }),
      exValue: 120,
    });

    await this._redisMethod.incr(
      this._redisMethod.getOTPReqNoKey({
        email,
        emailType,
      }),
    );
  }
}


export default new EmailService