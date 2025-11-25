import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from './config/config.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS for frontend
  app.enableCors({
    origin: true,
    credentials: true,
  });

  const configService = app.get(ConfigService);
  const markdownDir = configService.getMarkdownDirectory();

  console.log('='.repeat(60));
  console.log('Markdoc Site Generator - Server');
  console.log('='.repeat(60));
  console.log(`Markdown directory: ${markdownDir}`);
  console.log(`Server will start on: http://localhost:3000`);
  console.log('='.repeat(60));

  await app.listen(3000);
}
bootstrap();

