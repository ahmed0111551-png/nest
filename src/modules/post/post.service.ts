import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Comment, Post } from '../../database/schemas';
import { UserService } from '../user/user.service';

@Injectable()
export class PostService {
  constructor(
    private users: UserService,
    @InjectModel(Post.name) private posts: Model<Post>,
    @InjectModel(Comment.name) private comments: Model<Comment>,
  ) {}

  create(userId: string, content: string) {
    return this.posts.create({ author: userId, content });
  }

  findMine(userId: string) {
    return this.posts.find({ author: userId }).sort({ createdAt: -1 });
  }

  async findOne(userId: string, id: string) {
    const post = await this.posts.findById(id);
    if (!post) throw new NotFoundException('Post not found');
    await this.users.assertAccess(userId, String(post.author));
    return post;
  }

  async update(userId: string, id: string, content: string) {
    const post = await this.findOwned(userId, id);
    post.content = content;
    return post.save();
  }

  async remove(userId: string, id: string) {
    const post = await this.findOwned(userId, id);
    await this.comments.deleteMany({ post: post._id });
    await post.deleteOne();
    return { message: 'Post deleted' };
  }

  private async findOwned(userId: string, id: string) {
    const post = await this.posts.findById(id);
    if (!post) throw new NotFoundException('Post not found');
    if (String(post.author) !== userId) throw new ForbiddenException('Only the owner can do this');
    return post;
  }
}
