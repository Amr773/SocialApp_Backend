import type { Server } from "socket.io";
import type { SocketAuthType } from "../../../common/interfaces/express.interface.js";
import chatEvent from "./chat.event.js";

class ChatGateway {
  private _chatEvent = chatEvent;

  registerEvents(socket: SocketAuthType, io: Server) {
    this._chatEvent.getChatEvents(socket);
    this._chatEvent.sendMessage(socket, io);
    this._chatEvent.sendGroupMessage(socket, io);
    this._chatEvent.reactMessage(socket, io);
    this._chatEvent.joinRoom(socket);
  }
}

export default new ChatGateway();
