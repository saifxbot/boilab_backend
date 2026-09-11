import {
  Global,
  Module,
} from '@nestjs/common';
import { DatabaseConnectivityService } from './database-connectivity.service';
import { DatabaseService } from './database.service';

@Global()
@Module({
  providers: [
    DatabaseService,
    DatabaseConnectivityService,
  ],
  exports: [
    DatabaseService,
    DatabaseConnectivityService,
  ],
})
export class DatabaseModule {}