import { Module } from '@nestjs/common';
import { MarkdocService } from './markdoc.service';

@Module({
  providers: [MarkdocService],
  exports: [MarkdocService],
})
export class MarkdocModule {}

