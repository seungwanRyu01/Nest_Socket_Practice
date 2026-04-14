import { SocketSchema, Socket as SocketModel } from './models/sockets.model';
import { Chatting, ChattingSchema } from './models/chattings.model';
import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';
import { ChatsGateway } from './chats.gateway';
import { ChatRoom, RoomSchema } from './models/rooms.model';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Chatting.name, schema: ChattingSchema },
      { name: SocketModel.name, schema: SocketSchema },
      { name: ChatRoom.name, schema: RoomSchema },
    ]),
  ],
  providers: [ChatsGateway],
})
export class ChatsModule {}
