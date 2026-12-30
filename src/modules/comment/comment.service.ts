import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Comment, Post } from '../../database/schemas';
import { PostService } from '../post/post.service';

@Injectable()
export class CommentService {
  constructor(
    private postService: PostService,
    @InjectModel(Comment.name) private comments: Model<Comment>,
    @InjectModel(Post.name) private posts: Model<Post>,
  ) {}

  async create(userId: string, postId: string, content: string) {
    await this.postService.findOne(userId, postId);
    return this.comments.create({ post: postId, author: userId, content });
  }

  async findByPost(userId: string, postId: string) {
    await this.postService.findOne(userId, postId);
    return this.comments.find({ post: postId }).sort({ createdAt: -1 });
  }

  async findOne(userId: string, id: string) {
    const comment = await this.getComment(id);
    await this.postService.findOne(userId, String(comment.post));
    return comment;
  }

  async update(userId: string, id: string, content: string) {
    const comment = await this.getComment(id);
    if (String(comment.author) !== userId)
      throw new ForbiddenException('Only the owner can do this');
    comment.content = content;
    return comment.save();
  }

  async remove(userId: string, id: string) {
    const comment = await this.getComment(id);
    const post = await this.posts.findById(comment.post);
    if (String(comment.author) !== userId && String(post?.author) !== userId) {
      throw new ForbiddenException('Not allowed');
    }
    await comment.deleteOne();
    return { message: 'Comment deleted' };
  }

  private async getComment(id: string) {
    const comment = await this.comments.findById(id);
    if (!comment) throw new NotFoundException('Comment not found');
    return comment;
  }
}
