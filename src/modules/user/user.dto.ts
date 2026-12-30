import { IsBoolean, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional() @IsString() @Length(2, 30) firstName?: string;
  @IsOptional() @IsString() @Length(2, 30) lastName?: string;
  @IsOptional() @IsString() @MaxLength(200) bio?: string;
  @IsOptional() @IsBoolean() isPrivate?: boolean;
}
