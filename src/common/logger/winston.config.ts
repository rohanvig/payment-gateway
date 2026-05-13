import * as winston from 'winston';
import { WinstonModule } from 'nest-winston';

export const winstonConfig = WinstonModule.createLogger({
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.ms(),
        winston.format.printf((info) => {
          return JSON.stringify({
            timestamp: info['timestamp'],
            level: info.level,
            service: 'payment-provider',
            message: info.message,
            correlationId: info['correlationId'] || 'N/A',
            userId: info['userId'],
            transactionId: info['transactionId'],
            duration: info['ms'],
            error: info['error'],
          });
        }),
      ),
    }),
  ],
});
