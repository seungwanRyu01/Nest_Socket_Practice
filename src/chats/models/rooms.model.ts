import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { IsNotEmpty, IsString } from 'class-validator';
import { Document, SchemaOptions } from 'mongoose';

const options: SchemaOptions = {
  id: false,
  collection: 'rooms',
  timestamps: true,
};

@Schema(options)
export class ChatRoom extends Document {
  @Prop({
    unique: true,
    required: true,
  })
  @IsNotEmpty()
  @IsString()
  id: string;

  @Prop({
    required: true,
  })
  @IsNotEmpty()
  @IsString()
  roomname: string;

  @Prop({
    type: [{ type: String }], // Array to store user IDs
    default: [], // Initialize as an empty array
  })
  users: string[]; // Array to store user IDs
}

export const RoomSchema = SchemaFactory.createForClass(ChatRoom);
