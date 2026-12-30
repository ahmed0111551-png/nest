import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../../common/auth.guard';
import { ObjectIdPipe } from '../../common/object-id.pipe';
import { ContentDto } from './post.dto';
import { PostService } from './post.service';

@Controller('posts')
@UseGuards(AuthGuard)
export class PostController {
  constructor(private posts: PostService) {}
  @Post() create(@CurrentUser() me, @Body() dto: ContentDto) {
    return this.posts.create(me.id, dto.content);
  }
  @Get() findMine(@CurrentUser() me) {
    return this.posts.findMine(me.id);
  }
  @Get(':id') findOne(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.posts.findOne(me.id, id);
  }
  @Patch(':id') update(
    @CurrentUser() me,
    @Param('id', ObjectIdPipe) id: string,
    @Body() dto: ContentDto,
  ) {
    return this.posts.update(me.id, id, dto.content);
  }
  @Delete(':id') remove(@CurrentUser() me, @Param('id', ObjectIdPipe) id: string) {
    return this.posts.remove(me.id, id);
  }
}
