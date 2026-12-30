import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../../common/auth.guard';
import { EmailDto, LoginDto, OtpDto, RegisterDto, ResetPasswordDto, TokenDto } from './auth.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}
  @Post('register') register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }
  @Post('verify-email') verify(@Body() dto: OtpDto) {
    return this.auth.verifyEmail(dto);
  }
  @Post('resend-otp') resend(@Body() dto: EmailDto) {
    return this.auth.resendOtp(dto.email);
  }
  @Post('login') login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }
  @Post('refresh') refresh(@Body() dto: TokenDto) {
    return this.auth.refresh(dto.token);
  }
  @Post('google') google(@Body() dto: TokenDto) {
    return this.auth.googleLogin(dto.token);
  }
  @Post('forgot-password') forgot(@Body() dto: EmailDto) {
    return this.auth.forgotPassword(dto.email);
  }
  @Post('reset-password') reset(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }
  @Post('logout') @UseGuards(AuthGuard) logout(@CurrentUser() user) {
    return this.auth.logout(user.sessionId);
  }
}
