import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { FileWatcherService, FileChangeEvent } from '../file-watcher/file-watcher.service';
import * as path from 'path';

@WebSocketGateway({
  cors: {
    origin: '*', // In production, specify exact origins
  },
})
@Injectable()
export class FileChangeGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  @WebSocketServer()
  server: Server;

  constructor(private readonly fileWatcherService: FileWatcherService) {}

  onModuleInit() {
    // Listen to file changes and broadcast to all connected clients
    this.fileWatcherService.on('fileChange', (event: FileChangeEvent) => {
      // Get relative path from markdown directory using path module for cross-platform compatibility
      const watchedDir = this.fileWatcherService.getWatchedDirectory();
      const relativePath = path.relative(watchedDir, event.filePath).replace(/\\/g, '/');

      this.server.emit('fileChanged', {
        filePath: relativePath,
        eventType: event.eventType,
      });
    });
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }
}

