import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { MarkdocModule } from './markdoc/markdoc.module';
import { FileWatcherModule } from './file-watcher/file-watcher.module';
import { WebSocketModule } from './websocket/websocket.module';
import { ContentModule } from './content/content.module';

@Module({
  imports: [
    ConfigModule,
    MarkdocModule,
    FileWatcherModule,
    WebSocketModule,
    ContentModule,
  ],
})
export class AppModule {}

