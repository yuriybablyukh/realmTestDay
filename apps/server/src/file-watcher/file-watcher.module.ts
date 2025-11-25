import { Module } from '@nestjs/common';
import { FileWatcherService } from './file-watcher.service';
import { ConfigModule } from '../config/config.module';

@Module({
  imports: [ConfigModule],
  providers: [FileWatcherService],
  exports: [FileWatcherService],
})
export class FileWatcherModule {}

