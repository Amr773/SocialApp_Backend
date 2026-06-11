import { OAuth2Client } from "google-auth-library";
import emailService from "../../common/email/email.service.js";
import { EmailEnum } from "../../common/enums/email.enum.js";
import {
  BadRequestException,
  ConflictException,
  NotFoundExpection,
} from "../../common/exceptions/domin.exception.js";
import { compareOperation, hashOperation } from "../../common/security/hash.js";
import tokenService from "../../common/security/token.service.js";
import { GOOGLE_CLIENT_ID } from "../../config/config.service.js";
import type { IHUser } from "../../DB/Models/User.model.js";
import redisService from "../../DB/Redis/redis.service.js";
import userRepo from "../../DB/Repo/user.repo.js";
import type {
  ConfirmEmailDto,
  LoginDto,
  ResetForgetPasswordDto,
  SignupDto,
  VerifyOTPForgetPasswordDto,
} from "./auth.dto.js";
import { ProviderEnum } from "../../common/enums/user.enums.js";
import notificationService from "../../common/notification/notification.service.js";

class AuthService {
  private _userRepo = userRepo;
  private _tokenService = tokenService;
  private _emailService = emailService;
  private _redisService = redisService;
  private _notifcationService = notificationService;

  constructor() {}
  public async signup(bodyData: SignupDto): Promise<IHUser> {
    const { email } = bodyData;
    const isEmail = await this._userRepo.findOne({ filter: { email } });

    if (isEmail) {
      throw new ConflictException("Email Already Exists");
    }

    const [user] = await this._userRepo.create({ data: [bodyData] });
    return user!;
  }

  public async login(bodyData: LoginDto) {
    const { email, password } = bodyData;

    const user = await this._userRepo.findOne({
      filter: { email },
    });

    if (!user) throw new NotFoundExpection("invalid info");

    if (!user.confirmEmail)
      throw new BadRequestException("Please confirm your email first");

    const isPasswordValid = await compareOperation({
      plainValue: password,
      hashedValue: user.password,
    });

    if (!isPasswordValid) {
      throw new NotFoundExpection(`invalid info`);
    }

    if (bodyData.FCM) {
      await this._redisService.addFCMTokenToSet(user._id, bodyData.FCM);

      const tokens = await this._redisService.getMembersFCMTokens(user._id);

      await this._notifcationService.sendNotifications({
        tokens,
        data: { title: "user logged in", body: `new login at ${new Date()}` },
      });
    }

    return this._tokenService.generateAccAndRefTokens(user);
  }

  async confirmEmail(bodyData: ConfirmEmailDto) {
    const { email, otp } = bodyData;
    const user = await this._userRepo.findOne({
      filter: { email, confirmEmail: false },
    });

    if (!user) {
      throw new BadRequestException("Invalid email or email already confirmed");
    }

    const storedOtp = await this._redisService.get(
      this._redisService.getOTPKey({
        email,
        emailType: EmailEnum.confirmEmail,
      }),
    );

    if (!storedOtp) {
      throw new BadRequestException("OTP Expired");
    }

    const isOtpValid = await compareOperation({
      plainValue: otp,
      hashedValue: storedOtp,
    });

    if (!isOtpValid) {
      throw new BadRequestException("OTP is invalid");
    }

    user.confirmEmail = true;
    await user.save();
  }

  async resendConfirmEmailOTP(email: string) {
    await this._emailService.sendEmailOtp({
      email,
      emailType: EmailEnum.confirmEmail,
      subject: "New OTP to Confirm Your Email",
    });
  }

  async resendForgetPasswordOTP(email: string) {
    await this._emailService.sendEmailOtp({
      email,
      emailType: EmailEnum.forgetPassword,
      subject: "New OTP to Reset Your Password",
    });
  }

  async forgetPasswordOTP(email: string) {
    const user = await this._userRepo.findOne({ filter: { email } });

    if (!user) {
      return;
    }

    if (!user.confirmEmail) {
      throw new BadRequestException("Please confirm your email first");
    }

    await this._emailService.sendEmailOtp({
      email,
      emailType: EmailEnum.forgetPassword,
      subject: "OTP to reset your password",
    });
  }

  async verfiyForgetPasswordOTP(bodyData: VerifyOTPForgetPasswordDto) {
    const { email, otp } = bodyData;

    const emailOTP = await this._redisService.get(
      this._redisService.getOTPKey({
        email,
        emailType: EmailEnum.forgetPassword,
      }),
    );

    if (!emailOTP) {
      throw new BadRequestException("OTP Expired");
    }

    const isOtpValid = await compareOperation({
      plainValue: otp,
      hashedValue: emailOTP,
    });

    if (!isOtpValid) {
      throw new BadRequestException("OTP is invalid");
    }
  }

  async resetPassword(bodyData: ResetForgetPasswordDto) {
    const { email, password, otp } = bodyData;

    await this.verfiyForgetPasswordOTP({ email, otp });

    await this._userRepo.updateOne({
      filter: { email },
      update: { password: await hashOperation({ plainText: password }) },
    });
    return;
  }

  async verifyGoogleToken(idToken: string) {
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
      idToken,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    return payload;
  }

  async loginWithGoogle(idToken: string): Promise<{
    access_token: string;
    refresh_token: string;
  }> {
    const payload = await this.verifyGoogleToken(idToken);

    if (!payload) {
      throw new BadRequestException("Invalid token payload");
    }

    if (!payload.email_verified) {
      throw new BadRequestException("Email must be verified");
    }

    const user = await this._userRepo.findOne({
      filter: { email: payload.email as string, provider: ProviderEnum.Google },
    });

    return this._tokenService.generateAccAndRefTokens(user as IHUser);
  }

  async signupGmail(idToken: string): Promise<{
    status: number;
    result: {
      access_token: string;
      refresh_token: string;
    };
  }> {
    const payloadGoogleToken = await this.verifyGoogleToken(idToken);

    if (!payloadGoogleToken) {
      throw new BadRequestException("Invalid google token payload");
    }
    if (!payloadGoogleToken.email_verified) {
      throw new BadRequestException("Email must be verified");
    }

    const user = await this._userRepo.findOne({
      filter: { email: payloadGoogleToken.email as string },
    });

    if (user) {
      if (user.provider == ProviderEnum.System) {
        throw new BadRequestException(
          "Email already exists, Please Login with your email and password",
        );
      }
      return { status: 200, result: await this.loginWithGoogle(idToken) };
    }

    const [newUser] = await this._userRepo.create({
      data: {
        email: payloadGoogleToken.email,
        userName: payloadGoogleToken.name,
        profilePic: payloadGoogleToken.picture,
        confirmEmail: true,
        provider: ProviderEnum.Google,
      },
    });

    return {
      status: 201,
      result: this._tokenService.generateAccAndRefTokens(newUser!),
    };
  }
}

export default new AuthService();
