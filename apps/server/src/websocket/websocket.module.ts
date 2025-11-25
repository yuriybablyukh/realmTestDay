import { Module } from '@nestjs/common';
import { FileChangeGateway } from './websocket.gateway';
import { FileWatcherModule } from '../file-watcher/file-watcher.module';

@Module({
  imports: [FileWatcherModule],
  providers: [FileChangeGateway],
})
export class WebSocketModule {}

