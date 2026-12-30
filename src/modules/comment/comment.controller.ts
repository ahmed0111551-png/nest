import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../../common/auth.guard';
import { ObjectIdPipe } from '../../common/object-id.pipe';
import { ContentDto } from '../post/post.dto';
import { CommentService } from './comment.service';

@Controller()
@UseGuards(AuthGuard)
export class CommentController {
  constructor(private comments: CommentService) {}
  @Post('posts/:postId/comments') create(
    @CurrentUser() me,
    @Param('postId', ObjectIdPipe) postId: string,
    @Body() dto: ContentDto,
  ) {
    return this.comments.create(me.id, postId, dto.content);
  }
  @Get('posts/:postId/comments') findByPost(
    @CurrentUser() me,
    @Param('postId', ObjectIdPipe) postId: string,
  ) {
    return this.comments.findByPost(me.id, postId);
  }
  @Get('comments/:id') findOne(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.comments.findOne(me.id, id);
  }
  @Patch('comments/:id') update(
    @CurrentUser() me,
    @Param('id', ObjectIdPipe) id: string,
    @Body() dto: ContentDto,
  ) {
    return this.comments.update(me.id, id, dto.content);
  }
  @Delete('comments/:id') remove(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.comments.remove(me.id, id);
  }
}
