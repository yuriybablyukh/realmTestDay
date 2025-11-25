import {
  Controller,
  Get,
  Param,
  NotFoundException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ContentService } from './content.service';

@Controller('api/content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('files')
  @HttpCode(HttpStatus.OK)
  async getAllFiles() {
    try {
      const files = await this.contentService.getAllFiles();
      console.log(`[ContentController] Returning ${files.length} files`);
      return files;
    } catch (error) {
      console.error('[ContentController] Error getting files:', error);
      throw error;
    }
  }

  @Get('structure')
  @HttpCode(HttpStatus.OK)
  async getFolderStructure() {
    try {
      const structure = await this.contentService.getFolderStructure();
      console.log(`[ContentController] Returning folder structure`);
      return structure;
    } catch (error) {
      console.error('[ContentController] Error getting folder structure:', error);
      throw error;
    }
  }

  @Get('file/:path(*)')
  @HttpCode(HttpStatus.OK)
  async getFileContent(@Param('path') path: string) {
    console.log(`[ContentController] Requested file path: ${path}`);
    
    try {
      // Decode URL-encoded path
      const decodedPath = decodeURIComponent(path);
      console.log(`[ContentController] Decoded path: ${decodedPath}`);
      
      const content = await this.contentService.getFileContent(decodedPath);
      
      if (!content) {
        console.warn(`[ContentController] File not found: ${decodedPath}`);
        throw new NotFoundException(`File not found: ${decodedPath}`);
      }

      console.log(`[ContentController] Successfully retrieved file: ${decodedPath}`);
      return content;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error(`[ContentController] Error retrieving file ${path}:`, error);
      throw error;
    }
  }
}

