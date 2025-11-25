import { Test, TestingModule } from '@nestjs/testing';
import { FileChangeGateway } from './websocket.gateway';
import { FileWatcherService, FileChangeEvent } from '../file-watcher/file-watcher.service';
import { Server, Socket } from 'socket.io';

describe('FileChangeGateway', () => {
  let gateway: FileChangeGateway;
  let fileWatcherService: FileWatcherService;

  const fileWatcherServiceMock = {
    on: jest.fn(),
    getWatchedDirectory: jest.fn(),
  };

  const serverMock = {
    emit: jest.fn(),
  } as unknown as Server;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileChangeGateway,
        {
          provide: FileWatcherService,
          useValue: fileWatcherServiceMock,
        },
      ],
    }).compile();

    gateway = module.get<FileChangeGateway>(FileChangeGateway);
    fileWatcherService = module.get<FileWatcherService>(FileWatcherService);

    gateway.server = serverMock;

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('onModuleInit', () => {
    it('should subscribe to fileWatcherService events', () => {
      gateway.onModuleInit();
      expect(fileWatcherService.on).toHaveBeenCalledWith('fileChange', expect.any(Function));
    });

    it('should emit "fileChanged" event via WebSocket when file changes', () => {
      const watchedDir = '/usr/project/docs';
      (fileWatcherService.getWatchedDirectory as jest.Mock).mockReturnValue(watchedDir);

      gateway.onModuleInit();

      const onFileChangeCallback = (fileWatcherService.on as jest.Mock).mock.calls[0][1];

      const event: FileChangeEvent = {
        filePath: '/usr/project/docs/guide/intro.md',
        eventType: 'change',
      };

      onFileChangeCallback(event);

      const expectedPath = 'guide/intro.md';

      expect(serverMock.emit).toHaveBeenCalledWith('fileChanged', {
        filePath: expectedPath,
        eventType: 'change',
      });
    });
  });

  describe('Connection handling', () => {
    let consoleSpy: jest.SpyInstance;

    beforeEach(() => {
      consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    });

    afterEach(() => {
      consoleSpy.mockRestore();
    });

    it('should log client connection', () => {
      const mockClient = { id: 'test-client-id' } as Socket;
      gateway.handleConnection(mockClient);
      expect(consoleSpy).toHaveBeenCalledWith('Client connected: test-client-id');
    });

    it('should log client disconnection', () => {
      const mockClient = { id: 'test-client-id' } as Socket;
      gateway.handleDisconnect(mockClient);
      expect(consoleSpy).toHaveBeenCalledWith('Client disconnected: test-client-id');
    });
  });
});
