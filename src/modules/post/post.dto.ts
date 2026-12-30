import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ContentDto {
  @IsString() @IsNotEmpty() @MaxLength(2000) content: string;
}
