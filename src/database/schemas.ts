import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

const ref = (name: string) => ({ type: Types.ObjectId, ref: name, required: true, index: true });
const users = { type: [{ type: Types.ObjectId, ref: 'User' }], default: [] };

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true }) firstName: string;
  @Prop() lastName: string;
  @Prop({ required: true, unique: true, lowercase: true }) email: string;
  @Prop() password: string;
  @Prop({ default: false }) verified: boolean;
  @Prop({ default: '' }) bio: string;
  @Prop({ default: false }) isPrivate: boolean;
  @Prop(users) followers: Types.ObjectId[];
  @Prop(users) following: Types.ObjectId[];
  @Prop(users) requests: Types.ObjectId[];
  @Prop({ type: Object }) otp?: {
    hash: string;
    purpose: string;
    expiresAt: Date;
    attempts: number;
  };
}

@Schema()
export class Session {
  @Prop(ref('User')) userId: Types.ObjectId;
  @Prop({ type: Date, expires: 0 }) expiresAt: Date;
}

@Schema({ timestamps: true })
export class Post {
  @Prop(ref('User')) author: Types.ObjectId;
  @Prop({ required: true }) content: string;
}

@Schema({ timestamps: true })
export class Comment {
  @Prop(ref('Post')) post: Types.ObjectId;
  @Prop(ref('User')) author: Types.ObjectId;
  @Prop({ required: true }) content: string;
}

export const models = ([User, Session, Post, Comment] as { new (): object }[]).map((model) => ({
  name: model.name,
  schema: SchemaFactory.createForClass(model),
}));
