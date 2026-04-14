import { Socket as SocketModel } from './models/sockets.model';
import { Chatting } from './models/chattings.model';
import { ChatRoom } from './models/rooms.model';
import { InjectModel } from '@nestjs/mongoose';
import { Logger } from '@nestjs/common';
import { Socket } from 'socket.io';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

// WebSocketGateway() : 해당 데코레이터를 통해 Socket Server를 세팅한다.
@WebSocketGateway({ namespace: 'chattings' })
export class ChatsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private logger = new Logger('chat');

  constructor(
    // 의존성 주입을 해서 데이터베이스 핸들링
    @InjectModel(Chatting.name) private readonly chattingModel: Model<Chatting>,
    @InjectModel(ChatRoom.name) private readonly roomModel: Model<ChatRoom>,
    @InjectModel(SocketModel.name)
    private readonly socketModel: Model<SocketModel>,
  ) {
    this.logger.log('constructor');
  }

  afterInit() {
    this.logger.log('init');
  }

  // 커넥션이 끊어졌을 때 발동되는 함수
  async handleDisconnect(@ConnectedSocket() socket: Socket) {
    const user = await this.socketModel.findOne({ id: socket.id });
    if (user) {
      socket.broadcast.emit('disconnect_user', user.username);
      await user.deleteOne({ id: socket.id });
    }
    this.logger.log(`disconnected : ${socket.id} ${socket.nsp.name}`);
  }

  // 커넥션이 되자마자 발동되는 함수
  handleConnection(@ConnectedSocket() socket: Socket) {
    this.logger.log(`connected : ${socket.id} ${socket.nsp.name}`);
  }

  // 새로운 유저가 들어왔을 때 발동
  @SubscribeMessage('new_user')
  async handleNewUser(
    @MessageBody() username: string,
    @ConnectedSocket() socket: Socket,
  ) {
    // Model 안에 같은 유저네임을 한 이용자가 있는 지 체크
    const exist = await this.socketModel.exists({ username });
    if (exist) {
      username = `${username}_${Math.floor(Math.random() * 100)}`;
      await this.socketModel.create({
        id: socket.id,
        username,
      });
    } else {
      await this.socketModel.create({
        id: socket.id,
        username,
      });
    }
    socket.broadcast.emit('user_connected', username);
    return username;
  }
  // // 전송된 데이터가 들어왔을 때 발동
  @SubscribeMessage('submit_chat')
  async handleSubmitChat(
    @MessageBody() chat: string,
    @ConnectedSocket() socket: Socket,
  ) {
    // 소켓 모델에서 사용자 정보를 가져옴
    const socketObj = await this.socketModel.findOne({ id: socket.id });

    // 채팅 기록을 채팅모델에 저장
    await this.chattingModel.create({
      user: socketObj,
      chat: chat,
    });
    // 해당 이벤트에 해당되는 전체 채팅을 소켓한테 보낸다.
    socket.broadcast.emit('new_chat', {
      chat,
      username: socketObj.username,
    });
  }

  // 채팅방을 새로 만들었을 때 발동
  @WebSocketServer() server;
  @SubscribeMessage('create_chat_room')
  async handleCreateChatRoom(
    @MessageBody() roomName: string,
    @ConnectedSocket() socket: Socket,
  ) {
    // 채팅방을 생성하고 데이터베이스에 저장합니다.
    const createdRoom = await this.roomModel.create({
      id: uuidv4(), // 아이디는 고유하게 생성하거나 다른 방식으로 설정 가능
      roomname: roomName,
    });

    // 생성된 채팅방 정보를 클라이언트에게 전달합니다.
    socket.emit('chat_room_created', createdRoom);

    // 현재 서버의 모든 클라이언트에게 업데이트된 채팅방 목록을 전송합니다.
    const rooms = await this.roomModel.find();
    socket.emit('update_chat_room_list', rooms);

    // 혹은 전체 클라이언트에게 전달할 경우:
    this.server.emit('update_chat_room_list', rooms);
  }

  // 클라이언트가 처음 연결될 때 채팅방 목록을 전송
  @SubscribeMessage('request_chat_room_list')
  async handleRequestChatRoomList(@ConnectedSocket() socket: Socket) {
    const rooms = await this.roomModel.find();
    socket.emit('update_chat_room_list', rooms);
  }
}
