import { Module } from '@nestjs/common';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';
import { ConfigModule } from '../config/config.module';
import { MarkdocModule } from '../markdoc/markdoc.module';

@Module({
  imports: [ConfigModule, MarkdocModule],
  controllers: [ContentController],
  providers: [ContentService],
})
export class ContentModule {}

