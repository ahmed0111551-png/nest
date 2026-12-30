import { IsEmail, IsNotEmpty, IsString, Length, MaxLength, MinLength } from 'class-validator';

export class EmailDto {
  @IsEmail() email: string;
}
export class LoginDto extends EmailDto {
  @IsString() @MinLength(8) @MaxLength(72) password: string;
}
export class RegisterDto extends LoginDto {
  @IsString() @Length(2, 30) firstName: string;
  @IsString() @Length(2, 30) lastName: string;
}
export class OtpDto extends EmailDto {
  @IsString() @Length(6, 6) otp: string;
}
export class ResetPasswordDto extends OtpDto {
  @IsString() @MinLength(8) @MaxLength(72) password: string;
}
export class TokenDto {
  @IsString() @IsNotEmpty() token: string;
}
