import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { Model } from 'mongoose';
import * as nodemailer from 'nodemailer';
import { Session, User } from '../../database/schemas';
import { LoginDto, OtpDto, RegisterDto, ResetPasswordDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private jwt: JwtService,
    private config: ConfigService,
    @InjectModel(User.name) private users: Model<User>,
    @InjectModel(Session.name) private sessions: Model<Session>,
  ) {}

  async register(dto: RegisterDto) {
    if (await this.users.exists({ email: dto.email.toLowerCase() })) {
      throw new ConflictException('Email already used');
    }
    const user = await this.users.create({ ...dto, password: await bcrypt.hash(dto.password, 12) });
    await this.sendOtp(user.email, 'verify');
    return { message: 'Check your email for the code' };
  }

  async verifyEmail({ email, otp }: OtpDto) {
    const user = await this.useOtp(email, otp, 'verify');
    await user.updateOne({ verified: true, $unset: { otp: 1 } });
    return { message: 'Email verified' };
  }

  async resendOtp(email: string) {
    if (await this.users.exists({ email: email.toLowerCase(), verified: false }))
      await this.sendOtp(email, 'verify');
    return { message: 'If the account needs it, a code was sent' };
  }

  async login({ email, password }: LoginDto) {
    const user = await this.users.findOne({ email: email.toLowerCase() });
    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Wrong email or password');
    }
    if (!user.verified) throw new ForbiddenException('Verify your email first');
    return this.createSession(user.id);
  }

  async refresh(token: string) {
    let payload: { sub: string; sid: string };
    try {
      payload = await this.jwt.verifyAsync(token, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    // the old session is deleted so a refresh token works only once
    if (!(await this.sessions.findByIdAndDelete(payload.sid)))
      throw new UnauthorizedException('Session revoked');
    return this.createSession(payload.sub);
  }

  async logout(sessionId: string) {
    await this.sessions.findByIdAndDelete(sessionId);
    return { message: 'Logged out' };
  }

  async forgotPassword(email: string) {
    if (await this.users.exists({ email: email.toLowerCase() })) await this.sendOtp(email, 'reset');
    return { message: 'If the email exists, a code was sent' };
  }

  async resetPassword({ email, otp, password }: ResetPasswordDto) {
    const user = await this.useOtp(email, otp, 'reset');
    await user.updateOne({
      password: await bcrypt.hash(password, 12),
      verified: true,
      $unset: { otp: 1 },
    });
    await this.sessions.deleteMany({ userId: user._id });
    return { message: 'Password changed' };
  }

  async googleLogin(idToken: string) {
    const audience = this.config.get<string>('GOOGLE_CLIENT_ID');
    if (!audience) throw new BadRequestException('Google sign-in is not configured');
    const ticket = await new OAuth2Client().verifyIdToken({ idToken, audience }).catch(() => {
      throw new UnauthorizedException('Invalid Google token');
    });
    const google = ticket.getPayload();
    if (!google.email_verified) throw new UnauthorizedException('Google email not verified');

    const email = google.email.toLowerCase();
    let user = await this.users.findOne({ email });
    user ??= await this.users.create({
      email,
      firstName: google.given_name,
      lastName: google.family_name,
      verified: true,
    });
    // a password set before the email was proven is removed
    if (!user.verified) await user.updateOne({ verified: true, $unset: { password: 1, otp: 1 } });
    return this.createSession(user.id);
  }

  private async createSession(userId: string) {
    const session = await this.sessions.create({
      userId,
      expiresAt: new Date(Date.now() + 7 * 864e5),
    });
    const payload = { sub: userId, sid: session.id };
    return {
      accessToken: await this.jwt.signAsync(payload, {
        secret: this.config.get('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      }),
      refreshToken: await this.jwt.signAsync(payload, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
        expiresIn: '7d',
      }),
    };
  }

  private async sendOtp(email: string, purpose: string) {
    const code = String(randomInt(100000, 1000000));
    const otp = {
      hash: await bcrypt.hash(code, 10),
      purpose,
      expiresAt: new Date(Date.now() + 600000),
      attempts: 0,
    };
    await this.users.updateOne({ email: email.toLowerCase() }, { otp });

    const user = this.config.get<string>('SMTP_USER');
    if (!user) return console.log(`OTP for ${email}: ${code}`);
    const transport = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass: this.config.get('SMTP_PASS') },
    });
    await transport.sendMail({ from: user, to: email, subject: 'Your code', text: code });
  }

  private async useOtp(email: string, code: string, purpose: string) {
    // the attempt is counted first so the code cannot be guessed in parallel
    const user = await this.users.findOneAndUpdate(
      {
        email: email.toLowerCase(),
        'otp.purpose': purpose,
        'otp.expiresAt': { $gt: new Date() },
        'otp.attempts': { $lt: 5 },
      },
      { $inc: { 'otp.attempts': 1 } },
      { new: true },
    );
    if (!user || !(await bcrypt.compare(code, user.otp.hash)))
      throw new BadRequestException('Invalid or expired code');
    return user;
  }
}
