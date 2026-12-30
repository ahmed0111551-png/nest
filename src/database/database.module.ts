import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { models } from './schemas';

@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('DB_URI'),
        dbName: config.get<string>('DB_NAME'),
        serverSelectionTimeoutMS: 5000,
      }),
    }),
    MongooseModule.forFeature(models),
  ],
  exports: [MongooseModule],
})
export class DatabaseModule {}
