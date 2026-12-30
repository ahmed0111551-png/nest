import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../../database/schemas';
import { UpdateProfileDto } from './user.dto';

const PUBLIC_FIELDS = 'firstName lastName bio isPrivate';

@Injectable()
export class UserService {
  constructor(@InjectModel(User.name) private users: Model<User>) {}

  async findUser(id: string) {
    const user = await this.users.findOne({ _id: id, verified: true });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async assertAccess(viewerId: string, ownerId: string) {
    const owner = await this.findUser(ownerId);
    const isFollower = owner.followers.some((id) => String(id) === viewerId);
    if (owner.isPrivate && owner.id !== viewerId && !isFollower)
      throw new ForbiddenException('This account is private');
  }

  async profile(viewerId: string, id: string) {
    const user = await this.findUser(id);
    const { firstName, lastName, bio, isPrivate } = user;
    const profile = {
      id: user.id,
      firstName,
      lastName,
      bio,
      isPrivate,
      followers: user.followers.length,
      following: user.following.length,
    };
    return viewerId === id ? { ...profile, email: user.email, requests: user.requests } : profile;
  }

  async update(id: string, dto: UpdateProfileDto) {
    await this.users.updateOne({ _id: id }, dto);
    return this.profile(id, id);
  }

  search(q = '') {
    const regex = new RegExp(
      String(q)
        .slice(0, 50)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i',
    );
    return this.users
      .find({ verified: true, $or: [{ firstName: regex }, { lastName: regex }] })
      .select(PUBLIC_FIELDS)
      .limit(20);
  }

  async suggestions(id: string) {
    const me = await this.findUser(id);
    return this.users
      .find({ verified: true, _id: { $nin: [me._id, ...me.following] } })
      .select(PUBLIC_FIELDS)
      .limit(10);
  }

  async follow(me: string, id: string) {
    if (me === id) throw new BadRequestException('You cannot follow yourself');
    const user = await this.findUser(id);
    if (user.followers.some((f) => String(f) === me)) return { status: 'following' };
    if (user.isPrivate) {
      await user.updateOne({ $addToSet: { requests: me } });
      return { status: 'requested' };
    }
    await user.updateOne({ $addToSet: { followers: me } });
    await this.users.updateOne({ _id: me }, { $addToSet: { following: id } });
    return { status: 'following' };
  }

  async unfollow(me: string, id: string) {
    await this.users.updateOne({ _id: id }, { $pull: { followers: me, requests: me } });
    await this.users.updateOne({ _id: me }, { $pull: { following: id } });
    return { status: 'not following' };
  }

  async answerRequest(me: string, from: string, accept: boolean) {
    const update = { $pull: { requests: from }, ...(accept && { $addToSet: { followers: from } }) };
    const result = await this.users.updateOne({ _id: me, requests: from }, update);
    if (!result.matchedCount) throw new NotFoundException('Request not found');
    if (accept) await this.users.updateOne({ _id: from }, { $addToSet: { following: me } });
    return { accepted: accept };
  }
}
