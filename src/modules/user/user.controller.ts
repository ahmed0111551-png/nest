import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../../common/auth.guard';
import { ObjectIdPipe } from '../../common/object-id.pipe';
import { UpdateProfileDto } from './user.dto';
import { UserService } from './user.service';

@Controller('users')
@UseGuards(AuthGuard)
export class UserController {
  constructor(private users: UserService) {}
  @Get('me') me(@CurrentUser() me) {
    return this.users.profile(me.id, me.id);
  }
  @Patch('me') update(@CurrentUser() me, @Body() dto: UpdateProfileDto) {
    return this.users.update(me.id, dto);
  }
  @Get('search') search(@Query('q') q: string) {
    return this.users.search(q);
  }
  @Get('suggestions') suggestions(@CurrentUser() me) {
    return this.users.suggestions(me.id);
  }
  @Get(':id') profile(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.users.profile(me.id, id);
  }
  @Post(':id/follow') follow(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.users.follow(me.id, id);
  }
  @Delete(':id/follow') unfollow(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.users.unfollow(me.id, id);
  }
  @Post('requests/:id') accept(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.users.answerRequest(me.id, id, true);
  }
  @Delete('requests/:id') reject(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.users.answerRequest(me.id, id, false);
  }
}
